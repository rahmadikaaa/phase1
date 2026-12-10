"""Automation and adoption tracking (mutable operational data; baseline is never touched)."""
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from ..audit import actor, apply_patch
from ..db import get_db
from ..models import AdoptionRecord, AutomationRecord
from ..queries import COLS, Filters, base_select
from .views import _page

router = APIRouter()

TaskStatus = Literal["Done", "Confirmed Takeout by PIC", "Takeout", "Decom - Still valid"]
Triggered = Literal["Fully Automated", "Partial Automated", "Not Yet Triggered"]


class AutomationPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    task_status: TaskStatus | None = None
    sharing_status: str | None = Field(None, max_length=100)
    tools_automation: str | None = Field(None, max_length=100)
    category_action: str | None = Field(None, max_length=100)
    job_name: str | None = Field(None, max_length=300)
    dev_pic: str | None = Field(None, max_length=100)
    target: str | None = Field(None, max_length=50)
    repo: str | None = Field(None, max_length=50)
    doc: str | None = Field(None, max_length=50)


class AdoptionPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    triggered_status: Triggered | None = None
    reason: str | None = None
    last_known_activity: date | None = None
    followup_action: str | None = None
    owner: str | None = Field(None, max_length=100)
    target_followup: date | None = None
    followup_status: Literal["Open", "In Progress", "Done"] | None = None
    actual_triggered_workload: float | None = Field(None, ge=0)
    actual_validated: bool | None = None


@router.get("/automations")
def list_automations(f: Filters = Depends(), q: str | None = None, task_status: str | None = None,
                     pipeline_only: bool = False, page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
                     sort: str = "id", order: Literal["asc", "desc"] = "asc", db: Session = Depends(get_db)):
    """Candidates (Automate/To Be Automated) or anything with a task status. pipeline_only = not yet Done."""
    stmt = base_select(f, q)
    if task_status:
        stmt = stmt.where(COLS["task_status"] == task_status)
    else:
        stmt = stmt.where((COLS["final_category"].in_(["Automate", "To Be Automated"])) | COLS["task_status"].is_not(None))
    if pipeline_only:
        stmt = stmt.where(COLS["task_status"].is_(None) | (COLS["task_status"] != "Done"))
    return _page(db, stmt, page, page_size, sort, order)


@router.patch("/automations/{activity_id}")
def patch_automation(activity_id: int, body: AutomationPatch, db: Session = Depends(get_db), who: str = Depends(actor)):
    rec = db.get(AutomationRecord, activity_id)
    if not rec:
        raise HTTPException(404, "Automation record not found")
    apply_patch(db, who, "automation", rec, body.model_dump(exclude_unset=True), activity_id)
    db.commit()
    return {c.name: getattr(rec, c.name) for c in AutomationRecord.__table__.columns}


@router.get("/adoption")
def list_adoption(f: Filters = Depends(), q: str | None = None, triggered_status: str | None = None,
                  done_only: bool = True, page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
                  sort: str = "id", order: Literal["asc", "desc"] = "asc", db: Session = Depends(get_db)):
    stmt = base_select(f, q)
    if done_only:
        stmt = stmt.where(COLS["task_status"] == "Done")
    if triggered_status:
        stmt = stmt.where(COLS["triggered_status"] == triggered_status)
    return _page(db, stmt, page, page_size, sort, order)


@router.patch("/adoption/{activity_id}")
def patch_adoption(activity_id: int, body: AdoptionPatch, db: Session = Depends(get_db), who: str = Depends(actor)):
    rec = db.get(AdoptionRecord, activity_id)
    if not rec:
        raise HTTPException(404, "Adoption record not found")
    changes = body.model_dump(exclude_unset=True)
    if changes.get("actual_validated") is None:
        changes.pop("actual_validated", None)
    if changes.get("actual_validated") or (rec.actual_validated and "actual_triggered_workload" in changes):
        if (changes.get("actual_triggered_workload", rec.actual_triggered_workload)) is None:
            raise HTTPException(422, "A validated actual requires actual_triggered_workload")
    apply_patch(db, who, "adoption", rec, changes, activity_id)
    db.commit()
    return {c.name: getattr(rec, c.name) for c in AdoptionRecord.__table__.columns}
