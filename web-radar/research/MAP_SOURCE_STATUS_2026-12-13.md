# NOVA Web Radar — Map-source status audit

Audit date: 2026-12-14  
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


## Library map-asset recovery sweep — 2026-12-13

A further visual review batch inspected 35 previously unclassified image uploads from the Library (older November uploads and numeric WebP uploads dated 2026-12-02 through 2026-12-06). None qualified as a clean map overview or floor-layer base image. The batch consists of screenshots, terminal/app captures, and unrelated non-map images; no candidates were added to the map manifest.

Previously recorded classifications remain:
- Space City overview: `1000013097.webp` (already integrated in the 27-layer recovery package).
- Brakkesh overview: `1000013102.webp` (already integrated).
- Tide Prison overview: `1000013101.webp` (already integrated).
- `1000013100.webp`: byte-identical duplicate of the Space City overview; excluded.
- `1000013074.webp`: gameplay screenshot, not a clean base layer; excluded.
- The five-image v0.9 sample batch (`1000012886.webp`, `1000012888.webp`, `1000012889.webp`, `1000012890.webp`, `1000012892.webp`) was already classified as browser/GitHub/NOVA screenshots; excluded.

This sweep found no new authorized map image that can fill the missing Zero Dam, Longbow Valley, or AZ3 overview slots. It does not prove that every possible file in every external source has been reviewed; it narrows the remaining recovery pool in the user's current Library. Do not repurpose personal photos or terminal screenshots as map imagery.

## Latest CI and branch snapshot after the source-audit commit

- Source-audit commit: `c2d8ecc8463717ba8d53f81254466fef031846ec`.
- Web Radar validation PR run #781 and push run #780: completed successfully.
- Android debug build run #939: completed successfully, including unit tests and debug APK build.
- PR #4 remains open, draft, and mergeable at the time of the latest branch check. The branch received one further commit after the source-audit commit; the current PR head observed was `591681678a57fb2b3e2d36b860a80ac9c332e795`. The source-audit file remains present and unchanged at that head.
- CI success does not imply that the 27 image binaries have been deployed, that the six default JPEG basemaps exist, or that gameplay position detection has been calibrated against real captures.


## CN S12 微光 current-client validity update — 2026-12-14

**Target server remains China mainland (CN), Season S12「微光」.** Do not import the Global/Garena Season Aurora rotation schedule as if it were the CN schedule. Global patch notes and trackers are useful only as cross-region context unless the CN client independently confirms the same rule.

### Official CN patch evidence

The official CN Steam announcement feed currently exposes these relevant notices:

- **2026-11-18 / 11-26 staged update:** the Metal Gear Solid Δ cardboard-container event runs from 2026-11-27 00:00 through 2026-12-17 24:00. The notice explicitly excludes Zero Dam: Night and Tide Prison from event-container spawns, and says the event containers appear on other Operations maps. This is temporary event content; exclude all event crate locations and event-only refresh rules from the permanent loot/route database.
- The same notice reports fixes to unexpected reachable positions on AZ3, Tide Prison loading, Space City collision, Longbow Diamond Queen Hotel softlocks, and Brakkesh Blue Ting Hotel collision. Any old route or marker touching those affected locations must remain blocked pending current-client recheck.
- **2026-12-03 update:** fixes AZ3 visual anomalies and an unintended weak-network traversal at the Zero Dam Dam Crest rope. Do not use old Dam Crest rope assumptions or promote affected AZ3 landmarks without rechecking.
- **2026-12-10 update:** fixes some mobile Longbow Valley locations that caused freezes. This is evidence of a map/client correction, not proof of every Longbow marker or route.
- The **2026-12-10 notice** also introduces the time-limited 烽火地带「纵横巅峰赛」 from 2026-12-11 through 2027-01-11, available daily 12:00–02:00. It is a distinct limited competitive ruleset; do not silently merge its entry, loadout, loot, or extraction rules into ordinary Operations routes.
- The same notice says the mode removes ordinary collectibles such as 非洲之心 and 海洋之泪, adds a mode-exclusive collectible, and introduces the new 烽火地带 collectible item「王后」棋子. Keep these mode/event-specific loot records isolated from ordinary Operations loot points; do not treat them as permanent map spawns or use them to infer normal-mode red-item routes. The official notice gives no stable spawn coordinates.

Official CN announcement feed (individual notices and their dates are shown in the page):
https://steamcommunity.com/app/2507950/announcements/?l=schinese

### Currentness decision

