# Importing NOVA_MAP_ASSETS.zip

The user's archive layout is:

- `AI超清4x/底图/`: six 4096×4096 JPEG basemaps.
- `AI超清4x/楼层图/`: 24 PNG-encoded floor/building images whose source filenames end in `.jpg`.

The importer is intentionally strict. It checks the six expected map files, validates JPEG signatures and dimensions, matches all 24 floor images against the existing layer manifest, validates PNG signatures and dimensions, and pins SHA-256 hashes before copying. It does not infer POIs, spawn points, extraction points, route geometry, or calibration.

## Run on Windows

From the repository root in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\web-radar\import-user-map-assets.ps1 -ArchivePath "$env:USERPROFILE\Downloads\NOVA_MAP_ASSETS.zip"
node .\web-radar\map-asset-audit.mjs --strict
node .\web-radar\layer-asset-audit.mjs --strict
```

The importer keeps basemaps as JPEG and stores floor images as PNG with a `.png` extension. This avoids pretending that PNG-encoded bytes are JPEG. All imported floor layers remain `PENDING` calibration.

After both strict audits pass, review `git status` and `git diff`, then commit and push the image binaries and updated manifests on the feature branch. Do not mark the PR release-ready until the six basemaps and all 24 layers pass the strict audits and calibration is completed separately.
