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


## Archive preflight confirmed (2026-12-26)

The supplied `NOVA_MAP_ASSETS.zip` was inspected directly before running the Windows importer:

- ZIP contains exactly the expected `AI超清4x/底图/` and `AI超清4x/楼层图/` directories.
- Six basemap files are JPEG-encoded and each is 4096×4096.
- All 24 floor files have PNG signatures despite their `.jpg` filenames; all 24 names match the current 24-layer manifest's expected source-name mapping.
- Floor source dimensions were read from PNG headers and range from 1199×979 to 2407×1966 (individual dimensions are retained by the importer, not normalized).
- The archive itself contains 30 image files and no additional unregistered images.

This is an archive preflight only. The Windows PowerShell importer has not yet been executed on the user's machine, the 30 binaries are not yet committed to the repository, and all floor calibration remains PENDING.
