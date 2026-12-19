# NOVA Web Radar — PC + Phone LAN MVP

The game runs on the Windows PC. The PC browser captures the selected game window and processes a cropped minimap locally; the phone opens the PC's LAN address and displays the radar. The browser does not control the game.

## Start on Windows

1. Install Node.js 18 or newer.
2. Double-click `启动雷达.bat` in this folder, or run `node server.mjs` in PowerShell.
3. On the PC, open `http://localhost:8787`.
4. On the phone, open the LAN address printed by the server and enter the pairing PIN shown on the PC.
5. Keep the server terminal open. Allow Node.js through Windows Firewall only on Private networks.

Use only a trusted private Wi-Fi network. The server uses plain HTTP on the LAN; do not expose port 8787 to the public internet or configure router port forwarding.

## Current capabilities

- Six map tabs: Zero Dam, Longbow Valley, Baksh, Space City, Tide Prison, and AZ3 Nuclear Plant.
- Import a user-authorized top-down map image; pan, zoom, and manually mark player position, spawn candidates, loot candidates, keycard locations, extractions, and landmarks.
- Store point source, floor, difficulty, subtype, access condition, and verification status.
- Import/export point catalogs and workspace JSON.
- Multi-target route ordering using nearest-neighbour initialization and 2-opt straight-line distance improvement. This is not a verified walkable route.
- LAN pairing, real-time state synchronization, server-side validation, persistence, and reconnect snapshots.
- PC-only screen capture with a user-selected window, local minimap crop, manual landmark calibration, experimental marker detection, and confidence-gated candidate telemetry to the phone.
- Browser voice controls: speech-to-text commands and text-to-speech announcements. Supported commands include map switching, zoom, player-position marking, loot-candidate marking, route request, location/status readout, and speech pause/repeat.

## Voice controls

The browser UI adds **开始语音** and **重播** controls. Speech recognition depends on browser support and microphone permission. Browsers may require a secure context (HTTPS or localhost) for microphone access; the PC's `http://localhost:8787` is the known local test path. A phone opening the PC's plain-HTTP LAN address may not be allowed to use its microphone. Speech synthesis support also varies by browser/device.

The voice UI has passed the repository's JavaScript syntax and existing command-parser CI checks. Real microphone, speech output, and phone-browser behavior have not yet been tested on the target devices. Voice controls do not operate game controls.

## Map assets — reconciled repository state (2026-12-15)

### Floor/building layers

- The active branch manifest `maps/layers.manifest.json` currently registers **24 floor/building layers** across five map families: AZ3 Nuclear Plant (7), Longbow Valley (7), Brakkesh (3), Tide Prison (4), and Zero Dam (3). It does **not** currently register Space City.
- All 24 records remain `PENDING` calibration. Their manifest status says the binaries are available in an integration package but not committed to this branch.
- The Library has a separate audit trail for a later 27-layer / six-map package, including three overview assets: Space City, Tide Prison, and Brakkesh. That audit reports 27/27 image/hash checks, but it does not establish that those files are present in this GitHub branch.
- A new combined package, `NOVA_Web_Radar_27_Layer_Import_20261215.zip`, has now been assembled from the verified 24-layer floor-image ZIP and the separate three-image overview recovery ZIP. It contains 27 manifest records; all 27 referenced images were decoded and SHA-256 checked. Package SHA-256: `2446ea98cf0c86f729b845db1a2100f06affce975827b76a8d12796c46bfda70`. The archive is prepared for import but has not yet been run on Windows.
- **Do not describe the branch as having 27 committed layers.** The active branch manifest still has 24 records and no Space City overview record.
- `import-layer-package.ps1` validates package records against the current branch, checks every image SHA-256, and merges additional records only when the full package is consistent. The new combined 27-layer package has not yet been run on a Windows machine.
- `layer-asset-audit.mjs --strict` checks WebP signatures, dimensions, and SHA-256 for every registered image. It does not calibrate map geometry.
- Brakkesh's recovered overview and floor layers require current-layout verification after the rebuild. Tide Prison and Space City overview images are not floor plans.

### Full-map basemaps

- `maps/manifest.json` registers six full-map JPEG basemaps, one for each map tab.
- The six JPEG binaries are currently absent from this branch (**0/6**). The registry alone does not make those maps available at runtime.
- Run `node web-radar/map-asset-audit.mjs` for an inventory or add `--strict` for the release gate.

### Release gate

1. Reconcile the active 24-layer branch manifest with the later 27-layer Library audit and obtain the exact combined package.
2. Import and verify all 27 image files and their manifest hashes.
3. Commit all layer binaries and the matching manifest together.
4. Restore and commit all six full-map JPEG basemaps.
5. Run both strict asset audits.
6. Keep calibration `PENDING` until each layer is aligned against the current game client. Do not infer POIs, spawns, extractions, floor transitions, or walkable routes from an image alone.

See `ASSET_INTEGRATION_READINESS_2026-12-15.md` for the full reconciliation record.
 
## PC capture and positioning limits

