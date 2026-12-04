# ITSMOps SDD v1.0: Audit Report (SDD vs Knowledge document)

Revision 2, 2026-12-04. Read-only audit. This file is the only file changed in this revision. `docs/SDD.md`, the Knowledge document, steering, agent configuration and skills were not modified. No `GLOSSARY.md`, ADR, code, database or API work exists.

The file name says "Reduced". Both source documents were available, so this is a full document-level review. The name is kept as requested.

**Readiness for TDD: NOT READY** (section 2.4). Nothing in this report is an approval or a decision. All recommendations are proposals. Open decisions are in section 8.

## 0. What changed in this revision

Corrections to Revision 1. Sources and calculations are given so each can be checked.

| # | Revision 1 said | Revision 2 says | Source / calculation |
|---|---|---|---|
| C1 | Summary counted 9 High / 14 Medium / 9 Low. The severity table counted 8 / 15 / 9. | Single count of record: **6 High / 17 Medium / 9 Low = 32**. Severities were re-graded against one rubric (section 1.3). F-04 and F-05 moved High to Medium. No finding was deleted. | Section 5 lists every finding once. Section 2.2 counts them |
| C2 | F-09: "54 rows (51 + 3) incomplete". | Only **3** rows are verified incomplete (blank category). The 51 "Assessment" rows are a Current Status value. Whether those 51 have a category, and whether they overlap the 3, is **unverifiable** | Knowledge L81 (3 blank, "Perlu dilengkapi"), L110 (3,085 of 3,088 classified, 51 rows still `Assessment` in Current Status) |
| C3 | F-07: likely mapping "5 = Takeout, 69 = Confirmed Takeout by PIC, 1 = Decom". | Mapping withdrawn. Knowledge gives Old Dismantled = 196 (Task Status = Takeout) and Task Status Takeout = 196. If that equality is row-level, the 5 Automate rows are **not** Task Status Takeout. The mapping is unverifiable | Knowledge L79, L121 |
| C4 | F-13: "29 NYT rows have no reason". | 29 NYT rows are **not covered by the four listed reasons**. They may have no reason or another reason | 210 - (98 + 43 + 27 + 13) = 29. Knowledge L156 |
| C5 | F-05: Sharing is "identical row for row" with Done. | The source says the count is identical ("identik dengan Done", 667). Row-level identity is unverified | Knowledge L112 |
| C6 | F-24: none of the extra open decisions is in the SDD. | The SDD does mention that deployment location and infrastructure need confirmation. The others (authentication provider, timezone, cut-off, PIC directory, re-import, matching, savings evidence) are not in SDD section 13 | SDD L573, L561-571 |
| C7 | F-27: "AGENTS.md names the SDD as sole source of truth". | `AGENTS.md` calls the SDD the approved design baseline. `business-rules.md` says its content is "distilled from the SDD" and says the SDD states 207,636 min/month. The SDD does not contain 207,636 | grep of `docs/SDD.md` for "207": 0 matches. `AGENTS.md` and `business-rules.md` wording |
| C8 | Summary pointed to F-23 for the open-decisions list. | Corrected to F-24 | Cross-reference error |
| C9 | "At least 12 further decisions". | The vague count is replaced by the explicit list D-01 to D-21 in section 8 | |
| C10 | Section 8 gave a recommended answer for each question and wording that let "yes" accept it. | Section 8 now lists options only. The Admin chooses. Proposals stay in the findings, labeled "Recommendation" | Admin instruction: do not answer the questions, do not treat recommendations as approval |
| C11 | Checks were marked "Pass". | Every check and finding now carries one of four statuses (section 1.2) | |
| C12 | F-04 text gave 24,750 min as a plain figure. | 24,750 is shown as an **Assumption**-based calculation, still an estimate, never actual | Section 5, F-04 |
| C13 | F-03 showed 186,872 as if a fact. | Marked as an illustrative calculation | 207,636 x 90% = 186,872 |

## 1. Scope, method, labels

### 1.1 Inputs

| Item | Detail |
|---|---|
| SDD under review | `docs/SDD.md`, Version 1.0, 4 Dec 2026, SHA-256 `7DC5ED53E404410146CCD92962678A422FEE1A9A2F2C8DD2CC6645B122E589C2` (unchanged this revision). Admin confirmed it is SDD v1.0 |
| Reference | `docs/Knowledge - raw_eod ITSMops Improvement (1).md`, 191 lines, 9,920 bytes |
| Also read | `AGENTS.md`, `.kiro/steering/*.md` (5), `.kiro/specs/itsmops-tracker/requirements.md`, `docs/decisions/ADR-000-template.md` |
| Not available | `raw_eod.xlsx` (3,088 rows x 68 columns). Anything needing row-level data is Unverifiable |

Reference style: "SDD L133" and "Knowledge L112" are line numbers in those files. "SDD 3.1" is a section. Line numbers for SDD sections are the first line of the cited table or paragraph.

### 1.2 Status labels (one per finding or check)

| Status | Meaning |
|---|---|
| **Verified** | Traced to quoted text in a source document, or recomputed from document figures. Document-level only, not checked against the workbook |
| **Partially Verified** | Part is traced or recomputed. Part depends on an assumption or on missing data. The report says which part |
| **Unverifiable** | Cannot be checked without the workbook or an Admin answer. Kept as a finding anyway |
| **Conflict** | Two sources, or a rule and a figure, contradict each other |

Two labels appear inside findings and are **not** statuses:

- **Assumption**: my reading or a calculation input that no source states.
- **Recommendation**: a proposal. It does not decide anything and is not approval.

