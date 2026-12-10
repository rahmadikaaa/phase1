import io
from collections import Counter

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from openpyxl import load_workbook
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..audit import actor, log
from ..db import get_db
from ..models import (Activity, AdoptionRecord, AssessmentBaseline, AutomationRecord, ImportBatch, Issue,
                      SourceRow, StatusHistory, now)
from ..normalize import COLUMNS, EXTRA_FIELDS, REQUIRED_HEADERS, _h, jsonable, parse_row

router = APIRouter(prefix="/imports", tags=["imports"])
MAX_BYTES = 50 * 1024 * 1024
OUTLIER_FACTOR = 100  # triggered workload > 100x baseline workload is flagged as outlier


def _batch_out(b: ImportBatch) -> dict:
    return {"id": b.id, "filename": b.filename, "status": b.status, "total_rows": b.total_rows,
            "valid_rows": b.valid_rows, "imported_rows": b.imported_rows, "report": b.report,
            "created_at": b.created_at, "confirmed_at": b.confirmed_at}


@router.post("", status_code=201)
async def stage_import(file: UploadFile = File(...), db: Session = Depends(get_db), who: str = Depends(actor)):
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(400, "Only .xlsx files are accepted")
    content = await file.read()
    if len(content) > MAX_BYTES:
        raise HTTPException(413, "File too large")
    try:
        wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
    except Exception:
        raise HTTPException(400, "File is not a readable .xlsx workbook")
    ws = wb["Sheet1"] if "Sheet1" in wb.sheetnames else wb.worksheets[0]
    rows_iter = ws.iter_rows(values_only=True)
    header_row = next(rows_iter, None)
    if not header_row:
        raise HTTPException(400, "Workbook is empty")
    headers = [str(h).strip() if h is not None else "" for h in header_row]
    present = {_h(h) for h in headers if h}
    missing = [h for h in REQUIRED_HEADERS if _h(h) not in present]
    unmapped = [h for h in headers if h and _h(h) not in COLUMNS]
    dup_headers = [h for h, n in Counter(_h(h) for h in headers if h).items() if n > 1]

    batch = ImportBatch(filename=file.filename, status="staged")
    db.add(batch)
    db.flush()

    counters: Counter = Counter()
    concat_seen: Counter = Counter()
    row_errors = []
    total = valid = 0
    for i, values in enumerate(rows_iter, start=2):
        if values is None or all(v is None or (isinstance(v, str) and not v.strip()) for v in values):
            continue
        total += 1
        raw = {h: jsonable(v) for h, v in zip(headers, values) if h}
        parsed, errors, c = parse_row({h: v for h, v in zip(headers, values) if h})
        counters.update(c)
        if parsed.get("concat_key"):
            concat_seen[parsed["concat_key"]] += 1
        w, t = parsed.get("workload"), parsed.get("workload_ao_triggered_source")
        if t is not None and (w is None or t > OUTLIER_FACTOR * max(w, 1)):
            counters["triggered_workload_outlier"] += 1
        if errors:
            row_errors.append({"row": i, "errors": errors})
        else:
            valid += 1
        db.add(SourceRow(batch_id=batch.id, row_number=i, raw=raw, parsed=parsed, errors=errors))

    dup = {k: n for k, n in concat_seen.items() if n > 1}
    counters["duplicate_concat_rows"] = sum(dup.values())
    blocking = []
    if missing:
        blocking.append(f"Missing required headers: {', '.join(missing)}")
    if dup_headers:
        blocking.append(f"Duplicate headers: {', '.join(dup_headers)}")
    if total == 0:
        blocking.append("No data rows found")
    batch.total_rows, batch.valid_rows = total, valid
    batch.report = {"blocking_errors": blocking, "missing_headers": missing, "unmapped_headers": unmapped,
                    "row_errors": row_errors[:200], "row_error_count": len(row_errors),
                    "anomalies": dict(counters), "duplicate_concat": dict(list(dup.items())[:50])}
    log(db, who, "stage_import", "import_batch", batch.id, None, {"filename": file.filename, "rows": total})
    db.commit()
    return _batch_out(batch)


@router.get("")
def list_batches(db: Session = Depends(get_db)):
    return [_batch_out(b) for b in db.scalars(select(ImportBatch).order_by(ImportBatch.id.desc()))]


