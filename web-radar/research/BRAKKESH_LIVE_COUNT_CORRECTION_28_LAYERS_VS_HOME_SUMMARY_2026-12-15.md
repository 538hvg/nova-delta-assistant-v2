# Brakkesh Live Count Correction: 28-Layer Sum vs Home Summary — 2026-12-15

## Why this correction exists
A previous audit incorrectly treated a supposed live "Confidential" Brakkesh page as showing 27 categories totaling 461 and reported a difference of 18 against the home-page 479 loot count. Rechecking the actual publicly readable DFLoadout pages on 2026-12-15 does not support that 27/461 snapshot. This note supersedes that specific claim.

## Directly readable map page
The accessible DFLoadout Brakkesh map page is headed "Brakkesh Map (Normal)" and exposes 28 resource categories. The map page is not labeled Confidential. Its region selector lists Ahsarah Camp, Royal Museum, Cherry Town, Brakkesh Market, Azure Town, Brakkesh Grand Hammam, Blue River Hotel, Parking Lot and Athanya Ruins.

The 28 visible category counts are:

| Category | Count |
|---|---:|
| Safe | 19 |
| Small safe | 22 |
| Server | 4 |
| Computer | 7 |
| Computer case | 11 |
| Computer bag | 5 |
| Weapon crate | 6 |
| Large weapon crate | 18 |
| Ammo crate | 18 |
| Tool cabinet | 15 |
| Large toolbox | 34 |
| Lab coat | 11 |
| Clothing | 15 |
| Med kit | 15 |
| Medical supply pile | 10 |
| Travel bag | 47 |
| Briefcase | 24 |
| Locker | 15 |
| Premium storage box | 20 |
| Drawer | 15 |
| Climbing bag | 18 |
| Courier carton | 43 |
| Flight case | 7 |
| Trash can | 6 |
| Field supply box | 16 |
| Bird nest | 12 |
| Hidden stash | 12 |
| Premium suitcase | 26 |
| **Sum** | **471** |

The 28 counts sum exactly to 471. This arithmetic was independently checked from the visible values. The map page additionally lists 11 insertion points, 2 lever extraction points and 1 conditional extraction point.

## Home-page summary discrepancy
The DFLoadout Chinese home page, checked 2026-12-15, reports Brakkesh as 479 loot points, 11 spawns, 5 extracts and 1 boss, for 496 total points. Its linked map page currently exposes the Normal 28-category table summing to 471 loot markers, 11 spawns and 3 extracts. Therefore:
- Home summary loot count: 479
- Visible Normal map category sum: 471
- Unexplained difference: 8
- Home summary extracts: 5 vs map page visible extracts: 3
- Home summary total: 496, which equals 479 + 11 + 5 + 1

The home page summary may be generated from a different variant, aggregation, or data snapshot. The readable page does not explain the difference. Do not invent eight missing resource categories or two extra extraction pins. Keep the two source scopes separate pending underlying marker export.

## Important correction to prior research
- The prior claimed "27 categories / 461 / live Confidential" snapshot is not confirmed by the readable page and must not be used as the current source of truth.
- The 28-category Normal page table is directly readable and its sum is 471.
- Earlier Normal category counts (Safe 19, Small safe 22, Server 4, Computer 7, Computer case 11, etc.) match this 28-category page and remain valid as a page snapshot, not as a guarantee of S12 in-game spawns.
- The 479 home-page figure is retained as a separate site summary, not substituted for the 471 layer sum.

## Current-season caveat
The source page update log says all map markers were reviewed and placed more accurately on 2026-12-05, building floors were reorganized, and Brakkesh Hard was removed from the selector. A separate source says Brakkesh was rebuilt for Season Aurora / S12 on 2026-11-10, including New Tower of Babel and Central Command Zone. Keep old Genesis map transcriptions quarantined.

## Radar ingestion rules
1. Store the 28 category values as a source snapshot with difficulty label Normal and source URL.
2. Store 479 as a separate home_summary_loot_count, not as a correction to any category.
3. Store 471 as the arithmetic sum of the 28 map-page category counts.
4. Record discrepancy=8 and extraction discrepancy=2 as unresolved source-scope conflicts.
5. Do not create synthetic markers for either discrepancy.
6. Generate pins only from individual marker records with stable IDs and x/y. Category totals alone are not map pins.
7. Do not mark this map-page snapshot as in-game verified.

## Sources
- DFLoadout Brakkesh map page, heading Brakkesh Map (Normal), read 2026-12-15: https://dfloadout.gg/ban-do/brakkesh
- DFLoadout Chinese home page, Brakkesh home summary, read 2026-12-15: https://dfloadout.gg/zh
- DFLoadout map update log, read 2026-12-15: https://dfloadout.gg/en/ban-do/az3
- SenseOS transcription of Level Infinite map data, explicitly Genesis-season, read 2026-12-15: https://senseos.gg/wiki/delta-force/interactive-map/

## Conclusion
The defensible correction is 28 visible categories totaling 471 on the accessible Normal map page, versus a separate home-page summary of 479 loot points. The eight-point mismatch and the home/map extraction-count mismatch remain unresolved. The prior 27/461 "Confidential" claim is withdrawn. This is a count-source correction, not completion of Brakkesh individual coordinates.
