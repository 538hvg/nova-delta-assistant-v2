# Brakkesh Marker Totals Cross-Source Audit — 2026-12-15

## Purpose

This note adds a second interactive-map source to the S12 Brakkesh resource audit and resolves an important count ambiguity: a map's total POI/location count is not its loot-container count.

## Newly inspected source: TacForce Hub

TacForce Hub's Brakkesh map page, inspected 2026-12-15, reports:
- 529 marked locations in total, Normal difficulty.
- 44 Safes, of which 16 are marked random.
- 20 Keycard rooms.
- 24 Weapon crates.
- 127 Valuables.
- 284 Other crates.
- 5 Extraction points.
- 15 Spawn points.
- 3 Workbenches/Stations.
- 6 Easter eggs.
- 1 Event location.
- Museum is the only building explicitly listed as having a floor plan.

Its interactive map interface exposes:
- Difficulty selectors: Normal, Easy, Hard.
- Floor/building selector.
- Layer groups: Containers, Keycard Doors, Spawns & Extracts, Tasks & Utilities, Enemies, Easter Eggs & Events, Fishing.
- Draw tools and image export.

The accessible text does not expose individual marker coordinates or per-area/per-floor marker listings. The 529 total is an aggregate of several kinds of markers, not 529 loot containers.

## Reconciliation with other map sources

| Source | Reported count | Correct interpretation | Limitation |
|---|---:|---|---|
| THGL Brakkesh map | 71 locations | POI/location entries for Brakkesh on its map landing page | Not the total number of loot pins |
| SenseOS transcription of Level Infinite map | Easy 445 / Normal 471 | Loot-container markers by difficulty in the Genesis-season official map transcription | Explicitly warns positions are Genesis season; not confirmed S12 |
| TacForce Hub Brakkesh | 529 total | Mixed marker inventory: containers, valuables, keycard rooms, spawns, extracts, stations, events, etc. | Normal only on the summary page; no area breakdown in accessible text |
| TacForce Hub safe subcategory | 44 safes, 16 random | Its own safe-marker taxonomy | Does not reconcile one-to-one with SenseOS Safe + Small Safe counts (19 + 22 = 41 on Normal) |

### Key finding: do not compare unlike totals

- THGL's 71 is not evidence that Brakkesh has only 71 loot containers. Its own home page describes the number as map locations/POIs.
- TacForce's 529 is a mixed marker total, not a loot-container-only total.
- SenseOS's 471 Normal count is specifically loot-container markers in an older official-map transcription.
- TacForce's 44 safes and SenseOS's Normal Safe + Small Safe total of 41 are a taxonomy/source mismatch. They may differ in classification, map version, or marker inclusion. Do not merge or average them.
- TacForce reports 20 keycard rooms, while prior community keycard sources list 18 cards/door entries in a different counting scheme. A room, a card type, and a locked-door marker are not interchangeable units.

## Implications for NOVA data model

Keep separate aggregates:
- `poi_location_count`
- `loot_container_marker_count`
- `safe_marker_count`
- `small_safe_marker_count`
- `keycard_room_count`
- `locked_door_marker_count`
- `valuable_marker_count`
- `spawn_marker_count`
- `extraction_marker_count`
- `utility_station_count`
- `event_marker_count`

Every aggregate must carry `source_id`, `source_checked_at`, `difficulty`, `season_scope`, and `counting_unit`.

For point-level records, retain nullable `x` and `y`, plus `area_id`, `floor_id`, `category_id`, `point_kind`, and `verification_status`. No coordinate is to be inferred from a building name, text description, or aggregate count.

## Area/floor extraction status

| Area | Current source evidence | Point-level result |
|---|---|---|
| Royal Museum | TacForce lists Museum as a building with a floor plan; prior community guides list 3 keycard rooms | Building/floor UI exists, but coordinates and full container list not exposed in text |
| Blue River Hotel | Listed as a Brakkesh region by other map sources; not listed as a TacForce floor-plan building | No per-floor marker export found |
| Brakkesh Market | Listed as a named POI | No region-specific marker export found |
| Parking Lot | Listed as a separate named POI | No region-specific marker export found |
| Grand Hammam | Listed as a named POI; old extraction/lever notes are version-sensitive | No region-specific marker export found |

## S12/currentness caution

Official S12 Aurora notes confirm Brakkesh 2.0 reworked Babel and changed the Central Command Zone layout. The third-party map sources inspected here do not provide a per-marker changelog proving every Brakkesh container pin was rechecked against the post-rework live map. Treat their pins as candidate evidence until cross-checked in-game or against a current screenshot.

## Sources

- TacForce Hub, Brakkesh map summary and interactive layer UI, inspected 2026-12-15: https://tacforcehub.com/maps/brakkesh.html
- TacForce Hub, Brakkesh interactive map: https://tacforcehub.com/operation.html?map=brakkesh
- THGL, Delta Force interactive maps landing page, updated 2026-12-10: https://deltaforce.th.gl/
- SenseOS, transcription of Level Infinite's interactive map, read 2026-11-05: https://senseos.gg/wiki/delta-force/interactive-map/
- Official Garena S12 Aurora announcement, 2026-11-10: https://deltaforce.garena.com/en/news/announcement/STZAUY
