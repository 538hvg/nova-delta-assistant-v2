# Zero Dam S12 Area / Floor / Access Audit

Date: 2026-12-19  
Scope: CN Zero Dam, S12 research; current seven-area taxonomy  
Status: source-backed area and floor leads, not calibrated map coordinates.

## Rules

- This file is an area/floor audit, not a coordinate dataset.
- A text guide's search order or landmark does not establish an exact pin.
- Preserve the user's scope: keycard rooms record door, room location and access requirement only; never catalogue containers/items inside locked rooms.
- Do not add underground passage routes, entrances, topology, or room contents to active work.
- Exclude protocol crates, expired events, and reward-chain markers.
- Ordinary red-item claims remain random candidate leads, never guaranteed red pins.
- Separate Normal and Confidential mode wherever a source provides mode-specific evidence.

## Area audit

| Area | Supported floor / landmark leads | Access notes | NOVA treatment |
|---|---|---|---|
| Administrative Area | East and West buildings; East Wing office/card-room references; West Wing floor and office references; parking-lot / north-side outdoor containers | Some East Wing and West Wing rooms require cards; West Wing has a confidential-mode elevator switch reference | Split East/West buildings and outdoor grounds into separate subareas. Keep locked-door records only; no room-interior loot |
| Barracks | Temporary Command HQ: first-floor sand-table-side desk; second-floor computer; exterior tents | Barracks storage room appears in third-party keycard lists; CN S12 door pin not calibrated | Separate HQ F1, HQ F2, and tents. Card room stays door-only |
| Cement Plant | Main building computer and aviation-storage-case leads; office; dormitory | Office and dormitory have separate access requirements in the current wiki text; do not assume one key opens both | Split main building, office door, dormitory and exterior. Do not map interior contents behind locked doors |
| Major Substation | Main building F1 computer; F2 safe/server; technical room; elevator-switch reference | Technical room needs its corresponding card; elevator switch is an interaction point, not a loot container | Split main building floors, technical-room door and elevator interaction marker |
| Visitor Center | F2 VIP area; F1 ticket office; outdoor surroundings | VIP room and ticket office are card-room leads; names may vary by client/source | Split F2 VIP, F1 ticket office, exterior. Door/access metadata only |
| Pipeline Area | Geographic/spawn context and maintenance-pipe extraction context | No container markers in one historical map-tool snapshot; no underground route research | Keep geography and permitted extraction label only; do not invent resource pins |
| Dam Riverbank | Red containers by river, bridge-side containers, nearby open-ground supply markers | Paid extract is a separate interaction marker; one activation per match reported by current wiki | Split riverbank, bridge-side outdoor containers and paid-extract interaction; don't merge extraction with loot |

## Source reconciliation

1. Current Bilibili Wiki Zero Dam overview (crawled 2026-12-19) presents seven areas and textual search/floor leads:
   https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D
2. GGGuides area count snapshot lists 280 supply markers across its own area taxonomy. It groups Administrative Area and grounds together and reports 97; Cement Plant 27; Visitor Center 16; Major Substation 19; Barracks 8; Pipeline Area 0; remaining records are residual/open-ground groups:
   https://ggguides.uk/hot-games/delta-force/maps/zero-dam/
3. DeltaForceDB lists 316 total markers / 35 layers, with separate marker classes for spawn, extracts, containers, keycard doors and extras. Its layer taxonomy must not be added to or equated with GGGuides' 280 supply-point count:
   https://deltaforcedb.com/maps/zerodam/
4. A 2025 guide contains historical red-item location claims. These are not S12-verified and must not be promoted to guaranteed red pins:
   https://gl.ali213.net/html/2025-5/1657773.html
5. A third-party Global/Garena keycard guide lists 13 rooms and explicitly notes client-localization differences. Use only as a candidate door checklist, not CN S12 confirmation:
   https://dfcarry.com/delta-force-zero-dam-keycard-locations

## Unresolved items (must remain unverified)

- Exact map pixel / normalized coordinates for every container and keycard door.
- Current CN S12 confirmation of each third-party keycard-room name and door.
- Exact room-floor correspondence where source wording is ambiguous.
- Whether every historic marker remains present in both current modes.
- Exact route graph edges between buildings and outdoor points.
- Whether any old guide's item-specific red claims remain relevant; no guaranteed red spawn claims are accepted.

## Data-model requirements

Every production POI should carry:
- `map_id`, `season`, `mode`, `area_id`, `subarea_id`, `floor`
- `poi_type`, `source_label`, `canonical_label`
- `evidence_source`, `evidence_date`, `confidence`
- `coordinate_status`, `coordinate_system`, `x`, `y`
- `access_type`, `keycard_id` (only for door/access metadata)
- `active`, `reviewed_at`, `duplicate_group`

Coordinate promotion gate:
1. Source and mode identified.
2. Current CN S12 client presence checked.
3. Exact point aligned to the supplied map layer.
4. Coordinate transform and zoom behavior tested.
5. Duplicate check passed.
6. Confidence remains supported/unverified until in-client validation is recorded.

## Confidence

- Verified: CN S12 in-client confirmed and aligned to the production layer.
- Supported / unverified: credible current wiki/map marker, but not in-client checked or not calibrated.
- Low confidence: old/community/foreign-client text lead, conflicting names, or unclear mode.

All floor/area leads in this document are Supported / unverified unless explicitly described as historical or third-party candidate-only.
