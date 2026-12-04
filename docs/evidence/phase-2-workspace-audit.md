# Phase 2: Existing Workspace Audit

Date: 2026-12-04. Mode: read-only. The only file created is this report. No existing file was modified. Nothing is implemented; changes wait for Admin approval.

Evidence labels: **[Verified]** read from files or docs in this audit. **[Not verified]** could not be tested from the agent session (needs a manual check in Kiro IDE).

## 1. Workspace inventory

The workspace is not a git repository and has no `.gitignore`. There is no application code.

| Area | Files | Notes |
|---|---|---|
| `AGENTS.md` | 1 | Source of truth, data invariants, workflow, change control |
| `README.md` | 1 | Harness description, safety defaults, stack |
| `.kiro/steering/` | 5 (`product`, `architecture`, `business-rules`, `engineering-standards`, `agent-workflow`) | All `inclusion: always` |
| `.kiro/agents/` | 7 (`orchestrator`, `business-analyst`, `architect`, `data-engineer`, `backend-engineer`, `frontend-engineer`, `qa-engineer`) | Markdown with frontmatter |
| `.kiro/specs/itsmops-tracker/` | `requirements.md` only | Seed. No `design.md` or `tasks.md` |
| `.kiro/skills/` | 6 skills | Installed in the previous phase, identical to upstream at the locked commits |
| `skills-lock.json` | 1 | Created by the installer |
| `docs/` | `SDD.md`, `decisions/ADR-000-template.md`, `implementation/{LOCAL-SETUP,PHASE-0-HARNESS-BOOTSTRAP}.md`, `evidence/skill-installation-report.md`, `evidence/logs/` | |
| Empty dirs | `backend/`, `frontend/`, `tests/` | |
| Not present | `docs/evidence/phase-0-harness-smoke-test.md`, `GLOSSARY.md`, `docs/adr/`, `.kiro/settings/`, `.gitignore` | |

No global (`~/.kiro/skills`, `~/.kiro/steering`, `~/.kiro/agents`) content exists. `~/.agents/skills` holds 25 AWS-related skills and `find-skills`. None share a name with the six installed skills, so there are no name collisions.

Files read as UTF-8 are clean. The odd characters seen in PowerShell output are a console encoding artifact, not file corruption (checked on `AGENTS.md`).

Phase naming collision: this "Phase 2" is a harness phase. The SDD roadmap (section 11) also has a "Phase 2" (Dashboard & Activity Tracker). Use distinct labels (for example "Harness Phase 2" vs "SDD Phase 2").

## 2. Skill discovery results

| Skill | Files present | Frontmatter valid | Invocation mode | Result |
|---|---|---|---|---|
| grill-with-docs | SKILL.md, agents/openai.yaml | yes | `disable-model-invocation: true` | Present. Not verified in IDE |
| grilling | SKILL.md, agents/openai.yaml | yes | automatic or slash | Present. Not verified in IDE |
| domain-modeling | SKILL.md, ADR-FORMAT.md, GLOSSARY-FORMAT.md, agents/openai.yaml | yes | automatic or slash | Present. Not verified in IDE |
| ponytail | SKILL.md | yes | automatic or slash | Present. Not verified in IDE |
| caveman | SKILL.md, README.md | yes | automatic or slash | Present. Not verified in IDE |
| show-me | SKILL.md, agents/openai.yaml | yes | `disable-model-invocation: true` | Present. Not verified in IDE |

**IDE recognition and invocation: [Not verified].** The agent session cannot open the IDE panel or type slash commands. Kiro docs state workspace `.kiro/skills/*/SKILL.md` is supported in the IDE. No Kiro log in this window shows skill loading for this workspace. Manual check (Admin):

1. Open the "Agent Steering & Skills" panel. Expect six skills.
2. Type `/` in chat. Expect `grill-with-docs`, `grilling`, `domain-modeling`, `ponytail`, `caveman`, `show-me`.
3. Run `/show-me` on a trivial topic and `/grilling` on a throwaway question. Confirm they load.
4. Repeat steps 1 and 3 while each custom agent is selected. Docs do not say whether a custom agent sees workspace skills without a `skill://` resource. This is the open question that matters most.