### 1.3 Severity rubric (applied to all findings)

| Severity | Test |
|---|---|
| **High** | A KPI, baseline number or core data-model rule can be wrong, or TDD cannot freeze schema or KPI definitions until it is resolved |
| **Medium** | Ambiguity or gap that will cause rework, or that can mislead a reader, but a defined KPI or data rule is not directly wrong |
| **Low** | Wording, minor inconsistency, or a note for later design |

### 1.4 Skills actually used

| Skill | How it was run | What was applied |
|---|---|---|
| `grilling` | Loaded with Kiro's skill loader tool in the default agent session (not typed as a slash command in IDE chat, which this session cannot do). Full SKILL.md was read | Questions grouped by what can be asked now. Facts were looked up by me, not asked of the Admin. No sub-agent was used. Section 8 was changed in this revision to options without a recommended answer, on Admin instruction. The skill's completion condition (empty frontier, Admin confirms shared understanding) is **not** met |
| `domain-modeling` | Loaded the same way. Full SKILL.md read | Term sharpening and edge-case scenarios (section 6). Its file-writing steps were not run. Proposals appear only in this report |
| `grill-with-docs`, `ponytail`, `caveman`, `show-me` | Not used | Not relevant to this review |

This revision re-checked the report manually. No skill was re-run. IDE slash-command invocation remains untested.

## 2. Final summary

### 2.1 Headline results

1. **The figures reconcile at document level.** Recomputing from the Knowledge document confirms the SDD and steering baselines (section 3). The 738 / 90.4% valid-candidate figure is arithmetic: 813 - (5 + 69 + 1) = 738 and 667 / 738 = 90.38%. Which rows are the 5, 69 and 1 is Unverifiable.
2. **Populations must stay separate** (section 4): 3,088 all activities; 813 automation candidates; 738 valid candidates; 667 Done; adoption 434 / 23 / 210 over the 667 Done only. Over all 3,088 rows the same status gives 434 / 23 / 2,631.
3. **The most serious defects are KPI population gaps and rule conflicts:** adoption KPIs have no stated population (F-01); "Takeout excluded from build progress" conflicts with the 82.0% baseline (F-02); the savings KPI has no Done filter in the KPI table (F-03); the 777/0 field list is open-ended (F-06); the immutable baseline conflicts with the 3 blank-category rows (F-09); no cross-import matching rule exists (F-18).
4. **Workload savings are estimates.** The 33,683 min/month figure uses a flat 90% reduction assumption (Knowledge L97, L102). It is never actual savings in this report.
5. **Provenance is resolved.** The facts that Phase 2 could not trace (738, 90.4%, 667 sharing, `Workload AO Tertrigger`, `Takeout`, column names) are in the Knowledge document. `business-rules.md` attributes them to the SDD, which is wrong for several of them (F-27).

### 2.2 Findings by severity and status

32 findings. Each finding appears once in section 5.

| Severity | Count | IDs |
|---|---|---|
| High | 6 | F-01, F-02, F-03, F-06, F-09, F-18 |
| Medium | 17 | F-04, F-05, F-07, F-08, F-10, F-11, F-12, F-13, F-14, F-15, F-19, F-20, F-21, F-23, F-24, F-25, F-26 |
| Low | 9 | F-16, F-17, F-22, F-27, F-28, F-29, F-30, F-31, F-32 |
| **Total** | **32** | 6 + 17 + 9 |

| Status | Count | IDs |
|---|---|---|
| Verified | 21 | F-01, F-03, F-08, F-10, F-11, F-12, F-14, F-16, F-17, F-19, F-21, F-23, F-24, F-25, F-26, F-27, F-28, F-29, F-30, F-31, F-32 |
| Partially Verified | 7 | F-04, F-05, F-07, F-13, F-15, F-18, F-22 |
| Unverifiable | 2 | F-06, F-20 |
| Conflict | 2 | F-02, F-09 |
| **Total** | **32** | 21 + 7 + 2 + 2 |

### 2.3 Recommendations and decisions (overview)

Recommendations are in each finding (section 5) and listed against decisions in section 7. Decisions needing your explicit answer: **D-01 to D-21** (section 8). None is answered in this report.

### 2.4 Readiness for TDD

**NOT READY.** TDD (SDD section 15) would freeze the physical ERD, schema, KPI definitions and import mapping. Six High findings touch exactly those. Gating items:

| Gate | Needs | Findings |
|---|---|---|
| G1 | KPI populations written down (D-01, D-02, D-03) | F-01, F-02, F-03 |
| G2 | Baseline/tracking model and incomplete-row handling (D-06, D-07) | F-09, F-10 |
| G3 | Placeholder field table from the workbook (D-08) | F-06 |
| G4 | Activity matching rule and re-import policy (D-09) | F-18 |
| G5 | Workbook supplied for the Unverifiable items | F-06, F-07, F-20 |

This is my assessment. The Admin decides whether to proceed. It would become **READY WITH CONDITIONS** once G1 to G4 are answered and G5 is supplied, with the Medium decisions tracked as TDD inputs. That change would also need your approval.

## 3. Reconciliation checks (document figures)

Statuses use section 1.2. "Verified" here means recomputed from document figures only.

