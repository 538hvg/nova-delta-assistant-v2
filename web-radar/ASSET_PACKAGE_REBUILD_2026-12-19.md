# NOVA Web Radar 27-layer package rebuild — 2026-12-19

## Result

A combined import archive has been rebuilt from the Library-held verified assets for the active branch `feature/web-radar-pc-phone-sync`.

- Archive: `NOVA_Web_Radar_27_Layer_Import_20261219.zip`
- Archive SHA-256: `506ceaeda73bc9f134fd947ca65f5984068b8df1f56fd80e238cafa2a043e71e`
- Archive size: 3,709,447 bytes
- Manifest records: 27
- WebP image files: 27
- Map families: 6
- ZIP integrity: PASS
- Image decode: PASS (27/27)
- Manifest dimensions: PASS (27/27)
- SHA-256 checks: PASS (27/27)
- Unique layer IDs and image paths: PASS
- Calibration status: PENDING for all 27 layers

## Package composition

The archive contains:
- The 24 floor/building layers from the previously verified 24-layer integration archive.
- Three recovered overview assets:
  - Space City: `1000013097.webp` → `space-city-overview`
  - Tide Prison: `1000013101.webp` → `tide-prison-overview`
  - Brakkesh: `1000013102.webp` → `bakhsh-overview`
- One matching 27-record `web-radar/maps/layers.manifest.json`.

The duplicate `1000013100.webp` is excluded because it is byte-identical to the Space City overview. The source images were decoded and checked against their recorded dimensions and SHA-256 before packaging.

## Compatibility with the active branch

The package is shaped for the existing `web-radar/import-layer-package.ps1` importer:
- It contains the exact expected package paths under `web-radar/maps/`.
- It includes all 24 currently registered branch layer IDs plus the three recovered overview layers.
- Existing layer metadata (ID, map, building, floor, image path, dimensions and SHA-256) is preserved.
- New overview layers use `floor=总览` and `building=全图总览`; the route planner explicitly excludes overview layers from floor navigation.

The package has been rebuilt and independently validated in the working environment. It has **not** yet been imported on the user's Windows machine or committed as image binaries to this Git branch. Do not report the branch as having 27 committed layers until the import and push are complete.

## Import on Windows

From the repository root, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\web-radar\import-layer-package.ps1 -ArchivePath "C:\path\to\NOVA_Web_Radar_27_Layer_Import_20261219.zip"
node .\web-radar\layer-asset-audit.mjs --strict
```

Then inspect `git diff` and `git status`. The importer refuses to overwrite conflicting existing assets and leaves all calibration statuses as PENDING.

## Explicit scope limits

- This archive contains the 27 floor/building/overview WebP layers only.
- It does not contain the six separate full-map JPEG basemaps registered by `web-radar/maps/manifest.json`; that separate asset issue remains deferred and is not a reason to request another upload in this workstream.
- No POIs, spawn/extraction coordinates, calibration transforms, or route edges were added.
- Overview images are not floor plans and do not establish walkable geometry.
- No layer becomes route-ready merely because its image hash and dimensions pass.

## Inputs

- `nova-radar-24-layer-integration-20261211_2.zip`
- `NOVA_Overview_Map_Recovery_Candidates.zip`
- Existing branch importer: `web-radar/import-layer-package.ps1`
- Existing branch layer manifest: `web-radar/maps/layers.manifest.json`
