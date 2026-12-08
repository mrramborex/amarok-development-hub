# Phase 7B.2D — Final integration acceptance

## Automated evidence

Baseline `456a6bdb1c7c9d9ae8064a65c9d8858cf922b8ad`: development build 138, preview deployment 135, cross-browser regression 107 all succeeded. Regression run 48126960194 completed in 4m20s and reported 459/459 route/viewport/browser combinations (51 routes, 3 viewports, 3 engines). This is automated evidence, not owner acceptance. Browser regression 106 also passed after classname favorite synchronization correction.

## Owner acceptance — Website Test 45

Preview: https://mrramborex.github.io/amarok-development-hub/

Use disposable example data, not production configuration. Check each item actually observed; unchecked means not confirmed. Use browser resize for mobile menu if testing on desktop, or test on phone. Do not mark unavailable checks passed. Report failures and observations separately. No required downloads.

- [ ] Homepage loads in Midnight Brass
- [ ] Developer Tools link visible in desktop navigation or expanded mobile menu
- [ ] Mobile menu opens and closes correctly (if testing on desktop, resize browser)
- [ ] Mod Library opens from navigation
- [ ] Project detail opens and retains Developer Tools navigation
- [ ] Roadmap opens
- [ ] Community opens
- [ ] Resources opens
- [ ] Documentation Center opens from resource/footer link
- [ ] Changelog opens from relevant link
- [ ] Development Updates opens
- [ ] Developer Tools directory opens
- [ ] Local Text Workspace opens
- [ ] Configuration Workshop opens
- [ ] XML & JSON Validator opens
- [ ] Economy Inspector opens
- [ ] Types.xml Editor opens
- [ ] Events.xml Editor opens
- [ ] Spawnable Types Editor opens
- [ ] Event Spawn Positions Editor opens
- [ ] Globals.xml Editor opens
- [ ] Classname Management opens
- [ ] Mapping File Toolkit opens
- [ ] Related Utilities panel starts collapsed
- [ ] Related Utilities expands and collapses
- [ ] Events Editor links to Event Spawn Positions Editor
- [ ] Related Classname Management link opens a separate tab
- [ ] Original workspace text remains intact after opening related tab
- [ ] Mapping File Toolkit retains all six utilities
- [ ] Event Spawn Positions Editor retains terrain and coordinate controls
- [ ] Classname Management retains library and Asset Viewer
- [ ] No horizontal page overflow at tested screen size
- [ ] Navigation and controls remain readable and touch-friendly
- [ ] No unexpected errors or loss of existing functionality

## Known observations and carryovers

Responsive dev-server log included a 404 for `/classnames/asset-candidates.json` (not prepared by that test script); deployed asset viewer failure not established. Investigate generated catalog availability and dependency deprecation warnings in Phase 7C. Responsive checks are not a full accessibility audit or physical device certification. Keep existing registry carryovers and release checks unchanged. No production merge or custom domain activation.

## Acceptance gate

Record actual owner-submitted Test 45 counts only after feedback; then mark the integration milestone accepted and proceed to Phase 7C. This commit prepares acceptance, not owner sign-off.
