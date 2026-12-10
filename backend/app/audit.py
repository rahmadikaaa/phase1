from datetime import date, datetime

from fastapi import Header
from sqlalchemy.orm import Session

from .models import AuditLog, StatusHistory

TRACKED_STATUS = {"task_status", "sharing_status", "triggered_status"}


def actor(x_actor: str | None = Header(None)) -> str:
    # Authentication is an open SDD decision (no ADR yet): actor is self-declared for MVP.
    return (x_actor or "admin").strip()[:100] or "admin"


def _j(v):
    return v.isoformat() if isinstance(v, (date, datetime)) else v


def log(db: Session, who: str, action: str, entity: str, entity_id, before=None, after=None) -> None:
    db.add(AuditLog(actor=who, action=action, entity=entity, entity_id=str(entity_id) if entity_id is not None else None,
                    before=before, after=after))


def apply_patch(db: Session, who: str, entity: str, obj, changes: dict, activity_id: int | None = None) -> dict:
    """Set changed fields on obj, write audit + status history. Returns {field: (old, new)} of real changes."""
    diff = {}
    for k, v in changes.items():
        old = getattr(obj, k)
        if old != v:
            diff[k] = (old, v)
            setattr(obj, k, v)
    if diff:
        if hasattr(obj, "updated_at"):
            from .models import now
            obj.updated_at = now()
        log(db, who, "update", entity, activity_id if activity_id is not None else getattr(obj, "id", None),
            {k: _j(o) for k, (o, _) in diff.items()}, {k: _j(n) for k, (_, n) in diff.items()})
        for k, (o, n) in diff.items():
            if k in TRACKED_STATUS and activity_id is not None:
                db.add(StatusHistory(activity_id=activity_id, field=k, old_value=o, new_value=n, actor=who))
    return diff
