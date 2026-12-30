# Historical 30-image archive: inventory only

**Do not use this archive as the current layer deployment package.**

The previously inspected `NOVA_MAP_ASSETS.zip` contains:

- `AI超清4x/底图/`: six 4096×4096 JPEG basemaps.
- `AI超清4x/楼层图/`: 24 PNG-encoded floor/building images whose source filenames end in `.jpg`.

Its archive preflight passed on 2026-12-26: exactly 30 images were present, the six basemaps were JPEG, and the 24 floor images were PNG with names matching the then-current 24-layer source mapping. **That was only an archive inspection. It did not import files into the Windows working copy or commit them to Git.**

## Current deployment workflow

The active branch deployment candidate is the separate **27-record WebP package**, documented in [maps/README.md](./maps/README.md). Use only the matching `NOVA_Web_Radar_27_Layer_Import_rebuilt.zip` / verified 20261224 package and this importer:

```powershell
powershell -ExecutionPolicy Bypass -File .\web-radar\import-layer-package.ps1 -ArchivePath "C:\path\to\NOVA_Web_Radar_27_Layer_Import_20261224.zip"
node .\web-radar\layer-asset-audit.mjs --strict
```

The package contains the 24 existing WebP layer records plus three overview records. The overview images are not calibrated floor plans. Space City has an overview only; no verified Space City floor/building plan is included.

After the import and strict audit pass, review `git status` and `git diff`, then commit and push the image binaries and updated manifest together on `feature/web-radar-pc-phone-sync`.

## Six full-map basemaps: use the 30-image archive's basemap folder only

The six full-map JPEGs are **not included in the 27-layer WebP package**. The 30-image archive can still supply these six JPEGs without touching the 24 PNG-encoded floor images. Run this separate importer from the repository root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\web-radar\import-user-basemaps.ps1 -ArchivePath "$env:USERPROFILE\Downloads\NOVA_MAP_ASSETS.zip"
node .\web-radar\map-asset-audit.mjs --strict
```

This importer reads only `AI超清4x/底图/`, requires exactly six named 4096×4096 JPEGs, calculates SHA-256, updates the six map manifest entries, and refuses to overwrite different existing files. It does not read or import the archive's 24 floor images. Do not treat a manifest path as proof that a file exists.

## Why the 30-image archive must not be substituted

The 30-image archive is a different input set and format from the active 27-record WebP package. Do not rename its PNG/JPEG files to `.webp`, map them onto current layer IDs by filename alone, or run the historical `import-user-map-assets.ps1` as the current deployment procedure. Any future reuse requires a deliberate per-image identity, dimensions, hash, manifest, and format reconciliation first.

All current layer records remain `PENDING` calibration. Image import and hash verification do not verify POI coordinates, spawns, extraction points, walkable routes, or inter-floor transitions.
