# NOVA route-data readiness audit — 2026-12-07

## Repository snapshot

- Repository: 538hvg/nova-delta-assistant-v2
- Audited development-branch commit: a81221e2e132f023a88b0972b4c5a849438bc869
- Latest Android Actions run at audit time: run 253, conclusion `success`
- Debug artifact: `NOVA-Delta-Assistant-debug` (about 22.1 MiB; Actions artifact expires 2027-03-07; artifact ID 16053015917)

## Current data inventory

The specialty guide contains 261 actual `MapSpecialtyEntry` records across the six Operations map families (the `MapSpecialtyEntry` data-class declaration is not a record). These records are human-readable leads, not calibrated navigation points.

| Map | Specialty-guide records |
|---|---:|
| 零号大坝 | 27 |
| 长弓溪谷 | 71 |
| 巴克什 | 38 |
| 航天基地 | 38 |
| 潮汐监狱 | 41 (33 specialty/keycard + 8 non-exclusive loot checks) |
| AZ3 / 超临界 | 46 (31 current guide + 7 S10 historical leads + 8 event checks) |
| **Total** | **261** |

The built-in `assets/maps/catalog.json` currently has six map records, and every map has empty `points` and `connections` arrays. Therefore the built-in route graph currently contains:

- 0 calibrated map points
- 0 verified road/door connections
- 0 routes that can be honestly presented as turn-by-turn routes

The app now includes 34 time-limited Metal Gear Δ crossover cardboard-box checks across five maps (Dam 6, Longbow 8, Brakkesh 6, Space City 6, AZ3 8), ending 2026-12-17; Tide Prison and Dam Night Ops are excluded. These are candidate container checks, not guaranteed item drops. All 34 location entries are marked NEEDS_VERIFICATION. The guide prioritizes these checks only through 2026-12-17 and automatically labels them as ended / removes their priority after the deadline. The exact text locations are transcribed from the 18183 guide; the official Steam event notice and 17173 independently confirm the activity window, map exclusions, five-map scope, and 34-point total. A separate 3DM guide describes some individual locations differently, so users should check the candidate locations against the in-game map rather than treating them as fully cross-verified. The Brakkesh guide includes seven older-season Babel Tower checks for the shared three-collectible pool (万金泪冠 / 纵横 / 天圆地方); all seven are marked NEEDS_VERIFICATION for S12. One of the three may spawn at a candidate location, or none may spawn. The Longbow Valley guide lists 15 S11 Ayul coffee-machine candidate positions, 8 S11 fish-moon badge-scepter (鱼月徽权杖首) candidate positions, and 15 S11 fish-moon scepter (鱼月权杖) historical candidate positions. All 38 are marked NEEDS_VERIFICATION for S12; three fish-moon scepter points are event-conditioned. AZ3 also exposes seven S10-era high-value item leads, all explicitly marked NEEDS_VERIFICATION rather than presented as current-season confirmed drops. The S12 open-air guide contains four zero-dam plasma-cutter checks, three AZ3 plasma-cutter checks, and seven neutron-detector checks (four on zero-dam, three on AZ3); all are fixed candidate locations with probability-based refresh, not guaranteed spawns. The Aerospace Base guide now cross-references 12 rocket-fuel candidate check locations and 7 satellite-antenna candidate check locations across multiple public guides. They are labelled as fixed-position probability checks (not guaranteed per-match spawns); the second-floor Jail-2 password room is marked access-gated. The selection list displays each entry's check type before users add it to a checklist. The guide also includes eight single-source buoyancy-compensator probability checks on Tide Prison. This item is explicitly marked non-exclusive (it can drop on other maps); these are supplementary loot checks, not Tide Prison specialty loot. The guide's coordinate audit also found 0 entries marked `MAP_CALIBRATED` at this snapshot.

## What can be used now

- Browse the six map families and their reference sources.
- Select multiple specialty-loot or keycard checks in the guide.
- Distinguish fixed-position probability checks, container routes, probability areas, and broad area hints.
- Open external map references to inspect floors/layers and manually verify a route.
- Keep track of the selected checklist in the floating panel.

## What must not be claimed yet

- A text description such as “near the visitor center” is not an exact coordinate.
- A fixed check location does not mean the item spawns every match.
- A candidate minimap region or bright marker is not a confirmed player world coordinate.
- A list ordered by region is not a walkable route.
- A route cannot be enabled until both its points and its connecting paths are verified against the same current map image, mode, variant, and floor.

## Next engineering gates

1. Acquire or create a canonical, version-labelled map image for each map and floor/layer.
2. Calibrate every confirmed specialty-loot check position to normalized coordinates on that exact image.
3. Record source URL, source date, game version/season, mode/variant, floor, evidence grade, and refresh semantics for each check.
4. Trace walkable paths and doors as graph edges; record one-way and access conditions.
5. Run the map-data validator and route-planner tests. Keep unverified points/edges excluded from navigation.
6. Only after the data gates pass, enable multi-stop route output for that map. If any requested target or leg is unverified/unreachable, show the gap rather than inventing a detour.