- The six map families remain the intended Operations coverage set for NOVA: 零号大坝、长弓溪谷、航天基地、巴克什、潮汐监狱、AZ3核电站. This is a scope list, not a claim that every difficulty/mode is continuously open.
- The available public evidence does **not** provide a reliable text transcription of the current CN difficulty/rotation schedule. Do not copy the Global Season Aurora two-hour rotation into CN data. Check the CN in-game map selector for the actual queue and difficulty before a run.
- Brakkesh 2.0 is the current CN S12 layout baseline; pre-S12 Brakkesh floor plans, POIs, and routes remain historical until compared with the live client.
- The six-map daily password pages are dynamic third-party references. Store the password-room location as an unverified, text-only research lead if useful; never store the daily numeric code in permanent map data.
- All 27 recovered WebP layers remain PENDING calibration. The current 27-layer package does not supply verified POI coordinates, spawn positions, extraction locations, or traversable route edges.

### Source links reviewed

- Official CN Steam announcements, including 12/10, 12/03, and 11/18 notices: https://steamcommunity.com/app/2507950/announcements/?l=schinese
- CN daily-password location cross-check updated 2026-12-13: https://www.ie123.com/y/tool/sanjiaozhou.html?is_preload=1 (location prose only; codes expire daily)
- Current third-party interactive map viewer with explicit historical version warning: https://sjzdtz.treedom.cn/test/ (its own changelog says coordinate data is 聚变赛季; not acceptable for direct S12 coordinate import)

No POI coordinates or route edges were added by this update.


## Daily password-room location leads — 2026-12-14 review

A third-party daily-password page was rechecked on 2026-12-14. Its displayed data snapshot was timestamped 2026-12-13 22:00:57, so it is **not** a verified 2026-12-14 live-client confirmation. The page supplies text descriptions for all six map families:

| Map | Text-only location lead | Evidence status |
|---|---|---|
| AZ3核电站 | 海水处理区西侧的独栋玻璃房间 | COMMUNITY_TEXT_LEAD |
| 零号大坝 | 主变电站与游客中心之间的地下入口/管道 | COMMUNITY_TEXT_LEAD |
| 长弓溪谷 | 地图右下角荒废村庄下方、靠近丢包撤离点的地下入口 | COMMUNITY_TEXT_LEAD |
| 巴克什 | 老浴场一楼建筑内 | COMMUNITY_TEXT_LEAD |
| 航天基地 | 组装室二楼 | COMMUNITY_TEXT_LEAD |
| 潮汐监狱 | 监狱行政区一楼大厅楼梯拐角 | COMMUNITY_TEXT_LEAD |

Source: https://www.ie123.com/y/tool/sanjiaozhou.html?is_preload=1 (page-reported update timestamp: 2026-12-13 22:00:57; observed during 2026-12-14 review).

**Promotion boundary:** these are candidate search hints only, not calibrated POIs. Do not create production pins, floor coordinates, or route edges from the prose. The daily numeric passwords are deliberately omitted; they expire/change and must never be stored in permanent map data. Verify the room visually in the current CN S12 client and against the matching map layer before promotion. If another daily-password provider disagrees, preserve both observations and do not silently resolve the conflict.

No production POI, coordinate, or route-edge records were added by this review.


## Existing NOVA point-catalog scope audit — 2026-12-14

The checked-in `web-radar/data/point-catalog.json` currently contains **18 actual point records**, not hundreds of production POIs:

- 零号大坝 only: 14 community spawn candidates and 4 community extraction candidates.
- No records for the other five map families.
- All 18 are tagged `verification: community`, mode `all`, and a coarse ground-level label that does not distinguish individual floors.
- The 18 coordinates are normalized against a cited 4096×3072 Zero Dam overview screenshot coordinate basis. They must not be overlaid onto an arbitrary screenshot, one of the 27 floor/overview WebP layers, or a differently cropped/resized base image without recalibration.
- The larger per-map counts shown in the catalog's `maps` metadata are **external reference statistics**, not locally integrated records and not proof that NOVA contains those points.

**Promotion decision:** keep the 18 records as community-only candidates. They are not independently tested in the current CN S12 client; extraction conditions and affected Dam Crest traversal assumptions need current-client review. Do not convert the catalog's external coverage counts into pins or claim that the six-map POI database is populated.

No catalog point, coordinate, or route edge was promoted by this audit.


## Web Radar image-coordinate binding and Library recheck — 2026-12-14

