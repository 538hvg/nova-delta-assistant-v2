# Brakkesh Non-Babel Container Layer Audit — 2026-12-15

## Scope

This audit continues the S12 Aurora Brakkesh 2.0 review outside New Tower of Babel. Priority areas: Royal Museum, Blue River Hotel, Brakkesh Market/Parking Lot, and Brakkesh Grand Hammam.

This is a source-and-version audit, not a claim that every container coordinate has been extracted. No coordinate is inferred from prose or from a region label.

## Current evidence and confidence

| Evidence | What it supports | What it does not prove | Status |
|---|---|---|---|
| SenseOS transcription of Level Infinite's interactive map, read 2026-11-05 | Brakkesh Easy/Normal legacy map marker totals by container category; region labels; 3 extraction markers and 11 insertion markers | S12 post-rework coordinate validation; per-region coordinates; Tide Prison/AZ3 coverage | Useful baseline; Genesis-season positions explicitly cautioned |
| THGL Brakkesh map page, map update shown as 2026-11-13; site changelog 2026-12-10 | 29 loot-container categories exist in its map taxonomy; 12 POI categories; 5 insertion/extraction categories; Brakkesh area labels refreshed in S12 | That every individual container pin was re-surveyed in S12 or that all 29 categories are active/visible simultaneously | Current map source, marker-level validation unknown |
| THGL Brakkesh keycard guide, updated 2026-10-31 | Community keycard-room names and door-marker counts, including Museum and Hotel | Post-S12 exact room geometry/coordinates; keycard content inside rooms | Pre-S12 baseline; non-Babel rooms still need in-raid verification |
| TimeSaver Brakkesh 2.0 guide, updated 2026-11-17 | 12 named regions and regional descriptions; Museum/Hotel/Hammam keycard room names | Exact container pins or coordinates | Regional cross-check only |
| Gamermir Brakkesh 2.0 guide, updated 2026-11-12 | Confirms S12 reworked Babel and Central Command Zone; warns older tower details may be stale | Current coordinates for any container | Strong version warning |

## S12 area inventory — non-Babel

The following region names are retained as area-level navigation labels, not as container coordinates:

1. Royal Museum — central landmark, cross-shaped complex with basement.
2. Blue River Hotel — western multi-storey hotel block.
3. Brakkesh Market — north-central market lanes, adjacent to Parking Lot.
4. Brakkesh Grand Hammam — north-central bathhouse, three floors.
5. Parking Lot — separate named POI adjacent to Brakkesh Market.
6. Cherry Town, Azure Town, Ahsarah Camp, Helipad Area, Loading Area, Water Storage Area — retained as additional non-Babel region buckets for later complete category coverage.

The 12-region list is community map taxonomy. It must not be interpreted as 12 loot zones with a known count of containers.

## Container category baseline

SenseOS transcribes the Level Infinite interactive map's Brakkesh marker totals as follows. These are legacy map-tool counts by difficulty, not a verified S12 live inventory and not per-area counts.

| Category | Easy | Normal |
|---|---:|---:|
| Safe | 11 | 19 |
| Small safe | 13 | 22 |
| Server | 4 | 4 |
| Computer | 7 | 7 |
| Computer bag | 5 | 5 |
| Computer case | 11 | 11 |
| Weapon crate | 5 | 6 |
| Large weapon crate | 18 | 18 |
| Ammo crate | 18 | 18 |
| Tool cabinet | 15 | 15 |
| Large toolbox | 34 | 34 |
| Lab coat | 11 | 11 |
| Clothing | 15 | 15 |
| Med kit | 15 | 15 |
| Medical supplies pile | 9 | 10 |
| Travel bag | 47 | 47 |
| Briefcase | 22 | 24 |
| Locker | 15 | 15 |
| Premium storage box | 19 | 20 |
| Drawer | 15 | 15 |
| Climbing bag | 16 | 18 |
| Courier carton | 43 | 43 |
| Flight case | 7 | 7 |
| Trash can | 6 | 6 |
| Field supply box | 16 | 16 |
| Bird nest | 12 | 12 |
| Hidden stash | 12 | 12 |
| Premium suitcase | 24 | 26 |

Count caveats:
- The 28 rows above are loot-container types in the transcribed baseline; THGL currently advertises 29 loot-container categories. The taxonomy mismatch must be resolved before claiming a complete category list.
- The source reports 445 Easy and 471 Normal loot-container markers. These are aggregate marker totals, not actual in-raid spawned items and not area-level counts.
- The marker count does not reveal whether an item is fixed, conditional, random-candidate, mode-specific, or currently active.
- Do not add these counts together across difficulties as if they were unique physical containers.

## Non-Babel keycard-room cross-check