1. Open the radar on the PC at `http://localhost:8787`.
2. Click **选择游戏窗口** and select the Delta Force window/display in the browser's native share picker.
3. Drag to crop the minimap. Frames are processed locally in the PC browser; the full game image is not sent to the phone.
4. Add at least three non-collinear landmark pairs: click each landmark in the minimap preview, then the same landmark on the matching full-map image.
5. Candidate position telemetry is sent only when marker, motion, calibration, and confidence checks pass.

Automatic positioning remains experimental and has not been validated against real target-device sessions. Different marker colors, map animation, low-texture backgrounds, crop changes, and display scaling can cause missed or false detections. A mathematical calibration fit does not prove that the selected landmarks are correct. Do not rely on candidate coordinates until real-match tests establish accuracy.

## Point-data policy

- Do not invent coordinates. Text research leads are not map coordinates or confirmed spawn guarantees.
- Only current-season, current-mode information may enter the active route database after verification. Historical or time-limited material must remain clearly labeled and excluded from route planning.
- Keep calibration scoped to the exact map image, building, floor, crop, and capture geometry.
- New manual points and PC position telemetry carry an image-identity key. Floor-layer keys include the registered layer ID, path, dimensions, and manifest SHA-256; full-map keys include the normalized image path, dimensions, and a sampled pixel fingerprint.
- Points and player coordinates without a matching key for the currently loaded image are preserved in workspace data but excluded from the visible map, route ordering, and cross-floor transition endpoints. Re-mark legacy points on the current image rather than silently carrying their old normalized coordinates forward.
- The 18 Zero Dam community-reference points use a 4096×3072 official-overview coordinate basis and are not automatically bound to the 1536×1536 map slot or any overview fallback. They remain pending re-location until the exact source image is restored and checked.
- Do not connect floors without a verified stair/elevator/ladder transition.
- Do not include protocol containers or Golden Bird Nest reward chains in the active database.
- Zero Dam has no confirmed map-exclusive red-tier item; ordinary random red-item candidates must not be mislabeled as Zero Dam exclusives.
- The current point catalog contains 18 attributed Zero Dam community-reference records (14 spawn references and 4 extraction references). They remain labeled `community`, not independently verified by NOVA, and depend on their documented 4096×3072 source-map coordinate basis. Do not treat them as verified unless the matching image and alignment are confirmed.
- `data/point-research-leads.json` contains text-only leads. They are clues for further verification, not confirmed coordinates.

## Accuracy, privacy, and safety

- The route planner orders points by straight-line distance; it does not understand walls, locked doors, floors, hazards, or actual traversable paths.
- PC minimap capture is user-initiated and requires explicit browser permission. NOVA does not inject into or control the game.
- The phone is a radar display, not the game capture device.
- The server persists the shared workspace locally in `data/radar-state.json`. Stop the server to stop LAN access and back up this file if you need to preserve the workspace.
- Keep pairing PINs and LAN addresses private. Do not expose the service to untrusted networks.


## Local game-audio observer (experimental)

The PC capture panel has a separate **开启声音分析** control. It is opt-in and independent from minimap video capture. The browser requests a fresh display-capture permission with `audio: true`; the user must choose a source that actually exposes system audio and approve audio sharing. Availability depends on browser, operating system, and whether the selected tab/window/display supports audio capture. If no audio track is returned, the observer stops and reports that limitation.

Audio samples are analyzed in the PC browser only. The observer does not record, persist, or send raw audio to the phone/server. It extracts short-window RMS, peak amplitude, spectral centroid, positive spectral flux, low/mid/high spectral-band energy ratios (80–400 Hz, 400–2000 Hz, 2000–8000 Hz), and zero-crossing rate, and displays transient-event candidates. These features are exported as `nova-audio-events-v3`. Each candidate can be manually labeled as human-player footstep, AI-soldier footstep, non-footstep, or uncertain. The page also shows a basic inter-event interval/rhythm hint; it is descriptive only and is not a footstep classifier. Labeled feature records can be exported as JSON without raw audio. These are **not confirmed footsteps** and are not an AI-soldier/player classifier. Gunshots, explosions, UI sounds, and other transients may also trigger candidates. No distance, direction, wall penetration, or exact position is inferred. Reliable classification requires labeled recordings from the target game, multiple maps/surfaces, and validation across audio devices and game settings.

Stop the observer to release the capture tracks and audio context. It is disabled until the user explicitly starts it. The existing minimap capture remains `audio:false`; the audio observer uses its own permission flow so it cannot silently change the video-capture behavior.

### Audio annotation dataset integrity