Dependency and configuration findings:

- `grill-with-docs` says "Call the Skill tool twice, for grilling and domain-modeling". Kiro documents no tool named "Skill". Chaining may not work. Fallback: invoke `/grilling` and `/domain-modeling` directly. Both are installed, so no missing skill.
- `disable-model-invocation` is not mentioned in Kiro's skills documentation. It may be ignored, in which case `grill-with-docs` and `show-me` could be activated automatically. Confirm by observation.
- `caveman` refers to `ultracave`, `megacave`, `caveman-compress` and a hook that are not installed. `/caveman ultra` and `/caveman wenyan` point to skills that do not exist. This is a limitation, not a blocker (the task scope forbids installing more).
- `show-me` tells the agent to open HTML with `Bash(open ...)`, a macOS command. On this Windows machine the equivalent is `start`. It also writes `show-me-*.html` files with no specified location.
- `agents/openai.yaml` files are for another tool. Harmless to Kiro.

## 3. Existing agent analysis

Format check **[Verified]**: Kiro docs say a `.kiro/agents/*.md` file with frontmatter is valid, and the filename becomes the agent name. The seven agents match that format. The `resources` field uses `file://` URIs, which is the documented form. `skill://<name>` is the documented form for skills.

### Primary orchestrator

`orchestrator` is the right primary agent. It is the only one with all steering globbed in and the only one whose role is decomposition and integration.

Defect **[Verified from docs]**: the orchestrator's `tools` are `read, write, shell`. Sub-agent delegation requires `subagent` in the tools list (docs: "Main agent can't spawn sub-agents: add `subagent` to the orchestrator agent's tools array"). In CLI V3 the list may be restricted with `subagent/<name>` entries. Today the orchestrator can only write handoff prompts for the user to run, which its own instructions allow as a fallback. Its instructions also give it `write` and `shell`, which exceeds a coordinator's needs.

### Responsibility overlap

| Pair | Overlap | Assessment |
|---|---|---|
| business-analyst / architect | Both own requirement-adjacent ADRs and "open decisions" | Minor. Rule: BA owns questions to Admin, architect owns ADRs |
| data-engineer / backend-engineer | Import service, migrations, validation | Real. Data engineer designs and implements profiling/import logic. Backend owns migrations and API. The boundary for the import service is not defined |
| backend / frontend | None | Clean |
| qa-engineer / others | QA is read+shell only | See next point |
| orchestrator / all | Orchestrator can write and run shell | Risk of orchestrator doing specialist work |

Gaps:

- `qa-engineer` has no `write` tool, but `agent-workflow.md` and `PHASE-0-HARNESS-BOOTSTRAP.md` expect QA evidence saved under `docs/evidence/`. QA cannot write its own evidence. This also weakens independence, because someone else would have to write QA results.
- No agent owns the project glossary or ADR upkeep that `domain-modeling` would do. The architect is the closest fit.
- `frontend-engineer` and `qa-engineer` do not load `architecture.md` (frontend) or `product.md` (QA). Acceptable, but the frontend agent lacks the architecture rules on API prefix and boundaries (the API prefix sits in `engineering-standards.md`, which it does load).
- Steering files are `inclusion: always`, so they already load for every agent. The `file://` entries for steering and `AGENTS.md` in each agent's `resources` add the same text a second time. Only `docs/SDD.md` (large, 19 KB) is a real extra resource. Duplicate loading costs context and is a drift risk if the lists diverge.

### Skill access by agent

No agent references any skill. Whether registration is needed is unverified (see section 2, step 4). Proposed mapping, if explicit registration is needed:

