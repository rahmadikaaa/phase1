from datetime import date, datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import kpi
from ..audit import actor, log
from ..db import get_db
from ..models import Activity, Issue, MonitoringSnapshot, StatusHistory
from ..queries import fetch_rows
from .issues import out as issue_out

router = APIRouter(prefix="/reports", tags=["reports"])


class SnapshotCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: Literal["weekly", "monthly"]
    label: str | None = Field(None, max_length=100)


def _snap_out(s: MonitoringSnapshot, with_data=True) -> dict:
    d = {"id": s.id, "kind": s.kind, "label": s.label, "created_by": s.created_by, "created_at": s.created_at}
    if with_data:
        d["data"] = s.data
    return d


@router.post("/snapshots", status_code=201)
def create_snapshot(body: SnapshotCreate, db: Session = Depends(get_db), who: str = Depends(actor)):
    rows = fetch_rows(db)
    if not rows:
        raise HTTPException(409, "No imported data to snapshot")
    data = {"summary": kpi.summarize(rows), "by_dept": kpi.group_progress(rows, "dept"),
            "open_issues": len(db.scalars(select(Issue.id).where(Issue.status != "Resolved")).all())}
    s = MonitoringSnapshot(kind=body.kind, label=body.label, data=data, created_by=who)
    db.add(s)
    db.flush()
    log(db, who, "create", "snapshot", s.id, None, {"kind": s.kind})
    db.commit()
    return _snap_out(s)


@router.get("/snapshots")
def list_snapshots(kind: Literal["weekly", "monthly"] | None = None, db: Session = Depends(get_db)):
    stmt = select(MonitoringSnapshot).order_by(MonitoringSnapshot.id.desc())
    if kind:
        stmt = stmt.where(MonitoringSnapshot.kind == kind)
    return [_snap_out(s, with_data=False) for s in db.scalars(stmt)]


def _delta(cur: dict, prev: dict | None) -> dict | None:
    if not prev:
        return None
    pairs = {
        "automation_done": (cur["automation_done"], prev["automation_done"]),
        "build_progress": (cur["build_progress"], prev["build_progress"]),
        "fully_automated": (cur["adoption"]["fully_automated"], prev["adoption"]["fully_automated"]),
        "not_yet_triggered": (cur["adoption"]["not_yet_triggered"], prev["adoption"]["not_yet_triggered"]),
        "estimated_savings": (cur["workload"]["estimated_savings"], prev["workload"]["estimated_savings"]),
    }
    return {k: (None if a is None or b is None else round(a - b, 1)) for k, (a, b) in pairs.items()}


@router.get("/monthly")
def monthly(snapshot_id: int | None = None, db: Session = Depends(get_db)):
    snaps = list(db.scalars(select(MonitoringSnapshot).where(MonitoringSnapshot.kind == "monthly")
                            .order_by(MonitoringSnapshot.id.desc())))
    if snapshot_id:
        idx = next((n for n, s in enumerate(snaps) if s.id == snapshot_id), None)
        if idx is None:
            raise HTTPException(404, "Monthly snapshot not found")
    elif snaps:
        idx = 0
    else:
        return {"snapshot": None, "message": "No monthly snapshot yet. Create one to generate a monthly report."}
    cur = snaps[idx]
    prev = snaps[idx + 1] if idx + 1 < len(snaps) else None
    open_issues = db.scalars(select(Issue).where(Issue.status != "Resolved").order_by(Issue.priority, Issue.id))
    return {"snapshot": _snap_out(cur), "previous": _snap_out(prev) if prev else None,
            "comparison": _delta(cur.data["summary"], prev.data["summary"] if prev else None),
            "open_issues": [issue_out(i) for i in open_issues],
            "source": "snapshot", "estimate_note": cur.data["summary"]["workload"]["label"]}


@router.get("/weekly")
def weekly(days: int = 7, db: Session = Depends(get_db)):
    days = max(1, min(days, 90))
    since = datetime.now(timezone.utc) - timedelta(days=days)
    hist = db.execute(select(StatusHistory, Activity.application, Activity.activity_name)
                      .join(Activity, Activity.id == StatusHistory.activity_id)
                      .where(StatusHistory.changed_at >= since).order_by(StatusHistory.id.desc())).all()
    changes = [{"activity_id": h.activity_id, "application": a, "activity_name": n, "field": h.field,
                "old": h.old_value, "new": h.new_value, "actor": h.actor, "at": h.changed_at} for h, a, n in hist]
    rows = fetch_rows(db)
    nyt = [{"activity_id": r["id"], "application": r["application"], "activity_name": r["activity_name"],
            "reason": r["reason"], "owner": r["owner"], "followup_status": r["followup_status"]}
           for r in rows if r["task_status"] == "Done" and r["triggered_status"] == "Not Yet Triggered"]
    issues = list(db.scalars(select(Issue).where(Issue.status != "Resolved").order_by(Issue.id.desc())))
    overdue = [issue_out(i) for i in issues if i.target_date and i.target_date < date.today()]
    return {"period_days": days, "since": since, "summary": kpi.summarize(rows) if rows else None,
            "status_changes": changes,
            "newly_done": [c for c in changes if c["field"] == "task_status" and c["new"] == "Done"],
            "not_yet_triggered_count": len(nyt), "not_yet_triggered": nyt[:200],
            "open_issues": [issue_out(i) for i in issues], "overdue_issues": overdue}
