# Zero Dam map-layer extraction feasibility audit — 2026-12-15

## Scope
This is a source-capability and version-conflict audit, not a coordinate import. No marker coordinates were extracted or inferred in this pass.

## Source A: HaoYou KuaiBao (3839) interactive map
- Zero Dam map entry: https://www.3839.com/hykb/hykb_tools/sjz/shijie/index.html
- General map query tool: https://www.3839.com/hykb/hykb_tools/sjz/kdz/
- The Zero Dam page explicitly exposes regional navigation for: Administrative Area, Pipeline Area, Barracks, Main Power Station, Visitor Center, Cement Plant, and Underground Area.
- The tool documentation says map zoom can reveal detailed marker positions; users can click region names to navigate; region switching can expose underground or other map layers; and users can submit missing points with an in-game screenshot or explanatory post.
- The generic tool page exposes layer families including high-value resources, key rooms, other resource points, hidden resources, extracts, spawns, bosses and special units. It also has a separate expired-event category. Expired event markers must remain excluded from the current permanent loot database.
- The page lists a history of map updates, but its latest explicit general-map changelog entries are not enough to prove every Zero Dam marker is current CN S12.
- Important technical finding: the public page's text extraction exposes the controls and region names, but does not expose the actual marker coordinate payload. The page appears to rely on client-side map data and interactive controls. Thus this pass confirms a practical manual coordinate-inspection workflow, not a machine-readable coordinate API.

## Source B: Delta Force Database community interactive map
- URL: https://deltaforcedb.com/maps/zerodam/
- Current page reports 316 markers, 35 layers, 10 linked-data entries, Operations mode.
- Reported layers:
  - Extracts/spawns: Industrial Elevator 3, Paid Extract 1, Random Extract 2, Conditional Extract 2, Normal Extract 2, Spawn 14.
  - Containers: Safe 15, Computer 18, Server 9, Travel Bag 18, Small Safebox 3, Weapon Crate 3, Computer Case 18, Large Weapon Crate 11, Ammo Crate 13, Tool Cabinet 17, Large Tool Box 21, Lab Coat 11, Clothing 11, Military Medkit 9, Medical Pile 5, Briefcase 8, Premium Storage 3, Drawers 4, Courier Carton 5, Flight Case 6, Dumpster 5, Field Supply 12, Bird Nest 22, Stash 10, Suitcase 5, Cement Truck 6.
  - Extras: Keycard Door 12, Boss 6, Secret Crate 6.
- The site says its game data is sourced from community contributions. Treat these as a useful cross-check baseline, not official CN S12 counts or guaranteed per-match spawns.

## Count/version conflicts to preserve
- Previous 3839 Zero Dam resource-layer count snapshot (recorded in ZERO_DAM_RESOURCE_LAYER_COVERAGE_2026-12-15.md) differs from the Delta Force Database counts in several categories. Examples:
  - Safe: 3839 snapshot 15 vs Delta Force Database 15 (same count; does not prove same marker identity).
  - Small safebox: 3839 snapshot 5 vs Delta Force Database 3.
  - Computer: 3839 snapshot 19 vs Delta Force Database 18.
  - Travel bag: 3839 snapshot 23 vs Delta Force Database 18.
  - Computer case: 3839 snapshot 22 vs Delta Force Database 18.
  - Premium storage: 3839 snapshot 2 vs Delta Force Database 3.
  - Tool cabinet: 3839 snapshot 21 vs Delta Force Database 17.
  - Bird nest: 3839 snapshot 22 vs Delta Force Database 22.
- Do not average, sum, or overwrite these counts. They may differ by map-data revision, mode/difficulty scope, naming taxonomy, and marker inclusion rules. Marker totals are not per-match spawn counts.

## Next extraction procedure
1. Use the 3839 Zero Dam interactive page in a real browser and record one category at a time with the map zoomed enough to identify each marker.
2. Traverse all seven regions, including the Underground Area; record floor/level separately where applicable.
3. For each marker, capture category, region, floor, nearest named landmark/room, normalized map position, source, source date, and confidence. Do not estimate coordinates from prose.
4. Keep separate marker sets for 3839 and Delta Force Database until identity-level reconciliation is complete.
5. Recheck CN S12 current-client applicability before promotion to active POIs. Keep expired event markers, historical markers, and uncertain mode-specific markers outside the permanent loot layers.
6. User's requested loot scope remains ordinary operations resource points and high-value gold/red candidates; skip protocol crates and golden bird nests per project policy.

## Status
- Interactive map capability confirmed: YES.
- Underground/region navigation capability documented: YES.
- Screenshot-based missing-point submission capability documented: YES.
- Publicly extractable per-marker coordinate payload confirmed: NO.
- Zero Dam coordinates newly imported in this audit: 0.
- Coordinate-mapped research leads remain separate from aggregate layer counts.
