# Phase 0 — Harness Bootstrap and Smoke Test

## Goal
Verify that Kiro loads project steering and all specialist custom agents, and that the team can perform a controlled planning/review handoff before application code is written.

## Setup
1. Open the repository root in Kiro IDE.
2. Confirm the `.kiro/steering/` files appear in Steering.
3. Confirm all `.kiro/agents/*.md` profiles appear in the agent selector.
4. Select `orchestrator` and ask it to inspect the repository and produce a Phase 1 plan.
5. Ask `business-analyst` to produce a requirement/KPI traceability matrix from `docs/SDD.md`.
6. Ask `architect` to list physical schema and API design decisions still needed for the TDD.
7. Ask `qa-engineer` to review the outputs against the SDD and report gaps.
8. Return to `orchestrator` to integrate the results and produce a go/no-go recommendation.

## Smoke-test acceptance criteria
- [ ] Project steering is loaded and referenced correctly.
- [ ] All specialist agents are selectable.
- [ ] Agents preserve the SDD scope and do not propose re-assessment or automation execution.
- [ ] KPI populations and formulas are represented accurately.
- [ ] Build, sharing/deployment, and adoption remain separate.
- [ ] Open decisions are listed, not silently resolved.
- [ ] QA provides independent findings and explicit evidence/limitations.
- [ ] No application code, database, deployment, or external system was changed during the smoke test.

## Phase 0 output
Save the integrated report to `docs/evidence/phase-0-harness-smoke-test.md`. Do not proceed to application implementation until Admin reviews the report and approves the next phase.
