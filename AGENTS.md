# Amarok Development Hub — development continuity

Read docs/productivity-optimization.md and the current release acceptance checkpoint in docs/phase-8a-release-acceptance.md before proceeding. Use current GitHub evidence; do not infer a PASS from past status.

- Work on develop only unless the owner explicitly authorizes a release. No production deployment or weakening of gates.
- Prefer existing local scripts and GitHub Actions over AI-based inspection of test output.
- Read compact acceptance results and workflow job conclusions first; retrieve detailed logs only for failed or incomplete checks.
- Batch tightly related changes into a single reviewed commit. Do not cancel a still-needed acceptance run by pushing a new phase prematurely.
- Keep a compact checkpoint with exact commit, verified evidence, unresolved issues and the next phase.
- Keep full diagnostics for failure investigation. Missing, stale, cancelled or incomplete evidence is not PASS.
- No external AI service, API key, inference workflow, or paid AI automation is required for the deterministic checks.
