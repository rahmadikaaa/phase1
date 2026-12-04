# ITSMOps Improvement Tracker: interactive prototype

Interactive HTML prototype for product review, based on `docs/SDD_v1.1.md` and `docs/reviews/ITSMOps_SDD_v1.1_Skill_Review.md`. It is not production code and does not start TDD.

## How to run

Open `index.html` in a current Chrome, Edge or Firefox. No build, server, install or internet connection is needed. Navigation uses URL hashes (`#/dashboard`, `#/activities/ACT-000010`), so there are no page reloads.

## Files

- `index.html`: shell, sidebar, dialog host.
- `assets/styles.css`: design tokens and components (cards, KPI cards, badges, tables, forms, dialogs, notices).
- `assets/app.js`: mock data store, KPI module, router, nine screens.

Chart.js is not used. Bars are CSS, so the prototype works offline.

## Screens

Dashboard, Activity Tracker, Activity Detail (8 tabs), Automation Tracker, Adoption Tracker, Issues & Follow-up, Workload Analytics (3 tabs), Reports (weekly/monthly), Import & Audit (import, history, audit log).

## Data

All data is generated in the browser and labelled illustrative. It is built to reproduce the SDD Source Figures (3,088 activities, 114 applications, 1,423 SOPs, 813 candidates, 667 Built, 434/23/210 adoption, 207,636 baseline minutes, 33,683 estimated minutes saved). The Dashboard has a reconciliation table against those figures. Names, PICs, IDs, job names, and the division-to-department mapping are invented. Changes last until the tab is reloaded or "Reset prototype data" is used.

Layering follows SDD 2.2: each activity has a frozen baseline object (writes throw) and separate mutable tracking, automation and follow-up objects. KPI formulas exist only in `computeKpis()`.

## Prototype controls

- **Advance clock +7 days**: the prototype clock starts at 2026-12-04 so overdue logic and report periods are deterministic.
- **Load comparison demo** (Reports): creates a snapshot, advances one week, applies 5 audited adoption updates, creates a second snapshot, so Period comparison shows data. Reset undoes it.
- **Demo first-import path** (Import): simulates an empty system so Confirm and Rollback states can be seen. No real data changes.

## Limitations

- No backend, persistence, authentication, real file parsing, or export other than a KPI CSV.
- Import file content is never read. A scenario selector decides the findings.
- Reports start with no snapshots. Snapshot rules (trigger, week close, timezone, corrections, backfill) are placeholders (D-16). Aggregate snapshots cannot list past "not yet triggered" activities (N-02).
- Row-level validation checks for unknown/N-A states are simplified.
- Not tested in Safari or on mobile widths (layout is desktop-first).

## Unresolved decisions shown in the UI

See the "Open decisions & assumptions" button in the sidebar. Key assumptions made only so screens can function, none of them decisions:

- Tracking starts as a copy of source values (D-07 option A); Sharing is one dimension (D-05).
- "Not Applicable" is the adoption value for non-Built activities (D-01); raw source value is kept in the baseline.
- Build, Sharing and Adoption edits are limited to automation candidates (Adoption: Built only). Done cannot be reopened (N-01). Resolved issues cannot be reopened.
- Adoption follow-up statuses (Open, In Progress, Done) and sharing values (Done, Not Done) are invented vocabulary pending D-17, U-04.
- Confirming a second import or rolling back a batch with tracking data is blocked (D-09).
- Triggered workload has no validation action (D-13); trusted total is shown as unavailable.
