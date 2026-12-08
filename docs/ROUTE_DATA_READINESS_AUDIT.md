# NOVA route-data readiness audit — 2026-12-07

## Repository snapshot

- Repository: 538hvg/nova-delta-assistant-v2
- Audited default-branch commit: 563555e48467b480d590bccf05c6df2c133b202c
- Latest Android Actions run at audit time: run 201, conclusion `success`
- Debug artifact: `NOVA-Delta-Assistant-debug` (about 22.1 MiB; Actions artifact expires 2027-03-07)

## Current data inventory

The specialty guide contains 174 `MapSpecialtyEntry` records across the six Operations map families. These records are human-readable leads, not 174 calibrated navigation points.

The built-in `assets/maps/catalog.json` currently has six map records, and every map has empty `points` and `connections` arrays. Therefore the built-in route graph currently contains:

- 0 calibrated map points
- 0 verified road/door connections
- 0 routes that can be honestly presented as turn-by-turn routes

The guide's coordinate audit also found 0 entries marked `MAP_CALIBRATED` at this snapshot.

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

## Follow-up source discovery — 2026-12-08

A fresh source check found additional map references suitable for manual calibration:

- Official Delta Force map tool: https://www.playdeltaforce.com/act/mapswiki/
- Community map index with six Operations map families: https://www.3839.com/hykb/hykb_tools/sjz/
- Community six-map layered map viewer: https://www.yunmaku.com/map
- The official tool's currently indexed page exposes map and difficulty selectors, but its parsed public page does not expose a machine-readable coordinate export.
- The 3839 map viewer exposes six map families and resource categories including outdoor high-value loot, but some functions depend on its app/account environment.
- A separate public map index reports coordinates as season/version-specific and explicitly warns that coordinates are still being updated.

These sources are discovery and calibration references, not proof that every visible marker is a guaranteed item spawn. Do not import coordinates by estimating from page text or by mixing map versions, variants, or floors. Each imported point still needs a captured canonical map image, source/version metadata, and visual verification before it can be marked VERIFIED.

The existing 174 specialty-guide entries remain text-level leads. They are not upgraded to calibrated navigation points by this source discovery.
- A second community index, Delta Game Hub, exposes a searchable index of 123 named map/region/mechanism/extraction entries across six map families: https://www.deltagamehub.com/maps
- Its own limitations state that the point index is not fully re-verified against the current server, and exact map coordinates/layers should still be checked against the official interactive map. It also explicitly distinguishes container markers from guaranteed specialty-item spawns: https://www.deltagamehub.com/maps/space-base-loot-route
- The Treedom interactive viewer exposes map, difficulty, floor/layer, spawn, extraction, boss, and container-category controls: https://sjzdtz.treedom.cn/test/
- Treedom's public page records coverage additions for selected variants (including Baksh and underground Zero Dam) but also labels the coordinate set season-specific and continuously updated. The page's searchable text does not provide a direct coordinate export.
- These are useful manual source indexes. They do not currently provide a validated, directly importable set of all six maps' specialty-item coordinates plus walkable road/door graph.


## Additional open-source map-tool review — 2026-12-08

A public six-map 3D/2D viewer (MapleEve/DF3dMapTool) was reviewed as a possible calibration lead. Its README describes six map packages, POI layers, floor metadata, world-to-image projection, and route playback. However, the repository explicitly states that its map data is for viewing within that program and prohibits redistribution or extraction of its assets without permission. Its DMAP packages are encrypted and the repository states all rights reserved. Therefore:

- Do not copy, decrypt, extract, or redistribute its DMAP/GLB/map-image/POI assets into NOVA without explicit permission from the rights holder.
- The public README may inform high-level architectural research (e.g. normalized projections and floor-aware graph design), but it is not a source of importable licensed map data.
- Continue seeking official/publicly reusable map references or obtain explicit permission before importing third-party map datasets.
- No NOVA map point or connection is promoted to VERIFIED by this review.

Reference reviewed: https://github.com/MapleEve/DF3dMapTool (README and data-package notes checked 2026-12-08).
