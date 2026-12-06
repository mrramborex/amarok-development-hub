# Phase 6D.5A.1 — Terrain sourcing and calibration
Target: stable ChernarusPlus 1.30 (project target, not an assertion of imagery freshness).
Official source: https://github.com/BohemiaInteractive/DayZ-Central-Economy
CE config: CETool/ChernarusPlus/chernarusplus.xml, world size 15360; background map.png.
Map asset: CETool/ChernarusPlus/map.png, blob 2baabefadd19f3604dd4a02ee219e12df913222d, 6349393 bytes. Last image change ebfb740a591cc082d352b953097f2e8dafb26608, 2023-11-07, CE revision 1.23. 2048 square resolution supplied by project planning, not independently decoded in this audit.
License: https://www.bohemia.net/community/licenses/arma-and-dayz-public-license-share-alike-adpl-sa — attribution, noncommercial, DayZ/Arma only, share alike. No map bytes copied or served. Confirm intended deployment is noncommercial and include attribution and license before enabling. XAM/iZurvive permission unconfirmed; do not hotlink or redistribute.
Provisional model: southwest origin, north-up, normalized u=x/width, v=1-z/height. Verify actual image extent, orientation and alignment using at least five independently measured landmarks distributed across the map; record errors in meters before enabling placement. At 2048 pixels nominal scale is 7.5 m/px; not a precision guarantee. No elevation inference.
Next: 6D.5A.2 map UI and schematic fallback; 6D.5A.3 explicit placement/drag proposals, preserve y/a and unrelated XML; 6D.5A.4 browser and landmark QA. Satellite/topographic layers remain pending licensed sources. No public version bump for this internal foundation.
