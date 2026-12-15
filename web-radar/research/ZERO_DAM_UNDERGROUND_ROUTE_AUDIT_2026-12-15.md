# NOVA Web Radar — Zero Dam underground route audit

Audit date: 2026-12-15  
Target server/version: China mainland, CN S12「微光」  
Target branch: `feature/web-radar-pc-phone-sync`  
Scope: underground entrances, walkable connections, doors, vertical transitions and exits only. Card-room interiors, containers and loot are out of scope.

## Evidence reviewed

1. Bilibili BWIKI Zero Dam page, last updated 2026-12-13:
   https://wiki.biligame.com/deltaoperation2024/零号大坝
   - The page identifies Administrative District as associated with Underground Passage, Vault and Industrial Elevator.
   - Main Transformer Station has a manhole/downward passage reference.
   - Visitor Center has a manhole entry; after descending, the described route goes up stairs to a room on the left.
   - It separately identifies the East District Tunnel as the southeast surface extraction and Maintenance Pipe as a north-of-Camp surface passage/extraction.
   - It states only broadly that the underground passage connects multiple areas; it does not enumerate a verified node-to-node graph.
   - It describes Pipeline Area as northwest of Camp and connected toward Camp; it does not establish a subterranean connection from Pipeline Area to the central underground passage.

2. Older community route/tutorial references:
   - 2025-05-12 guide describes the central raised-hill entrance, zipline descent and a key-locked door:
     https://3g.ali213.net/gl/html/1654789.html
   - 2025-08-14/15 S5 guide separately describes the central mountain entrance via zipline and the Visitor Center and Main Transformer manhole descents:
     https://www.taptap.cn/moment/705117438085171630
   - These are historical leads, not CN S12 proof. They are useful for candidate entrance labels only.

3. Current public map/route reference:
   https://cn.nbtesportsclub.online/games/Delta/maps
   - Its text lists the major Zero Dam regions and multiple extraction locations.
   - The accessible text view does not expose enough underground geometry to validate the B1 connections or floor transitions.

## Candidate nodes (not yet production-verified)

| Candidate ID | Candidate node | Evidence | Status |
|---|---|---|---|
| ZD-UG-CENTRAL-HILLSIDE | Central raised-hill / zipline entrance | 2025 tutorial + S5 community guide | HISTORICAL_LEAD |
| ZD-UG-CENTRAL-KEYDOOR | Key-locked door inside central underground passage | 2025 tutorial | HISTORICAL_LEAD |
| ZD-UG-VISITOR-MANHOLE | Visitor Center manhole descent | BWIKI 2026-12-13 + S5 guide | COMMUNITY_TEXT_LEAD |
| ZD-UG-MAIN-TRANSFORMER-MANHOLE | Main Transformer Station manhole descent | BWIKI 2026-12-13 + S5 guide | COMMUNITY_TEXT_LEAD |
| ZD-UG-ADMIN-ASSOCIATION | Administrative District ↔ underground passage association | BWIKI 2026-12-13 | REGION_ASSOCIATION_ONLY |
| ZD-UG-VAULT-ASSOCIATION | Underground passage ↔ vault association | BWIKI 2026-12-13 | REGION_ASSOCIATION_ONLY |
| ZD-UG-INDUSTRIAL-ELEVATOR | Administrative District / Main Transformer elevator mechanisms | BWIKI 2026-12-13 | SURFACE_ELEVATOR_LEAD |
| ZD-UG-PIPELINE-CAMP | Pipeline Area ↔ Camp direction | BWIKI 2026-12-13 | SURFACE_ROUTE_LEAD |

## Route-edge decision

No new production route edge is promoted by this audit.

Specifically, do NOT assume any of the following without current-client visual evidence:
- Visitor Center manhole connects directly to Main Transformer manhole.
- Either manhole connects directly to the central key-locked passage.
- Administrative District elevator is a walkable connection to the central B1 passage.
- Pipeline Area or Maintenance Pipe is part of the central underground passage.
- East District Tunnel extraction is an internal B1 corridor or a continuation of the Visitor Center passage.

## Next verification batch

1. Match the exact CN S12 map layer/image identity before assigning any pixel coordinates.
2. Confirm each entrance on the current client: Visitor Center manhole, Main Transformer manhole, central hillside zipline entrance.
3. Trace only traversable public corridors between junctions; record direction, door state/key requirement, stairs/zipline/elevator transitions and one-way restrictions.
4. Treat the key-locked room only as a door/route barrier. Do not catalogue its internal containers or loot.
5. Keep the southeast East District Tunnel extraction distinct from internal underground passage segments unless the client proves a physical connection.
6. Promote an edge only after two endpoints and the intervening path are visually confirmed in the same map revision.

## Database policy

- No loot/container records are created by this work.
- No guessed coordinates or cross-floor links.
- Historical community leads remain separate from CN S12 verified data.
- This document is research evidence, not a completed underground route graph.
