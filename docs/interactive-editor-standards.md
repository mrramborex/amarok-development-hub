# Permanent interactive editor standards

All current and future structured editors must use meaningful visual controls, synchronized with validated input fields. Bounded probabilities and percentages use sliders; unrestricted quantities and coordinates use precise inputs rather than arbitrary caps. Show time/distance conversions, min/max ranges, flag states, original comparisons, accessible validation icons, and a nonmutating live XML preview. Do not silently apply changes. Respect unknown values, missing fields, theme and mobile accessibility. First retrofit: types.xml, events.xml, cfgspawnabletypes.xml. Future positions/globals editors must implement relevant visuals. Raw text workspace, inspector and validator receive appropriate visual aids in a subsequent usability pass, not unrelated sliders. V0.4.14 workflows 44/41/14 passed; website Test 27 not submitted. V0.4.15 includes eight new browser assertions per engine, pending verification.

## Quality-of-life policy
Every phase must consider reduced repetitive actions, accessible visual feedback, practical explanations, unit conversions, reversible edits, helpful diagnostics and responsive controls. Website Test 27A passed 28/28; build 45, deployment 42 and regression 15 passed (279 assertions). V0.4.16 retrofits four foundational utilities. Comparisons deliberately show bounded contiguous changed regions, not a complete diff. Diagnostic jumps only appear when parsers supply valid line locations. Economy results are structural, not schema certification. Test 27 remains separately unconfirmed.


## V0.4.16 corrective verification
Website Test 27B reported 28/28 PASS. Original build 46 and deployment 43 failed because management-data.mjs rejected alphanumeric test ID 27A; browser regression 16 passed 315/315. Correction permits positive integer IDs and canonical positive integer + 1–3 uppercase letter suffixes, preserves historical records and duplicate detection, and adds 20 identifier assertions to prebuild. Keep utility overhaul active until corrective deployment and regression are verified. No bulk editing changes in this corrective commit.


## Phase 6D.4B
V0.4.16 corrective verification complete: build 47, deploy 44, browser 17 passed, 315 browser assertions and 20 management assertions. V0.4.17 bulk editing targets seven categories of existing numeric attributes only. Fixed range 0–1; relative range −100% to +10000%, six decimal rounding; out-of-range proposals rejected. Missing targets counted per parent, invalid existing fields counted per field. Explicit preview, confirmation, stale-check before mutation. Sliders and preset adjustment buttons are synchronized with the text value. No preset, marker, classname, or structural bulk changes. Fourteen new browser assertions per engine configured. Standalone Test 27 remains unconfirmed.


## Universal usability acceptance gate (Phase 6D.6D)
User requirement: every new website feature must be easy to use, difficult to misuse, easy to understand, and a meaningful quality-of-life improvement. Provide clear task order, plain-language explanations alongside technical names, units and reference values, sensible controls, visible validation, explicit application, reversible or recoverable changes, accessible feedback, responsive layouts, and safe handling of unknown data. Avoid unnecessary clicks and arbitrary sliders. Test realistic beginner mistakes and common workflows; distinguish implementation from verified acceptance. Apply to all future website features, not only XML editors.
