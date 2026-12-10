# Design — ITSMOps Improvement Tracker

## 1. System Overview

ITSMOps Improvement Tracker is an internal operational monitoring application. It centralizes the existing improvement inventory and supports Admin-managed tracking, issue follow-up, workload analysis, snapshots, and reporting.

It is not an assessment platform, automation builder, job executor, or controller for external automation platforms.

## 2. Proposed Technology

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript |
| UI | Tailwind CSS |
| Backend | Python FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Charts | Chart.js |
| Packaging | Docker |

Hosting, authentication/SSO, backup platform, and production environment remain open decisions.

## 3. Logical Architecture

```mermaid
flowchart LR
    A[Excel Source] --> B[Import and Validation]
    B --> C[(PostgreSQL)]
    C --> D[FastAPI]
    D --> E[React Dashboard and Modules]
    F[Admin] --> E
    E --> G[Weekly / Monthly Reports]
    G --> H[Immutable Snapshots]
```

## 4. Operating Workflow

```mermaid
flowchart TD
    A[Receive update from PIC / team] --> B[Admin reviews supporting information]
    B --> C[Update activity / automation / adoption]
    C --> D[Record issue or follow-up if needed]
    D --> E[Review due dates and outstanding actions]
    E --> F[Weekly monitoring snapshot]
    F --> G[Management review]
    G --> H[Monthly snapshot and report]
```

## 5. Dashboard Design

### 5.1 Header and KPI overview
- Title: ITSMOps Improvement Overview.
- Subtitle: Monitoring Progres Automation, Adoption, dan Pengurangan Workload.
- Latest snapshot date / monitoring period.
- KPI cards: Total Activities, Automation Done, Build Progress, Adoption, Fully Automated, Partial Automated, Not Yet Triggered, Estimated Workload Savings.

### 5.2 Main analysis layout
1. Adoption Distribution donut chart and Not Yet Triggered Breakdown side by side.
2. Build Progress by Team QC as a horizontal bar chart.
3. Final Category distribution.
4. Automation Tool distribution.
5. Workload Before vs After comparison.
6. Focus & Next Action based on actual data.

### 5.3 Not Yet Triggered breakdown
- Source reason: `Category Notes Status Triggered`.
- Retain raw source reason and derive reporting groups.
- Calculate counts from imported records; do not hardcode.
- Baseline reconciliation reference: 210 records in the Done population.
- Display “Alasan tidak tercatat / lainnya” only for source reasons that cannot be mapped to a named group.
- Keep the card prominent using the existing ITSMOps red status color.

### 5.4 Team QC build progress
- Replace the Department Build Progress chart.
- Use horizontal bars for label readability.
- Apply the same candidate population and exclusions as overall Build Progress.
- Respect dashboard filters.
- Group missing Team QC under “Tidak diketahui”.
- Do not display both Department and Team QC charts.

### 5.5 Preserve existing dashboard components
Do not change the existing `Automation Status (Activity)` and `Event Result (After Automation)` sections: preserve their design, labels, calculations, and behavior.

### 5.6 Filters
Retain Division, Department, Application, Team QC, Activity Type, Automation Tool, Improvement Category, and supported status filters. Dashboard components must respond consistently to the selected filters.

### 5.7 Visual direction
Retain the existing ITSMOps visual identity, typography, card styling, and color palette. Do not copy a separate reference dashboard's color theme. Keep Not Yet Triggered highlighted in red. Minimize unnecessary whitespace and maintain balanced cards.

## 6. Application Modules

### 6.1 Activity Tracker
Master activity list with search, filters, sorting, pagination, details, history, linked issues, and Excel export.

Activity detail sections:
1. Identity and SOP.
2. Immutable assessment baseline.
3. Workload baseline and calculation status.
4. Automation/build.
5. Sharing/deployment.
6. Adoption and reason.
7. Admin notes and follow-up.
8. History.

### 6.2 Automation Tracker
Tracks build and sharing/deployment separately. Fields include Activity ID, Job AO2 / automation name, tool, Category Action, Task Status, sharing/deployment status, Dev/QC/QA availability, repository/documentation, PIC, target date, and last update.

### 6.3 Adoption Monitoring
Applies to Done records only. Tracks Fully Automated, Partial Automated, and Not Yet Triggered. For Not Yet Triggered, store original reason, normalized group, Admin note, action, PIC, target date, follow-up status, and review date.

### 6.4 Issue & Follow-up
Issues are linked to activities and include title, description, priority, action, PIC, target date, status, resolution notes, and timestamps.

### 6.5 Workload Analytics
Shows baseline workload, estimated after-workload, estimated savings, and validated triggered workload where supported. Each value is labeled Source baseline, Calculated estimate, Admin-entered, or Validated actual.

