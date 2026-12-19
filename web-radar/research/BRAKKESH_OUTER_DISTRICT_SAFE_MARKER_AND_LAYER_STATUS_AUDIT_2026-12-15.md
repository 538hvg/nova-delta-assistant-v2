# Brakkesh Outer District Safe Marker Audit — 2026-12-15

## Scope
This audit covers the outer Brakkesh districts not yet fully reconciled: Ahsarah Camp, Cherry Town, Brakkesh Market, Azure Town, Parking Lot and Athanya Ruins. It records only source-backed safe/small-safe marker counts and current-map limitations. It does not claim a complete container inventory or exact coordinates.

## Current-season boundary
Season Aurora / S12 went live 2026-11-10. Brakkesh 2.0 rebuilt the New Tower of Babel and changed the Central Command Zone. Babel-era legacy floor plans and routes must remain quarantined unless revalidated. The outer districts are named in current community map selectors, but selector presence alone does not prove every old marker remains valid.

## Safe and small-safe regional counts
Delta Game Hub's Brakkesh safe-marker page reports the following regional totals for its current page dataset:

| Region | Normal markers | Confidential markers | Notes |
|---|---:|---:|---|
| Ahsarah Camp | 1 | 1 | One direct marker |
| Cherry Town | 0 | 0 | No safe marker in this regional breakdown |
| Brakkesh Market | 0 | 1 | One Confidential random candidate |
| Azure Town (page label: Blue Town) | 4 | 5 | Confidential adds one marker; breakdown includes direct, keycard, action-reward and random categories |
| Parking Lot | Not reported separately | Not reported separately | No safe count exposed |
| Athanya Ruins | Not reported separately | Not reported separately | No safe count exposed |

Important: these are source page marker counts, not guaranteed per-raid spawns, not all loot containers, and not coordinate-verified S12 placements. The page's district labels do not always match other map tools' English/Chinese naming. Do not merge Azure Town with Cherry Town or infer a marker from a nearby label.

## Broader district taxonomy
The Brakkesh 2.0 map selector exposes named districts including Cherry Town, Blue River Hotel, Grand Hammam, Brakkesh Market, Parking Lot, Royal Museum, Loading Area, Helipad Area, Water Storage Area, Ahsarah Camp, Azure Town and New Tower of Babel. Another map source uses the nine broader POIs Ahsarah Camp, Royal Museum, Cherry Town, Brakkesh Market, Azure Town, Brakkesh Grand Hammam, Blue River Hotel, Parking Lot and Athanya Ruins. These taxonomies are not one-to-one: 2.0 splits southern subareas while the older POI list uses broader regions.

## Resource-layer completeness status
A third-party interactive map exposes category filters (military, entrances and other loot types) and a floor selector, but its publicly indexed text does not expose a complete district-by-district marker export with stable IDs, floors and x/y coordinates. The THGL page currently shows 12/12 POIs and a 8/29 loot-container filter state; 8/29 is a UI filter count, not a statement that only eight of 29 resource categories exist in Brakkesh.

A separate older official-map transcription reports Brakkesh Normal as 471 loot-container markers across 28 kinds. Treat that as a legacy baseline only: it is not a verified S12 district inventory and cannot be apportioned to districts without the underlying marker coordinates.

## Radar ingestion rules
- Store each marker's map, district, category, difficulty, source, source date/version, floor, x/y, marker ID and verification status independently.
- Keep unknown floor and x/y null. Never infer coordinates from prose such as north/east/near a landmark.
- Distinguish fixed markers, keycard-gated markers, action-reward markers and random candidates.
- Keep counts separate from per-raid spawn guarantees.
- Do not activate legacy S11 Babel or Central Command Zone data in S12 route planning.
- Mark this document's district counts as `source_count_only`, not `coordinate_verified`.

## Sources
- Delta Game Hub, Brakkesh safe and small-safe marker breakdown, page crawled 2026-12-15: https://www.deltagamehub.com/maps/brakkesh-safes
- The Hidden Gaming Lair, Brakkesh interactive map, last map update shown 2026-11-13: https://deltaforce.th.gl/maps/Brakkesh
- DeltaForce Maps, Brakkesh interactive map district selector: https://deltaforce-maps.com/brakkesh
- SenseOS transcription of Level Infinite map data, read 2026-11-05; explicitly Genesis-season baseline: https://senseos.gg/wiki/delta-force/interactive-map/
- TimeSaver, Brakkesh 2.0 guide, updated 2026-11-17; community district and keycard references: https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide

## Conclusion
The outer-district safe-marker baseline is partially mapped at the regional-count level. The full resource-container inventory, exact floor assignments, stable marker IDs and x/y coordinates remain incomplete. This audit must not be presented as completion of Brakkesh resource points.
