# NOVA Web Radar — Map-source status audit

Audit date: 2026-12-13  
Target branch: `feature/web-radar-pc-phone-sync`  
Related PR: https://github.com/538hvg/nova-delta-assistant-v2/pull/4

## Current external map-source findings

### 1. TH.GL interactive map — current cross-check candidate, not an import source

The six Operations map pages below all report a live map and a last map update of 2026-12-10:

| NOVA map | External page |
|---|---|
| 零号大坝 | https://deltaforce.th.gl/maps/Zero%20Dam |
| 长弓溪谷 | https://deltaforce.th.gl/maps/Layali%20Grove |
| 巴克什 | https://deltaforce.th.gl/maps/Brakkesh |
| 潮汐监狱 | https://deltaforce.th.gl/maps/Tide%20Prison |
| AZ3 核电站 | https://deltaforce.th.gl/maps/AZ3 |
| 航天基地 | https://deltaforce.th.gl/maps/Space%20City |

The site describes its Delta Force tool as an interactive map/database product, and its own release notes include two useful map-maintenance records:

- 2026-10-11: the layered maps for Zero Dam and Space City had in-game building/floor labels localized, including Underground Passage, Material Transport Passage, Underground Excavation Area, Central Command Building and Floors 1–4.
- 2026-10-08: 30 stray zipline markers outside Space City were removed because those ziplines no longer exist in the game.

These are useful signals for visual cross-checking and for rejecting obsolete objects. They do **not** establish that every marker is correct for the Chinese server, that every marker belongs to the current mode, or that its coordinate system matches NOVA.

**Integration rule:** use TH.GL as a manually inspected secondary reference only. Do not scrape, bulk-copy, redistribute, or promote its map images, POI coordinates, or route geometry into NOVA without confirmed reuse permission and independent current-client verification. A page's “last map update” date is not proof that each individual point is valid.

### 2. Official mapswiki — map-family reference, but season warning blocks coordinate promotion

Official page: https://www.playdeltaforce.com/events/mapswiki/ja/index.html

The page lists all six relevant map families: Zero Dam, Layali Grove, Space City, Brakkesh, Tide Prison and AZ3. It also has map/mode selectors and floor-switch UI. However, the page explicitly warns that its coordinates are continuously updated and that the currently displayed coordinate data is for the **Asara season**.

Because NOVA's target baseline is Aurora / S12, this page is not an acceptable source for direct S12 POI coordinate import. It may help identify terminology and historical map-layer organization, but each candidate must be rechecked against a current S12 client image before promotion.

Legacy Tencent map-tool entry: https://df.qq.com/cp/a20240729directory/  
The legacy endpoint could not be independently opened by the current web retrieval path during this audit. Do not infer the current tile path, dimensions, or availability from an unverified URL pattern.

### 3. Other third-party map viewer — excluded from asset extraction

DF3dMapTool repository: https://github.com/MapleEve/DF3dMapTool

Its README describes six bundled maps and an encrypted DMAP package, but its copyright notice states “All rights reserved” and restricts redistribution/extraction outside its own program. NOVA must not decrypt, extract, copy, or redistribute its bundled map packages or basemaps. The repository is not a lawful shortcut for filling missing NOVA imagery.

## NOVA branch and release state at audit time

- PR #4 remains open and draft; branch: `feature/web-radar-pc-phone-sync`.
- Head commit audited: `66adb94a3328e8d33a5c1d8b87a065a285906ce7`.
- GitHub Actions Web Radar validation run #779 completed successfully. Its steps include server/route/vision/browser syntax, six-basemap audit, floor-layer audit and strict-audit tests, minimap vision tests, research-lead validation and sync/persistence smoke tests.
- Android build run #938 also completed successfully. This is a CI build result, not proof of real-device gameplay stability or accurate live positioning.
- The checked-in floor manifest is still the original 24-layer registry. The 27-layer integration package exists outside the branch and has passed local image decode, dimension, SHA-256 and ZIP-integrity checks, but the files have not been committed to GitHub.
- The six default JPEG basemaps remain absent from the branch. The 27-layer WebP package does not replace that separate six-image set.
- Every packaged map layer remains `PENDING` calibration. This audit adds no POI coordinates and no route edges.
- The existing 18 Zero Dam community-reference spawn/extraction points remain community-sourced, not NOVA-verified.

## Rules for the next research batches

1. Keep source image, point data, current-season validity, and route connectivity as separate evidence fields.
2. Never mark a point current merely because the map page itself is live or recently updated.
3. Keep mode-specific and event-specific coordinates isolated. Expired or limited-time mechanics do not enter the permanent route database.
4. Keep coordinates scoped to the exact map image, building and floor. Do not join floors until the transition is independently verified.
5. Use only authorized images and datasets. If permission is unknown, preserve a link and manual verification note rather than copying the asset.
6. A route edge requires verified walkability, direction, access condition and mode/version; a sequence of POI markers is not a route.

## Audit conclusion

TH.GL is now a useful current secondary reference for six-map visual reconciliation, especially the Zero Dam and Space City layered-map terminology and the removal of obsolete Space City ziplines. It is not cleared as a redistribution source. The official mapswiki is a stronger provenance source but its own page currently labels its coordinate baseline as Asara, so its coordinates must not be treated as Aurora / S12 data. NOVA's immediate engineering blocker remains asset deployment: install the separately audited 27-layer package into the correct branch together with its manifest, while keeping the six missing JPEG basemaps and all calibration/POI/route work clearly unresolved.
