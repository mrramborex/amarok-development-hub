# ADH Productivity Optimization — OPT-01

## Audit and permanent rules

The repository already uses six GitHub workflows, a locked dependency file, built-in prebuild tests, three browser engines, performance gates, preview artifact integrity and maintenance automation. Retain these. Do not create duplicate jobs, re-read all source files for routine status, or repeat passed tests manually. Keep full artifacts for debugging.

- ADH-OPT-001 Automation-first: run existing deterministic checks through GitHub.
- ADH-OPT-002 Minimal AI usage: no model calls in routine CI; no guarantee of zero ChatGPT usage during interactive work.
- ADH-OPT-003 Compact diagnostics: aggregate repeated browser failures and keep counts, commit and precise failure reasons.
- ADH-OPT-004 Batch related changes: one atomic develop commit when practical; confirm required workflows before starting the next phase.
- ADH-OPT-005 Persistent continuity: keep exact evidence and next phase in the release acceptance checkpoint, update it at phase boundaries.
- ADH-OPT-006 Reuse tests, workflows, fixtures and existing dependency caches.
- ADH-OPT-007 Inspect unsuccessful checks first. Use full job logs only as needed.
- ADH-OPT-008 Preserve quality and all gates, no production changes without authorization.

## Routine no-AI status check

Open https://github.com/mrramborex/amarok-development-hub/actions and select the newest develop build and browser run for the latest commit. Read the browser job summary (Compact release acceptance) and the build, performance and preview job conclusions. The acceptance artifact contains both original JSON reports and compact-release-summary.json/md. Missing or invalid reports never pass. Report delivery is automated and does not call ChatGPT.

With a local clone and Node installed, run `node scripts/summarize-release-acceptance.mjs path/to/extracted/artifact` to summarize downloaded reports without AI. For a commit-bound local check use GITHUB_SHA set to the exact commit. Optional GitHub CLI workflow status: `gh run list --branch develop --limit 5 --json databaseId,headSha,name,status,conclusion,url` (requires installed/authenticated gh; no mandatory download).

## Acceptance state

Baseline before OPT-01: build #189 PASS; browser #158 public 45/45, XML 21/24. The one repeated workshop test issue was a closed details panel. Correct the test, not the website. Rerun on develop. Resume Phase 8A.4 terrain and classname acceptance only after outstanding acceptance is verified. Production main remains untouched.

No measured token or runner savings claimed; the compact summaries reduce required AI context and repeat investigation. GitHub's separate runner allowance still applies.