## Anti-cheat and account-safety gate

NOVA remains an external reference/companion project. Do not add game-process access, memory reading, injection, game-file modification, automated input, aim assistance, or automatic combat actions.

The game's official rules prohibit unauthorized software/plugins and software or hardware that disrupts game balance. A design that avoids memory access is not, by itself, proof of official approval. Until the publisher confirms the specific companion workflow is permitted, do not describe screen capture, floating overlays, or in-match use as risk-free. Prefer using the reference and route-planning features outside active matches, and keep live capture disabled during matches.

## Audit references

- Official Delta Force code of conduct: https://deltaforce.garena.com/en/news/announcement/F27QZN
- Official prohibited / not-recommended software notice: https://deltaforce.garena.com/en/news/all/RD6289
- Official Delta Force site security notices: https://www.playdeltaforce.com/


## Mobile performance guardrails

- Screen analysis uses a bounded virtual-display surface: the longer edge is capped at 1600 px, with aspect ratio preserved and no upscaling on smaller displays. This reduces the pixel count entering ImageReader, bitmap conversion, HUD probing, and OCR on high-resolution phones.
- The sizing policy is isolated in `CaptureSizing` and covered by portrait, landscape, no-upscale, and invalid-dimension unit tests.
- The analyzer retains its current analyzed bitmap as the optional sample instead of allocating a second full-size copy on every OCR cycle; it releases the prior sample when the next frame is accepted. OCR shutdown now defers bitmap/recognizer cleanup until any in-flight ML Kit task completes, avoiding a recycle-while-reading race.
- Explicit sample saving copies and JPEG-encodes the bitmap on a dedicated background executor rather than the service main thread; repeated taps are coalesced while a save is active. The bitmap conversion also skips a crop copy when the ImageReader row stride has no horizontal padding.
- The main screen loads map catalogs asynchronously; JSON import, parsing, and validation run on a background executor rather than blocking the UI thread. Screen-capture startup also queues imported-catalog parsing on its worker before processing the first frame.
- The floating panel polls status every 2 seconds instead of every second and only assigns new TextView content when the rendered status actually changes, avoiding unnecessary text layout and redraw work.
- Frame analysis remains throttled and single-flight; OCR runs asynchronously through ML Kit and frames are closed after processing.
- These are code-level safeguards, not a claim of measured FPS or memory usage on every handset. Before release, benchmark cold start, overlay-on idle, and capture-on sessions on the target phone with Android Studio Profiler / Perfetto. Target smooth UI frames near 16 ms and avoid main-thread file I/O or CPU-heavy image processing.
- Reference: Android Developers, [Improve performance](https://developer.android.com/topic/performance/improving-overview?hl=en), [Slow rendering](https://developer.android.google.cn/topic/performance/issues/render?hl=en), and [Startup analysis and optimization](https://developer.android.com/topic/performance/appstartup/analysis-optimization?authuser=6&hl=en).


## Verified map-data import contract

Imported points and walkable connections are not eligible for navigation merely because their verification flag says `VERIFIED`. The validator now requires provenance for every verified graph element:

- A verified point must include `coordinate_map_version`, an HTTPS `coordinate_source`, and numeric `coordinate_confidence` in the range 0..1.
- A verified connection must include `map_version`, an HTTPS `source`, and numeric `confidence` in the range 0..1.
- A verified connection must still join two verified points. Restricted edges must declare their access condition.
- Provisional or unknown records may omit provenance, but they remain excluded from verified route planning.

Example point and connection fields (the surrounding JSON object must still follow the app's schema):

```json
{
  "id": "point_a",
  "name": "核对后的地标",
  "type": "LANDMARK",
  "x": 0.42,
  "y": 0.68,
  "verification": "VERIFIED",
  "coordinate_map_version": "official-map-2026-12",
  "coordinate_source": "https://example.com/verified-map-reference",
  "coordinate_confidence": 0.98,
  "floor": "1F"
}
```

```json
{
  "from": "point_a",
  "to": "point_b",
  "cost": 12.5,
  "verification": "VERIFIED",
  "bidirectional": true,
  "requires_access": false,
  "map_version": "official-map-2026-12",
  "source": "https://example.com/verified-route-reference",
  "confidence": 0.95
}
```

This schema guardrail does not create map data or certify a source by itself; each coordinate and path still requires human verification against the stated map revision.


## Current official-map coordinate caution

The official interactive map tool currently lists all six Operations map families and floor layers, but its own page warns that the coordinate data in the tool are still based on an older Assara-season version and are being updated. Therefore, the app does not bulk-import those coordinates as current S12 verified nodes. Each point and traversable edge must be matched to the correct map revision before it can enter a verified route graph.

Official map tool: https://www.playdeltaforce.com/events/mapswiki/ja/index.html
