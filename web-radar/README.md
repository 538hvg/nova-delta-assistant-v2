# NOVA Web Radar (LAN MVP)

A responsive browser-based map workspace for desktop and phone. **The game runs on the PC; the phone is the radar display.** The PC browser captures the selected game window locally, analyzes a cropped minimap, and can send candidate player telemetry to the phone over the same trusted Wi-Fi network.

## Requirements

- Node.js 18 or newer on the desktop.
- A current desktop browser with Screen Capture support (Chrome or Edge recommended).
- Desktop and phone on the same trusted local network.
- No npm packages or external services are required.

## Start on Windows

1. Install Node.js 18+ if it is not already installed.
2. Double-click `启动雷达.bat` in this folder. Alternatively, open PowerShell here and run `node server.mjs`.
3. On the desktop, open `http://localhost:8787`.
4. The terminal prints one or more LAN addresses and an 8-digit pairing PIN. On the phone, open one of those LAN addresses in its browser. Enter the PIN shown on the desktop.
5. Keep the terminal window open while using phone/desktop sync.

If Windows Firewall asks, allow Node.js only on **Private networks**. Do not expose port 8787 to the public internet or configure router port forwarding.

## Map reference source

- Official Delta Force map tool: https://df.qq.com/cp/a20240729directory/ . Use it to verify current map layers, floor variants, spawn points, loot locations, and extraction coordinates before entering them into this workspace.
- The radar does not invent coordinates or silently copy third-party map assets. Import a map image you are authorized to use, then calibrate points against that image. Do not treat text-only region references as precise coordinates.

## Current MVP capabilities

- Responsive desktop and mobile radar interface.
- Six map tabs: Zero Dam, Layali Grove, Baksh, Space City, Tide Prison, and AZ3 Nuclear Plant.
- Import a local top-down map image (up to 6 MiB per map; the shared workspace accepts up to 50 MiB total).
- Add, move, and remove manually calibrated spawn, specialty-loot, keycard, extraction, landmark, and player-position markers.
- Point records can now store difficulty (normal/confidential/classified), floor/layer, detailed subtype, access condition, source, and verification status; these fields are validated by the LAN server and synchronized with the workspace.
- Import/export a standalone `nova-point-catalog.json` (`schemaVersion: 1`, normalized 0–1 map-image coordinates, per-record map/type/name/source/verification plus optional category and spawnBehavior). Imports preserve provenance, reject out-of-range or source-less records, and skip duplicate IDs; they do not invent coordinates or transform a source map's coordinate system automatically.
- The S12 deployment kit v3.2 contains 23 active WebP assets: AZ3 (7), Longbow Valley (7), Zero Dam (3 floor/building layers; no overview), Tide Prison (5, including overview), and Space City (1 overview). Baksh assets with unverified current geometry remain quarantined/historical-only. The 1000013097.webp / 1000013100.webp duplicate pair was visually rechecked and is Space City, not Zero Dam; 1000013101.webp is Tide Prison and 1000013102.webp is historical pre-S12 Baksh. The 23-entry kit manifest replaces the branch's older 24-entry floor-layer manifest when deployed; do not mix them. The branch manifest contains 24 floor-layer records, including three Baksh 2.0-unverified records; the kit has 21 non-Baksh floor/building layers plus two overview images (Space City and Tide Prison), with four Baksh assets quarantined separately. The matching binaries are packaged in `NOVA-Web-Radar-23-Layer-S12-Deployment-Kit-v3.2-MAP-IDENTITY-FIX.zip` and are not yet committed to this branch. All 23 remain PENDING calibration. Use the included Windows deployment script on a clean clone, then run `node web-radar/layer-asset-audit.mjs --strict`. The audit verifies WebP signatures, dimensions, and SHA-256 hashes.
- `maps/manifest.json` separately records the six user-provided full-map JPEG basemaps and their expected dimensions. They are not included in the 23-layer deployment ZIP and are not overwritten by its script. The six full-map JPEG files are currently absent from this branch (0/6). Run `node web-radar/map-asset-audit.mjs` for a non-blocking inventory or `node web-radar/map-asset-audit.mjs --strict` for the release gate; CI runs the non-blocking inventory so development tests can pass while source images are pending; the strict command remains a release gate. Check `/api/map-assets` after the originals are committed; a manifest registration alone does not prove that an image binary is deployed.
- `data/point-catalog.json` defines the six-map catalog, point taxonomy, source registry, and coordinate/verification policy. It currently includes 18 Zero Dam community-reference points (14 spawns + 4 extractions) converted from the MIT-licensed `doubaoqueen/DeltaUnlimited-Host` point file; all remain labeled `community`, not independently verified by NOVA. They use the source's 4096×3072 official-map pixel basis, so the matching overview image (or a recalibration) is required for accurate overlay. The other five maps have no imported NOVA coordinates yet. The catalog declares three CN S12 special variants separately: Brakkesh faction gameplay, AZ3 Supercritical, and time-limited Peak Match. Official 12/10 Peak Match rules include Operations level 60, 500,000 Hafubis per player, level-5 equipment ceilings, a 2.5 million loadout cap, a two-use built-in universal keycard, and no loot carry-out; its exclusive collectibles stay outside ordinary permanent POIs. AZ3 Supercritical extraction reports conflict, so switch count/timing and extraction positions are blocked from formal route planning until live-client validation. The official S12 collectible list confirms Queen Chess Piece (red) and Nuclear Battery (gold); Queen is not treated as Peak Match-exclusive, although ordinary-mode outdoor positions remain unmapped. External POI counts are reference-only and are not copied from restricted assets.
- `data/point-research-leads.json` holds 131 text-only research leads across all six maps (AZ3 50, Zero Dam 26, Longbow 10, Baksh 14, Space City 18, Tide Prison 13). All are `unverified` and `not-mapped`; their descriptions are research clues, not coordinates or confirmed spawn guarantees. Every lead carries an explicit CN S12 review state shown as a warning in the browser. Six daily password-room location hints are included as text only; daily four-digit codes are deliberately excluded from permanent data because they change each day. Seven Zero Dam administrative-building electronic-container room candidates remain unmapped, with their source/ambiguity grades. Seven S12 Neutron Detector open-spawn candidates (Zero Dam 4, AZ3 3) and seven S12 Plasma Cutter open-spawn candidates (Zero Dam 4, AZ3 3) have been added; all are chance-based, unverified and unmapped. Multiple websites repeat similar Plasma Cutter descriptions, so the dataset explicitly says source independence is unknown. AZ3 Neutron Detector/Plasma Cutter leads warn that the source does not state mode applicability and must not be inherited into AZ3 Supercritical. The S12 External Data Card is reported purple, so it is excluded from the gold/red candidate pool pending in-game confirmation. Source conflicts and an unresolved legacy source alias are preserved. `research-leads-validation.mjs` and CI tests enforce explicit map ownership, source references, season-review status, mode-scope warnings, and the no-guessed-coordinate rule. The browser's **资料候选点** panel filters leads by selected map and category, including **电子容器候选** and **大红候选**; mode warnings are displayed in each card. **带入点位表单** copies only the description and source into the form. The player must still place the marker manually on the correct floor image; no coordinate is generated from text.
- Zoom and pan the map.
- Build a multi-target order using nearest-neighbour initialization plus 2-opt straight-line distance improvement. This is a geometric ordering aid, not a walkable in-game route.
- Export/import map data as JSON, with client-side workspace shape and coordinate validation before applying an import.
- Real-time LAN synchronization of map selection, map image, markers, player position, and route state.
- Automatic full-state snapshot on every SSE connection/reconnection, plus keepalive heartbeats.
- Server-side validation rejects unknown map names, unsupported marker types, malformed point data, and coordinates outside the normalized 0–1 map range.
- Serialized, atomic state-file replacement so interrupted writes do not leave a partially written workspace.
- Server persists the latest shared workspace in `data/radar-state.json`.

