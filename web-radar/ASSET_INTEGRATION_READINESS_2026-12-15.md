# Web Radar Asset Integration Readiness — 2026-12-15

## Repository branch inspection

Branch: `feature/web-radar-pc-phone-sync`

The live branch file `web-radar/maps/layers.manifest.json` currently registers **24** floor/building layers across five map families:
- AZ3 Nuclear Plant: 7
- Longbow Valley: 7
- Brakkesh: 3
- Tide Prison: 4
- Zero Dam: 3

All 24 records have `calibration: PENDING` and `assetStatus: available-in-integration-package-not-committed`. The manifest has no Space City overview record.

The branch also contains `web-radar/import-layer-package.ps1` and `web-radar/layer-asset-audit.mjs`. The import script expects an external archive containing a package manifest and every referenced image. The strict Node audit checks WebP signature, dimensions, and SHA-256, but it does not calibrate map geometry.

## Separate Library audit evidence

The Library's v0.6/v0.8/v0.9 audit reports a later 27-layer integrated package, six map families, 27/27 image decode and SHA-256 validation, and all 27 layers still PENDING. The v0.6 recovery ledger identifies:
- `1000013097.webp`: Space City overview
- `1000013101.webp`: Tide Prison overview
- `1000013102.webp`: Brakkesh overview
- `1000013100.webp`: exact duplicate of `1000013097.webp`

The five-image B09 review batch contains no new map layers.

## Reconciliation finding

There is a material version mismatch between the active GitHub branch and the later Library audit:
- Branch manifest: 24 layers, five map families.
- Later Library audit: 27 layers, six map families.

The Library archive inventory currently available for this work contains the 24-layer integration ZIP and the separate three-image overview recovery ZIP, but not a ZIP named `NOVA_Web_Radar_27_Layer_Import_20261214.zip`. Therefore the branch's README reference to that 27-layer package is not independently reproducible from the currently accessible Library archive set.

Do not treat the later 27-layer audit as proof that the active GitHub branch contains those assets. Do not claim the branch is at 27 layers until the exact package is obtained, imported, and checked on this branch.

## Release blockers

1. Reconcile the branch's 24-layer manifest with the later 27-layer Library package/inventory.
2. Import the three overview records and images only after verifying the exact package contents and hashes.
3. Commit all 27 image binaries and the matching manifest together; the current branch does not bundle the registered layer binaries.
4. Restore and commit the six full-map JPEG basemaps; the branch manifest registers them, but the binaries are absent (0/6).
5. Run strict layer and basemap audits on the resulting branch.
6. Keep all calibration PENDING until the correct live-game geometry is aligned and independently checked.
7. Only after calibration, add source-backed current-season POIs and verified walkable route edges.

## Safety of navigation data

- Overview images are not floor plans.
- Visual proximity does not establish a walkable route.
- Floors must not be connected without a verified stair/elevator/ladder transition.
- Brakkesh overview and floor geometry require current-layout review after the rebuild.
- No POI coordinates or route edges were added by this audit.
