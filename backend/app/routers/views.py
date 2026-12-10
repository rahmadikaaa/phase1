"""Read-side endpoints: dashboard, filters, workload, activities, audit."""
import io
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import kpi
from ..db import get_db
from ..models import (Activity, AssessmentBaseline, AuditLog, ImportBatch, Issue, StatusHistory)
from ..queries import COLS, Filters, base_select, fetch_rows, serialize

router = APIRouter()

SORTABLE = {"id", "application", "activity_name", "dept", "team_qc", "final_category", "task_status",
            "sharing_status", "triggered_status", "workload"}


def _page(db: Session, stmt, page: int, size: int, sort: str, order: str, default="id"):
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    col = COLS[sort if sort in SORTABLE or sort in COLS else default]
    stmt = stmt.order_by(col.desc() if order == "desc" else col.asc(), COLS["id"]).limit(size).offset((page - 1) * size)
    items = [serialize(dict(r._mapping)) for r in db.execute(stmt)]
    return {"items": items, "total": total, "page": page, "page_size": size}


@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    return {"status": "ok"}


@router.get("/filters/options")
def filter_options(db: Session = Depends(get_db)):
    def distinct(col):
        return [v for v in db.scalars(select(col).where(col.is_not(None)).distinct().order_by(col))]

    from ..models import AutomationRecord
    return {"division": distinct(Activity.division), "department": distinct(Activity.dept),
            "application": distinct(Activity.application), "team_qc": distinct(Activity.team_qc),
            "activity_type": distinct(Activity.type_activity), "tool": distinct(AutomationRecord.tools_automation),
            "category": distinct(AssessmentBaseline.final_category)}


@router.get("/dashboard/summary")
def dashboard(f: Filters = Depends(), db: Session = Depends(get_db)):
    rows = fetch_rows(db, f)
    s = kpi.summarize(rows)
    reason_stmt = base_select(f).add_columns(AssessmentBaseline.triggered_reason.label("triggered_reason"),
                                             Activity.app_priority.label("app_priority"))
    extra_rows = [dict(r._mapping) for r in db.execute(reason_stmt)]
    s["not_yet_triggered_breakdown"] = kpi.nyt_breakdown(extra_rows)
    s["priority_impact"] = kpi.priority_impact(extra_rows)
    s["partial_automated_detail"] = kpi.partial_summary(extra_rows)
    s["by_category"] = kpi.count_by(rows, "final_category")
    s["by_dept"] = kpi.group_progress(rows, "dept")
    s["by_team_qc"] = kpi.group_progress(
        [{**r, "team_qc": (r["team_qc"] or "").strip() or "Tidak diketahui"} for r in rows], "team_qc")
    s["by_tool_done"] = kpi.count_by(rows, "tools_automation", only_done=True)
    s["by_task_status"] = kpi.count_by(rows, "task_status")
    s["open_issues"] = db.scalar(select(func.count()).select_from(Issue).where(Issue.status != "Resolved"))
    s["has_data"] = bool(db.scalar(select(func.count()).select_from(ImportBatch).where(ImportBatch.status == "confirmed")))
    return s


@router.get("/workload/summary")
def workload(f: Filters = Depends(), group_by: Literal["dept", "application", "team_qc", "division"] = "dept",
             db: Session = Depends(get_db)):
    rows = fetch_rows(db, f)
    return {"summary": kpi.workload_summary(rows), "groups": kpi.group_progress(rows, group_by)}


@router.get("/activities")
def list_activities(f: Filters = Depends(), q: str | None = None, task_status: str | None = None,
                    triggered_status: str | None = None, page: int = Query(1, ge=1),
                    page_size: int = Query(50, ge=1, le=200), sort: str = "id", order: Literal["asc", "desc"] = "asc",
                    db: Session = Depends(get_db)):
    stmt = base_select(f, q)
    if task_status:
        stmt = stmt.where(COLS["task_status"] == task_status)
    if triggered_status:
        stmt = stmt.where(COLS["triggered_status"] == triggered_status)
    return _page(db, stmt, page, page_size, sort, order)


@router.get("/activities/export")
def export_activities(f: Filters = Depends(), q: str | None = None, db: Session = Depends(get_db)):
    wb = Workbook()
    ws = wb.active
    ws.title = "Activities"
    cols = ["id", "application", "activity_name", "dept", "team_qc", "final_category", "task_status",
            "sharing_status", "triggered_status", "tools_automation", "workload", "last_updated"]
    ws.append(cols)
    for r in db.execute(base_select(f, q).order_by(COLS["id"])):
        s = serialize(dict(r._mapping))
        ws.append([s[c] for c in cols])
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": "attachment; filename=activities.xlsx"})


@router.get("/activities/{activity_id}")
def activity_detail(activity_id: int, db: Session = Depends(get_db)):
    row = db.execute(base_select().where(COLS["id"] == activity_id)).first()
    if not row:
        raise HTTPException(404, "Activity not found")
    act = db.get(Activity, activity_id)
    base = db.get(AssessmentBaseline, activity_id)
    hist = db.scalars(select(StatusHistory).where(StatusHistory.activity_id == activity_id)
                      .order_by(StatusHistory.id.desc()))
    issues = db.scalars(select(Issue).where(Issue.activity_id == activity_id).order_by(Issue.id.desc()))
    baseline = {c.name: getattr(base, c.name) for c in AssessmentBaseline.__table__.columns if c.name != "activity_id"}
    return {"activity": serialize(dict(row._mapping)), "concat_key": act.concat_key,
            "source": {"batch_id": act.batch_id, "row_number": act.source_row_number},
            "baseline": baseline,
            "history": [{"field": h.field, "old": h.old_value, "new": h.new_value, "actor": h.actor,
                         "at": h.changed_at} for h in hist],
            "issues": [{"id": i.id, "title": i.title, "status": i.status, "priority": i.priority} for i in issues]}


@router.get("/audit-logs")
def audit_logs(entity: str | None = None, entity_id: str | None = None, actor: str | None = None,
               page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    stmt = select(AuditLog)
    if entity:
        stmt = stmt.where(AuditLog.entity == entity)
    if entity_id:
        stmt = stmt.where(AuditLog.entity_id == entity_id)
    if actor:
        stmt = stmt.where(AuditLog.actor == actor)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(stmt.order_by(AuditLog.id.desc()).limit(page_size).offset((page - 1) * page_size))
    return {"total": total, "page": page, "page_size": page_size,
            "items": [{"id": a.id, "actor": a.actor, "action": a.action, "entity": a.entity,
                       "entity_id": a.entity_id, "before": a.before, "after": a.after, "at": a.at} for a in rows]}