Community keycard data lists the following non-Babel rooms. These are room references, not a complete container inventory:

| Area | Keycard room | Community marker count | S12 status |
|---|---|---:|---|
| Royal Museum | Museum Exhibition Suite (Red) | 1 | Room name retained; exact post-rework pin/content unverified |
| Royal Museum | Museum Abandoned Exhibition Hall (Gold) | 1 | Room name retained; exact post-rework pin/content unverified |
| Royal Museum | Museum Surveillance Room (Gold) | 1 | Room name retained; exact post-rework pin/content unverified |
| Blue River Hotel | Hotel Dining Room (Red) | 2 | Two door markers reported; do not mistake doors for two rooms |
| Blue River Hotel | Hotel Staff Break Room (Purple) | 1 | Room name retained; exact post-rework pin/content unverified |
| Grand Hammam / Old Bath | Old Bath VIP Room (Red) | 1 | Community room name; S12 location/content unverified |
| Grand Hammam / Old Bath | Old Bath Diner (Purple) | 1 | Community room name; S12 location/content unverified |

A marker count here means locked-door markers in the community keycard dataset. It is not the number of safes, containers, or loot spawns inside the room.

## Area-by-area audit state

### Royal Museum
- Confirmed area-level fact: central landmark; basement level is described in the Brakkesh 2.0 regional guide.
- Keycard rooms: Exhibition Suite, Abandoned Exhibition Hall, Surveillance Room (community baseline).
- Prior guide-derived room contents such as safe, lockers, tool cabinet, and clothing search spots remain unverified and are not promoted to confirmed S12 container coordinates.
- Next required evidence: current map-layer pins filtered by category and floor, then in-raid screenshot/coordinate verification.

### Blue River Hotel
- Confirmed area-level fact: western hotel block with two indoor floors in the regional guide.
- Keycard rooms: Dining Room and Staff Break Room (community baseline).
- Dining Room has two locked-door markers in the community keycard dataset; this is a door count, not a room or container count.
- Prior guide-derived safe, lab-coat, and small-safe details remain candidate notes only until current S12 map/raid evidence confirms them.
- Next required evidence: category-filtered map pins and floor-specific in-raid validation.

### Brakkesh Market and Parking Lot
- Confirmed as separate named POIs in multiple community map listings.
- No reliable region-specific container counts or coordinate export found in the accessible text sources during this audit.
- Do not distribute the global 445/471 counts across these areas by estimation.
- Next required evidence: map UI category filters and marker-by-marker capture.

### Brakkesh Grand Hammam
- Confirmed as a three-floor bathhouse in the current regional guide.
- Old Bath VIP Room and Old Bath Diner are listed as community keycard rooms.
- Historical extraction/lever descriptions are version-sensitive; do not use them as current route instructions without in-raid confirmation.
- No reliable per-category container count or coordinate export found in accessible text sources during this audit.

## Data handling rules for the radar

For each future point record, keep these fields separate:
- `map_id`, `area_id`, `floor_id`
- `category_id`, `marker_id`
- `point_kind`: fixed_marker / random_candidate / conditional / locked_room / extraction / insertion
- `difficulty`, `season_scope`, `source_version`
- `x`, `y` (nullable; never inferred from prose)
- `verification_status`: source_only / map_ui_seen / screenshot_located / in_raid_verified
- `active_routing` (false until current-season validation)

Do not merge:
- keycard door markers with loot-container markers;
- region labels with exact points;
- category totals with per-area totals;
- fixed map pins with the items actually spawned in a raid;
- ordinary bird nests with the excluded Golden Bird Nest reward chain.

## Outcome

This audit establishes a usable non-Babel area and category checklist, but it does **not** certify complete S12 container coverage. The strongest remaining gap is per-area, per-floor marker extraction with coordinate evidence. Royal Museum, Blue River Hotel, Market/Parking Lot, and Grand Hammam remain the first validation targets.

## Sources

- SenseOS, Delta Force Interactive Map transcription (read 2026-11-05): https://senseos.gg/wiki/delta-force/interactive-map/
- THGL, Brakkesh map: https://deltaforce.th.gl/maps/brakkesh
- THGL, All Brakkesh Keycards (updated 2026-10-31): https://deltaforce.th.gl/guides/all-brakkesh-keycards
- TimeSaver, Brakkesh 2.0 map/loot guide (updated 2026-11-17): https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide
- Gamermir, Brakkesh 2.0 map guide (published 2026-11-12): https://www.gamermir.com/delta-force/articles/delta-force-brakkesh-2-0-map
- GameMaps Brakkesh interactive map: https://www.gamemaps.net/game/delta_force/maps/delta_force_brakkesh
- Delta Force Maps Brakkesh interactive map: https://deltaforce-maps.com/brakkesh
