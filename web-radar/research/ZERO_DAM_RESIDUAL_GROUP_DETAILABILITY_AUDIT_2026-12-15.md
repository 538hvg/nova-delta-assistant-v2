# ZERO DAM RESIDUAL GROUP DETAILABILITY AUDIT — 2026-12-15

## Purpose
Determine whether the five residual supply groups can currently be expanded into point-level container records from the accessible public map documentation, without inventing types or coordinates.

## Verified source statement
The GGGuides Zero Dam page says the six numbered areas have dedicated detail pages, while the remaining supply points are on open ground or inside the dam and have no page of their own. It lists these residual groups:
- in-match contracts: 43
- open ground between named areas: 41
- river channel: 14
- small substation: 8 (one keycard-locked)
- inside the dam: 7

The page separately says a further 18 supply points are action rewards unlocked by completing an in-match task. It does not define the relationship between these 18 and the 43 in-match-contract group. This remains unresolved.

## What can and cannot be derived
| Group | Count | Container-type breakdown | Exact point coordinates | Current disposition |
|---|---:|---|---|---|
| In-match contracts | 43 | Not published on the accessible page | Not published | Group total only |
| Open ground | 41 | Not published | Not published | Group total only |
| River channel | 14 | Not published | Not published | Group total only |
| Small substation | 8 | Not published | Not published | Group total; one keycard-locked |
| Inside the dam | 7 | Not published | Not published | Group total only |
| Action rewards | 18 | Not published | Not published | Separate unresolved relation; do not add |

The overview map artwork is described as a redraw measured from the publisher's map tool. It provides broad landform, water, roads, buildings, crossings, area labels, spawns, extracts and boss placement. The accessible text does not expose individual residual supply marker coordinates or container classes. The map overview must not be treated as a substitute for point coordinates.

## Important cross-source warning
Other public map sources expose aggregate counts and layer categories, but they use different schemas and coverage:
- Delta Force Database: 316 mixed markers / 35 layers, including 268 container-layer markers, 24 extraction/spawn markers, and 24 extras. Its current accessible page does not provide a verified one-to-one mapping from those layers to the GGGuides residual groups.
- SenseOS transcription of the official Genesis map tool: Zero Dam Easy 280 containers across 28 types and Normal 278 across 27 types. This is explicitly Genesis-era data and is not current S12 point validation.
- TH.GL: 457 mixed Zero Dam locations in its index, not a container-only total.

Do not subtract aggregate counts across these sources to infer the five residual groups' container types or coordinates.

## Radar data policy
1. Preserve each residual group as a region-level aggregate record only.
2. Do not create one record per marker until an actual point source is available.
3. Keep coordinate, floor, container type, lock state, and raid-spawn probability null unless directly evidenced.
4. Keep the 18 action-reward relationship unresolved.
5. Do not use historical Genesis positions for S12 route navigation.
6. A future screenshot-based digitization pass may create candidate positions, but each candidate must retain source image, map/floor, calibration method, and confidence; it must not be silently upgraded to verified.

## Source URLs
- https://ggguides.uk/hot-games/delta-force/maps/zero-dam/
- https://deltaforcedb.com/maps/zerodam/
- https://senseos.gg/wiki/delta-force/interactive-map/
- https://th.gl/maps