| # | Check | Source | Result | Status |
|---|---|---|---|---|
| R1 | Category counts sum to 3,088: 1,078 + 767 + 672 + 231 + 196 + 141 + 3 | SDD L302-317; Knowledge L73-81 | 3,088 | Verified |
| R2 | Candidates 672 + 141 = 813 | SDD 5.2; Knowledge L117 | 813 | Verified |
| R3 | Build 667 / 813 = 82.0% | SDD 5.2; Knowledge L118 | 82.0% | Verified |
| R4 | Adoption over Done: 434 + 23 + 210 = 667; 434/667 = 65.1%, 23/667 = 3.4%, 210/667 = 31.5% | SDD 5.3; Knowledge L148-154 | all match | Verified |
| R5 | Status Triggered over all rows: 434 + 23 + 2,631 = 3,088 | Knowledge L113 | 3,088 | Verified |
| R6 | Dept table: Done sums to 667, candidates to 813; dept totals 1,066 + 823 + 631 + 262 + 188 + 118 = 3,088 | Knowledge L5-20, section 4.1 | match | Verified |
| R7 | Division 2,151 + 937; activity types 775 + 629 + 604 + 474 + 315 + 179 + 63 + 49; priority 1,364 + 812 + 781 + 89 + 42; PoV 1,388 + 1,700; New AO/Manual 1,466 + 1,622; each = 3,088 | Knowledge L5-35, L158 | match | Verified |
| R8 | Target months 121 + 189 + 346 + 221 = 877; Done 659; takeout 217; open 1; 659 + 217 + 1 = 877; 659/877 = 75.1% | Knowledge L130-143 | match | Verified |
| R9 | Valid candidates: 813 - 5 - 69 - 1 = 738; 667/738 = 90.38%; 738 - 667 = 71 = stated "71 still open" | Knowledge L119-120 | arithmetic matches | Verified (arithmetic) |
| R10 | Identity of the 5, 69 and 1 rows | Knowledge L119 | not stated | Unverifiable |
| R11 | Savings: Done workload 37,425 x 10% = 3,743 (3,742.5 rounded); 37,425 - 3,743 = 33,682 by the rounded figure, source says 33,683 (37,425 x 0.9 = 33,682.5). 33,683 / 60 = 561.4 h | Knowledge L102 | match within rounding. **Estimate**, not actual | Verified |
| R12 | Done workload by adoption: 27,500 + 6,505 + 3,420 = 37,425 = Done workload | Knowledge L148-154, L102 | match | Verified |
| R13 | Baseline hours: 207,636 / 60 = 3,460.6 (stated 3,461) | Knowledge L17 | match | Verified |
| R14 | Category workloads: 62,011 + 83,070 + 37,600 + 10,225 + 10,105 + 4,615 = 207,626 vs stated total 207,636 | Knowledge L17, L73-81 | **10 min unexplained.** The 3 blank-category rows show "-" for workload. Assumption: they may hold the 10 | Partially Verified |
| R15 | NYT reasons: 98 + 43 + 27 + 13 = 181 vs 210 NYT | Knowledge L156 | 29 not covered by listed reasons | Partially Verified |
| R16 | Tools Automation (Done): 323 + 244 + 65 + 18 + 8 + 5 + 2 = 665 vs 667 | Knowledge L85; L180 | 2 rows "Not Automate", explained by the source | Verified |
| R17 | FMC/Mobile: 2,783 + 249 + 44 = 3,076 vs 3,088 | Knowledge L33 | **12 rows unlabeled**, not mentioned in the quality notes | Verified (arithmetic) |
| R18 | AO/Manual (old): 2,243 + 836 = 3,079 | Knowledge L181 | 9 blank, explained by the source | Verified |
| R19 | Adhoc 382 + Regular 285 = 667 | Knowledge L65 | match | Verified |
| R20 | Category Action (Done): 199 + 190 + 120 + 112 + 37 + 9 = 667 | Knowledge L87 | match | Verified |
| R21 | 672 Automate = 667 Done + 5 Automate not Done; 141 To Be Automated = 71 open + 70 takeout/decom (75 - 5) | Derived from Knowledge L119-120, L180 | Consistent with R9. **Assumption:** all 667 Done rows are Automate rows. Not stated | Partially Verified |
| R22 | Done workload 37,425 vs Automate category workload 37,600; gap 175 min | Knowledge L73-81, L102 | Assumption: the gap belongs to the 5 not-Done Automate rows | Partially Verified |
| R23 | 207,636 appears in the SDD | `grep` of `docs/SDD.md` | **Not present.** It is in the Knowledge document only | Verified |

## 4. KPI population register (do not mix)

All counts below are from the Knowledge document or SDD. Calculations are in section 3.

| Population | Count | Definition | Source |
|---|---|---|---|
| All activities | 3,088 | One row = one activity | Knowledge L5, SDD 1.2 |
| Automation candidates | 813 | `Automate` 672 + `To Be Automated` 141, by `New Improvement Category Fixed` | SDD 5.2, Knowledge L117 |
| Valid automation candidates | 738 | 813 - 75 takeout/decom rows. Row identity Unverifiable | Knowledge L119 |
| Done (Task Status = Done) | 667 | Built automations | SDD 3.1 L131, Knowledge L111 |
| Open candidates | 71 | To Be Automated without Task Status. Equals 738 - 667 | Knowledge L120 |
| Adoption population | 667 | The Done rows only | SDD 5.3, Knowledge L146 |
| Status Triggered over all rows | 3,088 | 434 / 23 / **2,631** | Knowledge L113 |
| Savings population (estimate) | 667 | Done rows only | SDD 3.6, Knowledge L102, L166 |