## Supplied floor-layer registry

- The intake contains 24 user-provided floor/building images. The current S12 release set activates 21 non-Brakkesh floor/building images plus two overview images (Space City and Tide Prison). Three Brakkesh floor images are held under `maps/review-only/brakkesh-layout-pending/` because their source screenshot/build version is unknown; one separate pre-S12 Brakkesh overview is retained as historical reference.
- Every layer has a unique ID and its own normalized image-coordinate space. Coordinates must never be transferred between floors or buildings without explicit calibration.
- Source SHA-256 hashes and original pixel dimensions are recorded. Calibration remains `PENDING`; no loot point, spawn point, extraction coordinate, or walkable connection is inferred from the layer image alone.
- The 23 active image binaries are available in the dated map-layer deployment package, but have not yet been committed to this GitHub branch. Install using the included script, which verifies each image hash and refuses to overwrite different existing files. The four quarantined Brakkesh images (three layout-pending floor plans and one historical overview) are kept outside `maps/layers/` and are not loaded by the active map UI.

## PC game capture and experimental positioning

- Open the radar on the gaming PC using **http://localhost:8787**. This exposes the PC-only capture panel; the phone opens the PC's LAN address and acts only as the radar display.
- Click **选择游戏窗口** and choose the Delta Force game window or the display containing it in the browser's native screen-sharing picker. The browser requires a real user gesture and explicit system permission; capture cannot start silently.
- Use the crop overlay to select the minimap region. The cropped preview is processed locally in the PC browser at a throttled cadence. Captured frames are not uploaded, persisted, or transmitted to the phone.
- Add at least three non-collinear landmark pairs: click a recognizable landmark in the minimap preview, then click the same landmark on the imported full-map image. The robust affine calibration rejects outlier clicks and reports its residual.
- The local vision pipeline includes an experimental bright-marker candidate detector, frame-to-frame translation/rotation/scale tracking, calibration rebasing, continuity checks, and position/heading filters. When all confidence and calibration checks pass, the PC browser posts candidate coordinates to the local telemetry endpoint; the phone receives them over SSE.
- Use borderless-window mode if exclusive fullscreen capture is unavailable in the browser/driver combination. Actual capture behavior must be checked on the target PC.

