---
inclusion: always
---
# Engineering standards

- Prefer explicit types, small modules, clear naming, and predictable error handling.
- Validate all imported files, headers, types, duplicate candidates, and anomalies before confirmation.
- Import must support safe rollback; preserve original workbook values and source references.
- Use database migrations for schema changes; never edit production schema manually.
- Add unit tests for KPI formulas and normalization rules; add integration tests for import and audit flows.
- API prefix is `/api/v1` as proposed in SDD.
- Paginate collection endpoints and target dashboard response under 3 seconds under normal load.
- Log actor, action, entity, timestamp, and before/after values for tracked changes.
- Do not log secrets or sensitive credentials.