| KPI | Numerator | Denominator | Value | Type |
|---|---|---|---|---|
| Build progress | 667 Done | 813 candidates | 82.0% | SDD-defined KPI (SDD 5.2) |
| Valid-candidate progress | 667 Done | 738 valid candidates | 90.4% | Indicator required by SDD 5.2. Rule Unverifiable |
| Adoption | 434 Fully Automated | 667 Done | 65.1% | SDD 5.3 |
| Partial / Not Yet Triggered | 23 / 210 | 667 Done | 3.4% / 31.5% | Shown separately (SDD 5.3) |
| Estimated savings | 37,425 - 3,743 | Done baseline workload | 33,683 min/month (about 561 h) | **Estimate** (flat 90% assumption) |

Mixing rules to enforce (Recommendation, subject to D-01):

- 667 is the numerator of both build percentages and the denominator of adoption. It is never a denominator for build.
- 434 / 23 / 210 are never divided by 813, 738 or 3,088.
- 2,631 is a count over all rows, not an adoption figure.
- Savings are never added to or compared with "actual triggered workload" without the estimate label.

## 5. Findings

Format: **Status**. Severity. Sources. Finding. Recommendation (a proposal, linked to a decision).

### 5.1 High

**F-01. KPI population is missing for Status Triggered KPIs.** Status: Verified. Severity: High.
Sources: SDD 3.1 L133-135; SDD 5.3; Knowledge L113, L146-154.
Finding: SDD 3.1 defines Fully Automated, Partial Automated and Not Yet Triggered as "Status Triggered = X" with no population. Over all rows, Not Yet Triggered is 2,631 (Knowledge L113). The 210 applies to the 667 Done rows. SDD 1.2 and 7.2 show 434 / 23 / 210 without saying the population. SDD 5.3 scopes only the adoption percentage.
Recommendation: state the population in each adoption KPI definition and add the check 434 + 23 + 210 = 667. Decision: D-01.

**F-02. Rule conflict between "Takeout and Dismantled are excluded from build progress" and the 82.0% baseline.** Status: Conflict. Severity: High.
Sources: SDD 5.4 L355; SDD 5.2 L319-333; `business-rules.md` (classification section); Knowledge L119, L171, L180.
Finding: SDD 5.4 and `business-rules.md` say Takeout and Dismantled are excluded from build progress. The 82.0% formula divides by 813, and 813 - 738 = 75 rows are takeout/decom candidates (Partially Verified, R9, R10). Knowledge L180 confirms 5 Automate rows are not Done because of takeout. Dismantled categories are separate from the 813 by definition, so the rule is automatically true for them. The Knowledge KPI line (L171) is ambiguous: "(di pembilang valid)".
Recommendation: state which KPI each exclusion applies to. Proposal for Admin: apply it to valid-candidate progress only, keeping 82.0% as defined. Decision: D-02.

**F-03. The savings KPI in the KPI table has no Done filter.** Status: Verified. Severity: High.
Sources: SDD 3.1 L136; SDD 3.6 L209-228; Knowledge L97, L102, L166.
Finding: SDD 3.1 says "Baseline workload - after workload". SDD 3.6 and Knowledge restrict savings to Done rows. `Durasi after` is 10% of Durasi for every row (Knowledge L97). Assumption (illustration only): applied to all rows, 207,636 x 90% = 186,872 min, about 5.5 times the Done-only estimate of 33,683. Both are estimates.
Recommendation: put "Done only" and "estimated" in the KPI table definition. Decision: D-03.

**F-06. The list of fields where 777 / 0 mean null is open-ended.** Status: Unverifiable. Severity: High.
Sources: SDD 5.4 L351; Knowledge L175 ("Flag, Effort, Tools, Category Action, New Target, dll"); Knowledge L53 (`Flag`: 777 = not relevant).
Finding: the field list ends with "dll" (etc.). The SDD says "relevant columns". `0` may be a valid value in numeric fields such as Durasi or Event Per Month. The exact fields cannot be known without the workbook. Treating 0 as null in the wrong field loses real data.
Recommendation: build a per-field table (field, placeholder values, meaning, normalized value, raw value retained) from the workbook for Admin review before schema design. Decision: D-08.

**F-09. "Baseline is immutable" conflicts with rows the source marks incomplete.** Status: Conflict (3 rows Verified, 51 rows Unverifiable). Severity: High.
Sources: Knowledge L81 (3 rows, "Perlu dilengkapi"), L110 (3,085 of 3,088 classified; 51 rows `Assessment`); SDD 4.1, SDD 13 item 4; `product.md` ("assessment results are completed").
Finding: verified: 3 rows have no final category and the source says they need completion. Unverifiable: 51 rows have Current Status `Assessment`. They are a status value, not necessarily missing categories, and they may overlap the 3. `product.md` says assessment results are completed. With an immutable baseline and "do not change final decisions", no stated path completes these rows.
Recommendation: first confirm what the 51 are (workbook). Then choose how to complete the 3. Decision: D-06.

**F-18. No activity matching rule across imports.** Status: Partially Verified. Severity: High.
Sources: SDD 4.1 L249-257, SDD 10 (tracking data not lost at import); Knowledge L31 and L182 (CONCAT, 2 duplicate values / 4 rows).
Finding: the SDD wants a stable identifier and no tracking loss on import but defines no rule for matching an imported row to an existing activity, nor a re-import frequency. CONCAT is not unique (2 values, 4 rows; row-level detail Unverifiable). A second import without a rule can duplicate or orphan tracking data.
Recommendation: define the matching rule and re-import policy before the schema is frozen. Decision: D-09.

### 5.2 Medium

