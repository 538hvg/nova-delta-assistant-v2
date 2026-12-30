# Zero Dam electronic-container research — 2026-12-15

## Scope
Electronic container classes covered:
- Computer
- Computer Case
- Server

This pass reconciles aggregate counts, mode differences, and the subset explicitly listed as keycard-locked. It does not create coordinates or claim current CN S12 validation.

## Official-map-derived aggregate counts (Delta Game Hub transcription)
Source: https://www.deltagamehub.com/maps/zero-dam-loot-route
Source page says its official map data was checked on 2026-07-21.

| Category | Ordinary | Confidential | Difference |
|---|---:|---:|---:|
| Computer | 17 | 17 | 0 |
| Computer Case | 18 | 20 | +2 |
| Server | 9 | 9 | 0 |
| Electronic total | 44 | 46 | +2 |

The site explicitly warns that map markers may include open, keycard-locked, action-gated, and random-candidate containers. A marker is not a guarantee that loot appears in every match.

## Keycard-locked electronic subset
Source: https://www.deltagamehub.com/maps/zero-dam-keycards
Ordinary action lists 38 keycard-required container markers in total; Confidential lists 35. The electronic subset below is taken from the detailed list (same entries labelled ordinary/confidential unless noted).

- Computer Case: 7
  - Cement Plant: 2
  - Barracks: 1
  - Administrative Area: 4
- Server: 5
  - Barracks: 1
  - Administrative Area: 2
  - Main Power Station: 2
- Computer: 2
  - Administrative Area: 2
- Total electronic keycard-locked containers: 14

Important: these are container markers behind keycard access, not 14 keycard doors, not 14 rooms, and not 14 additional electronic points on top of the aggregate count. Do not double-count them.

The same page groups keycard containers by nearby map coordinates, but its "nearby point groups" are only a UI decluttering device. They are not room IDs or floor/entrance identifiers.

## Independent aggregate comparison
- Delta Force Database community interactive map: Computer 18, Computer Case 18, Server 9.
  URL: https://deltaforcedb.com/maps/zerodam/
- Delta Game Hub ordinary-action transcription: Computer 17, Computer Case 18, Server 9.
  URL: https://www.deltagamehub.com/maps/zero-dam-loot-route
- Earlier 3839 layer snapshot recorded Computer 19, Computer Case 22, Server 9.
  The counts are not identical. Keep each source snapshot separate; do not average or silently overwrite.
- Server count is 9 across all three sources, but matching aggregate counts do not prove marker identity or S12 validity.
- The current public search result from the separate interactive map at https://sjzdtz.treedom.cn/test/ reports Computer 19, Computer Case 20, Server 9. This is another conflicting snapshot and should be kept as a separate source pending scope/version review.

## Regional evidence currently available
- Administrative Area publisher-map transcription (GGGuides, checked 2026-10-10): 97 supply points total; Computer Case 7, Server 4, Computer 2; 20 keycard-required markers across all container types.
  URL: https://ggguides.uk/hot-games/delta-force/maps/zero-dam/administrative-area/
- Keycard container list: administrative-area cluster 1 contains Server ×2, Computer ×1, Lab Coat ×1; other listed keycard electronics are recorded above.
- Visitor Center publisher-map transcription: Computer Case ×1, 16 supply points total, 4 keycard-required markers.
  URL: https://ggguides.uk/hot-games/delta-force/maps/zero-dam/visitor-center/
- Delta Game Hub keycard list confirms locked electronic points in Cement Plant, Barracks, Administrative Area, and Main Power Station. It does not supply precise room/floor names for every marker in its text rendering.

These regional counts come from different source versions and classification schemes. Do not add them to the all-map totals.

## Current S12 handling
- All these source datasets predate CN S12 or have unconfirmed version scope.
- Current-client verification remains required before any marker is promoted to active.
- Keep ordinary and Confidential counts separate.
- Keep keycard access as an attribute on the same container marker, not a duplicate marker.
- Do not assume a computer, computer case, or server guarantees a specific high-value item.
- Do not import coordinates from prose, regional totals, or nearby-point clusters.

## NOVA data model requirements
Each electronic POI should eventually carry:
- mapId = zero_dam
- category = computer | computer_case | server
- mode = ordinary | confidential | unknown
- access = open | keycard | action_gated | unknown
- region and floor (only when directly evidenced)
- marker coordinate and coordinate source (only after visual/map extraction)
- sourceId, sourceCheckedAt, sourceVersionScope
- currentSeasonStatus = unverified until checked in CN S12 client
- spawnClass/contentAvailability separately from marker existence

## Next work
1. Extract individual electronic marker positions from an interactive map or its underlying client-side data; current text search only confirms counts and some region labels.
2. Reconcile marker identities across 3839, Delta Game Hub, Delta Force Database, and the publisher-map transcription before deduplication.
3. Capture exact floor/room labels for all 14 keycard electronic containers.
4. Inspect the remaining open/action-gated electronic markers by region.
5. Only then create coordinate POIs; do not infer positions from counts or text descriptions.
