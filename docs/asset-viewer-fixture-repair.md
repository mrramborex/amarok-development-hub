# Regression 74 — corrupted image fixture repair

Chromium full interface passed; Firefox timed out on disabled Enlarge Apple button; WebKit not reached. Independently parsed PNG chunks: old IDAT stored CRC efa35f5b, calculated efa2a75b. Replace with newly generated 64x64 RGB PNG and explicitly verify browser-decoded dimensions before clicking enlarge. Keep separate HTTP 404 fixture and original broken-image assertions. No application code, workflows, error gates or timeouts changed. CI verification pending.