**F-04. The estimated-savings population includes automation that is not running.** Status: Partially Verified. Severity: Medium.
Sources: Knowledge L102, L148-154, L166; SDD 3.6 L209-228.
Finding: verified: the 33,683 min/month estimate covers all 667 Done rows, including 210 Not Yet Triggered (3,420 min baseline workload) and 23 Partial (6,505 min). The source and the SDD define the estimate this way, so it is not wrong. The risk is interpretation. Assumption (calculation only): if the estimate covered only Fully Automated rows, with 27,500 as their baseline workload, it would be 27,500 x 90% = 24,750 min (73.5% of 33,683). This is still an estimate and does not use actual triggered data. Severity lowered from High: the SDD defines and labels the estimate.
Recommendation: show the population next to the figure and never call it actual. Decision: D-04.

**F-05. Sharing adds no information in the baseline.** Status: Partially Verified. Severity: Medium.
Sources: Knowledge L63, L112; SDD 3.3 L161-172; `business-rules.md` (separate dimensions).
Finding: verified: Sharing Done is reported as 667 and "identik dengan Done", and `Target Deployment` is empty. Unverifiable: whether the same rows are involved. The SDD treats "Deployment / sharing" as one status. Steering calls sharing/deployment independent of build. With the baseline as given, sharing cannot yet be told apart from Done.
Recommendation: decide whether sharing and deployment are one or two dimensions, and what the initial sharing value is after import. Decision: D-05.

**F-07. The valid-candidate rule is arithmetic, not a filter.** Status: Partially Verified. Severity: Medium.
Sources: Knowledge L79, L119, L121; SDD 5.2 L331-333.
Finding: SDD 5.2 says the indicator uses exclusion rules "defined in the knowledge source". The Knowledge document gives only 813 - 5 - 69 - 1. Task Status counts are Confirmed Takeout by PIC 217, Takeout 196, Decom - Still valid 43 (L121). Old Dismantled = 196 and Task Status Takeout = 196 (L79, L121). Assumption: if equal row for row, the 5 Automate takeout rows are not Task Status `Takeout`. Most of the 217 and 43 sit outside the 813. No mapping from these statuses to 5 / 69 / 1 is given.
Recommendation: express the rule as a filter over (category, Task Status) and check on the workbook that it yields 738. Decision: D-02, D-08 (workbook).

**F-08. Four overlapping terms for removed activities.** Status: Verified. Severity: Medium.
Sources: SDD 5.2 L332 ("takeout/decom"), SDD 5.4 L355 ("Takeout dan Dismantled"), SDD 5.1 (New/Old Dismantled), Knowledge L79, L121 (Takeout, Confirmed Takeout by PIC, Decom - Still valid).
Finding: Takeout, Dismantled, Decom and "Confirmed Takeout by PIC" appear across category and Task Status columns with no state model that relates them.
Recommendation: define a state model for them. See section 6. Decision: D-21.

**F-10. Baseline versus tracking values are not defined.** Status: Verified. Severity: Medium.
Sources: SDD 4.1 L249-257, SDD 7.2 L402-412.
Finding: the SDD separates baseline from tracking and says the dashboard numbers are the source baseline, not live data. It does not say whether tracking records start as a copy of imported status, or which value the dashboard reads after an Admin update.
Recommendation: define "current value" and test with scenario S1. Decision: D-07.

**F-11. Source anomalies need a handling rule.** Status: Verified. Severity: Medium.
Sources: Knowledge L180.
Finding: 5 Automate rows are not Done because of takeout, and 2 Done rows have Tools Automation = "Not Automate". The simple "Automate means built" reading fails for these rows.
Recommendation: flag them as data-quality exceptions at import, keep the values, do not auto-correct. Decision: D-08.

**F-12. KPIs defined in the Knowledge document are absent from the SDD.** Status: Verified. Severity: Medium.
Sources: Knowledge L158-160, L169, L130-143, L184-190; SDD 3.1, 3.7.
Finding: `% AO` (AO / all rows; 27.1% before, 47.5% after, Knowledge L158-160), target-month adherence (Done within target 659 = 75.1%), progress per Team QC and per application, and tool distribution are not in the SDD. "Slipped past target" is not defined.
Recommendation: state which of these are MVP KPIs. Decision: D-12.

**F-13. Not Yet Triggered reasons and the adoption denominator.** Status: Partially Verified. Severity: Medium.
Sources: Knowledge L156; SDD 3.4 L174-190, 5.3.
Finding: verified: the four listed reasons sum to 181, not 210 (29 not covered). Verified: 43 NYT rows are "application stopped", and under SDD 5.3 they stay in the 667 denominator of 65.1%. Unverifiable: whether the 29 have no reason or another reason. The reason "active under 1 month, needs validation" (13) describes a young automation, not a cause of non-use.
Recommendation: decide how the 43 and the 29 are shown. Do not invent reasons. Decision: D-10.

**F-14. No evidence source or threshold for adoption status.** Status: Verified. Severity: Medium.
Sources: SDD 1.3 L39-54 (no integration with AION and others); SDD 3.4; Knowledge L156 ("about 3 months").
Finding: Admin is the only updater and external platforms are out of scope. The SDD does not say how Admin knows Fully, Partial or Not Yet Triggered. Assumption: the "about 3 months" reason implies a time threshold. No source states one.
Recommendation: decide the evidence rule. Decision: D-11.

**F-15. The validity rule for actual triggered workload is missing.** Status: Partially Verified. Severity: Medium.
Sources: Knowledge L177 (`Workload AO Tertrigger` max 7,889,400, total 38 million), L17; SDD 3.6 L209-228.
Finding: verified: the source says the column is unreliable until validated. The SDD says "actual triggered workload if valid" and defines no validity. Assumption: comparing 38 million with the 207,636 baseline suggests the values are invalid, but the unit and period of the column are not stated.
Recommendation: define a validity rule with the Admin. Keep outliers visible and excluded from trusted totals, never deleted. Decision: D-13.

