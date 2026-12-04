# ITSMOps Improvement Tracker — Initial Requirements Baseline

Source: `docs/SDD.md`, Version 1.0, dated 4 December 2026.

This spec workspace is seeded from the SDD. It is not permission to alter the business baseline. The detailed Kiro spec design and task breakdown should be completed after Phase 0 harness verification.

## Initial requirement groups
1. Import and validation
2. Dashboard and KPI summary
3. Activity tracker
4. Automation tracker
5. Adoption tracker
6. Issues and follow-up
7. Workload analytics
8. Weekly/monthly reports and immutable snapshots
9. Export and audit trail
10. Security, backup/recovery, performance, and deployment readiness

## Mandatory invariants
- Assessment baseline remains separate and immutable during normal tracking.
- Build, sharing/deployment, and adoption are independent dimensions.
- `New Improvement Category Fixed` is authoritative.
- Candidate denominator is 813 unless the 738-row alternate population is verified and approved.
- Adoption baseline 434/23/210 applies only to the 667 Done records.
- Missing workload is not zero; estimates are not validated actuals.
- Source CONCAT is not unique; use an internal activity identifier.

## Open decisions to carry forward
Hosting, authentication/SSO, weekly close/timezone, monthly cut-off, PIC directory, viewer access, re-import frequency, cross-import matching rules, 738-candidate exclusions, and evidence requirements for actual savings.
