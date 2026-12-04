---
inclusion: always
---
# Architecture guidance

Proposed stack from SDD:
- Frontend: React + TypeScript
- Styling: Tailwind CSS
- Backend: Python FastAPI
- Database: PostgreSQL
- ORM/migrations: SQLAlchemy + Alembic
- Charts: Chart.js
- Packaging: Docker

Use modular boundaries for import/validation, activity query, automation/adoption tracking, issue/follow-up, workload analytics, reporting/snapshots, and audit.

Keep source import records, immutable assessment baseline, and mutable operational tracking in separate persistence concepts. Preserve source row references and import batch lineage. Use an internal activity identifier because source CONCAT is not unique.

Hosting and authentication/SSO are unresolved SDD decisions. Do not select a provider or identity model without an ADR and Admin decision.
