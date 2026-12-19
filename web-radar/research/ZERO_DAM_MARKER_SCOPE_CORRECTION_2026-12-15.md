# Zero Dam Marker Scope Correction and Source Reconciliation — 2026-12-15

## Critical correction
Earlier NOVA research notes sometimes described 280 as the total number of Zero Dam map markers. That wording is incorrect.

GGGuides' October 10, 2026 transcription of the publisher's map tool states:
- 303 total map markers
- 280 supply points
- 14 spawn points
- 8 extraction points
- 1 boss marker

Arithmetic: 280 + 14 + 8 + 1 = 303.

Therefore:
- 280 is the supply-point / loot-container marker count for that source snapshot.
- 303 is the combined total across supply, spawn, extraction, and boss marker families.
- Neither number is the current S12 live count without further validation.

Source: https://gguides.uk/hot-games/delta-force/maps/zero-dam/

## Supply-point area reconciliation
The 280 supply points are grouped by the source as follows:
| Group | Count | Keycard locked |
|---|---:|---:|
| Administrative Area | 97 | 20 |
| Cement Plant | 27 | 6 |
| Visitor Center | 16 | 4 |
| Major Substation | 19 | 5 |
| Pipeline Area | 0 | 0 |
| Barracks | 8 | 2 |
| In-match contracts | 43 | not stated |
| Open ground between areas | 41 | not stated |
| River channel | 14 | not stated |
| Small substation | 8 | 1 |
| Inside the dam | 7 | not stated |
| **Total** | **280** | **38** |

The six named areas account for 167. The other five groups account for 113. Check: 167 + 113 = 280.

## The separate 18 action rewards
The GGGuides page separately says that a further 18 supply points are action rewards unlocked by completing an in-match task. The source does not explain whether the 18 are:
- a subset of the 43 in-match-contract group,
- a subset of another region group,
- or additional points outside the 280 supply-point total.

Keep the relationship unresolved. Do not add 18 to 280, do not subtract it from 43, and do not assume all 43 contract-group markers are action rewards.

## Tier-count reconciliation
SenseOS' transcription of the official tool reports:
- Easy: 280 loot-container markers across 28 kinds
- Normal: 278 loot-container markers across 27 kinds
Source: https://senseos.gg/wiki/delta-force/interactive-map/

Delta Game Hub's July 21, 2026 article maps the same 280 / 278 counts to Chinese Ordinary / Confidential modes and provides a 28-category breakdown. It also explicitly warns that marker counts are not guaranteed per-match spawns and that some markers are keycard-, task-, or random-condition-gated.
Source: https://www.deltagamehub.com/maps/zero-dam-loot-route

GGGuides describes its 280 as supply points across all tiers and says the page is provisional / regular tier only. These statements are not perfectly aligned in scope. Preserve source-specific tier labels and do not merge the counts into one definitive current-S12 number.

## Current third-party map scope
TH.GL's map index, showing a December 10, 2026 update, lists six maps and 1,327 locations total:
- Zero Dam 457
- Layali Grove 96
- Space City 410
- Brakkesh 71
- Tide Prison 93
- AZ3 70
These are mixed map-location totals, not supply-container counts.
Source: https://deltaforce.th.gl/

The December 10 update states 26 marker icons were redrawn and marker positions did not change. It is not evidence that the marker coordinates themselves were updated.

## NOVA data model requirements
Each marker family must have a separate count and layer:
- supply / searchable or otherwise loot-bearing point
- spawn / insertion point
- extraction point
- boss
- keycard door / access marker
- action reward / contract / task marker (only when independently identified)
- POI / navigation / utility / event marker

Do not combine counts across families. Preserve source version, map mode/tier, timestamp, source-native type, and confidence.

## Status
- The arithmetic for the October 2026 source snapshot is reconciled.
- The 18 action-reward relationship remains unresolved.
- The 43 contract-region group is not yet marker-level classified.
- Coordinates for the 113 out-of-area supply groups have not been extracted.
- Current S12/Aurora marker completeness remains unproven.
