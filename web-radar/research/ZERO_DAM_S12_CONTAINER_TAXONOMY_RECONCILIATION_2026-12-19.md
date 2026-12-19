# Zero Dam S12 container taxonomy reconciliation
Date: 2026-12-19
Branch: feature/web-radar-pc-phone-sync

## Purpose
Define one NOVA-side classification model for Zero Dam resource records without merging incompatible third-party marker counts. This is a research/data-contract document, not a calibrated POI dataset.

## Source snapshots and limits

| Source | Reported scope | What it can support | What it cannot prove |
|---|---:|---|---|
| Bilibili CN Zero Dam wiki, read 2026-12-19 | Seven named regions, 14 spawn labels, six named extraction types | Current CN textual area names, landmark descriptions, mode/extract-condition prompts | Exact coordinates, every container, per-raid guaranteed spawns |
| DeltaForceDB Zero Dam interactive map, crawled 2026-12-19 | 316 markers, 35 layers; 14 spawns; container layers include 15 safes, 18 computers, 9 servers, 18 travel bags, 22 bird nests, etc.; 12 keycard-door markers | A broad marker taxonomy and candidate layer names | CN S12 parity, same taxonomy as other tools, exact in-client currentness |
| SenseOS / Level Infinite map-tool mirror, crawled 2026-12-19 | Easy: 280 containers/28 kinds, 8 extracts, 14 spawns, 1 boss; Normal: 278 containers/27 kinds, 6 extracts, 14 spawns, 1 boss | Historical/alternate map-tool counts and mode separation | Confidential-mode counts or a direct one-to-one mapping to DeltaForceDB |
| GGGuides map-tool snapshot (recorded earlier; 2026-10-10) | 280 supply markers; 38 keycard-locked supply markers; separate 14 spawn, 8 extract, 1 boss | Historical marker distribution and prior category inventory | Current S12 counts or guaranteed in-raid appearance |

**Do not add or average these counts.** Each source has a different date, mode coverage, server provenance, and taxonomy. Marker totals are not per-raid spawn guarantees.

## NOVA canonical container classes

1. `CONTAINER_ORDINARY`
   - Standard searchable containers: travel bags, tool cabinets, large toolboxes, ammo crates, weapon crates, clothing, medical piles, field-supply boxes, drawers, briefcases, courier cartons, flight cases, trash cans/dumpsters, hidden stashes.
2. `CONTAINER_ELECTRONIC`
   - Computer cases, computers, servers, lab coats only when the source explicitly classifies them as searchable loot markers. Do not merge computer and computer case.
3. `CONTAINER_HIGH_VALUE`
   - Safes and small safes; premium suitcases/storage; any explicitly premium container.
   - Preserve subtype exactly: `SAFE`, `SMALL_SAFE`, `PREMIUM_SUITCASE`, `PREMIUM_STORAGE`.
4. `CONTAINER_NEST`
   - Bird nest. Keep separate from stashes and ordinary bags.
   - Exclude golden bird nest reward-chain/event content per project scope.
5. `CONTAINER_LOCKED_DOOR`
   - A room/door/access landmark only. Store room name, door landmark, required card/key if verified, and access-side note.
   - Never catalog the locked room's interior containers or loot.
6. `CONTAINER_OUTDOOR`
   - Outdoor searchable containers and named loose-supply locations. Preserve the exact subtype and whether it is a container or loose pickup.
7. `MISSION_OR_ACTION_REWARD`
   - Contracts, action rewards, boss/mission rewards and special reward containers. Keep outside ordinary loot totals; activate only when current CN S12 conditions are verified.
8. `EXCLUDED_EVENT_OR_REWARD_CHAIN`
   - Expired event boxes, protocol crates, golden bird nest chains, and other out-of-scope event/reward-chain markers. Retain source history only; never surface in active radar layers.

## Required fields for every resource record

- `id`: stable NOVA record ID.
- `map`: `zero_dam`.
- `season`: `S12` only after current-season verification; otherwise `unknown_or_historical`.
- `mode`: `normal`, `confidential`, or `unknown`; never infer one mode's count into another.
- `area` and optional `subarea`: one of the seven CN wiki regions, with more precise subarea only when sourced.
- `canonical_class` and `source_subtype`: keep canonical grouping and original label separately.
- `evidence_type`: `official_text`, `map_marker`, `community_text_lead`, `in_client_observed`, or `image_aligned`.
- `confidence`: `verified`, `supported`, `candidate`, or `historical`.
- `coordinate_status`: `none`, `approximate`, or `calibrated`.
- `source_url`, `source_date`, and concise `source_note`.
- `active_in_radar`: false unless all relevant scope/exclusion checks pass.

## Promotion gates

- A text landmark is not a coordinate. Do not create pins from text-only descriptions.
- A map-tool marker is not a CN S12 in-client verification.
- A community text lead remains a candidate until the exact image/map alignment and current client are checked.
- A locked-room marker may represent only the door/access point; no interior inventory.
- Route edges require a separately verified traversable connection; nearby points do not prove a walkable path.
- Every candidate must pass duplicate checking and source-provenance review before production.
- Ordinary red-item loose-pickup leads remain random candidates, never guaranteed or map-exclusive red pins.
- No underground passage route/entrance/topology research is part of this project.

## Current Zero Dam area binding
Use the seven CN wiki regions as the top-level taxonomy:
- Administrative Area
- Barracks
- Cement Plant
- Major Substation
- Visitor Center
- Pipeline Area
- Dam Riverbank

Area membership may be recorded from a source description, but do not promote precise subarea coordinates without image alignment and current-client verification.

## Known source URLs
- CN wiki: https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D
- DeltaForceDB: https://deltaforcedb.com/maps/zerodam/
- SenseOS: https://senseos.gg/wiki/delta-force/interactive-map/
- GGGuides mirror: https://www.ggguides.com/delta-force/maps/zero-dam

## Next work
1. Reconcile exact subtype names source-by-source, retaining unmapped labels rather than forcing a match.
2. Separate extraction marker count from extraction-type/condition descriptions by mode.
3. Build a current CN S12 area checklist; do not fill coordinate fields until calibration evidence exists.
4. Add automated schema checks for excluded event layers, locked-room interior leakage, and historical records accidentally marked active.
