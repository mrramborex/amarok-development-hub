# Phase 6D.6A — Globals editor foundation

Baseline: Test 35 user acceptance 32/32, develop 1ab1d3e. New isolated module only; no existing terrain or editor modifications.

Reference: https://github.com/BohemiaInteractive/DayZ-Central-Economy/blob/69c98ce6d86f05aa1c19484007e450b0a4718957/dayzOffline.chernarusplus/db/globals.xml (30 entries). Defaults are Chernarus revision-specific, not universal or guaranteed current. Type 0 integer and type 1 decimal editing; other types read-only. Unknown, duplicate, complex and mismatched entries preserved. Shared fail-closed XML validation; atomic value-only edits with stale selection checks. DOM serialization preserves structure, not exact source formatting. No schema certification.

Next: automated browser tests, then local-only UI with import, search, categories, original/default comparisons, explicit apply, undo/redo, warnings, unit conversions, synchronized meaningful visuals, nonmutating preview, export and mobile acceptance. Other terrain reference profiles require separate verification. No route exposed in this foundation phase.
