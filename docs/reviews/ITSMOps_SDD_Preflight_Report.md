# ITSMOps SDD Audit: Phase 1 Preflight Report

Date: 2026-12-04. Mode: read-only. This report is the only file created. No skill was used to perform a review; skill instructions were read only.

**Readiness: NOT READY** for a full SDD review. One source document is missing. A reduced review of the SDD alone can start once Admin accepts that limit (see section 6).

## 1. Source document discovery

| Requested document | Found? | Notes |
|---|---|---|
| `ITSMOps_Improvement_Tracker_SDD_v1.0.md` | **No, not under that name** | Searched the workspace, Documents, Downloads, Desktop and the home folder. The closest file is `docs/SDD.md` |
| `Knowledge - raw_eod ITSMops Improvement.md` | **No** | No file with `raw_eod` or `Knowledge` in its name exists anywhere searched. No `raw_eod` workbook either |

`docs/SDD.md`: 19,110 bytes, SHA-256 `7DC5ED53E404410146CCD92962678A422FEE1A9A2F2C8DD2CC6645B122E589C2`. Its header reads "Software Design Document (SDD), ITSMOps Improvement Tracker, Version 1.0, 4 December 2026, Status: Proposed System Design". It is very likely the requested SDD under a different name. Admin must confirm this. I treat it as the SDD candidate only.

Why the missing knowledge document matters:

- SDD section 5.2 says valid-candidate progress uses "exclusion rules defined in the knowledge source", and SDD section 3.1 and 5.4 rely on `raw_eod` column rules. The SDD contains no exclusion rules, no 738, no 90.4%, no `Workload AO Tertrigger`, no sharing count.
- The steering files (`business-rules.md`, `AGENTS.md`) state those items. Without the knowledge document, they cannot be traced to a source. This is the same finding as the Phase 2 workspace audit (`docs/evidence/phase-2-workspace-audit.md`, section 4a).
- A review of the valid-candidate KPI, the placeholder rules (777/0 per field), and workload outlier handling cannot be completed without it.

## 2. Skill availability and instruction verification

All six are in `.kiro/skills/<name>/SKILL.md`, with valid frontmatter, and match upstream at the commits in `skills-lock.json` (verified in the installation report). I read all six SKILL.md files in full during this session. The files have not changed since (installed earlier today; no later writes). Summary of what each instruction actually says:

| Skill | What its instructions say | Fit for SDD review |
|---|---|---|
| `grilling` | Interview the user in rounds. Each round asks every question whose prerequisites are settled, with a numbered recommended answer worded so "yes" accepts it. Facts come from the environment (sub-agent), decisions come from the user. Finish when the design tree is exhausted and the user confirms | **Yes** for unresolved decisions (SDD section 13 and steering open decisions). Caution: a recommended answer is a proposal, not a decision |
| `domain-modeling` | Challenge terms against `GLOSSARY.md`, sharpen vague terms, test with edge-case scenarios, cross-check code, update `GLOSSARY.md` inline, offer ADRs only when hard to reverse, surprising, and a real trade-off. Creates `GLOSSARY.md` and `docs/adr/` lazily | **Yes**, for terminology and entity analysis, with its file writes held back (see section 4) |
| `grill-with-docs` | One instruction: call the Skill tool twice, for `grilling` and `domain-modeling`. It has `disable-model-invocation: true`. It contains no document-review procedure of its own | **Only as a shortcut** that runs the two skills above together. It adds no review capability. Its "Skill tool" is not a documented Kiro tool (section 3) |
| `ponytail` | "Lazy senior dev" mode for coding tasks: smallest complete change, skip unrequested features, keep checks. Active for the session until stopped | **No.** Instructions are about writing and changing code. An SDD review writes no code. It could also cut review thoroughness |
| `caveman` | Terse reply voice, active until stopped. Persisted docs are exempt | **No** for the review. Terse chat would lose the nuance needed. The report itself would be exempt anyway |
| `show-me` | Pseudocode, call trees, file trees, Mermaid, diffs, or an HTML page to explain the current topic. `disable-model-invocation: true` | **Optional**, after findings exist. Useful for ERD or status-flow diagrams. Its `open` command is macOS. Mermaid in chat avoids the problem |

