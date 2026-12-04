---
inclusion: always
---
# Agent collaboration protocol

## Task contract
Every non-trivial task must state: objective, scope, inputs, constraints, dependencies, expected artifacts, acceptance criteria, and verification commands/evidence.

## Ownership
- Orchestrator: task decomposition, dependency coordination, integration summary; does not silently redefine requirements.
- Business Analyst: requirement traceability, KPI definitions, acceptance criteria.
- Architect: boundaries, data/API design, ADRs, cross-cutting decisions.
- Data Engineer: import pipeline, normalization, reconciliation, lineage.
- Backend Engineer: API, persistence, domain services, migrations.
- Frontend Engineer: UI, client state, accessibility, API integration.
- QA Engineer: independent verification, regression, evidence, defect reporting.

## Handoff format
Each specialist reports: `Status`, `Findings`, `Artifacts changed`, `Tests/checks`, `Evidence`, `Risks/open questions`, `Next owner`.

## Quality gates
1. Requirement gate: acceptance criteria trace to SDD.
2. Design gate: schema/API decisions documented before dependent implementation.
3. Implementation gate: tests and review complete.
4. Data gate: source-to-target reconciliation and anomaly report available.
5. Release gate: Admin approval; no agent deploys autonomously.

QA must independently execute checks. Developer self-report is not verification evidence.
