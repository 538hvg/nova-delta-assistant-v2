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

The branch's current `layers.manifest.json` contains 27 registered layer definitions. The separate S12 deployment kit v2 contains 23 active WebP assets for five map families:

- AZ3 Nuclear Plant: 7
- Longbow Valley: 7
- Zero Dam: 3
- Tide Prison: 5 (four floor/building layers plus overview)
- Space City: 1 overview

Four Baksh assets are quarantined from that active kit because their current S12 / Baksh 2.0 geometry has not been confirmed. The kit's 23-entry manifest is intended to replace the older 27-entry intake manifest when deployed; do not mix the two manifests with different image inventories.

The 23 image files and manifest are packaged in `NOVA-Web-Radar-23-Layer-S12-Deployment-Kit-v2.zip`. They are not yet committed to this branch. After deployment, run:

```powershell
node web-radar/layer-asset-audit.mjs --strict
```

All active layer calibration statuses remain `PENDING`. Image availability does not establish POI coordinates, world-coordinate calibration, walkable paths, spawn points, extraction positions, or valid inter-floor transitions. Do not use uncalibrated layers for automatic route guidance.

## Recovered overview images

The Library recovery review identified three overview images: Space City (`1000013097.webp`), Tide Prison (`1000013101.webp`), and Baksh (`1000013102.webp`). The Space City and Tide Prison overviews are represented in the 23-layer deployment kit. The Baksh overview matches the pre-S12 layout and is historical-only. None of these overview images substitutes for the six full-map JPEGs above.

## Coordinate and version policy

- Normalized image coordinates are scoped to the exact image/layer. They are not game-world coordinates.
- Never transfer points between floors, buildings, map variants, or image versions without explicit calibration.
- Keep all proposed layers `PENDING` until the image and coordinate transform are checked.
- Verify current-season map geometry before promoting points or routes. Baksh 2.0 requires current-layout verification; December 3, 2026 patch changes require rechecking affected AZ3 landmarks and the Zero Dam Dam Crest rope route.
- A route edge may be enabled only after its traversal and any vertical transition have been verified in the current game client.
