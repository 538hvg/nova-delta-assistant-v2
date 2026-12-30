# Zero Dam Area-Level Container Evidence and Taxonomy Correction — 2026-12-15

## New area-level evidence
GGGuides' Administrative Area page, based on the publisher's own official map-tool markers and read October 10, 2026:
https://gguides.uk/hot-games/delta-force/maps/zero-dam/administrative-area/

It reports 97 supply markers across 27 container types in the combined "administration building" and "administration building, grounds" area labels, with 20 requiring keycards. Its category breakdown includes:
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

This is useful area-level count evidence, but it is not a marker-coordinate export. The two administration labels are grouped in the article, so these 97 points must not be assigned to either sub-area individually.

GGGuides' Visitor Center page:
https://gguides.uk/hot-games/delta-force/maps/zero-dam/visitor-center/
reports 16 markers across 8 container types, 4 requiring keycards:
- Premium Suitcase 4
- Briefcase 3
- Hidden Stash 3
- Med Kit 2
- Ammo Crate 1
- Computer Case 1
- Drawer 1
- Small Safe 1

The Visitor Center breakdown demonstrates that Premium Suitcase is a distinct official-tool category and is not synonymous with ordinary Suitcase.

## Taxonomy source comparison
The deltaforce-maps.com Zero Dam control panel visibly separates civilian categories:
Briefcase, Climbing Bag, Computer Bag, Computer Case, Courier Carton, Drawer, Flight Case, Garbage Bin, Piece Of Clothing, Premium Storage Box, Premium Suitcase, Server, Storage Box, Tool Cabinet, Travel Bag.
It separately lists military and other categories, including Bird Nest, Cement Truck, Computer, Hidden Stash, Safe, and Small Safe.
Source: https://deltaforce-maps.com/zero-dam

This confirms that the map publisher's UI treats Storage Box, Premium Storage Box, Premium Suitcase, Climbing Bag, Computer Bag, and Travel Bag as distinct filter labels. It does not, by itself, prove that every category has current Zero Dam markers or disclose counts.

## Correction to previous TH.GL Storage Box note
The current search-indexed TH.GL Storage Box guide says 60 known Storage Box locations across 5 maps and last updated October 22, 2026:
https://deltaforce.th.gl/guides/Storage%20Box?map=Dam_Iris_floor_3
A prior note transcribed October 11. Use October 22 as the current visible guide date; preserve the 60 as a five-map aggregate, not a Zero Dam count.

## Reconciliation against current sources
- Delta Force Database currently lists 26 container layers / 268 container markers for Zero Dam. It does not expose Locker, Storage Box, Climbing Bag, Computer Bag, Premium Suitcase as separate matching layers in its visible list.
- Official-tool transcription (SenseOS) has Locker, Climbing Bag, Premium Storage Box, Premium Suitcase as distinct labels, with Genesis-era Easy/Normal counts.
- GGGuides area breakdown independently shows Locker and Premium Suitcase in named Zero Dam areas; it does not supply coordinates in the text extraction.
- deltaforce-maps.com UI distinguishes Storage Box, Premium Storage Box, Premium Suitcase, Climbing Bag, Computer Bag and Travel Bag by label.
- TH.GL provides a separate Storage Box guide but its 60 count is across five maps, not Zero Dam.

## NOVA data decision
1. Keep source taxonomy labels separate. Do not merge Storage Box with Locker or Premium Storage Box; do not merge Premium Suitcase with Suitcase; do not merge Computer Bag with Computer Case or Travel Bag.
2. Add the GGGuides area-level counts as source observations only, scoped to combined Administrative Area + grounds and Visitor Center. They are not coordinates or confirmed per-match spawns.
3. Do not split the 97 administrative markers between building and grounds without point-level evidence.
4. Do not convert the 60 TH.GL Storage Box guide total into a Zero Dam count.
5. Keep old official Easy/Normal totals versioned as Genesis-era comparison data; do not label them as verified S12 live counts.
6. Continue to exclude protocol crates and protocol-crate reward chains from the active user-facing database.

## Next work
Collect equivalent area-level tables for remaining Zero Dam areas (Barracks, Cement Plant, Major Substation, Visitor Center, Pipeline Area, and other administrative sub-areas where separately available). Then reconcile category totals against the source-wide totals without inventing missing points. Coordinates remain blank unless exposed by a verifiable marker-level source.
