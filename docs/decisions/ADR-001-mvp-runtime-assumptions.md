# ADR-001: MVP runtime assumptions (pending Admin approval)

Status: Proposed

- **Authentication/hosting:** unresolved SDD decisions. No auth provider chosen. The API actor is self-declared via the `X-Actor` header (default `admin`) and written to audit logs. Keep the app on a trusted network until an auth ADR exists.
- **Database:** PostgreSQL via Docker Compose and Alembic (`0001`). SQLite is for local runs and tests only (`DATABASE_URL` default).
- **Build progress numerator:** Done activities within Automate + To Be Automated, so the KPI cannot exceed 100%. `automation_done` counts every Done row.
- **Valid-candidate progress (738 / 90.4% in SDD):** implemented as Done / candidates whose Task Status is not Takeout, Confirmed Takeout by PIC or Decom - Still valid. The SDD figures (813-5-69-1) cannot be reproduced from the knowledge doc alone, so the UI labels this provisional. Verify against the real workbook.
- **Workload:** durasi x event per month. Falls back to source `Workload` only when either input is missing; otherwise unknown (null).
- **Workload AO Tertrigger:** stored as an untrusted source value. Only Admin-entered values flagged validated count as actual triggered workload.
- **Placeholder 777/0:** nulled only in flag, effort, tools, technology, tools automation, category action, new target, new target week. Raw values stay in `source_rows.raw`.
- **Import:** one confirmed batch at a time. Rollback is blocked once issues or status history exist for the batch.
- **Header names** follow `docs/Knowledge - raw_eod...md`. Verify against the real workbook; unmapped headers stay in raw only.
