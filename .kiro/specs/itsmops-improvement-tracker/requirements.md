# Requirements — ITSMOps Improvement Tracker

## 1. Purpose

Build an internal operational monitoring application for the existing IT improvement and automation inventory. The application is used to monitor progress, adoption, blockers, follow-ups, workload impact, and periodic reports.

This is a tracking system. It must not repeat the completed assessment, change final assessment decisions through routine operations, execute automation jobs, or control external automation platforms.

## 2. Users and Operating Model

### 2.1 Admin
Admin is the sole operational data manager in the MVP. Admin can:
- Import and validate the source workbook.
- Maintain build, sharing/deployment, and adoption tracking independently.
- Record information received from PICs and teams.
- Manage issues, actions, PICs, and target dates.
- Review overdue follow-ups and data-quality warnings.
- Generate weekly/monthly snapshots and reports.

### 2.2 PIC / Team
PICs and teams provide updates through existing coordination channels. They do not require application accounts in the MVP. Admin records confirmed updates.

### 2.3 Management
Management consumes dashboard and periodic reports. Read-only access may be added later and is not required for MVP.

## 3. Functional Requirements

### REQ-01 — Source Import and Validation
The system shall allow Admin to upload the existing Excel inventory and stage it before activation.

The system shall validate:
- Required columns and data types.
- Row counts and missing values.
- Duplicate or ambiguous activity identifiers.
- Placeholder values and anomalies.
- Workload calculation inputs.

The system shall show validation and reconciliation results before Admin confirms an import. Admin shall be able to cancel a staged import. Confirmed imports shall retain source batch information.

### REQ-02 — Baseline Preservation
The system shall preserve original assessment data separately from operational tracking data.

Routine updates and imports shall not overwrite the original assessment baseline. Baseline corrections shall require a controlled and auditable operation.

### REQ-03 — Executive Dashboard
The system shall provide an executive dashboard with:
- Total Activities.
- Automation Done.
- Build Progress.
- Adoption (Fully Automated / Done).
- Fully Automated.
- Partial Automated.
- Not Yet Triggered.
- Estimated Workload Savings.

The dashboard shall provide:
- Adoption Distribution donut chart for the Done population.
- Not Yet Triggered reason breakdown beside the adoption chart.
- Build Progress by Team QC as a horizontal bar chart.
- Final Category distribution.
- Automation Tool distribution.
- Workload Before vs After comparison.
- Focus & Next Action derived from actual operational data.

The Not Yet Triggered breakdown shall be prominent and use the existing red status treatment. Reason counts shall be calculated from imported source data, not hardcoded.

The Department Build Progress chart shall be replaced by Team QC Build Progress. Both charts shall not be displayed together.

The existing `Automation Status (Activity)` and `Event Result (After Automation)` sections shall retain their existing design, labels, calculations, and behavior.

The dashboard shall retain its existing sidebar and filters:
- Division
- Department
- Application
- Team QC
- Activity Type
- Automation Tool
- Improvement Category
- Relevant status filters where supported

Dashboard components shall respond consistently to active filters.

### REQ-04 — Activity Tracker
The system shall provide a searchable, filterable, sortable, and paginated activity list.

Users shall be able to search by activity, application, SOP, or internal Activity ID.

Activity details shall group:
1. Activity identity and SOP.
2. Immutable assessment baseline.
3. Workload baseline and calculation status.
4. Automation/build tracking.
5. Sharing/deployment tracking.
6. Adoption status and reason.
7. Admin notes and follow-up.
8. Change history.

The system shall support Excel export of filtered results.

### REQ-05 — Automation Tracker
The system shall track build and sharing/deployment independently.

Tracked information includes:
- Activity ID and activity reference.
- Job AO2 / automation name.
- Automation tool.
- Category Action.
- Task Status.
- Sharing/deployment status.
- Dev/QC/QA availability where applicable.
- Repository/documentation reference.
- PIC and target date where recorded.
- Last update.

A Done task shall not automatically imply sharing completion or adoption.

### REQ-06 — Adoption Monitoring
Adoption tracking shall apply only to activities with `Task Status = Done`.

The system shall distinguish:
- Fully Automated.
- Partial Automated.
- Not Yet Triggered.

For Not Yet Triggered, the system shall retain:
- Original source reason (`Category Notes Status Triggered`).
- Normalized reporting reason group.
- Admin note.
- Follow-up action.
- PIC / owner.
- Target date.
- Follow-up status.
- Last review date.

Normalization shall not discard the original source reason. Partial Automated records may capture remaining manual process or blocker details.

### REQ-07 — Issue and Follow-up Management
Admin shall be able to create and update issues linked to activities.

Issue fields:
- Issue ID.
- Activity ID.
- Title and description.
- Priority: High / Medium / Low.
- Action.
- PIC.
- Target date.
- Status: Open / In Progress / Resolved.
- Resolution notes.
- Created and updated timestamps.

The dashboard shall show open issues and overdue follow-ups based on actual records.

