# Phase 7B.2A.2 — Container Firefox HOME correction

Regression 102 at b150e78: container initialization, Node setup, npm installation and Chromium smoke check succeeded. Firefox refused root execution with HOME=/github/home owned by pwuser; browser log explicitly recommends HOME=/root. Set HOME=/root only for browser smoke and full regression steps; retain checkout/setup-node environment and cleanup. Keep all three browsers, version check, job caps and existing tests. No website changes. Build 133 and deployment 130 passed; replacement CI pending. No production merge.
