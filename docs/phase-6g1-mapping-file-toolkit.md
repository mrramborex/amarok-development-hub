# Phase 6G.1 — Mapping File Toolkit
User approved lightweight toolkit, all six utilities, no exclusions or additional instructions, 2026-12-07. Replaces full Composition Management; retired Mapping Studio remains retired. Baseline 117c18e: build 110, deployment 107, browser regression 79 passed. Retain existing internal project ID AMS and existing project slug composition-management to avoid breaking project URLs; visible names updated. Planned listing only, no working toolkit in this commit.

## Architecture
One browser-local file session, immutable original, format-specific adapters, shared normalized placement view with provenance, six diagnostics/conversion panels. No map editing, 3D rendering, remote upload or project management. Reuse existing validation, terrain bounds, classname registry; avoid changing existing editors. JSON first: documented Object Spawner Objects structure, finite XYZ/YPR, name and optional scale rules verified against source specification before implementation. XML mapgrouppos is distinct inspection adapter, not automatically equivalent to object spawning. DZE investigation only, use representative versioned samples; unsupported binary/JSON formats reject explicitly. No native DZE support promised. Reject duplicate JSON keys and nonfinite numbers; preserve unknown fields and original source. Start at 5 MiB/10,000 records as provisional testing limits; no silent truncation; benchmark before raising.

## Approved utility registry and delivery
- MFT-01 / 6G.2: file validator, shared load session and page foundation. Syntax/structure/finite vectors, required fields, optional scale and bounds, record-specific diagnostics.
- MFT-02 / 6G.3: dependency inspector. Exact reference matches, case variants, unknowns, raw model references, source provenance; never infer installed dependencies from missing names.
- MFT-03 / 6G.4: duplicates. Exact matching and configurable 3D proximity using spatial bins, no collision claims or automatic deletion.
- MFT-04 / 6G.5: comparison. Stable identifiers where verified, otherwise multiset exact matching, conservative unique candidate pairing, ambiguous matches explicitly unmatched. Count reconciliation and report.
- MFT-05 / 6G.6: terrain deletion inspector. Read-only; format-specific known records only; unsupported formats clearly blocked; never apply deletes. DZE requires independently verified schema and sample fixtures.
- MFT-06 / 6G.7: converter. Explicit supported source-target matrix after compatibility verification; no assumed equivalence between XML loot groups and object placement. Preview losses, block unsafe conversions, preserve source, new filename, round-trip tests.
- 6G.8: integration, performance, mobile and acceptance.

## Acceptance rules
Usability first, clear navigation, meaningful diagnostics, no false deployment certification, no unsupported dependency or collision claims, explicit confirmation for lossy exports. Preflight tests, batch changes, three-browser regression, manual checkboxes with Mark All as PASS and observations. No full composition editor or Mapping Studio revival. No production merge. New documentation/registry commit requires CI verification.