### REQ-08 — Workload Analytics
The system shall show:
- Baseline workload.
- Estimated workload after automation.
- Estimated savings.
- Manual and automation workload where supported.
- Triggered workload only when validated.

Every workload value shall be labeled as one of:
- Source baseline.
- Calculated estimate.
- Admin-entered.
- Validated actual.

Estimates and actuals shall not be combined into an unlabeled total.

### REQ-09 — Weekly and Monthly Reporting
Weekly reports shall include:
- KPI summary and changes during the period.
- Build progress.
- Adoption distribution.
- Not Yet Triggered reason summary.
- New/updated issues.
- Overdue follow-ups.
- Admin notes.

Monthly reports shall include:
- KPI summary.
- Build progress by Team QC.
- Final Category and Automation Tool distribution.
- Adoption and reason breakdown.
- Workload estimate and validated actual shown separately.
- Issue/follow-up summary.
- Comparison with the previous saved snapshot.
- Management summary and next actions.

### REQ-10 — Snapshots
The system shall allow Admin to generate weekly and monthly monitoring snapshots.

A snapshot shall retain:
- Snapshot type and period.
- Generation timestamp.
- KPI values.
- Filter context.
- Source import batch.
- Generated-by user.
- Calculation version.

Saved snapshots shall remain immutable when current operational records change.

### REQ-11 — Audit Trail
The system shall record:
- Actor.
- Action.
- Entity and entity ID.
- Timestamp.
- Before and after values.
- Related import batch where applicable.

Audit records shall be searchable and readable. Credentials shall not be written into audit payloads.

### REQ-12 — Security and Operations
The system shall provide authenticated Admin access and authorization on protected API endpoints.

The deployed system shall use HTTPS. Secrets shall be stored outside source code. File uploads shall be validated. The system shall support backup/recovery and safe import rollback.

Lists shall be paginated. The dashboard response target is under 3 seconds under normal load and must be verified through testing.

## 4. Business Rules and KPI Requirements

### BR-01 — Authoritative Category
Use `New Improvement Category Fixed` as the authoritative final category. Older category columns shall not drive current dashboard classification.

### BR-02 — Candidate Population
Automation candidates = `Automate + To Be Automated` = 813.

Task Status Done = 667.

Takeout and Dismantled shall be excluded from the normal build-progress numerator and denominator.

The source-defined valid-candidate population of 738 with 90.4% completion is provisional until its exclusion rules are verified.

### BR-03 — Build Progress
`Build Progress = Task Status Done / (Automate + To Be Automated) × 100%`

Baseline: `667 / 813 = 82.0%`.

### BR-04 — Adoption Population
The adoption baseline applies only to the 667 Done records:
- Fully Automated: 434.
- Partial Automated: 23.
- Not Yet Triggered: 210.

`Adoption = Fully Automated / Done × 100%`

Baseline: `434 / 667 = 65.1%`.

Build, sharing/deployment, and adoption shall never be inferred from one another.

### BR-05 — Workload
`Workload = Durasi (Menit) × Event Per Month`

`Workload After (estimate) = 10% × Workload`

`Estimated Savings = Workload − Workload After`

The 90% reduction assumption applies to Task Status Done only. Estimated savings must be labeled as estimates.

Missing workload is unknown, not zero. Unvalidated `Workload AO Tertrigger` outliers shall be excluded from trusted actual totals. Source placeholders such as 777 and 0 shall be normalized only in source-defined fields; original values shall be preserved.

### BR-06 — Not Yet Triggered Reasons
Use `Category Notes Status Triggered` as the source reason field. Preserve raw reason text and derive normalized reporting groups without silently merging materially different reasons. The baseline reconciliation reference is 210 records in the Done population.

## 5. Baseline Acceptance Values

Initial source snapshot: 4 December 2026.

| Metric | Baseline |
|---|---:|
| Activities | 3,088 |
| Applications | 114 |
| Unique SOPs | 1,423 |
| Automation candidates | 813 |
| Task Status Done | 667 |
| Fully Automated (Done) | 434 |
| Partial Automated (Done) | 23 |
| Not Yet Triggered (Done) | 210 |
| Manual workload baseline | 207,636 minutes/month |

## 6. Acceptance Criteria

- [ ] Initial import reconciles 3,088 activity rows and source references.
- [ ] Final category uses `New Improvement Category Fixed`.
- [ ] Candidate and Done populations reconcile to 813 and 667.
- [ ] Adoption reconciles to 434 / 23 / 210 for Done only.
- [ ] Not Yet Triggered reason breakdown is data-driven and reconciles to 210.
- [ ] Team QC chart replaces the Department Build Progress chart.
- [ ] Automation Status and Event Result retain existing behavior and presentation.
- [ ] Build, sharing/deployment, and adoption are independently maintained.
- [ ] Admin can update tracking and manage issues/follow-ups.
- [ ] Baseline remains unchanged during routine tracking/imports.
- [ ] History and audit trail are available.
- [ ] Weekly/monthly snapshots are immutable.
- [ ] Estimates are distinguishable from validated actuals.
- [ ] Filtered views and Excel export work.