| Agent | Skills | Reason |
|---|---|---|
| orchestrator | `grilling`, `show-me`, `ponytail` | Interview to settle plans, visual explanations, scope control |
| business-analyst | `grilling`, `domain-modeling`, `grill-with-docs` | Requirement and term clarification, glossary |
| architect | `domain-modeling`, `grilling`, `show-me` | ADRs, design interviews, diagrams |
| data-engineer | `ponytail` | Keep import code small. Tests still required (see conflicts) |
| backend-engineer | `ponytail` | Same |
| frontend-engineer | `ponytail`, `show-me` | Same, plus UI sketches |
| qa-engineer | none | Independence. QA should not be shaped by a "do less" skill |
| any | `caveman` | User-level chat preference. Do not bind to agents |

Skill resource syntax would be `skill://<name>` or `skill://.kiro/skills/<name>/SKILL.md` in `resources`. The docs page for the config reference could not be fetched, so the exact accepted form should be confirmed before use.

### Conflicts between agent instructions and the skills

| Skill | Agent / rule | Conflict |
|---|---|---|
| ponytail | `agent-workflow.md` handoff format (7 fields) | Ponytail asks for a reply ending in one or two lines. Handoffs need all seven fields |
| ponytail | `engineering-standards.md` test rules | Ponytail asks for "one small test"; standards require unit tests for every KPI formula and normalization rule and integration tests for import and audit |
| ponytail (ultra) | Requirements baseline | "Question the request" can push back on SDD scope the Admin has approved |
| ponytail | "active for the whole session" | Applies to any coding task automatically, so it may shape design work and schema work where completeness matters |
| caveman | Handoff format, final report format, Admin questions | Terse style fights structured reports. Caveman exempts persisted docs and questions, which limits the damage |
| caveman | Evidence files | Must stay plain. Caveman already says anything persisted outside chat is plain |
| grilling | "Do not resolve open decisions silently" (AGENTS.md, orchestrator) | Grilling puts a recommended answer on every question, worded so "yes" accepts. A casual yes could settle an open SDD decision. Acceptable only if the answer is recorded as Admin-confirmed |
| grilling | No sub-agent tool on any agent | "Dispatch a sub-agent to find facts" cannot happen until `subagent` is enabled |
| domain-modeling | `docs/decisions/ADR-000-template.md`, `AGENTS.md` change control | Different ADR location (`docs/adr/0001-slug.md` vs `docs/decisions/ADR-NNN`), different format (free paragraph vs Status/Date/Owner/Options/Decision/Consequences/Evidence), and it says to delete superseded ADRs while the template has a `Superseded` status |
| domain-modeling | Change control | It writes `GLOSSARY.md` "right there" with no approval. AGENTS.md requires an ADR and Admin approval for KPI definition changes. A glossary entry that restates a KPI could change it silently |
| domain-modeling | `GLOSSARY.md` "no implementation details" | KPI formulas and populations belong in `business-rules.md`/SDD, not the glossary. The glossary must hold terms only |
| grill-with-docs | Both of the above | Combines them, so inherits both conflicts |
| show-me | Windows | `open` command, unspecified output location |

No direct contradiction was found between the skills and the business invariants themselves. The conflicts are about process, formats and file locations.

## 4. Project rules compared with the SDD v1.0

I compared `AGENTS.md`, the five steering files, `README.md` and `requirements.md` with `docs/SDD.md`.

### 4a. Facts in the rules that the SDD does not contain

`AGENTS.md` names the SDD as the source of truth and `business-rules.md` says it is "distilled from the SDD". These items are not in the SDD text (searched):

| Item in steering | SDD status |
|---|---|
| 738 valid candidates and 90.4% completion | SDD section 5.2 mentions a valid-candidate indicator and a "knowledge source" exclusion rule, with no numbers |
| "Sharing Status Done is reported for 667 records" | SDD lists Sharing Status only as a field. No count |
| `Workload AO Tertrigger` outliers excluded from trusted totals | SDD says only "actual triggered workload if data is valid" |
| Column names `Durasi (Menit)`, `Event Per Month` | SDD uses "Durasi" and "Event Per Month" without `(Menit)` |
| `Takeout` category | SDD names Takeout/Dismantled in 5.2 and 5.4, but the category table has only New/Old Dismantled |
| "Admin approval for release gate", "Admin" as the approver | SDD section 13 says deployment location and infrastructure need confirmation |

