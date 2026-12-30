# Brakkesh December 2026 Live Map Layer Snapshot — 2026-12-15

## Source inspected

DFLoadout Brakkesh (Normal): https://dfloadout.gg/en/ban-do/brakkesh

Page inspected 2026-12-15. Its accessible text reports 27/27 supply-point layers enabled, 11 insertion markers, 3 extraction-layer groups with 5 total markers (2 lever, 2 backpack-conditional, 1 task extraction), 1 boss marker, and a Royal Museum floor selector for B1, 1F, and 2F.

The page changelog states:
- 2026-12-03: maps rebuilt for the new game version, adding indoor floors, point lists, radiation zones, locked rooms with required keys, and daily-password links.
- 2026-12-05: markers on every map reviewed and placed more precisely; building floors reorganized.
- 2026-12-09: Brakkesh live position added inside Royal Museum with floor identification. The minimap must remain visible; if signal is lost or the minimap is off, the position pauses.

This makes DFLoadout a stronger current map-layer reference than the Genesis-season transcription. It remains a third-party map source; changelog statements do not independently prove each pin against a live raid.

## Current accessible Normal supply-layer counts

| Category | DFLoadout marker count |
|---|---:|
| Safe | 19 |
| Hidden Stash | 12 |
| Drawer | 15 |
| Locker | 15 |
| Large Toolbox | 35 |
| Computer | 8 |
| Computer Bag | 5 |
| Computer Case | 12 |
| Climbing Bag | 18 |
| Large Weapon Crate | 18 |
| Ammo Crate | 18 |
| Server | 4 |
| Premium Storage Box | 23 |
| Tool Cabinet | 15 |
| Premium Suitcase | 26 |
| Flight Case | 7 |
| Courier Carton | 43 |
| Trash Can | 6 |
| Travel Bag | 47 |
| Bird Nest | 12 |
| Briefcase | 24 |
| Weapon Crates | 6 |
| Small Safe | 22 |
| Piece of Clothing | 26 |
| Med Kit | 15 |
| Pile of Medical Supplies | 10 |
| Field Supply Box | 16 |

The page exposes 27 category layers. The counts above are layer marker totals on the Normal page, not guaranteed spawned containers per match.

## Comparison with older Genesis-season transcription

| Category | SenseOS older Normal | DFLoadout current page | Difference |
|---|---:|---:|---:|
| Safe | 19 | 19 | 0 |
| Small Safe | 22 | 22 | 0 |
| Computer | 7 | 8 | +1 |
| Computer Case | 11 | 12 | +1 |
| Large Toolbox | 34 | 35 | +1 |
| Premium Storage Box | 20 | 23 | +3 |
| Piece of Clothing | 15 | 26 | +11 |
| Other overlapping categories | varies | mostly same | See layer taxonomy |

Do not interpret differences as newly added in-game containers without further evidence. Sources may differ in update date, category semantics, inclusion rules, and map pin maintenance. DFLoadout's 26 Piece of Clothing may include clothing markers that another map source separates or omits.

The prior 28-category SenseOS list and THGL's 29-category taxonomy are not the current DFLoadout taxonomy. The current accessible DFLoadout page has 27 supply layers. These category totals must remain source-scoped and must not be merged into one synthetic inventory.

## Royal Museum floor coverage

DFLoadout explicitly exposes:
- B1
- 1F
- 2F

Its 2026-12-09 changelog says live position can identify the player's position inside the Royal Museum and show the floor. This is a concrete lead for building floor-aware radar behavior.

Important limitation: the text extraction exposes the floor selector and category totals but not each marker's floor assignment or x/y coordinate. Therefore:
- Museum floor count is confirmed as three selectable levels in this tool.
- Per-floor safe/container counts are not yet confirmed.
- No individual x/y coordinates are copied or inferred in this audit.
- Other Brakkesh buildings do not show a floor selector in the accessible text snapshot; do not assume they have no multiple floors.

## Reconciliation with safe-point source

Delta Game Hub's safe page says its data check date is 2026-07-21 and lists 24 Normal safe/small-safe markers (11 safe + 13 small safe) and 41 Hard/Confidential markers (19 safe + 22 small safe), with fixed, keycard, action-reward and random-candidate distinctions.

A fresh direct page read on 2026-12-15 shows 19 Safe + 22 Small Safe = 41 category markers, matching the older SenseOS Normal Safe + Small Safe aggregate of 41. Delta Game Hub's Normal safe-page total is 24, because it reports a differently scoped safe/small-safe candidate list with its own fixed/access/random categories. The earlier draft of this file incorrectly transcribed Safe as 21; corrected here after re-opening the current DFLoadout page. This removes the supposed +2 Safe discrepancy. Remaining category differences (for example Computer 7 vs 7, Large Toolbox 34 vs 34, Clothing 15 vs 15) should be compared using like-for-like labels and difficulty.

## Radar data implications

For each map layer observation, store:
- `source_id`, `source_checked_at`, `source_update_date`
- `map_id`, `difficulty`, `season_scope`
- `category_id`, `marker_count`, `counting_unit`
- `floor_selector_values`
- `point_level_coordinates_available`
- `verification_status`

For actual point records, store floor and coordinate only when visible in a map export/screenshot or verified in a raid. A category total is not enough to create point records.

## Current conclusions

1. Royal Museum's B1/1F/2F floor selector and indoor live-position support are confirmed as DFLoadout tool features.
2. The current DFLoadout Brakkesh Normal page exposes 27 supply layers; this differs from the older 28-category Genesis transcription and THGL's 29-category taxonomy.
3. The current page shows 19 Safe + 22 Small Safe = 41, matching the older SenseOS Normal aggregate. An earlier 21-Safe transcription was an error and has been corrected.
4. The current page is a stronger candidate for S12 map pin extraction, but its accessible text does not disclose per-marker coordinates or per-floor counts.
5. The next work item is to capture the actual interactive map layer/point list by floor, starting with Museum B1, 1F, and 2F, and compare each safe/container pin with Delta Game Hub's legacy candidate list.

## Sources

- DFLoadout Brakkesh Normal interactive map and changelog, inspected 2026-12-15: https://dfloadout.gg/en/ban-do/brakkesh
- Delta Game Hub Brakkesh safe locations, data checked 2026-07-21: https://www.deltagamehub.com/maps/brakkesh-safes
- SenseOS transcription of Level Infinite interactive map, read 2026-11-05: https://senseos.gg/wiki/delta-force/interactive-map/
- THGL Brakkesh map: https://deltaforce.th.gl/maps/brakkesh
- TacForce Hub Brakkesh map: https://tacforcehub.com/maps/brakkesh.html
