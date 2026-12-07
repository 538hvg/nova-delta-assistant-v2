# NOVA route-data readiness audit — 2026-12-07

## Repository snapshot

- Repository: 538hvg/nova-delta-assistant-v2
- Audited default-branch commit: 563555e48467b480d590bccf05c6df2c133b202c
- Latest Android Actions run at audit time: run 201, conclusion `success`
- Debug artifact: `NOVA-Delta-Assistant-debug` (about 22.1 MiB; Actions artifact expires 2027-03-07)

## Current data inventory

The specialty guide contains 181 actual `MapSpecialtyEntry` records across the six Operations map families (the `MapSpecialtyEntry` data-class declaration is not a record). These records are human-readable leads, not calibrated navigation points.

| Map | Specialty-guide records |
|---|---:|
| 零号大坝 | 21 |
| 长弓溪谷 | 32 |
| 巴克什 | 25 |
| 航天基地 | 31 |
| 潮汐监狱 | 41 (33 specialty/keycard + 8 non-exclusive loot checks) |
| AZ3 / 超临界 | 31 |
| **Total** | **181** |

The built-in `assets/maps/catalog.json` currently has six map records, and every map has empty `points` and `connections` arrays. Therefore the built-in route graph currently contains:

- 0 calibrated map points
- 0 verified road/door connections
- 0 routes that can be honestly presented as turn-by-turn routes

The guide also includes eight single-source buoyancy-compensator probability checks on Tide Prison. This item is explicitly marked non-exclusive (it can drop on other maps); these are supplementary loot checks, not Tide Prison specialty loot. The guide's coordinate audit also found 0 entries marked `MAP_CALIBRATED` at this snapshot.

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