Probably the figures come from the `raw_eod` knowledge source the SDD cites. They are consistent with SDD numbers (667 / 738 = 90.4%). The issue is traceability. The rules say the SDD is authoritative, yet agents cannot trace these items to it. Admin should confirm the source, or record them as supplementary facts.

Arithmetic cross-check **[Verified]**: category counts in SDD 5.1 sum to 3,088 (1,078 + 767 + 672 + 231 + 196 + 141 + 3). Automate + To Be Automated = 672 + 141 = 813. 667 / 813 = 82.0%. 434 / 667 = 65.1%. 434 + 23 + 210 = 667.

### 4b. Missing business rules (in SDD, absent from the harness)

1. Adoption formula: Adoption = Fully Automated / Done = 65.1% (SDD 5.3). The steering gives the 434/23/210 distribution but not the formula or 65.1%.
2. Partial Automated and Not Yet Triggered are displayed separately (SDD 5.3).
3. Category counts (SDD 5.1) as a reconciliation reference, including "Empty / 0" = 3 rows. The 3,088 total is stated, but the category breakdown is not.
4. Old category columns must not drive the dashboard. Present in `business-rules.md`. Fine.
5. Preserve existing `raw_eod` reasons for Not Yet Triggered (SDD 3.4). Absent.
6. Not Yet Triggered tracking fields: reason, last known activity, follow-up action, PIC, target, status. Absent.
7. Monthly reports must use historical snapshots, not the latest database state (SDD 3.7). Absent. Snapshot contents (SDD 8.1, 8.2) also absent.
8. Status history for every change (SDD 4.1, `status_histories`). Engineering standards cover an audit log, not a separate status history.
9. Issue model: priority High/Medium/Low, status Open/In Progress/Resolved, overdue follow-up detection (SDD 3.5, 8.1). Absent.
10. Every mutating endpoint records who and when (SDD 6). Partly covered by the audit-log line.
11. Security requirements (SDD 9): authentication, password hashing, RBAC for expansion, endpoint protection, import file validation, database backup. Only "do not log secrets" exists. `architecture.md` says authentication/SSO is unresolved; SDD fixes that authentication is required and leaves only the provider and hosting open. README says "Hosting and authentication remain open decisions", which overstates it.
12. Dashboard numbers in SDD 7.2 are source baseline, not live data (SDD 7.2). Partly covered ("baseline snapshot" heading).
13. SDD 8.3 comparison table is illustrative and not historical data (SDD 8.3). Agents must not use the November numbers. README forbids fabricated KPI values in general, but this specific table is a trap.
14. Dashboard filters (division, department, application, Team QC, activity type, tool, category), Excel export, search/sort/pagination (SDD 3.1, 3.2). Only in the broad product list. These belong in the requirements, not the steering.
15. Performance: "target, must be tested, not measured". Engineering standards state the 3-second target without the "untested" caveat.

### 4c. Conflicting or ambiguous instructions

- Authentication: SDD requires authentication; steering and README call it open. Clarify that only provider/SSO and hosting are open.
- `agent-workflow.md` says "Release gate: Admin approval; no agent deploys". `AGENTS.md` repeats it. Consistent.
- `PHASE-0-HARNESS-BOOTSTRAP.md` says do not proceed to application work until the Phase 0 smoke test passes. The smoke-test report does not exist. The harness is therefore still in Phase 0. This audit and the skill install ran before that gate. This is not a contradiction, but the sequence needs a decision (see section 7).
- `README.md` says the first task is Phase 0; skill installation is not in the README, `requirements.md`, or Phase 0 doc.
- `LOCAL-SETUP.md` recommends `git init` and warns about the workbook, but there is no `.gitignore` and no repository. Skills and `skills-lock.json` are uncommitted.
- Orchestrator `resources` use a glob (`.kiro/steering/**/*.md`) while others list files. Redundant with `inclusion: always`.

### 4d. Duplicated rules