Not usable features inside the skills: `caveman` mentions `ultracave`, `megacave`, `caveman-compress` and a hook that are not installed. Not relevant to this task.

## 3. Kiro IDE skill invocation mechanism

Source: https://kiro.dev/docs/skills/ (fetched today; page dated 30 Nov 2026). Status labels: **[Doc]** from documentation, **[Not tested]** not observed in the IDE.

- **[Doc]** Kiro loads each skill's name and description at startup. When a request matches a description, Kiro activates the skill and loads the full instructions. Reference files load only when needed.
- **[Doc]** Skills can be invoked directly as slash commands: type `/` and choose the skill name, optionally followed by text. Workspace skills in `.kiro/skills/` are supported in the IDE and CLI.
- **[Doc]** Custom agents reference skills with `skill://` entries in `resources` (the custom agents page shows `"skill://backend-patterns"`). The docs say, under troubleshooting, "Custom agent missing skills: add `skill://` URIs to the agent's resources field". So a custom agent probably needs explicit `skill://` registration to see skills. This matches what the docs suggest but is **[Not tested]** in the IDE.
- **[Not tested]** The default (non-custom) agent probably sees workspace skills with no registration, because the skills page lists workspace skills as a baseline feature.
- **[Not verified]** `disable-model-invocation: true` is used by `grill-with-docs` and `show-me`. The Kiro skills page does not mention it. Whether Kiro honors it is unknown. Plan to invoke these two by slash command only.
- **[Not verified]** The "Skill tool" that `grill-with-docs` tells the agent to call twice is not a Kiro-documented tool. In Kiro the direct route is to invoke `/grilling` and `/domain-modeling` yourself.
- No Kiro log in this window shows skill loading for this workspace, so IDE recognition remains unobserved.

Conclusion: skills can be invoked directly by slash command (documented). A custom agent such as `orchestrator` likely needs `skill://` entries. No existing agent has one. I did not change any configuration, as instructed.

Required manual check by a person in the IDE, before the review uses skills:

1. Agent Steering & Skills panel lists all six.
2. `/` in chat lists six slash commands.
3. With the `orchestrator` agent selected, `/grilling` and `/domain-modeling` work. If not, registration is needed (Admin approval needed to change agent files).

## 4. Existing workspace configuration findings

Full detail is in `docs/evidence/phase-2-workspace-audit.md`. Points that affect the SDD review:

- `AGENTS.md` and five steering files (all always-on) set `docs/SDD.md` as the source of truth. They also ask to record gaps and ask Admin, which fits a review.
- Seven agents exist in `.kiro/agents/`. `business-analyst` (traceability, KPI definition) and `architect` (ADRs, open decisions) are the natural review owners. `qa-engineer` can verify but cannot write files. None can delegate (`subagent` is missing from `orchestrator` tools).
- `.kiro/specs/itsmops-tracker/requirements.md` is a short seed. No design or task files.
- No Phase 0 smoke-test report exists. `PHASE-0-HARNESS-BOOTSTRAP.md` says no application work before it passes. An SDD review is not application work.
- `docs/reviews/` did not exist before this report. No `GLOSSARY.md`, no `docs/adr/`.
- The workspace has no git repository, so the SDD's integrity cannot be proven by history. The hash above is the baseline for "SDD unchanged" checks.

Conflicts between skills and the project rules, restated because they decide how skills may run in the review:

1. `domain-modeling` writes `GLOSSARY.md` and ADRs in `docs/adr/0001-slug.md` format. The project uses `docs/decisions/ADR-NNN` with a fuller template. Change control requires an ADR plus Admin approval for definition changes.
2. `grilling` proposes a recommended answer for each question. Project rules say never settle an open decision silently.
3. `domain-modeling` instructs inline writes. The preflight and the review restriction say not to modify SDD or configuration. A glossary file is not the SDD, but it is a new artifact, so it needs Admin permission.

