# Implementation Tasks — ITSMOps Improvement Tracker

Tasks are grouped by delivery phase. Complete prerequisites before dependent work. Do not expand scope into assessment or automation execution.

## Phase 1 — Foundation and Data Control

- [ ] 1.1 Inspect the existing repository structure and current implementation.
- [ ] 1.2 Map the current workbook columns to the logical data model.
- [ ] 1.3 Define PostgreSQL schema and SQLAlchemy models.
- [ ] 1.4 Add Alembic migrations.
- [ ] 1.5 Implement internal stable `activity_id` generation.
- [ ] 1.6 Preserve original source rows and source row references.
- [ ] 1.7 Separate immutable assessment baseline from operational tracking fields.
- [ ] 1.8 Implement import staging and validation.
- [ ] 1.9 Implement import confirmation, cancellation, and safe rollback.
- [ ] 1.10 Reconcile the initial import against baseline values and record unresolved data-quality issues.

**Exit criteria**
- Initial import can be staged, validated, confirmed, and safely rolled back.
- Baseline data is separate from operational data.
- Activity identity does not depend on CONCAT uniqueness.

## Phase 2 — Core Activity Monitoring

- [ ] 2.1 Implement Activity Tracker listing.
- [ ] 2.2 Add search, filters, sorting, and pagination.
- [ ] 2.3 Implement activity detail sections.
- [ ] 2.4 Display immutable assessment baseline.
- [ ] 2.5 Add activity status history.
- [ ] 2.6 Implement filtered Excel export.

**Exit criteria**
- Admin can find an activity, inspect its baseline and tracking data, and export filtered results.

## Phase 3 — Automation and Adoption

- [ ] 3.1 Implement Automation Tracker.
- [ ] 3.2 Store build and sharing/deployment independently.
- [ ] 3.3 Implement adoption status for Done records only.
- [ ] 3.4 Preserve raw `Category Notes Status Triggered` values.
- [ ] 3.5 Define normalized Not Yet Triggered reason groups without losing raw reasons.
- [ ] 3.6 Add Admin notes, action, PIC, target date, follow-up status, and review date.
- [ ] 3.7 Implement Partial Automated blocker/remaining-manual-process notes.

**Exit criteria**
- Build, sharing/deployment, and adoption can be updated independently.
- Adoption population and reason counts reconcile to the Done population.

## Phase 4 — Issues and Follow-up

- [ ] 4.1 Implement issue create/list/update.
- [ ] 4.2 Link issues to activities.
- [ ] 4.3 Add priority, action, PIC, target date, and status.
- [ ] 4.4 Add resolution notes and timestamps.
- [ ] 4.5 Calculate overdue follow-ups.
- [ ] 4.6 Display open issues and overdue follow-ups on the dashboard.

**Exit criteria**
- Admin can maintain issue ownership and follow-up status.

## Phase 5 — Executive Dashboard

- [ ] 5.1 Implement dashboard KPI summary using approved KPI definitions.
- [ ] 5.2 Retain dashboard filters and ensure consistent filter behavior.
- [ ] 5.3 Retain Adoption Distribution donut chart for Done only.
- [ ] 5.4 Add Not Yet Triggered Breakdown beside the donut chart.
- [ ] 5.5 Ensure reason counts are derived from source data, not hardcoded.
- [ ] 5.6 Replace Department Build Progress with horizontal Build Progress by Team QC.
- [ ] 5.7 Ensure only one build-progress chart is displayed.
- [ ] 5.8 Retain Final Category distribution.
- [ ] 5.9 Retain Automation Tool distribution.
- [ ] 5.10 Implement Workload Before vs After with estimate/actual labels.
- [ ] 5.11 Implement Focus & Next Action from actual operational data.
- [ ] 5.12 Preserve Automation Status (Activity) unchanged.
- [ ] 5.13 Preserve Event Result (After Automation) unchanged.
- [ ] 5.14 Retain current ITSMOps styling and red Not Yet Triggered treatment.
- [ ] 5.15 Remove unused layout space and check responsive behavior.

**Exit criteria**
- Dashboard matches the agreed composition and preserves existing protected sections and KPI rules.

## Phase 6 — Workload, Snapshots, and Reports

- [ ] 6.1 Implement workload calculations with missing-value and outlier handling.
- [ ] 6.2 Label source baseline, calculated estimate, Admin-entered, and validated actual.
- [ ] 6.3 Implement snapshot generation with period and filter context.
- [ ] 6.4 Store calculation version and source batch in each snapshot.
- [ ] 6.5 Enforce snapshot immutability.
- [ ] 6.6 Implement weekly report.
- [ ] 6.7 Implement monthly report.
- [ ] 6.8 Implement period-over-period comparison using saved snapshots.

**Exit criteria**
- Weekly/monthly reports can be generated and historical snapshots remain unchanged.

## Phase 7 — Security, Testing, and Rollout

- [ ] 7.1 Implement Admin authentication and API authorization.
- [ ] 7.2 Protect secrets and configure HTTPS for deployment.
- [ ] 7.3 Add upload validation and safe transaction handling.
- [ ] 7.4 Implement audit logging for imports and operational updates.
- [ ] 7.5 Define backup and recovery procedure.
- [ ] 7.6 Test KPI formulas and population boundaries.
- [ ] 7.7 Test baseline immutability.
- [ ] 7.8 Test import rollback and duplicate handling.
- [ ] 7.9 Test filters, pagination, export, and dashboard responsiveness.
- [ ] 7.10 Verify dashboard response target under 3 seconds under normal load.
- [ ] 7.11 Conduct Admin UAT and resolve findings.
- [ ] 7.12 Prepare deployment and operating instructions.

**Exit criteria**
- MVP meets the acceptance criteria in `requirements.md`.

## Cross-cutting Constraints

- Do not repeat the assessment.
- Do not change final assessment decisions through routine tracking.
- Do not implement automation job execution or platform control.
- Do not overwrite the original baseline.
- Do not infer build, sharing/deployment, and adoption from one another.
- Do not present estimated workload savings as validated actual.
- Do not hardcode Not Yet Triggered reason counts.
