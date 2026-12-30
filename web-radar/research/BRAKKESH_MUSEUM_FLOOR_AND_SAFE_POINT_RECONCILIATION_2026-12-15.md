# Brakkesh Museum Floor and Safe Marker Reconciliation — 2026-12-15

## Summary

This audit adds a more actionable safe-point source and a December map-tool changelog to the Brakkesh non-Babel work. It does not claim that all map pins have been independently verified in a live raid.

## Current-season map-tool lead: DFLoadout

DFLoadout's map changelog reports:
- 2026-12-03: Tide Prison and AZ3 added; maps rebuilt for the new game version; indoor floors, point lists, radiation zones, locked rooms with required keys, and links to daily room passwords added.
- 2026-12-05: markers across every map reviewed and placed more precisely; building floors reorganized.
- 2026-12-09: Brakkesh live position now works inside the Royal Museum and reports the floor; the minimap must remain visible, and positioning pauses when signal is lost or the minimap is off.
- 2026-12-09: comparable indoor/floor live-position support added to Tide Prison and other maps.

This is a meaningful current-season lead: unlike older map transcriptions, the tool explicitly describes Brakkesh's Museum floor support and a recent marker review. However, a changelog is not proof that every single container marker is correct or that every building has complete floor coverage.

## Museum floor status

| Evidence | Finding | Confidence |
|---|---|---|
| TacForce Hub Brakkesh map summary | Museum is the only building explicitly listed as having a floor plan in its accessible page text | Medium; page summary only |
| DFLoadout changelog 2026-12-09 | Brakkesh live position supports Royal Museum and its floor | High for feature existence; not for individual container locations |
| THGL Museum keycard room pages | Museum Exhibition Suite and Museum Abandoned Exhibition Hall are live map pages; both show map update 2026-11-13 and layer counters: Drawings 1/1, Extraction & Spawns 5/5, POI 12/12, Loot Containers 8/29 | Medium for page/layer availability; counters are filter totals, not Museum-specific container counts |
| TimeSaver Brakkesh 2.0 guide | Royal Museum is central, cross-shaped, and has a basement level | Medium for broad structure; not a measured floor plan |

No coordinate or container count is inferred from the above.

## Safe marker reconciliation

Delta Game Hub's Brakkesh safe page, data checked 2026-07-21, lists 24 Normal fixed safe/small-safe points and describes 41 Hard/Confidential points: the 24 Normal fixed coordinates also appear in Hard, plus one additional Museum small safe and 16 random candidates.

### Area-level breakdown reported by that source

| Area | Normal | Hard/Confidential | Direct access | Keycard | Action reward | Random candidates |
|---|---:|---:|---:|---:|---:|---:|
| New Tower of Babel | 7 | 13 | 2 | 5 | 0 | 6 |
| Royal Museum | 6 | 11 | 3 | 4 | 0 | 4 |
| Blue River Hotel | 4 | 6 | 0 | 3 | 1 | 2 |
| Azure Town | 4 | 5 | 1 | 1 | 2 | 1 |
| Grand Hammam | 2 | 4 | 0 | 2 | 0 | 2 |
| Ahsarah Camp | 1 | 1 | 1 | 0 | 0 | 0 |
| Brakkesh Market | 0 | 1 | 0 | 0 | 0 | 1 |

Important limitations:
- The source's data check date is 2026-07-21, before S12 Aurora and the Brakkesh 2.0 rework. These are historical point/candidate counts, not current S12 confirmation.
- "Normal 24" and "Hard/Confidential 41" are source-specific safe/small-safe scope totals. Do not equate them to TacForce's 44 Safes or SenseOS's 41 Normal Safe + Small Safe markers.
- The table combines fixed, keycard, action-reward, and random-candidate categories. It must not be treated as 24/41 guaranteed interactable containers in every raid.
- The 16 random candidates are candidate locations, not 16 guaranteed random spawns per match.
- The page lists seven area clusters; the region names and coordinate clusters are source-specific and do not prove the current S12 official area boundaries.

## Museum-specific historical candidate list

Delta Game Hub's page names six Normal safe/small-safe points associated with Royal Museum and eleven Hard/Confidential points. Its area table splits the Hard count into 3 direct-access, 4 keycard and 4 random-candidate points. The accessible page text does not expose the complete coordinate list in this audit, so no x/y values are copied or reconstructed here.

## Radar implementation rules

For safe records, separate:
- `safe` from `small_safe`;
- `fixed` from `keycard_locked`, `action_reward`, and `random_candidate`;
- difficulty/mode from season validity;
- map coordinate from area-label hint;
- source count from in-raid verified count.

Recommended record fields:
`map_id`, `area_id`, `floor_id`, `container_type`, `access_condition`, `spawn_kind`, `difficulty`, `season_scope`, `source_date`, `x`, `y`, `verification_status`, `active_routing`.

No coordinate should be generated from a textual direction such as "west side" or "central area".

## Sources

- DFLoadout AZ3 page and map changelog, including Brakkesh indoor live-position entry dated 2026-12-09: https://dfloadout.gg/en/ban-do/az3
- TacForce Hub Brakkesh map: https://tacforcehub.com/maps/brakkesh.html
- THGL Museum Abandoned Exhibition Hall map page: https://deltaforce.th.gl/maps/Brakkesh/Locked%20Point/Museum%20Abandoned%20Exhibition%20Hall?id=keycard_room%40-461613%3A374748
- THGL Museum Exhibition Suite map page: https://deltaforce.th.gl/maps/Brakkesh/Locked%20Point/Museum%20Exhibition%20Suite?id=keycard_room%40-460855%3A373643
- TimeSaver Brakkesh 2.0 guide, updated 2026-11-17: https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide
- Delta Game Hub Brakkesh safe locations, data checked 2026-07-21: https://www.deltagamehub.com/maps/brakkesh-safes
- SenseOS transcription of Level Infinite's interactive map: https://senseos.gg/wiki/delta-force/interactive-map/
