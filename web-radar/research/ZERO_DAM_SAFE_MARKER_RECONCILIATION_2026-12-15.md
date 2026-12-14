# Zero Dam safe and small-safebox reconciliation — 2026-12-15

## Scope and freshness
This note reconciles publicly visible aggregate counts and classifications. The underlying Delta Game Hub data says it was checked on 2026-07-21, before CN S12. It is a useful baseline, not proof of unchanged S12 positions. No coordinates are imported here.

## Delta Game Hub detailed safe page
URL: https://www.deltagamehub.com/maps/zero-dam-safes
Reported total:
- 15 safe markers = 3 fixed keycard safes + 12 random candidate locations.
- 3 small safebox markers = 2 no-keycard + 1 keycard-required.
- The page says random candidates may spawn in a match and must not be treated as guaranteed spawns.
- The 3 fixed keycard safes are reported as 2 in Administrative East Wing and 1 in Main Power Station.
- Visitor Center has 1 keycard-required small safebox.
- Regional grouping of all markers:
  - Administrative East Wing: 5 total (2 keycard, 2 random candidates, 1 small safebox)
  - Main Power Station: 4 total (1 keycard, 2 random candidates, 1 small safebox)
  - Visitor Center: 3 total (1 keycard, 2 random candidates, 1 small safebox)
  - Barracks: 2 random candidates
  - Cement Plant: 2 random candidates
  - Administrative West Wing: 1 random candidate
  - Administrative Area: 1 random candidate
- The page explicitly warns that nearby-region grouping is not a floor/entrance/path guarantee.

## Cross-source comparison
- Delta Force Database community map: Safe 15; Small Safebox 3.
  URL: https://deltaforcedb.com/maps/zerodam/
- Delta Game Hub detailed safe page: 15 safe markers (3 fixed + 12 random); 3 small safeboxes.
  URL: https://www.deltagamehub.com/maps/zero-dam-safes
- The prior 3839 Zero Dam aggregate snapshot recorded 5 small safebox markers, unlike the 3 shown by the two sources above. Keep this as an unresolved data-scope/version conflict; do not silently replace 5 with 3 or combine the datasets.
- Matching aggregate totals of 15 safes and 3 small safeboxes across Delta Game Hub and Delta Force Database do not establish marker-by-marker identity or CN S12 currentness.

## Conflicting low-quality lead to quarantine
A 2026-06-17 18183 result claims 22 fixed safes and assigns high red-item drop percentages to three tiers. These claims conflict with the more careful official-map-derived classification of fixed vs random candidate markers and provide no credible basis for those percentages. Do not import its 22 count, fixed-spawn claim, or drop rates into NOVA. URL: https://m.18183.com/gonglue/202606/i878ukot.html

## NOVA data handling
1. Model safe markers with separate fields: markerType (safe/small_safebox), access (keycard/no_keycard), spawnClass (fixed/random_candidate), region, mode/difficulty, sourceCheckedAt, and currentSeasonStatus.
2. Keep the 12 random candidate positions as candidate markers, not guaranteed contents.
3. Keep fixed keycard safes distinct from keycard rooms and from the containers found inside a room.
4. Do not add the region totals together with separate room/container aggregates.
5. Do not assign coordinates from region summaries. Exact positions still require interactive map inspection or current-client screenshots.
6. Recheck all candidate positions against CN S12 current client before marking active.
