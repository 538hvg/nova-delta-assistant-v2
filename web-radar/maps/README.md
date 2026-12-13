# Map asset status and release rules

## Six full-map basemaps

The runtime manifest `manifest.json` registers six full-map JPEGs:

| Map | Expected file | Expected dimensions | Current repository status |
|---|---|---:|---|
| Zero Dam | `zero-dam.jpg` | 1536×1536 | Missing |
| Longbow Valley | `longbow-valley.jpg` | 4096×4096 | Missing |
| Baksh | `bakhsh.jpg` | 1536×1536 | Missing |
| Space City | `space-city.jpg` | 1536×1536 | Missing |
| Tide Prison | `tide-prison.jpg` | 1536×1536 | Missing |
| AZ3 Nuclear Plant | `az3-nuclear-plant.jpg` | 1536×1536 | Missing |

A manifest entry is only a declaration; it does not mean the image file exists. The current branch has no six full-map JPEG binaries under `web-radar/maps/`. The Web Radar can use a user-imported map image as a workspace override, but a clean deployment must not be described as having six built-in full-map basemaps until the original authorized images are committed and the audit passes.

Run `node web-radar/map-asset-audit.mjs` from the repository root for a non-blocking inventory report. Run `node web-radar/map-asset-audit.mjs --strict` for the release gate; it fails if any of the six JPEG files are absent or their dimensions disagree with the manifest.

## Floor/building layers

The branch's current `layers.manifest.json` contains 27 registered layer definitions. The separate S12 deployment kit v3.1 (corrected documentation) contains 23 active WebP assets: AZ3 7, Longbow Valley 7, Zero Dam 3, Tide Prison 5, Space City 1 overview

- AZ3 Nuclear Plant: 7
- Longbow Valley: 7
- Zero Dam: 4 (three floor/building layers plus overview)
- Tide Prison: 5 (four floor/building layers plus overview)
- Space City: 0 confirmed assets

Four Baksh assets are quarantined from that active kit because their current S12 / Baksh 2.0 geometry has not been confirmed. The kit's 23-entry manifest is intended to replace the older 27-entry intake manifest when deployed; do not mix the two manifests with different image inventories.

The 23 image files and manifest are packaged in `NOVA-Web-Radar-23-Layer-S12-Deployment-Kit-v3.1-CORRECTED.zip`. They are not yet committed to this branch. After deployment, run:

```powershell
node web-radar/layer-asset-audit.mjs --strict
```

All active layer calibration statuses remain `PENDING`. Image availability does not establish POI coordinates, world-coordinate calibration, walkable paths, spawn points, extraction positions, or valid inter-floor transitions. Do not use uncalibrated layers for automatic route guidance.

## Recovered overview images

The Library recovery review identified and visually rechecked the supplied overview images. `1000013097.webp` and `1000013100.webp` are byte-identical (SHA-256 `26fdd12ab3c8a4b665049e6fb19c580af95921822a3c62be4d4fc5b3617ded9b`) and depict **Zero Dam**, not Space City. The previous deployment kit incorrectly named this image `space-city-overview.webp`; corrected package v3 renames it to `space-city-overview.webp` and updates both manifests. `1000013101.webp` is the Tide Prison overview. `1000013102.webp` is the pre-S12 Baksh overview and remains historical-only. No confirmed Space City overview has been recovered yet. These overview images do not substitute for the six full-map JPEGs above.

## Coordinate and version policy

- Normalized image coordinates are scoped to the exact image/layer. They are not game-world coordinates.
- Never transfer points between floors, buildings, map variants, or image versions without explicit calibration.
- Keep all proposed layers `PENDING` until the image and coordinate transform are checked.
- Verify current-season map geometry before promoting points or routes. Baksh 2.0 requires current-layout verification; December 3, 2026 patch changes require rechecking affected AZ3 landmarks and the Zero Dam Dam Crest rope route.
- A route edge may be enabled only after its traversal and any vertical transition have been verified in the current game client.


## Recovered asset identity correction (2026-12-14)

The prior v2 kit incorrectly labeled a Zero Dam overview image as Space City. This was caught by direct visual inspection and SHA-256 comparison against the user's original uploads. Use v3.1 corrected package; do not deploy v2 or the earlier v3 package with stale README counts. The corrected package preserves 23 records but changes the map classification: AZ3 7, Longbow 7, Zero Dam 4 (including its overview), Tide Prison 5 (including overview), Space City 0. Baksh remains quarantined/historical. All calibration states remain PENDING.


## v3.2 map identity correction
The image pair 1000013097.webp / 1000013100.webp is byte-identical and visually matches the Space City overview, not Zero Dam. It is registered as `space-city-overview.webp`. Zero Dam has three floor layers and no overview in this package. All layers remain PENDING calibration.
