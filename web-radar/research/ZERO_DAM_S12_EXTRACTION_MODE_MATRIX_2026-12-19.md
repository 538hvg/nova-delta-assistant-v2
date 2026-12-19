# Zero Dam S12 extraction mode matrix
Date: 2026-12-19
Scope: CN S12 Zero Dam, Normal vs Confidential. This is a research/reference matrix, not a claim that every exit is available in every raid.

## Evidence and operating rule
Primary current reference used: Bilibili game wiki pages for Zero Dam and Zero Dam Confidential, both crawled/updated in December 2026. The page explicitly says to confirm the currently open exit on the in-raid map. Treat this as current secondary reference evidence; the in-raid extraction panel remains authoritative for a live raid.
- General page: https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D
- Confidential page: https://wiki.biligame.com/deltaoperation2024/%E9%9B%B6%E5%8F%B7%E5%A4%A7%E5%9D%9D%E6%9C%BA%E5%AF%86

## Mode comparison

| Exit | Normal | Confidential | NOVA handling |
|---|---|---|---|
| West Road fixed exit | Green-smoke zone; wait 10 seconds; no capacity limit | Enter extraction area and wait for countdown | Store as fixed-direction exit; live availability still checked in raid |
| East Tunnel fixed exit | Green-smoke zone; wait 10 seconds; no capacity limit | Enter extraction area and wait for countdown | Same as above; do not confuse the name with a route guide for underground passages |
| Maintenance Pipe / bag drop | East-side spawn eligibility is stated by the general guide; discard backpack, retain chest rig and secure-container items | Discard backpack, then enter extraction area | Condition gate = backpack discarded; spawn-side eligibility is mode-specific and should be confirmed from the raid panel |
| Dam Crest / weight limit | Total carried weight below 50 kg | Total carried weight below 30 kg | Store threshold per mode; calculate from current carried weight only if the game UI value is supplied |
| Industrial Elevator / lever | Two lever locations are listed in the general guide; 3-minute countdown | Lever in Administrative West Building 2F or Major Substation; 3-minute countdown; once per raid | Do not assume normal-mode uses confidential single-use rule; keep mode-specific trigger metadata |
| Riverbank paid extract | Pay 10,000 Haavk coins earned in the raid; wait 30 seconds; one person | Pay 40,000 Haavk coins; wait 30 seconds; up to four people | Store fee, wait, and capacity by mode; require user confirmation that raid currency is available |

## Implementation requirements
1. Every extraction record must carry `mode`: `normal`, `confidential`, or `unknown`. Never silently inherit a condition from another mode.
2. Store condition fields separately: `weight_limit_kg`, `requires_drop_backpack`, `requires_lever`, `lever_uses_per_raid`, `fee_raid_currency`, `wait_seconds`, `capacity`, and `spawn_side_eligibility`.
3. Use `source_status: secondary_current_reference` and `confidence: supported_unverified` until a current CN S12 client/raid screenshot confirms the exact rule.
4. The live raid extraction panel overrides static research. If panel text conflicts with this file, record a discrepancy and follow the panel.
5. Do not draw precise coordinates from textual location descriptions. Keep coordinate state as `uncalibrated` until aligned to the correct map layer.
6. No underground passage route, topology, or entrance research is included. “East Tunnel” is retained only as the extraction label.
7. Route planner must reject an extraction if the current mode is unknown, the condition is unmet, or the raid UI indicates it is unavailable. It may suggest it as a conditional option, but must not present it as confirmed open.

## Confidence labels
- `verified_current_client`: confirmed in current CN S12 game client and aligned to map.
- `supported_unverified`: supported by current secondary source, not yet confirmed in the current client.
- `historical_or_conflicting`: older source or conflicting claims; never use as a live rule without recheck.
- `unknown`: no reliable mode-specific condition.

## Explicit limitations
- The source does not establish exact map coordinates for every exit.
- The source does not prove an exit is open in a particular raid.
- The two fixed-exit labels describe extraction locations, not navigable route geometry.
- This matrix does not validate extraction pathfinding, player position tracking, or live game-state detection.
