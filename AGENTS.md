# Repository instructions — ITSMOps Improvement Tracker

## Source of truth
- `docs/SDD.md` is the approved project design baseline supplied for this workspace.
- `.kiro/steering/business-rules.md` contains critical business invariants distilled from the SDD.
- If a requirement is missing or contradictory, record the gap and ask Admin; do not invent a rule.

## Product boundary
This is a monitoring and tracking application. It is not an assessment platform and does not build, execute, or control automation jobs.

## Data integrity invariants
- Preserve imported assessment baseline separately from operational tracking data.
- Routine tracking must never overwrite the original assessment baseline.
- Use an internal stable `activity_id`; source CONCAT is not a unique key.
- Keep build completion, sharing/deployment, and adoption as independent dimensions.
- Missing workload is unknown, not zero.
- Treat 777 and 0 as null only in the specific source-defined fields; preserve raw source values.
- Exclude unvalidated `Workload AO Tertrigger` outliers from trusted totals.
- Do not treat estimated savings as validated actual savings.
- Preserve source row references and import lineage.

## Engineering workflow
1. Read the relevant SDD sections and steering files before changing code.
2. State assumptions and unresolved decisions before implementation.
3. Make the smallest coherent change.
4. Add/update tests and run them.
5. Report changed files, commands run, results, limitations, and evidence.
6. Never claim a test passed unless it was actually executed successfully.

## Change control
- Do not alter KPI definitions, category mappings, source baseline, or schema semantics without an ADR and Admin approval.
- Do not deploy, delete source data, run destructive migrations, or modify external automation platforms without explicit approval.
