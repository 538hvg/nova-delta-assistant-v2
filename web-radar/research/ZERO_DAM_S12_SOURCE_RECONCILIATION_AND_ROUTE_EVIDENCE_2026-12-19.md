# Zero Dam S12 source reconciliation and route evidence

Checked: 2026-12-19  
Scope: CN server, S12 baseline, Zero Dam only  
Status: RESEARCH ONLY — NOT PRODUCTION POI DATA

## 1. Why this note exists

Recent public map resources disagree on their displayed totals. Those totals must not be merged into one number or silently treated as per-raid guaranteed spawns. This note separates:
- supply/container markers;
- spawn markers;
- extraction markers or extraction types;
- special/extras layers;
- community route suggestions.

No coordinates, calibrated pins, or walkable route edges are added by this note.

## 2. Source comparison

| Source | What it currently exposes | Date/context | How NOVA may use it |
|---|---|---|---|
| Bilibili game wiki, Zero Dam page | 7 named areas; 14 spawn labels (W1–W7, E1–E7); spawn-specific suggested search order; extraction conditions; room/landmark descriptions | Page crawled 2026-12-15; current S12 page content checked 2026-12-19 | Strongest current textual structure for area names, spawn labels, and route-order hints. Still requires in-client verification before pins or route edges. |
| GGGuides Zero Dam map guide | Publisher map-tool snapshot: 303 total markers = 280 supply + 14 spawn + 8 extraction + 1 boss; 38 keycard-locked supply markers; area-level supply totals | Publisher map-tool data read 2026-10-10; guide published about two months before this check | Useful historical aggregate and area taxonomy. Do not call the snapshot live S12 data or per-raid spawn guarantees. |
| Delta Game Hub Zero Dam loot route | 280 Normal / 278 Confidential container markers; category-by-category mode differences; route ranking by spawn and target category | Page says data current to 2026-07-21; page crawled 2026-12-18 | Useful candidate cross-check for mode-specific category counts and planning logic. Its coordinates and route ordering still need independent visual/client validation. |
| DeltaForceDB Zero Dam | 316 markers, 35 layers; includes containers, 14 spawns, multiple extract categories, keycard doors, boss and extras | Page crawled 2026-12-19 | Useful as a layer/category inventory and discrepancy signal only. Its 316 total uses a broader marker/layer taxonomy and is not directly comparable to the 303-marker publisher-tool snapshot. |

## 3. Reconciled interpretation

1. **Do not add 280 + 278.** They are separate mode totals reported by Delta Game Hub, not two simultaneous map populations.
2. **Do not equate 303 and 316.** The former is explicitly decomposed by GGGuides into 280 supply, 14 spawn, 8 extraction and 1 boss. DeltaForceDB's 316 includes a different set of layers/categories. Until category-by-category matching is completed, keep both as separate source claims.
3. **Do not equate extraction types with extraction markers.** The wiki's six described extraction types and the publisher-tool snapshot's eight extraction markers may count different things. Store a named extraction rule separately from any map marker record.
4. **Do not interpret container counts as guaranteed raid spawns.** They are map-tool records or community datasets. Actual raid availability, action requirements, random candidates, mode and season can change what is usable.
5. **Keep keycard-locked markers separate from room contents.** NOVA may store a door/room access point and its access requirement only. Never add interior container or item records for locked rooms.
6. **Keep ordinary red-item candidates as uncertain text leads.** No map-exclusive red item pins are admitted. A candidate is not a guarantee and must not become a fixed spawn pin without current in-client evidence.
7. **Ignore underground passage route content.** The wiki contains underground-related route and loot descriptions; those sections are outside the project's scope and are not imported.

## 4. Current S12 route evidence that can be retained as text

The current wiki lists 14 spawn labels:
- West: W1 pipeline north; W2 pipeline south; W3 barracks northeast entrance; W4 barracks east road; W5 cement plant dormitory; W6 west-side road vicinity; W7 water-pipe construction site.
- East: E1 north of major substation; E2 eastern hillside; E3 east of major substation; E4 south of major substation; E5 west-side road by Visitor Center; E6 Visitor Center east entrance; E7 Visitor Center south entrance.

The same page provides broad search-order suggestions tied to these labels and named areas. These are **sequence hints only**, not measured paths. NOVA may use them to design a future route-planning test, but must not render them as navigable route lines until the map image is calibrated and every transition is checked in the current client.

The wiki's seven-area index is:
1. Administrative Area
2. Barracks
3. Cement Plant
4. Major Substation
5. Visitor Center
6. Pipeline Area
7. Dam Riverbank

The three commonly listed ordinary-action keycard-room areas are Administrative Building east building, Cement Plant office, and Major Substation technical room. Treat these as room/door/access records only; do not catalogue anything inside.

## 5. NOVA data admission rules

A record can progress through these states:

- `SOURCE_LEAD`: text or map-tool claim with source attribution; no coordinate.
- `CROSS_CHECKED`: independently corroborated by another source or current client observation; still no production pin unless spatially aligned.
- `IMAGE_ALIGNED_PENDING_CLIENT_CHECK`: visually aligned to a specific map layer, but not yet confirmed in a current raid.
- `CLIENT_VERIFIED`: observed in the current CN client, with mode/season and evidence recorded.
- `PRODUCTION_POI`: only after coordinate calibration, duplicate check, correct floor/door semantics, and automated validation.

A route edge additionally requires a verified traversable transition and direction/entry semantics. A source's suggested search order alone cannot create an edge.

## 6. Follow-up research queue

1. Compare official map-tool categories against DeltaForceDB's 316 markers, category by category; preserve disagreements rather than forcing totals to match.
2. Reconcile the 6 wiki extraction descriptions with the 8 publisher-tool extraction markers. Separate extraction identity, marker count, mode condition, and per-raid activation.
3. Build a current S12 area-by-area container evidence table, retaining source, mode, marker type, access condition, and confidence.
4. Keep map-image calibration and in-client verification as separate release gates. Do not ask for more basemap uploads; no new map asset is assumed by this research note.

## 7. Sources

- Bilibili game wiki — Zero Dam: https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D
- GGGuides — Zero Dam map guide: https://ggguides.uk/hot-games/delta-force/maps/zero-dam/
- Delta Game Hub — Zero Dam loot routes: https://www.deltagamehub.com/maps/zero-dam-loot-route
- DeltaForceDB — Zero Dam interactive map: https://deltaforcedb.com/maps/zerodam/

