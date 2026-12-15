# Zero Dam Container Taxonomy Crosswalk — 2026-12-15

## Scope
This is a category-name and count crosswalk, not a coordinate export and not a claim that every marked container spawns in every match. Keep source labels intact until an individual marker can be matched. The current target is S12 / Aurora; older difficulty tables are comparison evidence only unless current-mode validity is independently confirmed.

## Sources checked
- Official Level Infinite map tool: https://www.playdeltaforce.com/act/mapswiki/
- Delta Force Database Zero Dam interactive map: https://deltaforcedb.com/maps/zerodam/
- SenseOS transcription of the official tool: https://senseos.gg/wiki/delta-force/interactive-map/
- DeltaForce-maps category panel: https://deltaforce-maps.com/zero-dam
- GGGuides area-level extraction of official-tool labels: https://gguides.uk/hot-games/delta-force/maps/zero-dam/administrative-area/
- Delta Game Hub comparison article (dated 2026-07-21 in page text): https://www.deltagamehub.com/maps/zero-dam-loot-route

## Observed source taxonomy

### Official map tool / SenseOS transcription
The official-tool transcription lists 28 container kinds for Zero Dam, with Easy / Normal counts:
- Safe 15 / 15
- Small Safe 3 / 5
- Server 9 / 9
- Computer 17 / 17
- Computer Case 18 / 20
- Weapon Crate 3 / 4
- Large Weapon Crate 11 / 11
- Ammo Crate 13 / 13
- Tool Cabinet 17 / 17
- Large Toolbox 21 / 21
- Piece of Clothing (Lab Coat) 11 / 11
- Piece of Clothing 11 / 15
- Med Kit 9 / 9
- Pile of Medical Supplies 5 / 7
- Travel Bag 18 / 18
- Briefcase 8 / 9
- Locker 13 / 5
- Premium Storage Box 1 / 1
- Drawer 4 / 4
- Climbing Bag 1 / 1
- Courier Carton 5 / 5
- Flight Case 6 / 6
- Trash Can 5 / 5
- Cement Truck 6 / 0
- Field Supply Box 12 / 12
- Bird Nest 22 / 22
- Hidden Stash 10 / 10
- Premium Suitcase 6 / 6

The official map page itself currently exposes the Zero Dam map and its controls. The counts above are the SenseOS transcription of the official tool, not a fresh in-game spawn census.

### Delta Force Database
The current Zero Dam page exposes 26 container layers / 268 container markers:
Safe 15; Computer 18; Server 9; Travel Bag 18; Small Safebox 3; Weapon Crate 3; Computer Case 18; LG Weapon Crate 11; Ammo Crate 13; Tool Cabinet 17; LG Tool Box 21; Lab Coat 11; Clothing 11; Military Medkit 9; Medical Pile 5; Briefcase 8; Premium Storage 3; Drawers 4; Courier Carton 5; Flight Case 6; Dumpster 5; Field Supply 12; Bird Nest 22; Stash 10; Suitcase 5; Cement Truck 6.
Its separate map extras are Keycard Door 12, Boss 6, Secret Crate 6. Its total 316 markers includes containers and extras plus extraction/spawn categories; do not call 316 the container count.

## Crosswalk findings (do not merge counts yet)
1. Clear label correspondences:
   - Safe ↔ Safe
   - Small Safe ↔ Small Safebox
   - Server ↔ Server
   - Computer ↔ Computer
   - Computer Case ↔ Computer Case
   - Weapon Crate ↔ Weapon Crate
   - Large Weapon Crate ↔ LG Weapon Crate
   - Ammo Crate ↔ Ammo Crate
   - Tool Cabinet ↔ Tool Cabinet
   - Large Toolbox ↔ LG Tool Box
   - Piece of Clothing (Lab Coat) ↔ Lab Coat
   - Piece of Clothing ↔ Clothing
   - Med Kit ↔ Military Medkit (probable terminology match; retain source labels)
   - Pile of Medical Supplies ↔ Medical Pile
   - Travel Bag ↔ Travel Bag
   - Briefcase ↔ Briefcase
   - Premium Storage Box ↔ Premium Storage (name correspondence, but counts differ: official 1 vs DB 3)
   - Drawer ↔ Drawers
   - Courier Carton ↔ Courier Carton
   - Flight Case ↔ Flight Case
   - Trash Can ↔ Dumpster (probable localization/category match; retain source labels)
   - Field Supply Box ↔ Field Supply
   - Bird Nest ↔ Bird Nest
   - Hidden Stash ↔ Stash
   - Cement Truck ↔ Cement Truck
2. Official-only labels in the current comparison: Locker (13 Easy / 5 Normal) and Climbing Bag (1 / 1). The DB page does not expose matching layers.
3. DB-only / ambiguous labels: Suitcase (5) has no exact-name counterpart in the official transcription; Premium Suitcase (6 / 6) is a distinct official label. Do not assume Suitcase = Premium Suitcase.
4. Premium Storage count mismatch: official 1 / 1 versus DB 3. This is a real unresolved source discrepancy, not a basis to add two markers.
5. The official Easy / Normal counts are not automatically current S12 values. The July 2026 article reports the official-tool Normal count table as 278 total container markers and Easy as 280; use it as versioned reference, not as a live guarantee.
6. The DB's 268 container-layer count is its own current visible layer set. It is not interchangeable with the official 280 / 278 counts; the DB layer list lacks two named categories and differs on several labels/counts.

## Operational handling for NOVA
- Preserve the original source category, source version/date, difficulty/mode, and source count separately.
- Do not add official-tool and third-party counts together.
- Do not use a crosswalk as proof that two differently named markers share the same physical coordinate.
- Mark Locker and Climbing Bag as official-source categories missing from the DB taxonomy pending marker-level verification.
- Mark Suitcase and Premium Storage as unresolved taxonomy/count discrepancies.
- Keep fixed map marker counts distinct from per-match actual container spawns and loot contents.
- Do not add protocol crates or protocol-crate reward chains to the user's active resource database.

## Current conclusion
The taxonomy comparison is now substantially clearer, but coordinate-level identity is still unproven. The next useful step is to obtain marker-level evidence for the two missing categories (Locker and Climbing Bag), and resolve the Premium Storage / Premium Suitcase / Suitcase distinction without fabricating matches. If marker coordinates are not publicly exposed, leave those coordinate fields empty and retain the discrepancy as unresolved.
