# Zero Dam Area Census Reconciliation — 2026-12-15

## Source and scope
Primary evidence for the area tables below is GGGuides' extraction of Level Infinite's official Zero Dam map-tool markers, read October 10, 2026. It is a community transcription of official map-tool data, not a live in-game census and not necessarily a current S12/Aurora coordinate set.
- Full map: https://gguides.uk/hot-games/delta-force/maps/zero-dam/
- Administrative Area: https://gguides.uk/hot-games/delta-force/maps/zero-dam/administrative-area/
- Cement Plant: https://gguides.uk/hot-games/delta-force/maps/zero-dam/cement-plant/
- Visitor Center: https://gguides.uk/hot-games/delta-force/maps/zero-dam/visitor-center/
- Major Substation: https://gguides.uk/hot-games/delta-force/maps/zero-dam/major-substation/
- Barracks: https://gguides.uk/hot-games/delta-force/maps/zero-dam/barracks/

## Six named areas: verified source totals
| Area | Supply markers | Container kinds | Keycard locked |
|---|---:|---:|---:|
| Administrative Area (building + grounds combined) | 97 | 27 | 20 |
| Cement Plant | 27 | 13 | 6 |
| Visitor Center | 16 | 8 | 4 |
| Major Substation | 19 | 10 | 5 |
| Pipeline Area | 0 | 0 | 0 |
| Barracks | 8 | 6 | 2 |
| **Six-area subtotal** | **167** | — | **37** |

The source states 280 supply markers across the map. The six named areas account for 167; the remaining 113 are separately attributed as:
- In-match contracts: 43
- Open ground between areas: 41
- River channel: 14
- Small substation: 8
- Inside the dam: 7

Check: 167 + 43 + 41 + 14 + 8 + 7 = 280.
The keycard-locked count is 38 map-wide. The five named areas with keycard points total 37 (20+6+4+5+2); the small substation contributes the remaining 1. This reconciles exactly.

## Marker category breakdowns by named area

### Administrative Area — 97 markers / 27 kinds / 20 keycard
The source combines two labels, administration building and administration building, grounds; do not split counts between them.
- Computer Case 7
- Tool Cabinet 7
- Bird Nest 6
- Hidden Stash 6
- Large Toolbox 6
- Large Weapon Crate 6
- Ammo Crate 5
- Travel Bag 5
- Briefcase 4
- Field Supply Box 4
- Locker 4
- Piece of Clothing 4
- Piece of Clothing (Lab Coat) 4
- Server 4
- Flight Case 3
- Med Kit 3
- Pile of Medical Supplies 3
- Trash Can 3
- Computer 2
- Courier Carton 2
- Drawer 2
- Safe 2
- Cement Truck 1
- Premium Storage Box 1
- Premium Suitcase 1
- Small Safe 1
- Weapon Crates 1

### Cement Plant — 27 markers / 13 kinds / 6 keycard
- Tool Cabinet 4
- Cement Truck 3
- Computer Case 3
- Piece of Clothing 3
- Travel Bag 3
- Flight Case 2
- Large Weapon Crate 2
- Weapon Crates 2
- Bird Nest 1
- Drawer 1
- Hidden Stash 1
- Locker 1
- Premium Suitcase 1

### Visitor Center — 16 markers / 8 kinds / 4 keycard
- Premium Suitcase 4
- Briefcase 3
- Hidden Stash 3
- Med Kit 2
- Ammo Crate 1
- Computer Case 1
- Drawer 1
- Small Safe 1

### Major Substation — 19 markers / 10 kinds / 5 keycard
- Piece of Clothing (Lab Coat) 3
- Server 3
- Tool Cabinet 3
- Large Toolbox 2
- Locker 2
- Travel Bag 2
- Ammo Crate 1
- Piece of Clothing 1
- Pile of Medical Supplies 1
- Safe 1

### Barracks — 8 markers / 6 kinds / 2 keycard
- Ammo Crate 3
- Computer 1
- Computer Case 1
- Courier Carton 1
- Med Kit 1
- Server 1

### Pipeline Area
- 0 supply markers in this source's named-area classification. It is an extraction/route area, not a loot-bearing named area in this table.

## Important interpretation
1. These are fixed map-tool supply markers grouped by region, not per-match actual spawns or guaranteed loot contents.
2. The category "Cement Truck" is counted by the source as a supply point. It is not an ordinary searchable container; NOVA must preserve its type and not present every supply marker as a searchable box.
3. Administrative Area 97 includes two map-tool region labels; no split is available in the source text.
4. The 113 remaining supply markers are not missing: they are outside the six named pages and are grouped as contracts, open ground, river channel, small substation, and inside the dam. They need separate research rather than being assigned to the six named areas.
5. The map page labels this source snapshot October 10, 2026 and notes that it is provisional / regular tier only. SenseOS' transcription of the same official map tool also describes its marker positions as Genesis-season data. These counts therefore remain versioned historical/reference evidence pending S12 live verification.
6. This source's map-wide 280 differs from Delta Force Database's separate 268 container-layer markers and its different category taxonomy. Do not add or force-match the totals.
7. No marker coordinates are copied into this file. The area pages describe their marker positions as coming from the official map tool, but the extracted text tables only expose category counts, not individual X/Y coordinates.

## NOVA database actions
- Store each area's counts as source observations with source date, tier/mode scope, and verification status.
- Keep the 113 out-of-area markers in their own region buckets.
- Keep Cement Truck separate from searchable containers.
- Keep category source labels unchanged; no semantic merges based solely on translated names.
- Do not claim this constitutes S12 completeness or coordinate-level import.
- Continue excluding Protocol Crates and their reward chains from the user's active database.

## Next target
Investigate the 113 out-of-area markers: especially the 43 contract/task reward markers, 41 open-ground markers, 14 river-channel markers, 8 small-substation markers, and 7 inside-dam markers. Determine which are relevant resource containers, which are task/action rewards, and which are routes/extraction-related, while retaining source-native types and avoiding coordinate guesses.
