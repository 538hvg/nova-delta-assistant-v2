# Brakkesh West/East Town Keycard and Azure Safe Audit — 2026-12-15

## Scope
Follow-up to the outer-district audit. This note records the two residential keycard-room entries and the Azure Town safe-count limitation. It does not assign room coordinates or infer exact building/floor locations.

## West and East Town residential rooms
The Hidden Gaming Lair keycard guide lists:
- West Town Residential Bedroom: Purple keycard, 2 locked-door map markers.
- East Town Residential Bedroom: Purple keycard, 2 locked-door map markers.

These are door-marker counts, not counts of separate rooms or loot containers. The keycard guide's overall Brakkesh map dataset lists 18 map keycards: 17 room keys plus the New Tower of Babel Power Supply Access Gate. It also distinguishes the Brakkesh Master Keycard, which is not a room marker itself.

A November 17, 2026 Brakkesh 2.0 guide places Azure Town in the north-east and Cherry Town in the north-west, and separately lists the West Town and East Town residential bedrooms. The sources do not provide a reliable explicit mapping between the West/East Town card labels and the Azure Town/Cherry Town district selector labels. Therefore:
- Keep West Town Residential Bedroom as its own source district label.
- Keep East Town Residential Bedroom as its own source district label.
- Do not automatically map West Town to Cherry Town or East Town to Azure Town in coordinate data until verified in-game or through a map marker with stable identity.
- Keep floor, x/y and exact door coordinates null.

## Azure Town safe-marker count
The Delta Game Hub regional safe breakdown recorded in the preceding audit gives Azure Town (also rendered as Blue Town on that page) 4 Normal and 5 Confidential safe/small-safe markers. The accessible source text does not expose a dependable per-marker name, type, floor or coordinate breakdown for those nine markers.

Do not split the 4/5 aggregate into safe versus small safe, or fixed versus random, without the underlying individual marker list. Store only as a regional aggregate:
- map: Brakkesh
- district_source_label: Azure Town / Blue Town
- difficulty: Normal / Confidential
- category: safe_marker_aggregate
- count: 4 / 5
- verification_status: source_count_only
- coordinates: null

## Current-season and legacy handling
Brakkesh 2.0 launched with the Season Aurora update on 2026-11-10. New Tower of Babel and Central Command Zone were rebuilt; old Babel room/floor routes remain quarantined unless reverified. This note concerns outer residential areas, but the community keycard guide is updated October 31, 2026, before the S12 rework. Treat its door counts as source-backed reference data, not independently confirmed S12 coordinates.

## Radar data rules
- Keep door markers separate from keycard items, room entities and loot containers.
- Keep source district labels verbatim until a crosswalk is confirmed.
- Keep x/y and floor null when not exposed by the source.
- Do not infer room loot contents from keycard rarity or price.
- Do not turn regional aggregate counts into individual map pins.
- Current S12 route activation requires in-game or post-rework marker verification.

## Sources
- The Hidden Gaming Lair, All Brakkesh Keycards in Delta Force and Their Rooms, updated 2026-10-31: https://deltaforce.th.gl/guides/all-brakkesh-keycards
- TimeSaver, Delta Force Brakkesh Map Guide: Brakkesh 2.0, Babel & Keycard Rooms, updated 2026-11-17: https://timesaver.gg/blog/delta-force-brakkesh-map-loot-extraction-guide
- Delta Game Hub, Brakkesh safe and small-safe marker breakdown: https://www.deltagamehub.com/maps/brakkesh-safes
- Official Delta Force Map Tool: https://www.playdeltaforce.com/act/mapswiki/

## Conclusion
Two residential bedroom keycard entries are now recorded with their 2-door marker counts each. Their exact correspondence to current district labels and their S12 coordinates remain unverified. Azure Town's 4/5 safe-marker totals remain aggregate-only. No claim of full outer-district resource coverage is made.