**Important: the automatic positioning pipeline is experimental and has not yet been validated against real Delta Force minimap captures.** The marker detector can miss different marker colors/animations or report false candidates. Patch tracking can fail on low-texture, heavily animated, or changing minimaps. A mathematically valid manual calibration does not prove that the selected anchors or detected player marker are correct. Do not rely on its position output for gameplay until it has passed real-session testing.

## Accuracy and safety limits

- The project does **not** ship guessed or unverified in-game map coordinates or a complete verified loot database. Import the correct map variant/layer and manually place or import verified points.
- Calibration is specific to the selected map image, floor, minimap crop, and capture geometry. Recalibrate when those change.
- The route order is a straight-line ordering aid. It does not know walls, floors, locked doors, traversal restrictions, or actual in-game walkable paths.
- The PC-to-phone telemetry transport and synthetic smoke tests are implemented. End-to-end recognition and coordinate accuracy still require validation with actual game captures.
- The Android phone is not the game capture device in this architecture; it is the separate radar display.
- LAN pairing is intended for a trusted private network only. The PIN is shown only to loopback (desktop-local) requests; LAN clients cannot retrieve it from `/api/info`. The PIN is a room access code, not an internet-grade authentication system. Do not share it publicly.
- The server uses plain HTTP on the local network. Avoid untrusted Wi-Fi. The pairing PIN is sent in the local request URL; use only a trusted LAN and do not expose server logs or URLs publicly.

## Data and privacy

The server stores the current shared workspace locally in `data/radar-state.json`; imported map images are embedded in that file. Stop the server to stop LAN access. Back up this file if you need to preserve the workspace.

## Additional map-data research lead (2026-12-09)

A publicly reachable community-hosted interactive map was found at https://sjzdtz.treedom.cn/test/ . Its page advertises point categories for Zero Dam, Longbow Valley, Space City and Baksh, and describes its displayed coordinates as a test-version dataset. This is a **research lead only**: NOVA has not imported its point arrays, has not verified its licensing or redistribution permission, and has not validated its coordinates against in-game captures. Do not treat the map's displayed category counts as NOVA catalog coverage. The official map tool remains the preferred place to cross-check current names, floors and extraction conditions.

A separate technical write-up describes the official map page's JavaScript point arrays and a 4096×3072 Zero Dam tile coordinate basis, including a reported 1,423 Zero Dam loot markers. That write-up is not the original data file and is not permission to copy its contents. NOVA therefore continues to ship only the 18 explicitly attributed community spawn/extract records until the original coordinate data and reuse rights can be established.

**Current-source recheck (2026-12-14):** The publicly reachable Treedom map tool at https://sjzdtz.treedom.cn/test/ still advertises its coordinate basis as the Fusion season, so its displayed point arrays are not accepted as CN S12 coordinates. A separately indexed six-map guide reports its map data checked only through 2026-08-22 and labels Longbow's pre-2.0 material as historical; it is useful for navigation leads only, not current coordinate import. The official Delta Force map-tool URL remains the preferred reference, but automated page retrieval did not expose its underlying map payload during this review. No coordinates or image assets were copied from these sources. Recheck the official tool manually in the current CN client before promoting any candidate.


## Recovered map-image identity and asset status (2026-12-14)

- The byte-identical uploads `1000013097.webp` and `1000013100.webp` are the **Space City overview**, not Zero Dam.
- `1000013101.webp` is the **Tide Prison overview**.
- `1000013102.webp` is a **pre-S12 Baksh overview** and remains historical-only; do not use it as current Baksh 2.0 geometry.
- The v3.2 layer kit contains 23 active WebP assets: AZ3 (7), Longbow Valley (7), Zero Dam (3 floor layers, no overview), Tide Prison (4 floors + overview), and Space City (1 overview). Baksh assets remain quarantined pending current-layout verification.
- All 23 assets remain `PENDING` calibration. No POI coordinates, spawn/extraction points, or walkable routes are inferred from images.
- The six full-map JPEG basemaps registered in `maps/manifest.json` are a separate resource set. They are still absent from this branch (0/6); the WebP layer kit does not satisfy the basemap release gate.
- The v3.2 package is not yet deployed to this branch. Do not describe its assets as committed or available to the live app until the binaries and manifest have been deployed and audited.
