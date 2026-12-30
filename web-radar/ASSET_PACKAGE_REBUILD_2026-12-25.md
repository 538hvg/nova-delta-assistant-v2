# 2026-12-25 Map Asset Integration Status

## Verified local package

- Package: `NOVA_Web_Radar_27_Layer_Import_20261225.zip`
- SHA-256: `2020a9fa457ac1f7ccc0b5275852e667b85f99db3a7b8a42f752af8f7ab5a`
- Archive size: 3,709,666 bytes
- Manifest entries: 27
- Image files: 27 WebP
- Per-image SHA-256 and declared dimensions: verified
- ZIP integrity: verified
- Duplicate layer IDs: none

Layer distribution:

| Map | Layers |
|---|---:|
| AZ3 核电站 | 7 |
| 长弓溪谷 | 7 |
| 潮汐监狱 | 5 |
| 巴克什 | 4 |
| 零号大坝 | 3 |
| 航天基地 | 1 |
| **Total** | **27** |

The three new overview images are for 航天基地、巴克什、潮汐监狱. They are overview references, not floor plans.

## Repository state at this checkpoint

- Branch: `feature/web-radar-pc-phone-sync`
- Base commit inspected: `1429713ea9ae64300339a996eb218d3703875b0f`
- The repository contains `web-radar/import-layer-package.ps1`, `web-radar/layer-asset-audit.mjs`, and the layer manifest.
- The Git tree currently contains no files under `web-radar/maps/layers/`; the 27 image binaries have not yet been imported.
- The six full-map JPEG entries exist in `web-radar/maps/manifest.json`, but the six JPEG binaries are not present in the repository tree at this checkpoint.
- All 27 layer records remain `calibration: PENDING`. No POI, spawn, extract, or walkable-route coordinates are certified by this package.

## Import procedure

From the repository root on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\web-radar\import-layer-package.ps1 -ArchivePath "C:\path\to\NOVA_Web_Radar_27_Layer_Import_20261225.zip"
node web-radar\layer-asset-audit.mjs --strict
```

Then inspect `git diff`, confirm the manifest contains 27 layers and the image directory contains 27 matching WebP files, and only then commit and push.

## Release blockers

1. Import the 27 WebP files and updated layer manifest into the feature branch.
2. Recover and import all six authorized full-map JPEGs; pin each exact SHA-256 in `maps/manifest.json`.
3. Calibrate image-to-world coordinates for each usable map/layer.
4. Validate POIs, spawn/extract variants, and walkable route edges against current-season 国服 sources and in-game checks.

Do not mark an image as calibrated or a route as verified solely because the file passes integrity checks.