`AGENTS.md` data-integrity invariants repeat `business-rules.md` nearly line for line (baseline separation, activity_id, three independent dimensions, missing workload, 777/0, outlier exclusion, estimate vs actual). `architecture.md` repeats the baseline and activity-ID rules a third time, and four agent files restate them again. `product.md` and `requirements.md` both restate scope and open decisions.

Consequence: one rule change needs up to five edits. Recommend a single owner file per rule. This is a recommendation only. The rules are consistent today, and the task says to preserve all valid instructions.

### 4e. Missing quality gates

Existing gates: requirement, design, implementation, data, release (`agent-workflow.md`).

Missing:

1. Reconciliation gate with concrete expected numbers (3,088 rows; category counts; 813; 667; 434/23/210).
2. Security gate (authentication, password hashing, endpoint protection, file validation).
3. Performance gate: measured result for the 3-second target.
4. Backup/recovery verification gate (SDD 9, section 10).
5. SDD section 12 acceptance checklist as the definition of done. Nine criteria. Not linked to any gate.
6. Migration gate: reviewed migration plus a tested rollback.
7. Accessibility gate for the UI (frontend agent role says nothing about it; `engineering-standards.md` has none).
8. Skill-output gate: how skill-generated glossary or ADR files are reviewed and approved by Admin.
9. Source-control gate: no repository, no `.gitignore`, and a risk the source workbook is committed.

### 4f. Missing verification requirements

- No required evidence format or location. Phase 0 names one report path, but nothing generalizes it (for example `docs/evidence/<phase>-<topic>.md`, with command, exit code, output excerpt, date).
- QA cannot write evidence (section 3).
- No rule on how QA obtains the source workbook, and where it may be stored.
- No requirement to check that custom agents and skills load after a configuration change, other than the Phase 0 manual checklist.
- No rule for recording tool or version facts (Kiro IDE version, skill commits).

## 5. Recommended changes

Priority is High / Medium / Low. Each change preserves existing content and adds to it.

| # | Change | Priority |
|---|---|---|
| 1 | Run the Phase 0 smoke test manually and add the skills check from section 2. Save `docs/evidence/phase-0-harness-smoke-test.md` | High |
| 2 | Confirm in the IDE whether custom agents see workspace skills. If not, add `skill://` resources per section 3 | High |
| 3 | Add `subagent` (restricted with `subagent/<name>` if CLI V3) to the orchestrator's tools. Consider removing its `shell` | High |
| 4 | Give `qa-engineer` write access limited to `docs/evidence/` (a path-scoped permission rule) so it can record its own evidence | High |
| 5 | Admin confirms the origin of the 738/90.4%, 667 sharing, `Workload AO Tertrigger` and `Takeout` items, and the doc says so | High |
| 6 | Add a skills policy to `AGENTS.md`/steering (see below) | High |
| 7 | Resolve the ADR conflict: pick `docs/decisions/ADR-NNN` (existing) and tell `domain-modeling` through the policy. Do not edit the skill | High |
| 8 | Add the missing business rules from 4b, mainly 1, 5 to 8, 11, 13 and 15, to `business-rules.md` or `engineering-standards.md` | Medium |
| 9 | Fix the authentication wording in `README.md` and `architecture.md` | Medium |
| 10 | Add missing gates from 4e and an evidence standard from 4f to `agent-workflow.md` | Medium |
| 11 | Remove steering/AGENTS duplication in agent `resources`; keep `docs/SDD.md` and agent-specific files | Medium |
| 12 | `git init` plus `.gitignore` (workbook, `.env`, logs) before the workbook enters the workspace | Medium |
| 13 | Clarify data-engineer vs backend-engineer ownership of the import service | Medium |
| 14 | Rename harness phases to avoid the SDD "Phase 2" collision | Low |
| 15 | Tell Admin that the `show-me` HTML output location and the Windows `open` problem need a convention (for example `docs/evidence/visuals/`, not committed) | Low |

Proposed skills policy (content for steering, not yet written):

