# Brakkesh Non-Safe Container District Attribution Audit — 2026-12-15

## Purpose
Continue the Brakkesh outer-district inventory by auditing what can and cannot be attributed to individual districts for non-safe containers: servers, computers, computer cases/bags, weapon/ammo crates, medical containers, tool cabinets/toolboxes and storage/bag containers.

## Current source findings
The DFLoadout Brakkesh Normal map exposes a 9-region selector and the following whole-map category totals: server 4, computer 7, computer case 11, computer bag 5, weapon crate 6, large weapon crate 18, ammo crate 18, tool cabinet 15, large toolbox 34, med kit 15, medical supply pile 10, lab coat 11, clothing 15, travel bag 47, briefcase 24, locker 15, premium storage 20, drawer 15, climbing bag 18, courier carton 43, flight case 7, trash can 6, field supply box 16, bird nest 12, hidden stash 12 and premium suitcase 26. These are whole-map marker totals, not district-level counts.

The public map page lists these selectable regions: Ahsarah Camp, Royal Museum, Cherry Town, Brakkesh Market, Azure Town, Brakkesh Grand Hammam, Blue River Hotel, Parking Lot and Athanya Ruins. The page text does not expose a machine-readable district-by-district count for each non-safe category.

A separate Delta Game Hub route page states that its route model uses 9 official region anchors plus 4 map-label regions, and that some action-reward and random candidates are assigned to the nearest region for aggregate route statistics. It explicitly warns that straight-line distance does not account for roads, walls, floors, entrances or extraction conditions. Its rendered text only exposes one example selection (west spawn 101): Royal Museum 62 eligible containers, Babel 151 and Haavk First Avenue 12. Those values are spawn/difficulty/filter dependent and cannot be reused as universal district totals. The page's overall Brakkesh totals are 445 Normal and 471 Confidential markers across 28 kinds, with 54 keycard containers and 11 action-gated containers; Confidential additionally has 16 random safe/small-safe candidates.

## Safe conclusions for district inventory
- The 28-category global totals can be stored as map-level baselines, not district pins.
- The district selector names can be stored as current map taxonomy labels, but do not imply that all legacy markers in those regions have been verified after Brakkesh 2.0.
- No defensible per-district count for server/computer/weapon/medical/tool/storage categories was exposed in the readable source text during this audit.
- Do not estimate district counts by distributing map totals according to building size, visual density or route examples.
- Do not treat the route model's Royal Museum/Babel/Haavk First Avenue counts as fixed counts for all spawns, modes or filter settings.
- Keep exact x/y, floor and stable marker IDs null unless obtained from an individual marker record or verified map export.

## Radar database handling
Recommended fields:
- map_id = brakkesh
- district_source_label
- category_id
- difficulty
- count_scope = map_total | district_aggregate | individual_marker
- count_value
- gating = direct | keycard | action | random_candidate | unknown
- source_url
- source_checked_at
- source_version
- floor_id, x, y
- verification_status = source_count_only | legacy_unverified | coordinate_verified | in_game_verified

Only individual marker records with coordinates should generate radar pins. District aggregates should appear as counts or coverage warnings, never as clickable container locations.

## Version and season constraints
Season Aurora / S12 went live 2026-11-10. Brakkesh 2.0 rebuilt New Tower of Babel and the Central Command Zone. The Genesis-season SenseOS transcription dated 2026-11-05 reports Normal 471 and Easy 445, while current DFLoadout page labels Normal 445. These numbers conflict by difficulty assignment/version and must not be silently merged. Preserve source-specific labels and dates. The route page separately reports Normal 445 and Confidential 471; that is a different difficulty taxonomy and its source methodology/date must remain attached.

## Sources
- DFLoadout Brakkesh Normal interactive map, read 2026-12-15: https://dfloadout.gg/ban-do/brakkesh
- DeltaForce Maps Brakkesh selector and category filters, read 2026-12-15: https://deltaforce-maps.com/brakkesh
- Delta Game Hub Brakkesh loot route model, page states data checked 2026-07-21: https://deltagamehub.com/maps/brakkesh-loot-route
- SenseOS transcription of Level Infinite interactive map, read 2026-12-15; source states Genesis season: https://senseos.gg/wiki/delta-force/interactive-map/
- Team Jade / official season and map update context summarized by TimeSaver, updated 2026-11-17: https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide

## Conclusion
This audit improves the resource taxonomy and source-conflict handling, but does not add individual container coordinates. Brakkesh outer-district non-safe resource-point coverage remains incomplete. The next reliable step is to obtain individual marker data from the interactive map or user-provided map-layer screenshots and bind each point to its district, floor and coordinate.
