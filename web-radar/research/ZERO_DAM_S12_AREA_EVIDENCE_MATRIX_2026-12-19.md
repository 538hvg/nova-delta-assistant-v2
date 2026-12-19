# Zero Dam S12 area evidence matrix

Checked: 2026-12-19  
Server/season target: CN / S12  
Status: RESEARCH ONLY — no production coordinates or route edges

## Purpose

This matrix converts current map-page descriptions and older public loot summaries into a cautious area-by-area research queue. It does not claim that every listed container appears in every raid. A text description is not a calibrated map pin.

## Area evidence matrix

| Area | Current S12 wiki evidence | Older/public count claims | NOVA treatment |
|---|---|---|---|
| Administrative Area | East and west buildings; east-wing office and card-room references; west-wing floor search descriptions; parking-lot entry and nearby aviation storage case are mentioned. | 2025-07 public guide estimates about 13 fixed points in each wing; older publisher map-tool aggregate combines buildings and grounds at 97 markers, so it cannot split east/west or building/grounds. | Highest-priority area for later image alignment. Keep east/west building, parking lot, and north container area as separate subareas. Do not copy the 13+13 estimate into the production count. |
| Barracks | Temporary Command HQ: table by the sand table on floor 1, computers on floor 2; tents are a separate outdoor sweep. | 2025-07 guide estimates around 5 fixed points; older publisher map-tool snapshot reports 8 markers across 6 types. | Separate HQ interior from tent/outdoor sweep. The two count claims are different snapshots and should remain separate. |
| Cement Plant | Main building search description names computers and aviation storage cases; office is a card-room landmark; dormitory is a separate subarea. | 2025-07 guide estimates around 19 fixed points; older publisher map-tool snapshot reports 27 markers across 13 types. | Split main plant, office/door, dormitory, and exterior. Never add underground or pipe-route items. |
| Major Substation | Main building has floor-specific computer, safe and server search descriptions; technical room is a card-room landmark; industrial-elevator switch is a separate interaction. | 2025-07 guide estimates around 13 fixed points; older publisher map-tool snapshot reports 19 markers across 10 types. | Keep main building, technical-room door, backup/small substation, and elevator interaction separate. Do not infer exact switch coordinates from text. |
| Visitor Center | Main building search order mentions second-floor VIP area and first-floor ticket office; two card-room landmarks are referenced by community sources. | 2025-07 guide estimates around 10 fixed points; older publisher map-tool snapshot reports 16 markers across 8 types. | Separate VIP area, ticket office, and exterior. Do not import any underground section. |
| Pipeline Area | Current page describes pipeline geography and a spawn-side search order, but the user scope excludes underground passage/route research. | Older publisher map-tool snapshot reports zero supply markers for the named Pipeline Area; this does not imply no nearby outdoor loot. | Keep as geography/spawn context only. Do not create underground POIs or route edges. |
| Dam Riverbank | Current page describes riverside red containers and bridge-side containers, plus the paid extraction location and its mode-specific fee/player limit. | Older publisher map-tool residual group reported river-channel markers separately from named areas. | Treat riverbank containers and paid extraction as separate record classes. Exact coordinates and availability require current-client checks. |

## Source-specific confidence

### Current S12 map wiki — textual structure

The current Zero Dam page lists seven named areas, fourteen spawn labels, area landmarks, broad search-order suggestions, and extraction conditions. It is the best current textual structure in this research pass, but it is not a calibrated coordinate dataset. Some page sections discuss underground spaces; those sections are explicitly excluded from NOVA import.

Source: https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D

### 2025-07 public guide — old approximate area counts

A public guide estimates approximate fixed-point counts: Barracks ~5, Cement Plant ~19, Major Substation ~13, Visitor Center ~10, Administrative east wing ~13 and west wing ~13. These are old estimates, with no complete category breakdown or proof of S12 validity. Store as historical claims only.

Source: https://m.ali213.net/news/gl2407/1455463.html

### Older map-tool snapshot — category totals

The previously recorded publisher map-tool snapshot gives Administrative Area plus grounds 97, Barracks 8, Cement Plant 27, Major Substation 19, Visitor Center 16, Pipeline Area 0. The Administrative aggregate cannot be split into buildings and grounds. These are map-tool markers, not guaranteed per-raid spawns.

Source: https://ggguides.uk/hot-games/delta-force/maps/zero-dam/

### Community card-room map — foreign server caveat

A recently crawled DFCarry article lists 13 keycard rooms and clusters them by area, but explicitly uses Global/Garena card naming. Do not treat those names or availability as confirmed CN S12 data. It may be used only as a candidate checklist for checking publicly accessible room doors in the CN client. The underground passage card is excluded.

Source: https://dfcarry.com/delta-force-zero-dam-keycard-locations

### User-generated fixed red/gold/heart compilation — do not promote

A TapTap community post claims fixed red/gold/heart locations and includes several card-room and underground references. Because it conflicts with the project's rule that Zero Dam has no map-exclusive red pin layer, and its current-season applicability is not established, do not import its fixed-red claims. It may be reviewed only for ordinary non-exclusive candidate leads after current-client validation. No coordinates are accepted from this post.

Source: https://www.taptap.cn/moment/730841324894293028

## Rules for the next data pass

1. Keep old approximate counts in a historical column; never average or sum them with map-tool marker totals.
2. Split each area into meaningful subareas before adding points (e.g. Administrative east wing, west wing, parking lot; Visitor Center VIP floor and ticket office).
3. Record container type separately from item outcomes. A container that can randomly produce high-tier loot is not a fixed red-item location.
4. Keep card-room door/access metadata separate from all interior content. No locked-room interior containers or item records.
5. Exclude underground passages, tunnel entrances, underground loot, and route topology.
6. Every production point still requires image alignment, current CN client verification, coordinate calibration, duplicate checking, and provenance.
7. Every route edge requires a verified traversable connection. A text guide's search order is not a route edge.

## Next work

- Verify each above-ground subarea against current CN S12 map imagery and in-client landmarks.
- Reconcile approximate 2025 counts against the older map-tool category inventory without forcing agreement.
- Create a separate evidence table for container classes and access conditions; do not create guessed coordinates.
