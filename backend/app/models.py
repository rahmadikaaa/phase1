from datetime import date, datetime, timezone

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def now() -> datetime:
    return datetime.now(timezone.utc)


class ImportBatch(Base):
    __tablename__ = "import_batches"
    id: Mapped[int] = mapped_column(primary_key=True)
    filename: Mapped[str] = mapped_column(String(300))
    status: Mapped[str] = mapped_column(String(20), default="staged")  # staged|confirmed|rolled_back
    total_rows: Mapped[int] = mapped_column(Integer, default=0)
    valid_rows: Mapped[int] = mapped_column(Integer, default=0)
    imported_rows: Mapped[int] = mapped_column(Integer, default=0)
    report: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class SourceRow(Base):
    """Original workbook row, never modified after staging (lineage)."""

    __tablename__ = "source_rows"
    id: Mapped[int] = mapped_column(primary_key=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("import_batches.id"), index=True)
    row_number: Mapped[int] = mapped_column(Integer)
    raw: Mapped[dict] = mapped_column(JSON)
    parsed: Mapped[dict] = mapped_column(JSON)
    errors: Mapped[list] = mapped_column(JSON, default=list)


class Activity(Base):
    __tablename__ = "activities"
    id: Mapped[int] = mapped_column(primary_key=True)  # stable activity_id
    batch_id: Mapped[int] = mapped_column(ForeignKey("import_batches.id"), index=True)
    source_row_id: Mapped[int] = mapped_column(ForeignKey("source_rows.id"))
    source_row_number: Mapped[int] = mapped_column(Integer)
    division: Mapped[str | None] = mapped_column(String(100), index=True)
    dept: Mapped[str | None] = mapped_column(String(100), index=True)
    application: Mapped[str] = mapped_column(String(200), index=True)
    app_priority: Mapped[str | None] = mapped_column(String(100))
    concat_key: Mapped[str | None] = mapped_column(String(500))  # NOT unique
    type_activity: Mapped[str | None] = mapped_column(String(100), index=True)
    activity_name: Mapped[str] = mapped_column(String(500))
    sop_name: Mapped[str | None] = mapped_column(String(500))
    link_confluence: Mapped[str | None] = mapped_column(Text)
    team_qc: Mapped[str | None] = mapped_column(String(100), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    baseline: Mapped["AssessmentBaseline"] = relationship(back_populates="activity", uselist=False)
    automation: Mapped["AutomationRecord"] = relationship(back_populates="activity", uselist=False)
    adoption: Mapped["AdoptionRecord"] = relationship(back_populates="activity", uselist=False)


class AssessmentBaseline(Base):
    """Immutable imported assessment values. No API writes here."""

    __tablename__ = "assessment_baselines"
    activity_id: Mapped[int] = mapped_column(ForeignKey("activities.id"), primary_key=True)
    final_category: Mapped[str | None] = mapped_column(String(50), index=True)
    durasi: Mapped[float | None] = mapped_column(Float)
    event_per_month: Mapped[float | None] = mapped_column(Float)
    workload_source: Mapped[float | None] = mapped_column(Float)
    workload: Mapped[float | None] = mapped_column(Float)  # durasi x event; null = unknown
    ao_manual_old: Mapped[str | None] = mapped_column(String(50))
    ao_manual_new: Mapped[str | None] = mapped_column(String(50))
    task_status: Mapped[str | None] = mapped_column(String(100))
    sharing_status: Mapped[str | None] = mapped_column(String(100))
    triggered_status: Mapped[str | None] = mapped_column(String(100))
    triggered_reason: Mapped[str | None] = mapped_column(Text)
    tools_automation: Mapped[str | None] = mapped_column(String(100))
    category_action: Mapped[str | None] = mapped_column(String(100))
    job_ao2: Mapped[str | None] = mapped_column(String(300))
    new_target: Mapped[str | None] = mapped_column(String(50))
    dev: Mapped[str | None] = mapped_column(String(100))
    qc: Mapped[str | None] = mapped_column(String(100))
    repo: Mapped[str | None] = mapped_column(String(50))
    doc: Mapped[str | None] = mapped_column(String(50))
    workload_ao_triggered_source: Mapped[float | None] = mapped_column(Float)  # untrusted
    extra: Mapped[dict] = mapped_column(JSON, default=dict)  # flag, effort, priority, notes, ...

    activity: Mapped[Activity] = relationship(back_populates="baseline")


class AutomationRecord(Base):
    __tablename__ = "automation_records"
    activity_id: Mapped[int] = mapped_column(ForeignKey("activities.id"), primary_key=True)
    task_status: Mapped[str | None] = mapped_column(String(100), index=True)
    sharing_status: Mapped[str | None] = mapped_column(String(100))
    tools_automation: Mapped[str | None] = mapped_column(String(100), index=True)
    category_action: Mapped[str | None] = mapped_column(String(100))
    job_name: Mapped[str | None] = mapped_column(String(300))
    dev_pic: Mapped[str | None] = mapped_column(String(100))
    target: Mapped[str | None] = mapped_column(String(50))
    repo: Mapped[str | None] = mapped_column(String(50))
    doc: Mapped[str | None] = mapped_column(String(50))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    activity: Mapped[Activity] = relationship(back_populates="automation")


class AdoptionRecord(Base):
    __tablename__ = "adoption_records"
    activity_id: Mapped[int] = mapped_column(ForeignKey("activities.id"), primary_key=True)
    triggered_status: Mapped[str | None] = mapped_column(String(100), index=True)
    reason: Mapped[str | None] = mapped_column(Text)
    last_known_activity: Mapped[date | None] = mapped_column(Date)
    followup_action: Mapped[str | None] = mapped_column(Text)
    owner: Mapped[str | None] = mapped_column(String(100))
    target_followup: Mapped[date | None] = mapped_column(Date)
    followup_status: Mapped[str | None] = mapped_column(String(30))
    actual_triggered_workload: Mapped[float | None] = mapped_column(Float)  # admin-validated actual
    actual_validated: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    activity: Mapped[Activity] = relationship(back_populates="adoption")


class Issue(Base):
    __tablename__ = "issues"
    id: Mapped[int] = mapped_column(primary_key=True)
    activity_id: Mapped[int] = mapped_column(ForeignKey("activities.id"), index=True)
    title: Mapped[str] = mapped_column(String(300))
    description: Mapped[str | None] = mapped_column(Text)
    priority: Mapped[str] = mapped_column(String(10), default="Medium")
    followup_action: Mapped[str | None] = mapped_column(Text)
    assigned_pic: Mapped[str | None] = mapped_column(String(100))
    target_date: Mapped[date | None] = mapped_column(Date)
    status: Mapped[str] = mapped_column(String(20), default="Open", index=True)
    resolution_notes: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    follow_ups: Mapped[list["FollowUpAction"]] = relationship(back_populates="issue", order_by="FollowUpAction.id")


class FollowUpAction(Base):
    __tablename__ = "follow_up_actions"
    id: Mapped[int] = mapped_column(primary_key=True)
    issue_id: Mapped[int] = mapped_column(ForeignKey("issues.id"), index=True)
    action: Mapped[str] = mapped_column(Text)
    pic: Mapped[str | None] = mapped_column(String(100))
    due_date: Mapped[date | None] = mapped_column(Date)
    done: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    issue: Mapped[Issue] = relationship(back_populates="follow_ups")


class StatusHistory(Base):
    __tablename__ = "status_histories"
    id: Mapped[int] = mapped_column(primary_key=True)
    activity_id: Mapped[int] = mapped_column(ForeignKey("activities.id"), index=True)
    field: Mapped[str] = mapped_column(String(50))
    old_value: Mapped[str | None] = mapped_column(String(200))
    new_value: Mapped[str | None] = mapped_column(String(200))
    actor: Mapped[str] = mapped_column(String(100))
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)


class MonitoringSnapshot(Base):
    """Immutable: created once, never updated or deleted by the API."""

    __tablename__ = "monitoring_snapshots"
    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(10), index=True)  # weekly|monthly
    label: Mapped[str | None] = mapped_column(String(100))
    data: Mapped[dict] = mapped_column(JSON)
    created_by: Mapped[str] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    actor: Mapped[str] = mapped_column(String(100))
    action: Mapped[str] = mapped_column(String(50))
    entity: Mapped[str] = mapped_column(String(50), index=True)
    entity_id: Mapped[str | None] = mapped_column(String(50), index=True)
    before: Mapped[dict | None] = mapped_column(JSON)
    after: Mapped[dict | None] = mapped_column(JSON)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)