**F-19. The ERD and entity list omit import and source-lineage entities.** Status: Verified. Severity: Medium.
Sources: SDD 4.2 L259-274, 4.3 L276-296; `architecture.md`.
Finding: steering requires import batches and source row references. The SDD entity list has no batch or raw-row entity. `assessment_baselines` may be meant to hold raw rows, but that is not stated.
Recommendation: add import batch and raw-row entities in the detailed design. This is design work, not a request to change the SDD.

**F-20. Automation to activity cardinality may be wrong.** Status: Unverifiable. Severity: Medium.
Sources: SDD L283 (`ACTIVITIES ||--o{ AUTOMATION_RECORDS`); Knowledge L88 (`Job AO2` examples with trailing numbers).
Finding: the ERD shows one activity with many automation records. Assumption: if one Job AO2 serves many activities, the relation is many activities to one automation. Whether the numbers in the examples (101, 100, 85, 39, 27) are counts or part of the names is not stated.
Recommendation: check on the workbook before the physical ERD. Decision: D-17.

**F-21. Overlap between adoption follow-up and issues.** Status: Verified. Severity: Medium.
Sources: SDD 3.4 L174-190 (reason, follow-up action, PIC, target, status), 3.5 L192-207, ERD.
Finding: Not Yet Triggered follow-up fields and issue fields are nearly the same. The ERD links only `ISSUES` to `FOLLOW_UP_ACTIONS`.
Recommendation: decide whether an NYT follow-up is an issue. Decision: D-17.

**F-23. No master data for PIC, and PIC data is sparse.** Status: Verified. Severity: Medium.
Sources: SDD L566 (Master PIC recommended), SDD 4.2; Knowledge L34, L64.
Finding: SDD decision 2 recommends a master PIC, but the entity list has none. Dev/QC is filled on 108 rows (Dev "Dhika" 100). QA is empty. Team QC holds person names.
Recommendation: decide the PIC source and who may see names. Decision: D-15.

**F-24. The open decisions list is incomplete.** Status: Verified. Severity: Medium.
Sources: SDD 13 L561-573; `requirements.md` open decisions.
Finding: SDD 13 has 7 items, each marked "Rekomendasi awal". It mentions that deployment location and infrastructure need confirmation. It does not list: authentication provider/SSO, weekly close and timezone, monthly cut-off, PIC directory, viewer access, re-import frequency, cross-import matching, 738 exclusions, evidence for actual savings. `requirements.md` lists these.
Recommendation: carry the decisions in section 8 into the TDD inputs. Decision: D-18.

**F-25. API gaps against functions the SDD itself requires.** Status: Verified. Severity: Medium.
Sources: SDD 6 L362-386 (14 endpoints); SDD 3.2, 12 (Admin updates status, export); `engineering-standards.md`; `data-engineer.md` (staged import).
Finding: no endpoint for import preview, confirm or rollback (only `POST /imports`), activity or sharing update, follow-ups, workload analytics, snapshots, Excel export, master data or login. SDD 15 defers the API contract, so this is expected design work.
Recommendation: cover these in the TDD API contract.

**F-26. Snapshot rules are missing.** Status: Verified. Severity: Medium.
Sources: SDD 3.7 L230-245, 8 L414-443, 4.1 L256; `product.md` ("immutable monitoring snapshots").
Finding: not defined: who or what creates a snapshot, timezone, cut-off, late corrections, backfill before the first snapshot, immutability. The SDD says the baseline is immutable, not snapshots. The 8.3 table is illustrative and must not seed data.
Recommendation: define these before the report design. Decision: D-16.

### 5.3 Low

**F-16. Workload source value versus computed value.** Status: Verified. Severity: Low.
Sources: Knowledge L43 (matches in 98.8% of rows; 38 blank or mismatched), L181.
Finding: the SDD says to use the formula. The source Workload and the computed value differ for some rows. 38 rows have unknown workload (not zero).
Recommendation: keep both values, show mismatches, report the unknown count next to totals. Decision: D-14.

**F-17. The 90% reduction is a flat assumption.** Status: Verified. Severity: Low.
Sources: Knowledge L97, L102; SDD 3.6.
Finding: stated openly in both sources. Not a defect.
Recommendation: keep the "estimate" label wherever it is used and store the 10% as a documented parameter.

**F-22. Unclear ERD relation between snapshots and status histories.** Status: Partially Verified. Severity: Low.
Sources: SDD L290; SDD 8.1, 8.2; SDD L293 (ERD is logical, cardinality to be locked).
Finding: verified text: `MONITORING_SNAPSHOTS ||--o{ STATUS_HISTORIES : captures`. Assumption: a snapshot holds computed KPI values, not history rows.
Recommendation: revisit in the physical ERD.

**F-27. Steering attributes Knowledge-document facts to the SDD.** Status: Verified. Severity: Low.
Sources: `business-rules.md` ("The SDD source snapshot ... states"); R23; Knowledge L17, L119, L112, L177.
Finding: 207,636 min/month, 738 / 90.4%, the 667 sharing count, the `Workload AO Tertrigger` rule and `Durasi (Menit)` are in the Knowledge document, not the SDD. `AGENTS.md` names the SDD as the design baseline.
Recommendation: after approval, cite the Knowledge document in steering. No change made now. Decision: D-19.

**F-28. Authentication wording in steering and README.** Status: Verified. Severity: Low.
Sources: SDD 9 L445-464 (authentication required); `architecture.md`; `README.md`.
Finding: the SDD requires authentication. Steering and README call "authentication" an open decision. Only the provider/SSO and hosting are open.
Recommendation: correct the wording after approval. Decision: D-19.

