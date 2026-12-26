# Phase 8B — Security and release readiness

8B.1 reuses the existing dependency audit and maintenance workflow. Collect current full and omit-dev npm audit reports, advisory IDs/URLs, affected ranges, direct/transitive relationships, proposed fixes and action runtimes. Compact evidence is emitted to logs and retained as security-triage.json. Missing audit evidence fails the dependency step. No automatic upgrades. npm omit-dev is a dependency classification, not proof of browser exposure or exploitability. Review actual usage and compatible fixes before 8B.2. Prior nine advisories are historical only. Production remains unauthorized.

## 8B.2 isolated remediation

Audit run 51964525547 reported 10 affected packages (1 critical, 6 high, 2 moderate, 1 low), nine omit-dev. npm proposes Astro 7.5.3 and Playwright 1.66.1. Qualify both in an ephemeral read-only checkout using Node 24, actual npm-generated lockfile, zero-advisory audit, existing build and browser acceptance. Candidate artifacts only; no deployment or dependency promotion. Performance and workflow/container compatibility must be verified before promotion, including deliberate lock checksum update. Eight action references require separate review. Static hosting reduces server-side exposure but does not establish exploitability or absence of risk.
