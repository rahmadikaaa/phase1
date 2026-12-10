# ITSMOps Improvement Tracker

Internal operations tracker for monitoring the existing IT improvement and automation inventory. The system focuses on operational tracking after assessment: build progress, sharing/deployment, adoption, issues and follow-up, workload impact, and weekly/monthly reporting.

> **Current repository status:** working MVP application (backend and frontend) on top of the documentation and Kiro agent-harness foundation. No authentication yet, and hosting/SSO remain open decisions. Do not deploy without Admin approval.

## Product scope

- Centralize activity and automation monitoring.
- Track **Build**, **Sharing/Deployment**, and **Adoption** as separate states.
- Monitor adoption outcomes: Fully Automated, Partial Automated, and Not Yet Triggered.
- Manage issues, actions, PICs, target dates, and follow-up status.
- Report baseline workload, estimated savings, and validated actuals separately.
- Generate immutable weekly and monthly snapshots and reports.

This is a tracking system, not an assessment platform or automation execution tool. Existing assessment decisions and baseline data must remain unchanged during routine tracking.

## Baseline reference

Source snapshot: **4 December 2026** (`raw_eod.xlsx` and its Knowledge document). These are source figures, not live application metrics.

| Indicator | Source figure |
|---|---:|
| Activities | 3,088 |
| Applications | 114 |
| Unique SOPs | 1,423 |
| Baseline manual workload | 207,636 minutes/month |
| Automation candidates | 813 |
| Build status Done | 667 |
| Adoption among the 667 Done activities | 434 Fully, 23 Partial, 210 Not Yet Triggered |

Use `New Improvement Category Fixed` as the authoritative final classification. The 434/23/210 adoption split applies only to the 667 Done activities. Do not treat missing workload as zero or estimated savings as validated actual savings.

## Operating model

- **Admin** is the sole operational data manager in the MVP.
- PICs and teams provide updates through existing coordination; direct PIC login and multi-party approval are out of MVP scope.
- Weekly and monthly monitoring are supported.
- Assessment baseline is immutable during normal tracking. Operational tracking changes are recorded separately and audited.

## Documentation and project structure

| Path | Purpose |
|---|---|
| `docs/SDD.md` | SDD v1.0 baseline |
| `docs/SDD_v1.1.md` | Revised SDD draft; not approved and not a replacement for v1.0 |
| `docs/Knowledge - raw_eod ITSMops Improvement (1).md` | Source Knowledge notes |
| `docs/decisions/` | Architecture decision records |
| `docs/reviews/` | SDD reviews and preflight reports |
| `docs/implementation/` | Harness and local setup guidance |
| `.kiro/steering/` | Project-wide engineering and business rules |
| `.kiro/agents/` | Specialist agent profiles |
| `.kiro/specs/itsmops-tracker/` | Kiro requirements/spec workspace |
| `AGENTS.md` | Repository guidance for coding agents |
| `backend/` | FastAPI app, Alembic migrations, tests |
| `frontend/` | React + TypeScript UI (Vite) |
| `docker-compose.yml` | PostgreSQL + backend + frontend stack |

## Proposed technology stack

- Frontend: React, TypeScript, Tailwind CSS, Chart.js
- Backend: FastAPI, Python
- Data: PostgreSQL, SQLAlchemy, Alembic
- Packaging: Docker

Hosting and authentication/SSO remain open decisions. Do not silently select them during implementation.

## Running the application
Docker (PostgreSQL), UI at http://localhost:8080:
```
set POSTGRES_PASSWORD=<choose one>
docker compose up --build
```
Local (SQLite, no Docker):
```
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python -m uvicorn app.main:app --port 8000
cd frontend
npm install
npm run dev
```
UI at http://localhost:5173 (proxies `/api` to port 8000). Open **Settings & Data Import**, upload the raw_eod `.xlsx`, review the validation report, then confirm. Without the real workbook: `cd backend && python -m tests.make_workbook demo.xlsx`.

Tests:
```
cd backend && .venv\Scripts\python -m pytest -q
cd frontend && npm run build
```

## Implementation notes
- The API never writes `assessment_baselines` or `source_rows`. Tracking lives in `automation_records`, `adoption_records` and issues. Each change writes `audit_logs`, and status changes also write `status_histories`.
- The monthly report reads immutable `monitoring_snapshots`. Create one per month in Reports.
- Runtime assumptions: `docs/decisions/ADR-001-mvp-runtime-assumptions.md`. "Not Yet Triggered" label: `docs/decisions/ADR-002-not-yet-triggered-label.md`.

## Getting started with the Kiro harness

1. Open the repository in Kiro IDE.
2. Read `AGENTS.md`, `docs/SDD.md`, and the files in `.kiro/steering/`.
3. Review the current SDD draft and its open decisions before treating it as implementation-ready.
4. Use the `orchestrator` agent to coordinate specialist work.
5. Follow `docs/implementation/PHASE-0-HARNESS-BOOTSTRAP.md`.
6. Do not begin application implementation until the harness smoke test passes and the TDD outline is reviewed.

## Safety and implementation rules

- Do not overwrite or mutate the imported assessment baseline through routine tracking operations.
- Do not infer sharing/deployment or adoption from build completion.
- Do not fabricate KPI values, evidence, PIC names, dates, or workload actuals.
- Keep import validation and rollback safe; preserve source-row lineage and internal activity IDs.
- Do not run automation jobs or mutate external automation platforms.
- Do not deploy to production or run destructive migrations without explicit approval.
- Keep Kiro tool permissions supervised; avoid broad auto-allow shell rules.