**F-29. Performance target has no load definition.** Status: Verified. Severity: Low.
Sources: SDD 10 L466-494.
Finding: "normal load" and "under 3 seconds" are not measurable as written. The SDD says the target is untested. The dataset is small (3,088 rows).
Recommendation: define test data size when the test plan is written.

**F-30. Backup has no recovery targets.** Status: Verified. Severity: Low.
Sources: SDD 9.
Finding: "database backup" has no RPO or RTO.
Recommendation: note for deployment design.

**F-31. Data-quality items have no owner or normalization map.** Status: Verified. Severity: Low.
Sources: Knowledge L176 (case variants), L178, L181-182; R14, R17.
Finding: case variants ("Shell script" / "Shell Script", "Aion" / "AION"), empty columns, 12 unlabeled FMC/Mobile rows and the 10-minute workload gap have no owner. The SDD has no normalization map.
Recommendation: add a normalization table to the import design, keeping raw values.

**F-32. "Phase" naming overlaps.** Status: Verified. Severity: Low.
Sources: SDD 11 L496-543; harness phase files.
Finding: SDD roadmap Phase 1 to 6 and the harness phases use the same word.
Recommendation: use distinct labels.

## 6. Domain modeling proposals (no files created)

These are proposals only. Nothing was written to `GLOSSARY.md` or `docs/decisions/`.

### 6.1 Overloaded terms (Recommendation)

| Term as used | Conflict | Proposed wording |
|---|---|---|
| Baseline | (a) imported assessment data, (b) workload before automation, (c) 4 Dec reference figures, (d) "baseline snapshot" in steering | **Assessment Baseline**, **Baseline Workload**, **Source Figures** |
| Status | Task Status, Current Status, Sharing Status, Status Triggered / "Triggered Status", an empty `Status` column | Use the full column name. Candidates: **Build Status**, **Sharing Status**, **Adoption Status** |
| Done | Task Status Done, Sharing Done, Current Status Completed | **Built** for Task Status Done. Avoid "Done" alone in KPI text |
| Takeout / Dismantled / Decom | Four terms across two columns (F-08) | One state model |
| Candidate | 813 versus 738 | **Automation Candidate** (813), **Valid Automation Candidate** (738) |
| Adoption / Triggered | Same status, two words | One primary word |
| Workload | Source, computed, after, savings, AO, manual, triggered | Always qualify |
| Activity / SOP / Application | 3,088 activities, 1,423 unique SOPs, 114 applications | Keep distinct |
| Automation / Job AO2 / Activity | See F-20 | **Automation** (named job) versus **Activity** (inventory row) |

### 6.2 Edge-case scenarios (questions for the Admin; none answered)

| # | Scenario | Question | Finding |
|---|---|---|---|
| S1 | Admin sets a Done activity back to In Progress | Does the dashboard show 666 while the baseline keeps 667? | F-10 |
| S2 | A Done automation's application is dismantled later | Stay Fully Automated, move to NYT, or leave the denominator? | F-13 |
| S3 | Re-import next month and an activity name changed | Same activity or a new one? | F-18 |
| S4 | A Done activity has no workload (38 rows lack workload) | Counted in Done? In savings? How displayed? | F-16 |
| S5 | A shared automation has no use for 4 months | Admin judgement or rule? | F-14 |
| S6 | Admin assigns a category to one of the 3 blank rows | Is that a change of a final decision? | F-09 |
| S7 | Partial Automated becomes Fully Automated mid-month | What do the weekly and monthly snapshots show? | F-26 |
| S8 | The 5 Automate rows blocked by takeout | In 813, not in 738. Visible on the dashboard? | F-02 |

### 6.3 ADR candidates (three-part test, Recommendation)

Not created. If approved later they go in `docs/decisions/` using `ADR-000-template.md`.

| Candidate | Hard to reverse, surprising, real trade-off? |
|---|---|
| Activity matching rule (F-18) | Yes |
| Baseline versus tracking model (F-10) | Yes |
| Handling of incomplete baseline rows (F-09) | Yes |
| Official build-progress population (F-02, F-07) | Yes |
| Savings population (F-04) | Likely. Admin to confirm |
| Authentication provider and hosting (F-24) | Yes, already open |
| Placeholder and normalization map (F-06, F-31) | Partly. More a data specification |
| Snapshot trigger and timezone (F-26) | Yes, once decided |

## 7. Recommendation traceability

Each recommendation follows from the finding listed and is a proposal. None becomes a decision without the Admin's answer.

| Finding | Recommendation (short) | Decision | Does it decide something for the Admin? |
|---|---|---|---|
| F-01 | State the population in adoption KPIs | D-01 | No, proposal only |
| F-02, F-07 | State which KPI each exclusion applies to. Express the rule as a filter | D-02 | No |
| F-03 | Add "Done only, estimated" to the KPI table | D-03 | No |
| F-04 | Show population next to the savings figure | D-04 | No |
| F-05 | Decide the number of dimensions and the initial sharing value | D-05 | No, asks |
| F-06, F-11 | Per-field placeholder table from the workbook | D-08 | No |
| F-09 | Confirm the 51 rows, then choose a completion path | D-06 | No, asks |
| F-10 | Define "current value" | D-07 | No, asks |
| F-18 | Define matching and re-import policy | D-09 | No, asks |
| F-13 | Decide display of the 43 and the 29 | D-10 | No, asks |
| F-14 | Decide the evidence rule | D-11 | No, asks |
| F-12 | List MVP KPIs | D-12 | No, asks |
| F-15 | Define validity rule | D-13 | No, asks |
| F-16 | Keep both workload values | D-14 | No, asks |
| F-23 | Decide PIC source | D-15 | No, asks |
| F-26 | Define snapshot rules | D-16 | No, asks |
| F-20, F-21 | Check on workbook, decide entity relations | D-17 | No, asks |
| F-24 | Carry open decisions into TDD inputs | D-18 | No |
| F-27, F-28 | Correct steering after approval | D-19 | No, asks |
| F-08 | Define a state model | D-21 | No, asks |
| F-17, F-19, F-22, F-25, F-29, F-30, F-31, F-32 | Design notes for TDD | none | No |

