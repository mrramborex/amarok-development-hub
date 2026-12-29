# Amarok Development Hub — development continuity

Read docs/productivity-optimization.md and the current release acceptance checkpoint in docs/phase-8a-release-acceptance.md before proceeding. Use current GitHub evidence; do not infer a PASS from past status.

- Work on develop only unless the owner explicitly authorizes a release. No production deployment or weakening of gates.
- Prefer existing local scripts and GitHub Actions over AI-based inspection of test output.
- Read compact acceptance results and workflow job conclusions first; retrieve detailed logs only for failed or incomplete checks.
- Batch tightly related changes into a single reviewed commit. Do not cancel a still-needed acceptance run by pushing a new phase prematurely.
- Keep a compact checkpoint with exact commit, verified evidence, unresolved issues and the next phase.
- Keep full diagnostics for failure investigation. Missing, stale, cancelled or incomplete evidence is not PASS.
- No external AI service, API key, inference workflow, or paid AI automation is required for the deterministic checks.

## Release First — owner approved 2026-12-28

V1.0 launch is the priority. Freeze features and nonessential infrastructure work until V1.1. Preserve accepted 8A evidence (552/552) and exact HF8 candidate qualification; only rerun gates required by actual changes. Follow the HOI4 War Room model: develop preview separate from approved production; no public launch without owner approval.

- 8B: finish essential security integration atomically, including exact lock, runtime compatibility and durable checksum-verified terrain source. Reuse staged 8B.4 patch; do not apply alone. Current active dependencies remain unchanged until qualified. No permission escalation or weakening of gates.
- 8C (parallel): prepare custom domain amarokdevhub.com (owner confirms purchase through Cloudflare on 2026-12-29), production base path, DNS/HTTPS and separate preview. Do not change DNS or publish until hosting target and owner authorization are confirmed. Ownership and registrar are now owner-confirmed; verify DNS and production hosting separately. GitHub Pages settings must be verified before choosing production hosting configuration.
- 8D: final production candidate checks, release content and owner walkthrough.
- 8E: owner-approved V1.0 launch and live verification.
- V1.1 backlog: optional runner optimization, additional automation, new features and nonessential infrastructure refinements. No new subphase unless it resolves a concrete release blocker.

Current blocker: promotion bundle artifact 18074249195 expires 2027-01-27; preserve exact bytes and qualify authorized durable CI-readable storage. Prefer existing GitHub infrastructure; no paid services or public artifact release without approval. See docs/phase-8b-security-readiness.md for evidence. Domain preparation is independent of this blocker.
