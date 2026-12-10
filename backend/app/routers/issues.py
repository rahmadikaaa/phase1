from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..audit import actor, apply_patch, log
from ..db import get_db
from ..models import Activity, FollowUpAction, Issue

router = APIRouter(prefix="/issues", tags=["issues"])
Priority = Literal["High", "Medium", "Low"]
Status = Literal["Open", "In Progress", "Resolved"]


class IssueCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    activity_id: int
    title: str = Field(min_length=1, max_length=300)
    description: str | None = None
    priority: Priority = "Medium"
    followup_action: str | None = None
    assigned_pic: str | None = Field(None, max_length=100)
    target_date: date | None = None


class IssuePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str | None = Field(None, min_length=1, max_length=300)
    description: str | None = None
    priority: Priority | None = None
    followup_action: str | None = None
    assigned_pic: str | None = Field(None, max_length=100)
    target_date: date | None = None
    status: Status | None = None
    resolution_notes: str | None = None


class FollowUpCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: str = Field(min_length=1)
    pic: str | None = Field(None, max_length=100)
    due_date: date | None = None


class FollowUpPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: str | None = Field(None, min_length=1)
    pic: str | None = None
    due_date: date | None = None
    done: bool | None = None


def out(i: Issue) -> dict:
    d = {c.name: getattr(i, c.name) for c in Issue.__table__.columns}
    d["overdue"] = bool(i.target_date and i.status != "Resolved" and i.target_date < date.today())
    d["follow_ups"] = [{c.name: getattr(f, c.name) for c in FollowUpAction.__table__.columns} for f in i.follow_ups]
    return d


def _issue(db: Session, issue_id: int) -> Issue:
    i = db.get(Issue, issue_id)
    if not i:
        raise HTTPException(404, "Issue not found")
    return i


@router.get("")
def list_issues(status: Status | None = None, priority: Priority | None = None, activity_id: int | None = None,
                overdue: bool = False, page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
                db: Session = Depends(get_db)):
    stmt = select(Issue)
    if status:
        stmt = stmt.where(Issue.status == status)
    if priority:
        stmt = stmt.where(Issue.priority == priority)
    if activity_id:
        stmt = stmt.where(Issue.activity_id == activity_id)
    if overdue:
        stmt = stmt.where(Issue.status != "Resolved", Issue.target_date < date.today())
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(stmt.order_by(Issue.id.desc()).limit(page_size).offset((page - 1) * page_size))
    return {"items": [out(i) for i in rows], "total": total, "page": page, "page_size": page_size}


@router.post("", status_code=201)
def create_issue(body: IssueCreate, db: Session = Depends(get_db), who: str = Depends(actor)):
    if not db.get(Activity, body.activity_id):
        raise HTTPException(422, "activity_id does not exist")
    i = Issue(**body.model_dump(), created_by=who)
    db.add(i)
    db.flush()
    log(db, who, "create", "issue", i.id, None, {"activity_id": i.activity_id, "title": i.title})
    db.commit()
    return out(i)


@router.patch("/{issue_id}")
def patch_issue(issue_id: int, body: IssuePatch, db: Session = Depends(get_db), who: str = Depends(actor)):
    i = _issue(db, issue_id)
    changes = body.model_dump(exclude_unset=True)
    if "title" in changes and changes["title"] is None:
        raise HTTPException(422, "title cannot be null")
    if changes.get("status") == "Resolved" and not (changes.get("resolution_notes") or i.resolution_notes):
        raise HTTPException(422, "resolution_notes required to resolve an issue")
    apply_patch(db, who, "issue", i, {k: v for k, v in changes.items() if k != "status" or v is not None})
    db.commit()
    return out(i)


@router.post("/{issue_id}/follow-ups", status_code=201)
def add_follow_up(issue_id: int, body: FollowUpCreate, db: Session = Depends(get_db), who: str = Depends(actor)):
    i = _issue(db, issue_id)
    f = FollowUpAction(issue_id=i.id, **body.model_dump())
    db.add(f)
    db.flush()
    log(db, who, "create", "follow_up", f.id, None, {"issue_id": i.id, "action": f.action})
    db.commit()
    db.refresh(i)
    return out(i)


@router.patch("/{issue_id}/follow-ups/{follow_up_id}")
def patch_follow_up(issue_id: int, follow_up_id: int, body: FollowUpPatch, db: Session = Depends(get_db),
                    who: str = Depends(actor)):
    i = _issue(db, issue_id)
    f = db.get(FollowUpAction, follow_up_id)
    if not f or f.issue_id != i.id:
        raise HTTPException(404, "Follow-up not found")
    changes = {k: v for k, v in body.model_dump(exclude_unset=True).items() if not (k in ("action", "done") and v is None)}
    apply_patch(db, who, "follow_up", f, changes)
    db.commit()
    db.refresh(i)
    return out(i)