- New manually created points and live player telemetry are bound to the exact image identity used to place/interpret them. Floor layers use map/layer ID, path, declared dimensions and manifest SHA-256; full-map/overview images use normalized source path, dimensions and a sampled pixel fingerprint.
- Legacy/community coordinates without a matching image identity are retained in workspace data but are hidden from the active map, excluded from route ordering and excluded from cross-floor transition endpoints. The UI surfaces the count and asks for re-location rather than deleting them or assuming old normalized coordinates still line up.
- Server and workspace-import validators cap optional image identity strings at 2,048 characters. Regression tests cover matching/mismatching image identity, stale-point warnings and validation bounds.
- Two newly surfaced Library images (`1000013174.webp`, `1000013175.webp`) were visually inspected and classified as character/season-stat screenshots, not map assets; neither was added to any map package.
- Current map binaries remain a separate deployment blocker: six full-map JPEG basemaps are still missing from the branch, and the 27-layer WebP package remains local/Library material until imported and pushed. Image binding is a coordinate-safety guard, not map calibration or proof of game-world accuracy.


## Publisher-render provenance lead — 2026-12-14 (follow-up)

A current GGGuides map index explicitly distinguishes publisher-render imagery from its own annotation work:

- It describes the six Operations map images (Zero Dam, Layali Grove, Brakkesh, Space City, Tide Prison and AZ-3) as the publisher's own render, served with acknowledgement.
- It says the Zero Dam overview is recomposed around the playable area (centred, rotated and cropped); its separate annotated Zero Dam map is the site's own drawing. Do not confuse that annotated drawing with the publisher render.
- It says Tide Prison and AZ-3 imagery came from the publisher's Chinese-server deployment of the map tool (df.qq.com), because those maps are not yet carried by the global map tool.
- Its attribution names Tencent / Team Jade and says the imagery is reproduced with acknowledgement. This is useful provenance evidence, but acknowledgement is not itself a grant of a redistribution licence to NOVA.

Official global map tool: https://www.playdeltaforce.com/act/mapswiki/?lang=en . Its currently indexed map selector exposes Dam, Forest, Space City and Brakkesh, so it does not alone provide all six CN map images. A current independent summary identifies the global tool imagery as Team Jade / Level Infinite's official map pictures, but warns that its marker coordinates are Genesis-season data; do not import those coordinates into CN S12.

**Disposition:** upgrade GGGuides to a high-value provenance and retrieval lead, not an approved binary import source. The retrieved page does not expose verifiable original image URLs, source-file dimensions, tile manifests, or a reuse permission statement addressed to NOVA. No image binary was downloaded or added in this audit. Before any import, resolve each original publisher-render URL, inspect the actual file and dimensions/crop, record its SHA-256, confirm the right to reproduce it in this project, and calibrate against the exact image. Keep third-party annotated/reconstructed artwork out of the canonical basemap set.

Sources checked 2026-12-14:
- GGGuides map index: https://ggguides.uk/hot-games/delta-force/
- Official global map tool: https://www.playdeltaforce.com/act/mapswiki/?lang=en
- SenseOS provenance and Genesis-coordinate warning: https://senseos.gg/wiki/delta-force/interactive-map/


## CI confirmation after publisher-render provenance note — 2026-12-14

- Documentation commit `092aa6a8b1f3ed9b5ae574bf1c4a319e65e3d88c` triggered Web Radar validation run #1071.
- Run #1071 completed successfully. All job steps passed, including route/floor tests, calibration identity, voice/audio, point-catalog and coordinate guards, browser syntax, floor-layer asset audit and strict-gate tests, minimap vision, six-map research-lead integrity, LAN sync/persistence smoke tests, and basemap inventory/strict-gate tests.
- The basemap strict-gate test passing means the test correctly enforces the missing-asset release gate; it does **not** mean the six full-map JPEGs are present. The runtime map asset audit remains 0/6 on the branch until authorized original images are actually committed.
- PR #4 remains open and draft. No merge was performed.


## Original-image retrieval limits — 2026-12-14 second pass

- GGGuides' Zero Dam zoom page says its publisher-render source is delivered as a tile set up to zoom level 6, described as a 16,384 px sheet. It explicitly distinguishes those publisher tiles from the site's own redrawn overview. The overview shown on the hub is centred, rotated and cropped around the playable area, so it must not be assumed to share the publisher image's raw pixel coordinate frame.
- The GGGuides hub identifies publisher-render images for all six map families and says Tide Prison/AZ3 come from the Chinese-server deployment. However, indexed page content exposes no raw source URL, tile manifest, pixel dimensions for each map, or explicit reuse licence. The page being able to serve an image with acknowledgement is not evidence that NOVA may redistribute it.
- The official global mapswiki search result currently exposes Dam, Forest, Space City and Brakkesh only. It confirms a publisher-hosted reference, but not the full CN six-map asset set or S12 coordinate freshness.
- TH.GL's map hub reports six maps and a 2026-12-10 update, including Longbow Valley, but this is a third-party interactive product. Its current marker/index freshness does not establish CN S12 validity or permission to copy its map tiles/data.