- Skills are optional helpers. Project rules in `AGENTS.md` and steering always take precedence over a skill's instructions.
- `ponytail` limits solution size, not test coverage, handoff format, validation, or SDD scope. Standards in `engineering-standards.md` still apply. Ponytail ultra may not remove an approved SDD requirement.
- `caveman` applies to chat only. Handoffs, evidence files, ADRs, glossary, and anything persisted stay in plain, complete prose.
- `grilling` answers are proposals. An open SDD decision is settled only by an explicit Admin answer recorded in an ADR.
- `domain-modeling` writes to `GLOSSARY.md` (terms only, no formulas) and records ADRs in `docs/decisions/` using the existing template. It may not change KPI definitions. Any change needs an ADR and Admin approval.
- `show-me` output stays out of source-controlled paths unless Admin asks.
- QA does not use `ponytail` or `caveman`.

## 6. Files requiring modification (after approval)

| File | Change | Rec. # |
|---|---|---|
| `AGENTS.md` | Skills policy; link to source-of-truth ownership; evidence rule | 6, 7, 10 |
| `.kiro/steering/business-rules.md` | Missing rules from 4b; provenance note for items in 4a | 5, 8 |
| `.kiro/steering/engineering-standards.md` | Security, performance-tested caveat, backup, migration/rollback, accessibility | 8, 10 |
| `.kiro/steering/agent-workflow.md` | Added quality gates, evidence standard, ownership of import service | 10, 13 |
| `.kiro/steering/architecture.md` | Authentication wording | 9 |
| `README.md` | Authentication wording, skills section, phase naming | 9, 14 |
| `.kiro/agents/orchestrator.md` | `subagent` tool, skill resources, trimmed resources | 3, 2, 11 |
| `.kiro/agents/qa-engineer.md` | Scoped write to `docs/evidence/` | 4 |
| `.kiro/agents/business-analyst.md`, `architect.md`, `data-engineer.md`, `backend-engineer.md`, `frontend-engineer.md` | Skill resources if needed; trimmed duplicates | 2, 11, 13 |
| `docs/decisions/ADR-000-template.md` | No change expected | none |
| `.kiro/specs/itsmops-tracker/requirements.md` | Pointers to added rules, only when the detailed spec is built | 8 |
| New: `.gitignore`, `GLOSSARY.md` (lazily by `domain-modeling`), `docs/evidence/phase-0-harness-smoke-test.md` | Create | 1, 12 |
| `docs/SDD.md`, `.kiro/skills/**`, `skills-lock.json` | Do not modify | none |

## 7. Proposed implementation sequence

1. **Admin decisions** (no files): answers to recommendation 5 (provenance), 7 (ADR location) and 9 (authentication wording), plus whether to run Phase 0 before or after configuration changes.
2. **Manual IDE verification** of skills and agents, including the custom-agent skill-visibility test. Output: `docs/evidence/phase-0-harness-smoke-test.md` (and results appended to this audit).
3. **Source control**: `git init`, `.gitignore`, initial commit. This makes every later change reviewable.
4. **Rules**: edit `business-rules.md`, `engineering-standards.md`, `architecture.md`, `agent-workflow.md`, `AGENTS.md`, `README.md`. Additions only. Review as a diff.
5. **Agents**: orchestrator (`subagent`, resources), QA (scoped write), skill resources if step 2 requires them, duplicate trimming.
6. **Re-verify**: repeat the Phase 0 smoke test and skills check. QA agent records independent evidence.
7. **Admin approval** of the harness, then start SDD Phase 1 planning (detailed technical design).

Each step ends with a human review. No step starts before the previous one is approved.

## 8. Limitations of this audit

- IDE skill recognition, slash commands, agent selection and skill visibility inside custom agents were not tested. They need a person at the IDE.
- Kiro's config reference page (`skill://` syntax details) could not be fetched. Syntax in section 3 comes from the custom-agents overview (`skill://backend-patterns`) and the skills page.
- The CLI (`kiro-cli`) is not installed, so CLI behavior is from documentation only.
- Provenance of the 738/90.4%, sharing count and outlier rules could not be checked without the `raw_eod` workbook.
