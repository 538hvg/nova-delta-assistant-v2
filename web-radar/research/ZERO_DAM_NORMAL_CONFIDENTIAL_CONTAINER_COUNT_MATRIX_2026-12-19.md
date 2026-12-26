# Zero Dam Normal / Confidential Container Count Matrix

Date: 2026-12-19  
Scope: Zero Dam, Normal and Confidential modes  
Purpose: normalize public map-marker counts for NOVA filtering and route planning. This is a research reference, not a claim that every marker spawns in every raid.

## Evidence boundary

The Delta Game Hub page reports a comparison of official interactive-map marker data checked on 2026-07-21. Treat the counts below as a dated map-data snapshot, not a confirmed S12 in-client re-scan. A marker establishes a mapped container/location record, not guaranteed loot, guaranteed availability, or a guaranteed per-raid spawn.

The current Zero Dam mode guide updated 2026-12-12 separately documents Confidential extraction conditions. Do not infer container counts from extraction or mode-guide pages.

## Normal vs Confidential counts

| Canonical container label | Normal | Confidential | Difference (Confidential - Normal) |
|---|---:|---:|---:|
| Safe | 15 | 15 | 0 |
| Small safe | 3 | 5 | +2 |
| Computer | 17 | 17 | 0 |
| Computer case | 18 | 20 | +2 |
| Server | 9 | 9 | 0 |
| Med kit | 9 | 9 | 0 |
| Medical supplies pile | 5 | 7 | +2 |
| Lab coat | 11 | 11 | 0 |
| Ammo crate | 13 | 13 | 0 |
| Weapon crate | 3 | 4 | +1 |
| Large weapon crate | 11 | 11 | 0 |
| Tool cabinet | 17 | 17 | 0 |
| Large toolbox | 21 | 21 | 0 |
| Cement truck | 6 | 0 | -6 |
| Bird nest | 22 | 22 | 0 |
| Hidden stash | 10 | 10 | 0 |
| Outdoor supply box | 12 | 12 | 0 |
| Clothing | 11 | 15 | +4 |
| Travel bag | 18 | 18 | 0 |
| Premium suitcase | 6 | 6 | 0 |
| Briefcase | 8 | 9 | +1 |
| Mountaineering bag | 1 | 1 | 0 |
| Locker | 13 | 5 | -8 |
| Premium storage box | 1 | 1 | 0 |
| Aviation storage case | 6 | 6 | 0 |
| Courier carton | 5 | 5 | 0 |
| Drawer cabinet | 4 | 4 | 0 |
| Trash can | 5 | 5 | 0 |

Reported total: Normal 280 container markers; Confidential 278 container markers. Do not add these totals together as a single-map count. Spawn points, extraction points, boss markers, and other non-container marker classes are excluded from these totals.

## Differences that matter to the planner

- Confidential has +2 computer cases, +2 medical supplies piles, +2 small safes, +1 weapon crate, +1 briefcase, and +4 clothing markers in this snapshot.
- Normal has 6 cement-truck markers and 8 more locker markers in this snapshot.
- Both modes have equal reported counts for safes, computers, servers, med kits, lab coats, ammo crates, large weapon crates, tool cabinets, large toolboxes, bird nests, hidden stashes, outdoor supply boxes, travel bags, premium suitcases, mountaineering bags, premium storage boxes, aviation storage cases, courier cartons, drawer cabinets, and trash cans.

## NOVA data handling rules

1. Store mode on every marker record. Never reuse Normal counts as Confidential counts or vice versa.
2. Keep source label and canonical label separately. Do not merge similar-but-distinct classes such as Safe vs Small safe, Travel bag vs Premium suitcase, Locker vs Storage box, or Computer vs Computer case.
3. Keep marker count separate from per-raid spawn probability and loot outcome. Do not display a marker as guaranteed active loot.
4. Keep locked-door/access metadata separate from the container count. The project scope records locked-room door, location, and access route only; it does not catalogue room interiors.
5. Do not import expired event/reward-chain markers into the current resource layer. Do not research underground routes or topology.
6. Any marker promoted to a production map pin still requires source provenance, current-client season/mode verification, image-layer alignment, coordinate calibration, duplicate review, and a confidence label.
7. If a source is only a text description, keep it as a text lead; never synthesize coordinates from prose.

## Confidence and UI behavior

- Verified: current CN client/season/mode checked and coordinate calibrated against the project map layer.
- Supported / unverified: credible map/source marker exists, but current-client verification or calibration is incomplete.
- Low confidence: community text lead, old-season reference, conflicting label, or uncertain mode applicability.

The counts in this document are **Supported / unverified historical map-data snapshot**, not Verified S12 in-client values.

## Source references

- Delta Game Hub, Zero Dam loot route and mode comparison, data checked 2026-07-21: https://www.deltagamehub.com/maps/zero-dam-loot-route
- Bilibili Wiki, Zero Dam Confidential guide, updated 2026-12-12: https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D%E6%9C%BA%E5%AF%86
- Bilibili Wiki, Zero Dam Normal guide, updated 2026-09-06: https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D%E6%99%AE%E9%80%9A

## Next verification tasks

- Re-check Normal and Confidential official map datasets independently, and record the retrieval date and exact layer labels.
- Compare each marker's area/subarea and locked-access flag without inferring room interiors.
- Verify the production map's layer-to-image coordinate transform before publishing any point as calibrated.
- Add automated checks that reject missing mode, missing provenance, unsupported confidence promotion, and expired event layers.