**Decision:** no basemap binary or coordinate was imported in this pass. Keep the six-JPEG release gate blocked. The next viable retrieval step is to inspect the original publisher tool's network-delivered tile/source assets and rights/terms, then independently verify the Chinese-server images for Longbow Valley, Tide Prison and AZ3. Do not copy GGGuides/TH.GL-hosted files or reconstruct a NOVA basemap from their cached images without permission.

Sources checked 2026-12-14: GGGuides hub and Zero Dam zoom page; official global mapswiki; TH.GL six-map hub.


## Six-map 3D/2D asset lead — 2026-12-14 third pass

A newly located public project, MapleEve/DF3dMapTool, documents a six-map browser viewer and includes map data packs for AZ3, Zero Dam, Layali Grove, Brakkesh, Tide Prison and Space City. Its README describes 3D chunk streaming, a 2D overhead layer, floor switching and a shared world-coordinate projection. Its data-package document reports six bundled map packages, five 2D sandbox packs, and five navigation packs (AZ3 has no navmesh). This is a useful architecture/reference lead and demonstrates that six-map data exists in another project; it does not establish CN S12 freshness or permission for NOVA to use its assets or POIs.

**Rights gate — do not copy/import:** the repository README states “Copyright © 2026 Maple (MapleEve). All rights reserved” and prohibits copying, redistribution and extracting assets outside that program without permission. Its data-package document also describes the map containers as generated by a private asset pipeline and distributed with that application. No compatible open-source asset licence or permission grant was found in the inspected repository material. Therefore do not download, decrypt, extract, mirror, repackage, or adapt its DMAP files, basemaps, models, POIs, routes, or navigation meshes into NOVA. Public availability of the repository is not a licence.

**Permitted use in this research:** use only high-level, non-expressive architectural observations (e.g. separating map index, streamed chunks, 2D overview and navigation data) to inform NOVA's independently implemented design. Do not copy code or asset data. A future reuse path requires explicit written permission from the rights holder covering the specific assets/data and NOVA redistribution; otherwise continue with official publisher assets under a verified permission basis or independently created map references.

Sources checked 2026-12-14:
- Project repository and README: https://github.com/MapleEve/DF3dMapTool
- Data-package architecture and map-pack inventory: https://github.com/MapleEve/DF3dMapTool/blob/main/docs/data-packages.md
- Container format description: https://github.com/MapleEve/DF3dMapTool/blob/main/packages/dmap/FORMAT.md

**Disposition:** this closes one research branch as a non-reusable asset source, but opens a strong architecture reference. The six full-map JPEG release gate remains blocked at 0/6; no third-party asset or coordinate was imported.

## Existing floor-layer package recovered and hash-verified — 2026-12-18

- Located the previously uploaded Library archive `nova-radar-24-layer-integration-20261211_2.zip` (7,332,442 bytes); no new user upload was required.
- The archive contains the exact 24 canonical WebP layer files registered in the current branch manifest, plus 10 source-original WebP files. The package manifest registers 24 layers across AZ3, Longbow Valley, Baksh, Tide Prison, and Zero Dam; it does not add a Space City layer.
- Independently checked every canonical image against the package manifest: **24/24 SHA-256 hashes match**. The branch manifest's 24 IDs, dimensions, and SHA-256 values match the package manifest; its asset status correctly remains `available-in-integration-package-not-committed`.
- All 24 layers remain `PENDING` calibration. Presence and hash integrity do not verify map alignment, POI coordinates, spawn/extraction coordinates, or walkable routes.
- This archive is a floor-layer package, not the six full-map basemaps. The six-JPEG basemap release gate remains blocked at 0/6.
- The archive is recovered and verified in the Library, but its image binaries have **not** been committed to the GitHub branch by this documentation update. Do not report the layer assets as deployed or the release gate as passed.
- Next implementation gate: import the exact 24 canonical files into `web-radar/maps/layers/`, run `node web-radar/layer-asset-audit.mjs --strict`, and verify the CI result. Keep source-original files as provenance/reference unless the integration requires them.
