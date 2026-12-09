# Phase 7C.1 — Website Performance Audit

Verified baseline d02402c: build 149 (39s), deployment 146 (70s), regression 118 (282s) all successful. These are workflow run start-to-update durations, not visitor timings. Validated compressed preview artifact 44,682,573 bytes. Tracked public assets 3,397,667 bytes (branding 1,175,896; showcases 2,220,654; classname seed 1,117). Master logo 1,158,756 bytes; hero WebP 434,426 bytes; seven shared CSS files 23,408 bytes. Generated Chernarus PNG 6,349,393 bytes; Livonia accepted 3072px PNG 20,846,240 bytes, after 4096px candidate exceeded limit. Build log confirms full provider catalog 15,653 records, 15,453 image candidates, eight verified official sources. Earlier responsive test catalog 404 is a test-environment warning, not proof of deployment failure.

## Measurement system

Separate on-demand performance audit workflow (initial push triggered by audit code changes) builds actual dist and measures eight representative routes at mobile and desktop widths, cold Chromium contexts, local static uncompressed HTTP, external requests blocked. Reports complete dist inventory, resource sizes, navigation timing, observed LCP/layout shift, HTTP and JS errors, blocked external hosts, JSON and Markdown artifacts. These are controlled lab samples, not real-world Core Web Vitals or Lighthouse scores. No arbitrary performance thresholds before baseline. Existing build, deploy and cross-browser acceptance gates unchanged. New audit results pending.

## Optimization sequence

7C.2: preserve master PNG, generate lightweight header and favicon; evaluate terrain compression and image loading with coordinate/quality safeguards; measure catalog deferral and image sizes. 7C.3: review eager classname catalog acquisition and duplicated page scripts/styles; maintain local processing. 7C.4: inspect duplicate builds, dependency locking/caching and workflow reliability; no removed regressions. 7C.5: generated catalog availability diagnostics, deprecation review, recurring audit as appropriate. 7C.6: compare measured results and owner acceptance. Glacier Blue and approved branding unchanged. No production merge.
