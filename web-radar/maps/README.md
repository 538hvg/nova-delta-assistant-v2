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

A manifest entry does not mean the image exists. The branch currently contains 0/6 required full-map JPEGs. The recovered WebP overview/layer images are separate assets and do not satisfy this gate.

Run `node web-radar/map-asset-audit.mjs` for an inventory report, or `node web-radar/map-asset-audit.mjs --strict` for the release gate.

## S12 floor/building layer kit v3.2

The corrected deployment package is `NOVA-Web-Radar-23-Layer-S12-Deployment-Kit-v3.2-MAP-IDENTITY-FIX.zip`. It contains 23 active WebP records:

- AZ3 Nuclear Plant: 7
- Longbow Valley: 7
- Zero Dam: 3 floor/building layers (no overview)
- Tide Prison: 5 (four floor/building layers plus overview)
- Space City: 1 overview
- Baksh: historical/current-layout-unverified assets quarantined, not active

The identity correction is based on reopening the original uploads and comparing SHA-256: `1000013097.webp` and `1000013100.webp` are byte-identical and visually match Space City, not Zero Dam. `1000013101.webp` is Tide Prison; `1000013102.webp` is a pre-S12 Baksh overview and remains historical-only. The package contains 23 manifest records and matching image hashes; it has not yet been deployed to this Git branch.

Use the included Windows deployment script on a clean clone of `feature/web-radar-pc-phone-sync`, then run:

```powershell
node web-radar/layer-asset-audit.mjs --strict
```

Do not mix the kit's 23-entry manifest with the branch's older 24-record floor-layer manifest. The branch manifest counts 24 floor-layer records (including three Baksh records whose current geometry is unverified); the kit counts 21 non-Baksh floor/building layers plus two overview images, while all four Baksh assets are quarantined separately. All 23 layer calibration statuses remain `PENDING`. Image availability does not establish POI coordinates, world-coordinate transforms, walkable paths, spawn/extraction pins, or valid inter-floor transitions.

## Coordinate and version policy

- Normalized image coordinates belong only to the exact image/layer they were calibrated against.
- Never transfer points between floors, buildings, map variants, or image versions without explicit calibration.
- Verify current CN season geometry before promoting points or routes.
- Baksh 2.0, the 2026-12-03 AZ3 landmark changes, and the Zero Dam Dam Crest rope route require current-client rechecks.
- Enable a route edge only after traversal and vertical transitions are verified in the current game client.
- Keep community leads distinct from in-game verified records; no unverified lead becomes an active coordinate.
