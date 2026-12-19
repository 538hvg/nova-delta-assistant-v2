# Map Asset Recovery Audit — 2026-12-15

## Confirmed overview assets

The Library recovery ledger `map-asset-recovery-ledger.v0.1.json` identifies these user-supplied overview images:

| Map | Source image | Layer ID | Ledger status | Remaining gate |
|---|---|---|---|---|
| Space City / 航天基地 | `1000013097.webp` | `space-city-overview` | `INTEGRATED_V0_5` | Current-layout review and calibration |
| Tide Prison / 潮汐监狱 | `1000013101.webp` | `tide-prison-overview` | `INTEGRATED_V0_6` | Current-layout review and calibration |
| Brakkesh / 巴克什 | `1000013102.webp` | `bakhsh-overview` | `INTEGRATED_V0_6` | Recheck post-rebuild Season Aurora layout, then calibrate |

`1000013100.webp` is an exact duplicate of `1000013097.webp` and must not be added as another layer.

## Excluded review batch

The five-image review batch `LIBRARY-IMAGE-REVIEW-2026-12-12-B09` produced `NO_NEW_MAP_LAYERS`. Its images are repository, GitHub, or code screenshots, not map assets. No POIs, coordinates, or route edges were created from that batch.

## Important status distinction

An overview image being identified or marked integrated in a recovery ledger does **not** mean it is calibrated or production-ready. Do not place POIs or route coordinates until the image is checked against the current game map and calibrated. Do not infer route connectivity from visual proximity.

## Current known layer-package gap

The 24-layer integration manifest previously inspected still reports all 24 layer calibrations as `PENDING`, with image assets described as available in the integration package but not committed in the repository. The current manifest also lacked a Space City floor-layer entry. These overview recoveries do not resolve those outstanding floor-layer and asset-commit gaps.

## Scope guardrails

- Only current China-server season content may enter active route planning; historical material must be labelled historical.
- No fabricated POIs, coordinates, or walkable route edges.
- Brakkesh requires current-layout verification after its rebuild.
- This audit adds no gameplay POIs or route geometry.