## 8. Decision Required

Open. **None is answered in this report.** Options are listed without a preferred choice. Please answer by decision ID. A general "yes" will not be read as approval of any decision. Unanswered decisions stay open. An answer may be an option letter or your own wording.

| ID | Decision needed | Options | Related | Gates TDD |
|---|---|---|---|---|
| D-01 | Must every KPI definition state its population (for example adoption = over the 667 Done rows)? | A) Yes, always. B) Keep the SDD wording and rely on context. C) Other | F-01 | G1 |
| D-02 | Build progress and takeout rows. Which statement is intended? | A) Headline 667/813 = 82.0% includes the takeout/decom rows. The exclusion applies only to a labeled valid-candidate KPI 667/738 = 90.4%. B) The headline should exclude them (use 738). C) Other | F-02, F-07 | G1 |
| D-03 | Savings KPI definition in the SDD KPI table | A) Done rows only, labeled "estimated", as in SDD 3.6. B) Other | F-03 | G1 |
| D-04 | Population for estimated savings | A) All Done rows (33,683 min/month, estimate). B) Fully Automated rows only (24,750 by the calculation in F-04, estimate). C) Show both, none as headline. D) Other. In every option the figure is an estimate | F-04 | no |
| D-05 | Sharing and deployment | A) One dimension (Sharing Status). B) Two dimensions. Plus: initial sharing value after import is a copy of the source (667), or blank until Admin confirms, or other | F-05 | no |
| D-06 | Incomplete baseline rows (first confirm what the 51 `Assessment` rows are, from the workbook) | A) Baseline unchanged, completion as an audited override in tracking. B) Leave unclassified, no completion. C) Completion through a controlled correction import. D) Other | F-09 | G2 |
| D-07 | Tracking values after import | A) Tracking starts as a copy of imported status, dashboard reads latest tracking value. B) Tracking starts empty, dashboard reads baseline until updated. C) Other | F-10 | G2 |
| D-08 | Placeholder rules | A) Per-field table from the workbook, approved by Admin before schema work. B) Keep SDD wording only. C) Other. Also: can you provide the workbook (outside version control)? | F-06, F-11, F-07 | G3, G5 |
| D-09 | Activity matching and re-import | Matching key and re-import frequency are undefined. A) Define the rule after workbook duplicate analysis. B) Decide a key now. C) Other | F-18 | G4 |
| D-10 | NYT rows with a stopped application and rows with no listed reason | A) The 43 stay in the 667 denominator, add a second labeled figure. B) Keep as SDD 5.3 only. C) Exclude them from adoption. D) Other. For the 29: show "no reason recorded", or other | F-13 | no |
| D-11 | Evidence for adoption status | A) Admin judgement with a dated note, no automatic threshold. B) A defined threshold (for example no activity for N days). C) Other | F-14 | no |
| D-12 | Extra KPIs from the Knowledge document (% AO, target adherence, progress per Team QC and application, tool distribution) | Choose which are in the MVP, which later | F-12 | no |
| D-13 | Validity rule for actual triggered workload | A) Define a rule after the outlier profile from the workbook. B) Not in MVP. C) Other | F-15 | no |
| D-14 | Source versus computed workload when they differ | A) Computed value is authoritative. B) Source value is authoritative. C) Keep both, Admin decides per row. D) Other | F-16 | no |
| D-15 | PIC master | Source and visibility of names | F-23 | no |
| D-16 | Snapshot rules | Trigger (manual or scheduled), timezone, weekly close, monthly cut-off, late corrections, backfill, immutability | F-26 | no |
| D-17 | Automation entity and follow-up | Whether one automation can serve many activities (needs workbook), and whether an NYT follow-up is an issue | F-20, F-21 | G5 |
| D-18 | Open SDD items | Hosting, authentication provider/SSO, viewer access. Confirm they stay open until answered | F-24, F-28 | no |
| D-19 | Steering corrections | Whether to correct the attribution (F-27) and authentication wording (F-28), and when. This audit changed nothing | F-27, F-28 | no |
| D-20 | Proceed to TDD | A) Wait until G1 to G5 are closed. B) Start TDD on sections that do not depend on open decisions. C) Other | section 2.4 | n/a |
| D-21 | Terms and records | Accept, change or reject the wording in section 6.1. Whether, and when, `GLOSSARY.md` and any ADRs in `docs/decisions/` may be created | section 6 | no |

## 9. Limits

- No workbook. Row-level claims are Unverifiable: the identity of the 5 / 69 / 1 rows, placeholder fields, duplicates, outliers, the 51 `Assessment` rows, the 12 unlabeled FMC/Mobile rows, Job AO2 cardinality, the 10-minute workload gap.
- The Knowledge document is a summary of the workbook. Errors in the summary would not be caught here.
- Skills were run through the skill loader tool, not IDE slash commands. Behavior in the IDE chat is untested.
- Line numbers refer to the files as read in this session.

**STOP.** Waiting for your review and approval.
