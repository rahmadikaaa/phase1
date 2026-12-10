# ADR-002: Map source label "Not Yet Triggered Automated" to "Not Yet Triggered"
- Status: Accepted
- Date: 2026-12-04
- Decision owner: Admin
## Context
The source `Status Triggered` column contains `Not Yet Triggered Automated`. The SDD and UI use `Not Yet Triggered`. The normalizer only knew the SDD label, so these rows were stored with the raw value, matched no filter, and the dashboard reported Not Yet Triggered = 0 and the Done rows as unclassified (210).
## Options considered
1. Alias in the normalizer: keeps the raw source value in lineage, one-line change, import must be re-staged.
2. Change the UI/KPI to the source label: spreads a non-SDD label across the system.
## Decision
Option 1. Admin confirmed both labels have the same meaning. The raw value stays in the import record; the canonical value is `Not Yet Triggered`.
## Consequences
Existing imported data keeps the raw label until re-staged and committed through the normal staged import. KPI definitions are unchanged. After re-import, expected Done distribution is 434 / 23 / 210; this must be verified, not assumed.
## Evidence
`backend/tests/test_normalize.py`.
