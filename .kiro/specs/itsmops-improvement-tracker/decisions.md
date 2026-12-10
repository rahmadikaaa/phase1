# Decisions — ITSMOps Improvement Tracker

This file records confirmed product and design decisions. Open items remain explicitly unresolved until an owner confirms them.

## 1. Confirmed Decisions

| ID | Decision | Rationale / Constraint |
|---|---|---|
| DEC-001 | The application is an operational tracker, not an assessment platform. | Existing assessment results are completed and must be preserved. |
| DEC-002 | Admin is the sole operational data manager in the MVP. | PICs/teams provide updates through existing coordination channels. |
| DEC-003 | Monitoring supports weekly and monthly cycles. | Both cycles are required for operational follow-up and management reporting. |
| DEC-004 | Build, sharing/deployment, and adoption are separate statuses. | One status must never be inferred from another. |
| DEC-005 | `New Improvement Category Fixed` is the authoritative final category. | Older category columns are not authoritative. |
| DEC-006 | Adoption applies only to Task Status Done records. | Baseline is 434 Fully, 23 Partial, and 210 Not Yet Triggered out of 667 Done. |
| DEC-007 | Not Yet Triggered reason breakdown is a key dashboard element. | It makes adoption blockers visible instead of showing only an aggregate count. |
| DEC-008 | Not Yet Triggered reasons use `Category Notes Status Triggered` as source. | Preserve original reason text while deriving reporting groups. |
| DEC-009 | Team QC replaces Department for the build-progress dashboard chart. | Show one Team QC chart, not both department and Team QC charts. |
| DEC-010 | Existing Automation Status (Activity) and Event Result (After Automation) sections remain unchanged. | Explicit dashboard preservation requirement. |
| DEC-011 | Existing ITSMOps visual identity is retained. | Do not copy the reference dashboard's color theme. |
| DEC-012 | Workload savings are estimates unless validated evidence exists. | Avoid overstating automation impact. |
| DEC-013 | Baseline and operational tracking data are stored separately. | Routine updates must not overwrite original assessment data. |
| DEC-014 | `CONCAT` is not a unique activity key. | Generate an internal `activity_id` and preserve source row references. |
| DEC-015 | Saved monitoring snapshots are immutable. | Historical reports must not change when current records are updated. |
| DEC-016 | Direct PIC login and multi-party approval are excluded from MVP. | Admin records updates from existing coordination. |
| DEC-017 | Automatic Confluence synchronization and automation execution are out of scope. | The system monitors; it does not operate automation platforms. |

## 2. Confirmed Baseline Values

Initial source snapshot: 4 December 2026.

| Metric | Value |
|---|---:|
| Activities | 3,088 |
| Applications | 114 |
| Unique SOPs | 1,423 |
| Automation candidates | 813 |
| Task Status Done | 667 |
| Fully Automated (Done) | 434 |
| Partial Automated (Done) | 23 |
| Not Yet Triggered (Done) | 210 |
| Baseline manual workload | 207,636 minutes/month |
| Build Progress | 82.0% |
| Adoption | 65.1% |

## 3. KPI Decisions

- Build Progress = Done / (Automate + To Be Automated).
- Takeout and Dismantled are excluded from normal build-progress numerator and denominator.
- The source-defined 738 valid-candidate / 90.4% completion KPI remains provisional pending verification of exclusions.
- Adoption = Fully Automated / Done and applies only to the Done population.
- Workload = Duration (minutes) × Events per Month.
- Workload After estimate = 10% × Workload.
- Estimated Savings = Workload − Workload After.
- The 90% reduction assumption applies to Done records only.
- Missing workload is unknown, not zero.
- Unvalidated `Workload AO Tertrigger` outliers are excluded from trusted actual totals.
- Placeholder normalization is field-specific; raw source values are retained.

## 4. Open Decisions

| ID | Decision Needed | Status |
|---|---|---|
| OPEN-001 | Hosting and deployment environment | Open |
| OPEN-002 | Authentication method / SSO | Open |
| OPEN-003 | Weekly close day and timezone | Open |
| OPEN-004 | Monthly cut-off | Open |
| OPEN-005 | PIC directory and naming standard | Open |
| OPEN-006 | Management read-only access | Open |
| OPEN-007 | Re-import frequency | Open |
| OPEN-008 | Cross-import activity matching rules | Open |
| OPEN-009 | Exclusions behind the 738 valid-candidate KPI | Open |
| OPEN-010 | Evidence required to validate actual workload savings | Open |
| OPEN-011 | Ownership and approval for baseline corrections | Open |

## 5. Risks and Agreed Controls

| Risk | Control |
|---|---|
| Baseline overwritten | Immutable baseline and controlled correction |
| Duplicate activity matching | Internal ID and documented matching rules |
| Placeholder values treated as real | Field-specific normalization; preserve raw values |
| Estimated savings overstated | Explicit estimate label and validation status |
| Triggered workload outliers | Exclude unvalidated outliers from trusted totals |
| Snapshot changes after creation | Immutable values and calculation version |
| Admin bottleneck | Bulk update, filters, export, concise workflows |
| Misleading adoption KPI | Restrict adoption population to Task Status Done |
