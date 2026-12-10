from datetime import date, datetime

from fastapi import Query
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from .models import AdoptionRecord, Activity, AssessmentBaseline, AutomationRecord

A, B, AU, AD = Activity, AssessmentBaseline, AutomationRecord, AdoptionRecord

COLS = {
    "id": A.id, "division": A.division, "dept": A.dept, "application": A.application,
    "team_qc": A.team_qc, "type_activity": A.type_activity, "activity_name": A.activity_name,
    "sop_name": A.sop_name, "link_confluence": A.link_confluence, "source_row_number": A.source_row_number,
    "final_category": B.final_category, "workload": B.workload, "durasi": B.durasi,
    "event_per_month": B.event_per_month, "ao_manual_old": B.ao_manual_old,
    "workload_ao_triggered_source": B.workload_ao_triggered_source,
    "task_status": AU.task_status, "sharing_status": AU.sharing_status,
    "tools_automation": AU.tools_automation, "category_action": AU.category_action,
    "job_name": AU.job_name, "dev_pic": AU.dev_pic, "target": AU.target, "repo": AU.repo, "doc": AU.doc,
    "automation_updated_at": AU.updated_at,
    "triggered_status": AD.triggered_status, "reason": AD.reason,
    "last_known_activity": AD.last_known_activity, "followup_action": AD.followup_action,
    "owner": AD.owner, "target_followup": AD.target_followup, "followup_status": AD.followup_status,
    "actual_triggered_workload": AD.actual_triggered_workload, "actual_validated": AD.actual_validated,
    "adoption_updated_at": AD.updated_at,
}


class Filters:
    def __init__(self, division: str | None = Query(None), department: str | None = Query(None),
                 application: str | None = Query(None), team_qc: str | None = Query(None),
                 activity_type: str | None = Query(None), tool: str | None = Query(None),
                 category: str | None = Query(None)):
        self.division, self.department, self.application = division, department, application
        self.team_qc, self.activity_type, self.tool, self.category = team_qc, activity_type, tool, category


def base_select(f: Filters | None = None, q: str | None = None) -> Select:
    stmt = (select(*[c.label(n) for n, c in COLS.items()])
            .select_from(A).join(B, B.activity_id == A.id).join(AU, AU.activity_id == A.id)
            .join(AD, AD.activity_id == A.id))
    if f:
        for col, val in [(A.division, f.division), (A.dept, f.department), (A.application, f.application),
                         (A.team_qc, f.team_qc), (A.type_activity, f.activity_type),
                         (AU.tools_automation, f.tool), (B.final_category, f.category)]:
            if val:
                stmt = stmt.where(col == val)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(A.activity_name).like(like), func.lower(A.application).like(like),
                              func.lower(func.coalesce(A.sop_name, "")).like(like),
                              func.lower(func.coalesce(AU.job_name, "")).like(like)))
    return stmt


def fetch_rows(db: Session, f: Filters | None = None) -> list[dict]:
    return [dict(r._mapping) for r in db.execute(base_select(f))]


def serialize(row: dict) -> dict:
    out = {}
    for k, v in row.items():
        out[k] = v.isoformat() if isinstance(v, (date, datetime)) else v
    out["last_updated"] = max([v for v in (row.get("automation_updated_at"), row.get("adoption_updated_at")) if v],
                              default=None)
    if out["last_updated"]:
        out["last_updated"] = out["last_updated"].isoformat()
    return out
