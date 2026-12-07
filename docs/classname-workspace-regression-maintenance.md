# Regression maintenance — workspace navigation

Regression 73 passed 603 core assertions and all Globals browser interfaces, then failed in Chromium because Clear imported sources belongs to Import & Compare, while the test was in Favorites & Exports. Audit mapped every interaction in the current classname acceptance test to its containing workspace; the backup/clear/restore sequence lacked two workspace transitions. Correct both transitions in one change. Keep original assertions and timeouts, no suppression or workflow disabling. The application is unchanged. New CI remains required.

Development practice: review all affected end-to-end actions after changing layout or navigation, batch related fixes, and use isolated preflight testing where available before pushing to develop. Do not report a phase as fully accepted before required checks pass.