def _get(db: Session, batch_id: int) -> ImportBatch:
    b = db.get(ImportBatch, batch_id)
    if not b:
        raise HTTPException(404, "Import batch not found")
    return b


@router.get("/{batch_id}")
def get_batch(batch_id: int, db: Session = Depends(get_db)):
    return _batch_out(_get(db, batch_id))


@router.post("/{batch_id}/confirm")
def confirm(batch_id: int, db: Session = Depends(get_db), who: str = Depends(actor)):
    b = _get(db, batch_id)
    if b.status != "staged":
        raise HTTPException(409, f"Batch is {b.status}, only staged batches can be confirmed")
    if b.report.get("blocking_errors"):
        raise HTTPException(422, {"message": "Batch has blocking errors", "errors": b.report["blocking_errors"]})
    if db.scalar(select(func.count()).select_from(ImportBatch).where(ImportBatch.status == "confirmed")):
        raise HTTPException(409, "Another batch is already confirmed. Roll it back first.")
    n = 0
    for sr in db.scalars(select(SourceRow).where(SourceRow.batch_id == b.id).order_by(SourceRow.row_number)):
        if sr.errors:
            continue
        p = sr.parsed
        act = Activity(batch_id=b.id, source_row_id=sr.id, source_row_number=sr.row_number,
                       **{k: p.get(k) for k in ("division", "dept", "application", "app_priority", "concat_key",
                                                "type_activity", "activity_name", "sop_name", "link_confluence",
                                                "team_qc")})
        db.add(act)
        db.flush()
        base_fields = ("final_category", "durasi", "event_per_month", "workload_source", "workload", "ao_manual_old",
                       "ao_manual_new", "task_status", "sharing_status", "triggered_status", "triggered_reason",
                       "tools_automation", "category_action", "job_ao2", "new_target", "dev", "qc", "repo", "doc",
                       "workload_ao_triggered_source")
        db.add(AssessmentBaseline(activity_id=act.id, **{k: p.get(k) for k in base_fields},
                                  extra={k: p.get(k) for k in EXTRA_FIELDS if p.get(k) is not None}))
        db.add(AutomationRecord(activity_id=act.id, task_status=p.get("task_status"),
                                sharing_status=p.get("sharing_status"), tools_automation=p.get("tools_automation"),
                                category_action=p.get("category_action"), job_name=p.get("job_ao2"),
                                dev_pic=p.get("dev"), target=p.get("new_target"), repo=p.get("repo"), doc=p.get("doc")))
        db.add(AdoptionRecord(activity_id=act.id, triggered_status=p.get("triggered_status"),
                              reason=p.get("triggered_reason")))
        n += 1
    b.status, b.imported_rows, b.confirmed_at = "confirmed", n, now()
    b.report = {**b.report, "reconciliation": {"total_rows": b.total_rows, "imported": n,
                                               "skipped_invalid": b.total_rows - n}}
    log(db, who, "confirm_import", "import_batch", b.id, {"status": "staged"}, {"status": "confirmed", "imported": n})
    db.commit()
    return _batch_out(b)


@router.post("/{batch_id}/rollback")
def rollback(batch_id: int, db: Session = Depends(get_db), who: str = Depends(actor)):
    b = _get(db, batch_id)
    if b.status != "confirmed":
        raise HTTPException(409, "Only confirmed batches can be rolled back")
    ids = select(Activity.id).where(Activity.batch_id == b.id)
    if db.scalar(select(func.count()).select_from(Issue).where(Issue.activity_id.in_(ids))) or \
            db.scalar(select(func.count()).select_from(StatusHistory).where(StatusHistory.activity_id.in_(ids))):
        raise HTTPException(409, "Rollback blocked: tracking changes (issues or status history) exist for this batch")
    for model in (AdoptionRecord, AutomationRecord, AssessmentBaseline):
        db.execute(delete(model).where(model.activity_id.in_(ids)))
    db.execute(delete(Activity).where(Activity.batch_id == b.id))
    b.status = "rolled_back"
    log(db, who, "rollback_import", "import_batch", b.id, {"status": "confirmed"}, {"status": "rolled_back"})
    db.commit()
    return _batch_out(b)