- New exports use feature schema `nova-audio-events-v4` and dataset schema `nova-audio-dataset-v1`. V4 explicitly declares spectral centroid units as Hz; legacy `nova-audio-events-v3` files remain importable and retain their original feature values.
- Capture metadata records the actual browser audio sample rate, FFT/window sample count, and derived window duration. This helps compare feature files without implying different devices sound identical.
- Each manual label records `label_source: human` and the elapsed time when the annotation was made. A candidate cannot be labelled twice.
- Before download, a validator checks schema versions, capture metadata, unique event IDs, chronological timestamps, allowed labels, human-label provenance, finite feature values, feature ranges, and band-ratio consistency. Invalid files are blocked rather than silently exported.
- This validates dataset structure only. It does not establish that a human label is correct, train a classifier, or measure AI/player-footstep accuracy.
- Each newly captured session receives its own dataset/session ID; event numbering restarts per session and is scoped by that ID.
- The observer can import one or more previously exported JSON files (up to 5 MB per file), validate them locally, skip duplicate session IDs, and export a combined `nova-audio-collection-v1` file.
- Combined exports preserve each session's original capture metadata, timestamps, labels, and per-session event numbering. Legacy `nova-audio-dataset-v1` exports without a dataset ID are assigned a local import ID.
- Imported sessions remain in page memory only and are lost on refresh unless the user exports the combined JSON. Import/export never uploads audio or feature data.

## Space City asset and point-catalog audit (2026-12-16)

The repository currently has a Space City overview entry in `maps/manifest.json`, but the floor-layer manifest contains **24 layers across five maps and zero Space City floor layers**. The 24 layer entries are marked `available-in-integration-package-not-committed`; this is not proof that the image binaries are present in the repository. The overview manifest records the six map image paths, but each image must still pass the strict asset audit before being treated as a committed, usable asset.

The committed `data/point-catalog.json` contains **18 positioned records, all for Zero Dam; it contains zero Space City records**. Its Space City reference counts (591 POIs / 589 active / 476 icons) are third-party directory statistics, not NOVA-imported points. The research-leads file contains 196 text-only leads, including 18 Space City leads; they remain unverified and unmapped. Some Space City leads refer to older-season high-value locations, so they must be season-reviewed before any future inclusion. Research leads are not map markers and must never be assigned guessed coordinates.

The map catalog and point-catalog validator both recognize the Chinese map label `航天基地`; the floor-layer manifest currently has no entry for that map. Do not create placeholder floors or route edges to make the counts appear complete. Next steps are to reconcile actual image binaries against the manifests, obtain/verify usable Space City floor imagery, then calibrate it independently before publishing any floor-scoped points or walkable transitions.

## Loot-quality recognition — annotation foundation only

- `loot-observation.js` provides a local-only crop helper and a validated sample format for manually labelled item-card images.
- Labels are limited to `gold`, `red`, `other`, and `uncertain`; each label is explicitly marked as human-provided. Map, mode, season, timestamp, and image dimensions are retained.
- Samples are cropped from the user-selected PC capture in the browser. The module does not upload screenshots, call a remote recognition service, inspect game memory, inject into the game, or control pickup.
- The PC-only **高价值物资样本采集 / LOOT LABELING** panel is wired into the capture page. After selecting a game window, the user drags over the live preview to select an item card (with X/Y/width/height percentage fields for fine adjustment), chooses a human label, and captures the current frame locally.
- The visible UI supports up to 100 in-memory samples per page session, shows sample thumbnails and context (map/mode/season), allows removing individual samples, and exports a validated `nova-loot-observations-v1` JSON dataset. Refreshing or closing the page loses unexported samples; export regularly.
- A local **检查样本质量** action reports class counts, map/mode/season distribution, exact duplicate screenshots, small crops, and sparse/imbalanced labels. It is a review aid only: it never edits or deletes samples, verifies label truth, measures model accuracy, or replaces held-out testing.
- Capture, audit, and export stay in the PC browser. There is no upload, game-memory access, injection, automatic pickup, or price recognition.
- This is still **manual sample collection, not an automatic quality classifier**. Automatic recognition must not be enabled until a sufficiently varied, correctly labelled dataset is collected and held-out validation demonstrates acceptable precision. Unknown or ambiguous items must remain `uncertain`; map loot locations must never be used as proof of the item currently visible.


## Loot screenshot sharpness review (experimental)

The local sample audit also estimates screenshot sharpness using grayscale Laplacian variance. It reports samples below a provisional score threshold of 35 as review candidates; this threshold is not calibrated against real Delta Force screenshots and must not be treated as a pass/fail quality gate. Image decoding failures are reported separately. The check is local, does not alter labels or delete images, and does not measure item-classification accuracy.


## Loot dataset split and quality-report export

- After collecting samples, **检查样本质量并划分数据集** produces a deterministic 70/15/15 train/validation/test manifest.
- Samples with exactly identical image payloads are grouped and always assigned to the same split, preventing exact duplicate-image leakage across train, validation, and test.
- The **导出质量报告** button exports audit statistics, per-sample sharpness results, warnings, and the sample-ID-to-split manifest as a local JSON file. It does not include original screenshot payloads; use **导出样本 JSON** separately to back up the actual images and human labels.
- Small datasets, empty splits, groups with too few independent images, and missing label coverage are explicitly warned about. The split is a preparation aid only: it does not train a model, establish label correctness, or demonstrate recognition accuracy.
- No capture-session identifier currently exists in the loot observation schema. Grouping therefore prevents exact-image duplication only; it cannot guarantee that nearby video frames or screenshots from the same raid/session are isolated across splits. Add real session metadata before claiming session-level independence.
