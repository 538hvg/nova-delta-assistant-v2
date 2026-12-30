# Brakkesh DFLoadout Live Confidential Snapshot Reconciliation — 2026-12-15

## Executive finding
A live DFLoadout Brakkesh map page was opened on 2026-12-15. It now resolves to the Confidential variant only. Its visible UI says 27/27 loot layers enabled and lists current marker counts. This is a newer snapshot than the earlier 2026-12-15 research notes that used the older Normal page table. Do not silently combine the two snapshots.

The DFLoadout home page reports Brakkesh: 479 loot points, 11 spawns, 5 extracts and 1 boss, totaling 496 points. The Brakkesh map page separately lists 27 category counts whose arithmetic sum is 461. This leaves an unexplained difference of 18 between the 479 home-page loot-point total and the sum of visible category counts. Preserve both source values and flag the discrepancy; do not invent an 18-point category.

## Live Brakkesh Confidential page: visible 27 category counts
Checked 2026-12-15. Page heading: Brakkesh Map (Confidential). The map selector lists Ahsarah Camp, Royal Museum, Cherry Town, Brakkesh Market, Azure Town (displayed in Chinese as 蓝调山城), Brakkesh Grand Hammam, Blue River Hotel (蓝汀旅馆), Parking Lot and Athanya Ruins.

| Category | Current visible count |
|---|---:|
| Safe | 21 |
| Hidden stash | 12 |
| Drawer | 15 |
| Locker | 15 |
| Large toolbox | 35 |
| Computer | 8 |
| Computer bag | 5 |
| Computer case | 12 |
| Climbing bag | 18 |
| Large weapon crate | 18 |
| Ammo crate | 18 |
| Server | 4 |
| Premium storage box | 23 |
| Tool cabinet | 15 |
| Premium suitcase | 26 |
| Flight case | 7 |
| Courier carton | 43 |
| Trash can | 6 |
| Travel bag | 47 |
| Bird nest | 12 |
| Briefcase | 24 |
| Weapon crate | 6 |
| Small safe | 22 |
| Clothing | 26 |
| Med kit | 15 |
| Medical supply pile | 10 |
| Field supply box | 16 |
| **Arithmetic sum of listed categories** | **461** |

The page labels this as 27/27 enabled loot layers. The sum above was independently added from the 27 visible category counts. The page does not explain the 18-point gap against the home-page 479 loot-point figure.

## Other visible map layers
- Spawns: 11
- Extractions: 2 lever, 2 conditional, 1 action extraction = 5
- Boss: 1
- Home page total: 479 loot + 11 spawn + 5 extraction + 1 boss = 496 total points.

The extraction layer counts differ from earlier research notes that described only 2 lever + 1 conditional extracts. The live page currently shows an additional conditional point and one action extraction. Treat this as a newer source snapshot requiring in-game validation of the exact conditions.

## Indoor floor support
The page exposes a Royal Museum floor selector: B1, 1F and 2F. This proves that the interactive map supports museum floor filtering, but the readable page text does not expose each individual marker's floor assignment or coordinates. Do not assume all museum markers are assigned or visible in the extracted text.

## Update log and version context
The same page reports:
- 2026-12-05: markers on every map reviewed and placed more accurately; building floors reorganized.
- 2026-12-05: Brakkesh Hard, Tide Prison Easy and AZ3 Hard removed; old links open the remaining variant.
- 2026-12-03: map rebuild added indoor floors, point list, radiation zones, locked rooms with required keys and a link to today's room password.
- 2026-11-11: updated for the new game version.

Therefore the current page is a Confidential-only snapshot after removal of the Brakkesh Hard variant. Older Normal/Easy/Genesis marker tables must remain separately versioned and cannot be treated as the current live page.

## Corrections and data governance
1. Earlier notes citing Brakkesh Normal counts (for example Safe 19, Computer 7, Computer Case 11, Large Toolbox 34, Premium Storage 20 and Clothing 15) are historical snapshots and should not overwrite this live Confidential snapshot.
2. Do not describe the current page as a Normal variant.
3. Do not treat 479 as the sum of the visible 27 categories; the visible sum is 461.
4. Do not convert aggregate category counts into individual coordinates.
5. Keep floor and x/y null unless read from individual marker records or verified on the map.
6. Keep the 2 conditional + 1 action extraction layer counts separate from lever extracts; exact unlock conditions need independent confirmation.
7. Since the Brakkesh Hard variant was removed, old links to it must not be used as a separate current difficulty dataset.

## Sources
- DFLoadout live Brakkesh Confidential map page, checked 2026-12-15: https://dfloadout.gg/zh/ban-do/brakkesh
- DFLoadout home page map summary, checked 2026-12-15: https://dfloadout.gg/zh
- SenseOS transcription of Level Infinite official map data, read 2026-12-15; it explicitly identifies the Genesis season and is historical: https://senseos.gg/wiki/delta-force/interactive-map/

## Conclusion
The live DFLoadout Confidential page provides a fresh 27-category snapshot and confirms museum floor selector B1/1F/2F. However, the visible category sum is 461, while the site home page says 479 loot points. The 18-point mismatch, individual floor assignments, marker IDs and exact x/y remain unresolved. This is a source reconciliation milestone, not completion of Brakkesh resource coordinates.