## 5. Recommended skill execution sequence (for the SDD review)

Run only after the blockers in section 6 are handled. Each step ends with Admin review.

1. **Plain review, no skill.** A reviewer (`business-analyst` agent or default agent) reads the SDD against the steering files and lists defects, ambiguities, internal inconsistencies and missing definitions. Reason: no skill is designed to review a document. `grill-with-docs` has no review procedure.
2. **`domain-modeling` in report-only mode.** Ask it to list terms and entities, flag overloaded terms (for example "Done", "Status", "Task Status", "Triggered", "Sharing", "Activity" vs "SOP"), and run edge-case scenarios against the ERD (SDD 4.3). Instruct it to put proposed glossary entries in the review report, not to create `GLOSSARY.md`, until Admin approves creation. Reason: its instructions fit entity and terminology analysis.
3. **`grilling` on the open decisions.** Input: SDD section 13 plus the open decisions in `requirements.md` (hosting, authentication provider, weekly close and timezone, monthly cut-off, PIC directory, viewer access, re-import frequency, cross-import matching, 738 exclusions, evidence for actual savings). Rounds follow the skill's format. Answers go to Admin. Record each decision only after an explicit Admin answer.
4. **`/grill-with-docs` is optional.** Use it only if Admin wants steps 2 and 3 run as one session and it works in the IDE. It is equivalent to invoking `/grilling` and `/domain-modeling`, and would trigger glossary and ADR writing, so hold it until file creation is approved.
5. **`show-me` last, on request.** Mermaid ERD, status-dimension diagram (build, sharing, adoption), and snapshot flow, to explain findings. Not part of the review itself.
6. **Not used:** `ponytail` (a code-writing mode, irrelevant, may reduce thoroughness) and `caveman` (a chat-style preference, not a review tool). If the user wants terse chat, enable it separately.

## 6. Blockers and required human decisions

Blockers:

| # | Blocker | Impact |
|---|---|---|
| B1 | `Knowledge - raw_eod ITSMops Improvement.md` is not in the workspace or anywhere searched | The valid-candidate KPI, placeholder rules, outlier rules and source column definitions cannot be reviewed. Steering facts stay untraceable |
| B2 | `ITSMOps_Improvement_Tracker_SDD_v1.0.md` not found under that name | Need confirmation that `docs/SDD.md` is that document |

Decisions for Admin:

1. Provide the knowledge document (or confirm it does not exist), and the path.
2. Confirm `docs/SDD.md` is the intended SDD v1.0 (hash above). Say so, or provide the other file.
3. Choose: wait for the knowledge document, or run a reduced review of the SDD alone. In the reduced case, every finding about 738 / 90.4%, placeholders, and outliers is marked "unverifiable".
4. Allow or deny creation of `GLOSSARY.md` and ADR files by `domain-modeling`, and the ADR location (`docs/decisions/` recommended, the existing convention).
5. Confirm whether custom agents may be changed to register skills. Without that, run the skills from the default agent with slash commands.
6. Confirm who answers the grilling rounds (Admin) and that a "yes" to a recommended answer counts as the decision.
7. Run the manual IDE check in section 3.

Conditions that are not blockers:

- No Phase 0 smoke-test report, no git repository, `orchestrator` cannot delegate. These do not stop a document review.
- Skill invocation by slash command is documented but not observed.

## 7. Evidence and limitations

- Searches: workspace tree, `Documents`, `Downloads`, `Desktop`, and a filename search across the home folder (`*raw_eod*`, `*ITSMOps*Tracker*SDD*`, `*Knowledge*ITSM*`, `*.xlsx`; capped at 20 results shown). Other `.xlsx` files exist in Downloads (task force, EOD reports, `26nov.xlsx`). I did not open them, because they were not requested and may contain unrelated data. Admin may know whether one is the `raw_eod` source.
- IDE behavior is from documentation. I cannot operate the IDE panel or slash commands from this session.
- I did not execute any skill. Where this report says a skill "would" do something, that comes from reading its SKILL.md.

Stopped. Waiting for human approval before Phase 2.
