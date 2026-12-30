# Brakkesh Royal Museum Safe Point Name Audit — 2026-12-15

## Purpose

This note converts the accessible point list on Delta Game Hub's Brakkesh safe page into an area-specific candidate checklist for Royal Museum. It deliberately does not invent x/y coordinates or floor assignments.

## Source scope

Delta Game Hub page "Brakkesh safes and small safe locations" states:
- Data checked: 2026-07-21.
- Normal: 24 markers total (11 safe + 13 small safe).
- Confidential: 41 markers total (19 safe + 22 small safe).
- All 24 Normal points carry into Confidential; Confidential adds one Museum small safe and 16 random candidates.
- 15 shared keycard markers: 8 safes + 7 small safes.
- 3 small safes require in-raid action completion.
- 16 Confidential random candidates are not guaranteed to spawn in a given raid.

This is a July 2026 data snapshot, before S12 Aurora/Brakkesh 2.0. It is useful as a named-point baseline only, not current S12 certification.

## Royal Museum point names visible in the 24-point list

| Source list no. | Point name | Container | Access condition | Normal/Confidential interpretation |
|---:|---|---|---|---|
| 02 | Royal Museum west keycard safe | Safe | Corresponding keycard | Part of the 24 shared Normal fixed points |
| 03 | Royal Museum south keycard safe | Safe | Corresponding keycard | Part of the 24 shared Normal fixed points |
| 09 | Royal Museum central safe | Safe | Direct access | Part of the 24 shared Normal fixed points |
| 10 | Royal Museum east safe | Safe | Direct access | Part of the 24 shared Normal fixed points |
| 18 | Royal Museum keycard small safe A | Small safe | Corresponding keycard | Part of the 24 shared Normal fixed points |
| 19 | Royal Museum keycard small safe B | Small safe | Corresponding keycard | Part of the 24 shared Normal fixed points |

Thus, the page's named baseline identifies six Museum safe/small-safe points among the Normal fixed set: four safes and two small safes. It does not provide floor assignments in its accessible text.

## Confidential-only Museum candidates

The page's area table reports Royal Museum:
- Normal total: 6
- Confidential total: 11
- Direct: 3
- Keycard: 4
- Random candidates: 4

Its overall difficulty note says Confidential adds one Museum small safe plus 16 random candidates. Therefore, the Museum's Confidential count is composed of the six shared Normal fixed points, one additional fixed Museum small safe, and four Museum random candidates.

Important limitation: the source's point list only exposes the six Normal fixed names in the accessible text. It does not expose the name, floor, or coordinates of the additional Confidential-only Museum small safe or the four random candidate points in this text snapshot. Do not manufacture labels such as "north/east B1 safe" for them.

## Reconciliation with DFLoadout floor support

DFLoadout's Brakkesh Normal page lists the Royal Museum as a selectable location. Its December 9, 2026 changelog says live position works inside the Royal Museum and identifies the player's floor. The current page text exposes Museum floor selector values B1, 1F, and 2F in the map UI snapshot captured for this project.

The accessible page text does not bind any of the six named safe points to B1/1F/2F. Floor assignment remains null until a visual map capture, point-list detail, or in-raid verification supplies evidence.

## Radar record draft (no coordinates)

Use stable provisional IDs so later screenshots can attach to the same point without changing its semantic identity:

| Provisional ID | Area | Category | Name | Access | Floor | x/y | Verification |
|---|---|---|---|---|---|---|---|
| BRK-MUS-SAFE-01 | Royal Museum | safe | West keycard safe | keycard | null | null | source_only_legacy |
| BRK-MUS-SAFE-02 | Royal Museum | safe | South keycard safe | keycard | null | null | source_only_legacy |
| BRK-MUS-SAFE-03 | Royal Museum | safe | Central safe | direct | null | null | source_only_legacy |
| BRK-MUS-SAFE-04 | Royal Museum | safe | East safe | direct | null | null | source_only_legacy |
| BRK-MUS-SSAFE-01 | Royal Museum | small_safe | Keycard small safe A | keycard | null | null | source_only_legacy |
| BRK-MUS-SSAFE-02 | Royal Museum | small_safe | Keycard small safe B | keycard | null | null | source_only_legacy |
| BRK-MUS-SSAFE-03 | Royal Museum | small_safe | Confidential-only additional small safe | unknown | null | null | source_count_only |
| BRK-MUS-RAND-01..04 | Royal Museum | safe/small_safe | Random candidates, subtype unresolved | random | null | null | source_count_only |

The four random candidates' exact safe/small-safe subtype split is not exposed in the accessible page text. Keep it unresolved rather than guessing.

## Source conflict notes

- TacForce Hub's map summary reports 44 Safes (including 16 random) across its own taxonomy; it is not directly comparable to Delta Game Hub's safe + small-safe categories.
- SenseOS's older official-map transcription reports Normal Safe 19 and Small Safe 22, totaling 41. DFLoadout's currently accessible Brakkesh Normal text reports the same 19 + 22 category counts.
- Delta Game Hub's July 2026 point planner reports Normal 24 and Confidential 41, a narrower named safe/small-safe route dataset with fixed/access/random semantics. It must not be mistaken for all map-layer marker counts.
- Counts and names remain source-scoped; do not deduplicate across providers without coordinate-level matching.

## Next extraction steps

1. Capture DFLoadout Royal Museum B1, 1F, and 2F with the Safe and Small Safe layers enabled separately.
2. Record the visible point labels and floor selector state for each pin.
3. Match names only when the location evidence is unambiguous.
4. Capture Confidential layer separately to identify the additional small safe and the four Museum random candidates.
5. Verify in a live raid before setting `active_routing=true`.

## Sources

- Delta Game Hub Brakkesh safe and small safe locations, data checked 2026-07-21: https://www.deltagamehub.com/maps/brakkesh-safes
- DFLoadout Brakkesh Normal interactive map: https://dfloadout.gg/en/ban-do/brakkesh
- DFLoadout Brakkesh floor/live-position changelog, 2026-12-09: https://dfloadout.gg/zh/ban-do/az3
- SenseOS transcription of Level Infinite interactive map, read 2026-11-05: https://senseos.gg/wiki/delta-force/interactive-map/
- TacForce Hub Brakkesh map summary: https://tacforcehub.com/maps/brakkesh.html
