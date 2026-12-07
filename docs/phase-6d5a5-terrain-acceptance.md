# Amarok Terrain Engine — acceptance checkpoint

Baseline: V0.4.18 development preview; implementation commit 97ff41f5b60945f2fb11689c4562d2c6304d72ee.
Editor: https://mrramborex.github.io/amarok-development-hub/tools/positions-editor/

## Acceptance evidence
User-confirmed manual checks: Test 30 18/18, 31 24/24, 32 36/36, 32B 16/16, 33A 40/40, 33B 38/38, 33C 49/49; 221 cumulative passing checks (including repeated regression checks). Marker label overlap reported during Test 32 was corrected and retested in 32B. Latest implementation build 60, preview deployment 57 and cross-browser regression 30 all passed. These workflow results do not imply automated coverage of every manual interaction.

## User guide
Load a UTF-8 cfgeventspawns.xml working copy (maximum 5 MiB) from a local file or pasted XML. Search event names, choose a group and position, edit existing coordinate attributes, inspect the proposed and original markers, apply changes, review and export a separate working copy. Missing attributes are preserved; map inspection does not directly edit XML. Unapplied or stale edits block export. Refresh loses the in-memory working document; export important changes first.

Desktop (1100 CSS pixels and wider): editor left, terrain right, default 30/70 split; presets 25/30/40/50 percent, slider and draggable divider; minimum editor width 280px. Keyboard divider: arrows +/-1 percentage point, Shift +/-5, Home/End minimum/maximum. Hide/show preserves working state; Restore layout resets layout only. Local browser key adh-positions-workspace-v1 stores width and collapsed state, not XML.

Smaller screens: Editor / Map / Export navigation; working XML and map state survive view switching. Refresh opens Editor. Desktop preferences are restored at desktop width.

Map: wheel and buttons zoom, drag pans, touch pinch zooms, arrow keys pan and +/- zoom; reset returns to full world. Brightness default 140% (80–200%), grid opacity 35% (0–100%), zoom 1–48x. Go to X/Z checks bounds. Measure two points for horizontal distance; copy inspected coordinates; fullscreen toggle; schematic fallback and independent schematic plot. Gray existing markers, blue original and brass proposed; coincident positions use blue ring and brass center. Label collision avoidance may hide labels where no suitable placement exists.

## Architecture and limitations
src/pages/tools/positions-editor.astro manages working document and responsive views. src/components/TerrainMap.astro supplies map UI; src/lib/terrain-map.mjs handles rendering and interactions; terrain-engine.mjs handles coordinate transformations; positions-editor.mjs handles XML operations. No new external JavaScript dependency or runtime external map service. World reference 15360 x 15360 metres, X east and Z north; Y is elevation when provided; angle illustration is mathematical and not verified game facing.

Official unmodified 2048x2048 ChernarusPlus reference image, CE revision 1.23, pinned source commit ebfb740a591cc082d352b953097f2e8dafb26608, CETool/ChernarusPlus/map.png. Build-time acquisition and same-origin serving; schematic fallback on errors. Source: https://github.com/BohemiaInteractive/DayZ-Central-Economy/blob/ebfb740a591cc082d352b953097f2e8dafb26608/CETool/ChernarusPlus/map.png . Attribution and ADPL-SA notice remain in UI. Noncommercial preview scope; commercial use requires separate clearance. See https://www.bohemia.net/community/licenses/arma-and-dayz-public-license-share-alike-adpl-sa . Alignment with 1.30 is not certified; imagery cannot validate elevation, collision or spawn suitability. Verify in game.

## Release and next steps
All 20 approved workspace features manually accepted. Final release/version consistency review and Test 34 remain pending. Proposed V0.4.19 is not yet applied. Future optional improvements: higher-resolution/current imagery with permission, location overlays, direct map selection and confirmed coordinate transfer, add/duplicate/remove positions, additional terrains and group overlays. Next original developer tool: Phase 6D.6 Globals Editor.