### 6.6 Weekly and Monthly Reports
Weekly: KPI changes, build, adoption, reason breakdown, issue changes, overdue follow-ups, and Admin notes.

Monthly: KPI, Team QC progress, category/tool distribution, adoption, workload estimate vs actual, issue summary, previous-snapshot comparison, and management summary.

## 7. Logical Data Model

| Entity | Responsibility |
|---|---|
| `import_batches` | Import staging, confirmation, rollback metadata |
| `source_activity_rows` | Original imported row and source reference |
| `activities` | Stable activity master |
| `assessment_baselines` | Immutable assessment result and source baseline |
| `automation_records` | Build and sharing/deployment tracking |
| `adoption_tracking` | Adoption status, reason, and review information |
| `issues` | Operational issues |
| `follow_up_actions` | Actions, PIC, due date, and status |
| `status_histories` | Business status changes |
| `monitoring_snapshots` | Immutable weekly/monthly KPI snapshots |
| `users` | Admin identity and authorization |
| `audit_logs` | Audit events |

### Data integrity rules
- Separate source/baseline fields from operational tracking fields.
- Preserve original source values alongside normalized values.
- `CONCAT` is not unique. Generate an internal stable `activity_id` and preserve source row references.
- Cross-import matching rules must be defined before routine re-imports.
- Keep status history.
- Store snapshot values, filter context, source batch, generation time, and calculation version.
- Saved snapshots must not change when current operational records change.

## 8. API Overview

REST prefix: `/api/v1`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/summary` | KPI and dashboard summary |
| GET | `/activities` | Search/filter activities |
| GET | `/activities/{id}` | Activity detail |
| GET | `/automations` | Automation listing |
| PATCH | `/automations/{id}` | Update build/sharing tracking |
| GET | `/adoption` | Adoption listing and reason breakdown |
| PATCH | `/adoption/{id}` | Update adoption tracking |
| GET/POST | `/issues` | List/create issues |
| PATCH | `/issues/{id}` | Update issue |
| GET | `/reports/weekly` | Weekly report |
| GET | `/reports/monthly` | Monthly report |
| POST | `/snapshots` | Generate snapshot |
| POST | `/imports` | Stage/import workbook |
| GET | `/audit-logs` | Audit history |

Detailed request/response contracts, validation errors, pagination, and authorization belong in the implementation design.

## 9. Import Lifecycle

```mermaid
flowchart TD
    A[Upload workbook] --> B[Stage import]
    B --> C[Validate schema and data]
    C --> D[Show reconciliation and warnings]
    D --> E{Admin confirms?}
    E -- No --> F[Cancel staged import]
    E -- Yes --> G[Commit import batch]
    G --> H[Record audit metadata]
```

A confirmed import must retain its source batch. Routine imports must not overwrite the original assessment baseline. Baseline correction is a controlled, explicit, audited operation.

## 10. KPI Calculation Rules

### Build
`Build Progress = Task Status Done / (Automate + To Be Automated) × 100%`

Baseline: 667 / 813 = 82.0%. Takeout and Dismantled are excluded from the normal candidate population.

### Adoption
`Adoption = Fully Automated / Done × 100%`

Baseline: 434 / 667 = 65.1%. Adoption applies only to Done records.

### Workload
`Workload = Durasi (Menit) × Event Per Month`

`Workload After (estimate) = 10% × Workload`

`Estimated Savings = Workload − Workload After`

The 90% reduction assumption applies to Done records only. Missing workload is unknown, not zero. Unvalidated `Workload AO Tertrigger` outliers are excluded from trusted actual totals. Field-specific placeholders are normalized without changing raw values.

Every KPI must document population, formula, exclusions, period, filter context, and estimate/actual classification.

## 11. Security and Non-Functional Design

- Authenticated Admin access.
- Authorization on protected API endpoints.
- Secure password hashing or approved enterprise identity.
- HTTPS in deployed environments.
- Secrets stored outside source code.
- File type, size, and content validation.
- Safe import transaction and rollback.
- Backup and recovery procedure.
- Pagination for large lists.
- Modular frontend and backend.
- Audit log for operational changes.
- Dashboard response target under 3 seconds under normal load; verify by testing.

## 12. Open Design Decisions

- Hosting and deployment environment.
- Authentication / SSO.
- Weekly close day and timezone.
- Monthly cut-off.
- PIC directory and naming standard.
- Management read-only access.
- Re-import frequency and cross-import matching rules.
- Verified exclusions behind the provisional 738-candidate KPI.
- Evidence required to classify workload savings as validated actual.
- Ownership and approval process for baseline corrections.
