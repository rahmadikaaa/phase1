# ITSMOps Improvement Tracker — Agent Harness Foundation

Repository starter for the ITSMOps Improvement Tracker, using Kiro IDE as the primary agent environment.

## Start here

1. Open this folder in Kiro IDE.
2. Review `docs/SDD.md` and `.kiro/steering/`.
3. Select the `orchestrator` custom agent.
4. Run the first task in `docs/implementation/PHASE-0-HARNESS-BOOTSTRAP.md`.
5. Do not start application implementation until the harness smoke test passes and the TDD outline is reviewed.

## Harness components

- `.kiro/steering/`: project-wide instructions and source-of-truth rules.
- `.kiro/agents/`: specialist custom agent profiles.
- `.kiro/specs/itsmops-tracker/`: initial spec workspace.
- `AGENTS.md`: always-on repository guidance for compatible agents.
- `docs/`: design, decisions, evidence, and implementation records.

## Safety defaults

- No production deployment, destructive migration, external platform mutation, or automation execution.
- No write access to source assessment baseline through routine tracking operations.
- No fabricated evidence, KPI values, PIC names, dates, or workload actuals.
- Keep Kiro tool permissions supervised. Do not add broad auto-allow shell rules during Phase 0.

## Proposed application stack (from SDD)

React + TypeScript, Tailwind CSS, FastAPI, PostgreSQL, SQLAlchemy, Alembic, Chart.js, Docker.

Hosting and authentication remain open decisions. Do not silently decide them in implementation.
