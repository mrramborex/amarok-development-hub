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

## Phase 8A.4 — Terrain Engine & Classname Management (2026-12-25)

OPT-01 verified: commit `6c86faca35a03761baa1d544ae498bfe34edb8ac`, build #190 and browser #159 both succeeded. Public 45/45 and XML 24/24 are implied by the mandatory compact gate. Existing classname and Asset Viewer browser acceptance passes in the same workflow; retain its full checks (search, import/export, favorites, collections, replacement, list-first gallery and responsive layout). Added 21 terrain UI scenarios (7 per Chromium, Firefox, WebKit): four official reference images and bounds, coordinate/zoom/grid/measurement controls, blocked-image fallback, mobile selector layout. Use existing verified terrain preparation and existing browser job. Compact summary now requires the terrain report. Imagery calibration remains provisional; visual alignment is not certified. Production domain changes remain reserved for approved production configuration; official URL may be recorded and assessed earlier. Next: 8A.5 mapping toolkit after new run passes.

## Phase 8A.5 — Mapping Toolkit Acceptance

8A.4 accepted: build #191 and browser #160 rerun succeeded, 90/90 compact scenarios. The existing full mapping UI regression now emits commit-bound acceptance evidence for each of three engines, with failures retained and nonzero exit on any failure. No duplicate browser job or reduced assertions. Covers validation, dependencies, duplicates, comparison, DZE deletion and conversion, confirmation, shared input, responsive layout and routing. Existing tests verify download filenames, not full exported payloads; in-game equivalence remains unverified. Next: 8A.6 after CI acceptance.

## Phase 8A.6 — Responsive and cross-browser final acceptance

8A.5 accepted: build run 51954170896 and browser run 51954170859 succeeded (93/93 compact results). Reuse the existing responsive suite without reducing assertions or adding a browser job. Record each of 459 route/viewport/browser combinations (51 routes, three viewport sizes, three engines) in the commit-bound compact report. The expected count is a release inventory gate and must be deliberately updated if routes change. Existing keyboard, navigation, branding, theme, overflow and related-tool assertions remain mandatory. This is emulated viewport testing, not physical device certification or a complete accessibility audit. Next: 8A.7 after CI passes.

## Phase 8A.7 — Final website acceptance baseline

8A.6 accepted at `2164b97cb48c50b0f7e991c479821f41e4278bc0`: build run 51957491468 (build, performance audit, preview build and deploy all successful), browser run 51957491450 (552/552 mandatory compact scenarios). Freeze this tested commit as the automated website acceptance baseline. See `docs/phase-8a-acceptance-baseline.json` for machine-readable evidence. This closes automated Phase 8A acceptance, not final manual release-candidate review, security triage, physical device certification, or production authorization. Existing CI remains mandatory. Next: 8B security and release readiness; carryover issues above remain open. No production or website code changes.
