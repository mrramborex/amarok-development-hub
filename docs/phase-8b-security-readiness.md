# Phase 8B — Security and release readiness

8B.1 reuses the existing dependency audit and maintenance workflow. Collect current full and omit-dev npm audit reports, advisory IDs/URLs, affected ranges, direct/transitive relationships, proposed fixes and action runtimes. Compact evidence is emitted to logs and retained as security-triage.json. Missing audit evidence fails the dependency step. No automatic upgrades. npm omit-dev is a dependency classification, not proof of browser exposure or exploitability. Review actual usage and compatible fixes before 8B.2. Prior nine advisories are historical only. Production remains unauthorized.

## 8B.2 isolated remediation

Audit run 51964525547 reported 10 affected packages (1 critical, 6 high, 2 moderate, 1 low), nine omit-dev. npm proposes Astro 7.5.3 and Playwright 1.66.1. Qualify both in an ephemeral read-only checkout using Node 24, actual npm-generated lockfile, zero-advisory audit, existing build and browser acceptance. Candidate artifacts only; no deployment or dependency promotion. Performance and workflow/container compatibility must be verified before promotion, including deliberate lock checksum update. Eight action references require separate review. Static hosting reduces server-side exposure but does not establish exploitability or absence of risk.

HF1 run 51965094281: candidate 5 affected packages (2 high, 3 moderate, zero critical). Remaining chain Astro > SVGO > css-select > css-what/domutils. Reject npm downgrade suggestion because older Astro has known advisories. HF2 queries actual registry versions, requires patched css-what >=8.1.0 and domutils >=4.0.3, and tests scoped overrides in isolated candidate only. Registry availability and compatibility unverified; zero audit and existing acceptance gates unchanged. No promotion.

HF2 run 51965615876: 3 moderate, zero high/critical/low. Registry confirmed SVGO 4.1.0 directly requires css-what ^7.0.0 as well as css-select ^6.0.0. HF3 adds scoped direct SVGO css-what override to 8.1.0 (registry latest), retaining nested overrides. Cross-major API compatibility remains unverified; no gate relaxation or promotion.

HF3 run 51966159138: zero audit findings, candidate build and static acceptance passed, browser installation passed; browser suite blocked by hardcoded Astro CLI path. HF4 resolves CLI from installed package bin metadata across seven test entrypoints; existing assertions unchanged. Candidate performance qualification remains pending after browser success.

HF4 run 51967574127: zero audit findings; 603 core browser assertions and all globals interfaces passed. Classname acquisition returned HTTP 503 for Livonia and Sakhal mapgroupproto; strict 8-source assertion failed (6/8). HF5 adds bounded transport-only retries (four attempts, 1/2/4s delays), preserves exact pinned byte/blob checks and 8-source acceptance, adds three mocked retry fixtures. No browser assertion retries or promotion.
