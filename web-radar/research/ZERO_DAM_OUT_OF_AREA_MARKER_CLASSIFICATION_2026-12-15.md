# Zero Dam Out-of-Area Marker Classification Audit — 2026-12-15

## Sources checked
- GGGuides Zero Dam page, community transcription of the publisher's official map tool, read October 10–11, 2026:
  https://gguides.uk/hot-games/delta-force/maps/zero-dam/
- Delta Force Database Zero Dam map, current visible layer taxonomy:
  https://deltaforcedb.com/maps/zerodam/
- TH.GL Chinese map index:
  https://deltaforce.th.gl/zh-CN
- SenseOS transcription of the official map tool, read November 5, 2026; explicitly says marker positions are Genesis-season data:
  https://senseos.gg/wiki/delta-force/interactive-map/
- TacForce Hub Zero Dam map:
  https://tacforcehub.com/maps/zero-dam.html

## Reconciled 280-point source arithmetic
GGGuides attributes 280 supply points in total:
- Six named areas: 167
- In-match contracts: 43
- Open ground between areas: 41
- River channel: 14
- Small substation: 8
- Inside the dam: 7
Check: 167 + 43 + 41 + 14 + 8 + 7 = 280.

This arithmetic is exact within that source snapshot. The 43/41/14/8/7 buckets are region/group labels, not confirmed loot-container subtypes. The source's term "in-match contracts" is not enough to establish whether each marker is a searchable container, an objective interaction, a reward location, or a mixed group. Do not import them into the container table as ordinary searchable loot until marker-level type evidence is available.

## Separate action-reward count: unresolved relationship
The same GGGuides page separately states that a further 18 supply points are action rewards unlocked by completing an in-match task. It does not explain in the extracted text whether:
- those 18 are a subset of the 43 "in-match contracts" markers;
- they are a subset of another region bucket;
- or they are additional markers outside the 280 supply-point arithmetic.

Do not add 18 to 280 and do not subtract 18 from 43. Store this as a separate unresolved source statement until marker-level cross-reference is available.

## Cross-source current/historical comparison
### Delta Force Database
The currently visible Zero Dam Operations map exposes 316 markers / 35 layers:
- 24 container layers with 268 container markers
- 6 extraction/spawn layers with 24 markers
- Extras: Keycard Door 12, Boss 6, Secret Crate 6
The 316 is a mixed total, not a supply-container count. It does not expose a separate contract/action-reward layer in its visible taxonomy.
Source: https://deltaforcedb.com/maps/zerodam/

### TH.GL
The TH.GL index lists six maps and about 1,327 total locations, with Zero Dam 457 locations; its opened page shows a November 13, 2026 indexed update, while a newer search-indexed snapshot has shown December 10, 2026. Do not treat 457 as loot-container count: it includes multiple marker families and database-linked guides.
Source: https://deltaforce.th.gl/zh-CN

### TacForce Hub
TacForce Hub reports 449 mixed Zero Dam markers: safes, keycard rooms, weapon crates, valuables, other crates, extracts, spawns, quests, workbenches, boss spawns, easter eggs and event locations. Its 11 quest locations are a separate taxonomy and cannot be equated to GGGuides' 43 in-match-contract region markers.
Source: https://tacforcehub.com/maps/zero-dam.html

### Historical / event caution
An August 2026 video documents Action Ratty / treasure-map event spawns on Zero Dam, Brakkesh and Layali. This is historical event material, not evidence that these are active S12 permanent resource points. Keep such event markers out of the active resource database unless current-season evidence confirms their return.
Source: https://www.youtube.com/watch?v=8aYe4gk8azc

## Classification decisions for NOVA
1. Keep the 43 in-match-contract group as unclassified_contract_group; not an ordinary loot-container layer.
2. Keep the 41 open-ground group, 14 river-channel group, 8 small-substation group and 7 inside-dam group as source-native region buckets; do not infer item/container type from geography.
3. Record the separate 18 action-reward statement as relationship_unresolved; do not add it to the 280 total or count it again.
4. Exclude temporary Action Ratty / treasure-map event content from current S12 permanent layers unless newly verified.
5. Continue excluding Protocol Crates and their reward chain as requested.
6. Do not use TacForce Hub's 11 quest markers as a replacement for the GGGuides 43 contract-region markers.
7. Do not treat TH.GL's 457 or Delta Force Database's 316 as comparable counts; each includes a different taxonomy and scope.
8. No coordinates are inferred or entered in this audit.

## Next validation
Find marker-level source views for the five out-of-area buckets and determine which are permanent containers, contracts, interactables, or historical/event markers. The most promising next route is to compare area-specific official-tool category filters and current S12 gameplay/patch material; where the text extraction omits coordinates or types, leave the record unclassified.
