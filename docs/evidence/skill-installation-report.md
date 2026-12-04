# Skill Installation Report

Status: all six skills installed with agent target `kiro-cli`. Kiro CLI discovery and invocation could not be tested (CLI not installed). Kiro IDE compatibility is confirmed from Kiro documentation only.

## History

1. Attempt 1 with `--agent kiro` failed: `[SKILLS_INVALID_AGENTS] Invalid agents: kiro. fix: Did you mean kiro-cli?` Nothing was installed. No fallback to Antigravity.
2. Attempt 2 used `--agent kiro-cli` and succeeded (below).

## Commands executed

```
npx -y skills@latest add mattpocock/skills --agent kiro-cli --skill grill-with-docs --skill grilling --skill domain-modeling -y
npx -y skills@latest add DietrichGebert/ponytail --agent kiro-cli --skill ponytail -y
npx -y skills@latest add JuliusBrussee/caveman --agent kiro-cli --skill caveman -y
npx -y skills@latest add humanlayer/skills --agent kiro-cli --skill show-me -y
npx -y skills@latest add --help
```

The first command's console output was lost in the first batch run, so I confirmed it from `skills-lock.json` and the files on disk. Commands 2 to 4 were rerun with logs saved in `docs/evidence/logs/install-<skill>.log`. Those logs show "Installation complete" and "overwrites: Kiro CLI" (the skills were already present from the first batch run, so these were reinstalls). Security assessments for ponytail, caveman and show-me: Gen Safe, Socket 0 alerts, Snyk Low Risk.

## Installation status, paths, sources, commits

The installer copies files (not symlinks) into `.kiro/skills/`. `.agents/skills/` does not exist. No SKILL.md exists outside `.kiro/skills/`, so there are no duplicates.

| Skill | Status | Path | Source | Commit | Path in source repo |
|---|---|---|---|---|---|
| grill-with-docs | installed | `.kiro/skills/grill-with-docs/` | mattpocock/skills | 58af1d77d729302e277e034758973e42561a63f8 | skills/engineering/grill-with-docs |
| grilling | installed | `.kiro/skills/grilling/` | mattpocock/skills | 58af1d77d729302e277e034758973e42561a63f8 | skills/productivity/grilling |
| domain-modeling | installed | `.kiro/skills/domain-modeling/` | mattpocock/skills | 58af1d77d729302e277e034758973e42561a63f8 | skills/engineering/domain-modeling |
| ponytail | installed | `.kiro/skills/ponytail/` | DietrichGebert/ponytail | ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10 | skills/ponytail |
| caveman | installed | `.kiro/skills/caveman/` | JuliusBrussee/caveman | 41d4d9afb04a62a4ced3285326998b44895493b1 | skills/caveman |
| show-me | installed | `.kiro/skills/show-me/` | humanlayer/skills | 4d69d20f6e9b57b4fcf0d501ccfb1be961f0f329 | plugins/show-me/skills/show-me |

Commits and hashes are recorded in `skills-lock.json` at the workspace root (created by the installer).

Files per skill: every skill has a `SKILL.md`. Extra files: domain-modeling (ADR-FORMAT.md, GLOSSARY-FORMAT.md, agents/openai.yaml), grill-with-docs, grilling and show-me (agents/openai.yaml), caveman (README.md).

## Source provenance check

I fetched each `SKILL.md` from `raw.githubusercontent.com` at the locked commit and compared it to the installed file (line endings normalized). All six are byte-identical in content. No instructions were modified.

## Frontmatter

All six have valid frontmatter with `name` matching the folder name and a `description`. `grill-with-docs` and `show-me` set `disable-model-invocation: true`, so they run only when invoked explicitly (slash command). `grill-with-docs` tells the agent to call the `grilling` and `domain-modeling` skills.

## Kiro CLI discovery and invocation

Not tested. `kiro-cli` is not on PATH on this machine (only `kiro.cmd`, the IDE launcher), so no CLI discovery or invocation test could be run.

Expected, per Kiro docs (https://kiro.dev/docs/skills/): workspace `.kiro/skills/*/SKILL.md` is discovered by CLI and IDE. The installed layout matches.

Substitute check performed: structure, frontmatter and upstream identity (above). This is not evidence that the CLI loaded them.

## Kiro IDE compatibility

Not tested in the IDE UI. Per Kiro docs, workspace skills in `.kiro/skills/` are supported in the IDE and activate automatically from the description or via `/skill-name`. Same location as installed, so no extra configuration is expected for the IDE.

The skill catalogue of the agent session that ran this task listed no skills. That session started before installation, so it is not evidence either way.

Manual IDE verification (to do): open the Kiro panel, "Agent Steering & Skills", and confirm all six appear. Type `/` in chat and confirm the slash commands.

## Limitations and unresolved issues

- `kiro-cli` binary absent: CLI discovery and invocation tests are outstanding.
- Kiro CLI custom agents do not load skills automatically. They need `skill://.kiro/skills/*/SKILL.md` in the agent's `resources`. The workspace already has `.kiro/agents/*.md` (not touched here). Decide in the next phase whether to add that.
- The `ls -la .agents/skills` check in the task does not apply, because the `kiro-cli` target installs to `.kiro/skills`.
- The installer notes skills run with full agent permissions. Review before use.
- `docs/evidence/logs/install-*.log` contain terminal control characters. The first-run log for the mattpocock skills is not available.
- The workspace already contained `AGENTS.md`, `.kiro/steering/`, `.kiro/agents/` and `.kiro/specs/` before this task. None were created or changed here.
