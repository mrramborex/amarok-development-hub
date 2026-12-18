# Phase 8A — V1.0.0 website acceptance

Feature freeze recommendation: no new major features; fix verified defects only.
Previous reference: 514933c6a2688e1cc35f539ef26ead501ad036b9. Production branch and public release settings remain untouched.

## Acceptance gates

- Existing build, content, XML, classname, mapping and terrain regression suites pass.
- All expected generated pages match the project, announcement, community and tools registries.
- Static output retains Glacier Blue, approved branding, language, title, navigation and development-preview identification.
- Browser regression passes Chromium, Firefox and WebKit at the configured viewports.
- Manual review: homepage, mod library, project pages, documentation, updates, community and resources.
- Manual review: configuration workshop, workspace, validator, economy, types, events, spawnable, positions, globals, classnames and mapping toolkit. Check import, edits, validation, export and invalid input where applicable.
- Terrain: all four maps, selector placement, coordinate controls and fallback behavior.
- Classnames: compact list default, selected details, gallery, favorites, collections and replacement.
- Mapping: validator, dependencies, duplicates, comparison, deletions, conversion; preserve original input.
- Mobile: no clipping, navigation usable, controls readable; desktop equivalents.
- Mandatory performance gate accepted and preview deployment verified.

## Release carryover (not waived by Phase 8A)

Nine previously reported dependency vulnerabilities require current triage; GitHub Actions runtime and npm cache compatibility; external link/image warnings; Workshop initial snapshot/manual refresh; default-branch scheduling; custom domain and HTTPS; actual failed GitHub deployment job skip test remains unverified (isolated process rejection verified). Overall runner savings not demonstrated. No production release until separate release approval.

Automated output checks do not replace manual functional or visual acceptance.

## Phase 8A.3 — XML editors and configuration utility interfaces

Run `node scripts/test-xml-utilities-acceptance.mjs` after dependencies and Playwright browsers are installed. Eight scenarios per engine (24 total) exercise the actual local UI and downloads, with artificial fixtures only. Covers workspace, workshop, validator, economy, types, events, spawnable and positions. Globals remains covered by `test-globals-interface.mjs`. The browser workflow retains both public and XML acceptance JSON reports. Phase 8A.2 reported 40/45: search oracle assumed phrase matching instead of token matching and Firefox matched Astro dev-toolbar headings; both test expectations corrected, pending rerun. No website content or behavior changes. These checks are not DayZ server compatibility certification.

## OPT-01 continuity checkpoint (2026-12-18)

Commit `47a8a95e8feefce22c4c299f04c74ddcc113eefd`: build run 189 succeeded; browser run 158 completed with public 45/45 and XML utilities 21/24. All three XML failures were caused by reading the hidden comparison panel before opening it. The test now opens that panel and verifies the visible result. Re-verification required. Resume 8A.4 only after both suites and other gates pass. OPT-01 adds compact reports in the existing browser workflow, not a new job or a reduced test suite. See `docs/productivity-optimization.md`.
