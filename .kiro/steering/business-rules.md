---
inclusion: always
---
# Critical business rules and KPI invariants

## Baseline snapshot
The SDD source snapshot dated 4 December 2026 states: 3,088 activities; 114 applications; 1,423 unique SOPs; 207,636 minutes/month baseline manual workload; 813 candidates (Automate + To Be Automated); 667 Task Status Done; and among Done: 434 Fully Automated, 23 Partial Automated, 210 Not Yet Triggered.

The 434/23/210 adoption distribution applies only to the 667 Done records.

## Classification and build progress
- Use `New Improvement Category Fixed` as authoritative classification, not older Improvement Category or Improvement Category2.
- Candidates = Automate + To Be Automated = 813.
- Build progress = Done / (Automate + To Be Automated) × 100%; SDD reports 82.0%.
- Source-defined valid candidates = 738 and reported completion = 90.4%; excluded rows must be verified before implementing this alternate KPI.
- Takeout and Dismantled are excluded from normal build-progress numerator and denominator.

## Separate dimensions
Build completion, sharing/deployment, and adoption are separate states. Never infer one from another.
Sharing Status Done is reported for 667 records; do not infer adoption from sharing completion.

## Workload
- Workload = `Durasi (Menit)` × `Event Per Month`.
- Workload after = 10% × Workload.
- Estimated savings = Workload − Workload after, only for Task Status Done.
- Missing workload is not zero.
- Treat 777 and 0 as null only in source-defined fields; preserve original values.
- Exclude unvalidated `Workload AO Tertrigger` outliers from trusted totals.
- Distinguish source values, estimates, admin-entered values, and validated actuals.

## KPI documentation
Every KPI must document population, formula, exclusions, period, and whether it is estimated or actual. Do not change definitions without a recorded decision and Admin approval.
