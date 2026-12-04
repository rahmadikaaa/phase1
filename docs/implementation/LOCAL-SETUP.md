# Local setup notes

This package intentionally contains no application runtime dependencies yet. Phase 0 is a configuration and collaboration smoke test. After Admin approves Phase 1, initialize the application stack from the reviewed TDD.

Recommended initial Git sequence:

```bash
git init
git add .
git commit -m "chore: initialize ITSMOps agent harness foundation"
```

Before pushing, confirm the source workbook and any sensitive operational data are not accidentally staged. Add appropriate `.gitignore` rules before importing real datasets.
