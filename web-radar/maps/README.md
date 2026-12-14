# Map asset status and release rules

## Six full-map basemaps

The runtime manifest `manifest.json` registers six full-map JPEGs:

| Map | Expected file | Expected dimensions | Current repository status |
|---|---|---:|---|
| 零号大坝 | `zero-dam.jpg` | 1536×1536 | Missing |
| 长弓溪谷 | `longbow-valley.jpg` | 4096×4096 | Missing |
| 巴克什 | `bakhsh.jpg` | 1536×1536 | Missing |
| 航天基地 | `space-city.jpg` | 1536×1536 | Missing |
| 潮汐监狱 | `tide-prison.jpg` | 1536×1536 | Missing |
| AZ3核电站 | `az3-nuclear-plant.jpg` | 1536×1536 | Missing |

A manifest entry does not mean the image exists. The current branch contains **0/6** required full-map JPEGs. The WebP floor/building/overview images below are separate assets and do not satisfy this gate.

Run `node web-radar/map-asset-audit.mjs` for an inventory report, or `node web-radar/map-asset-audit.mjs --strict` for the release gate.

## Current WebP layer package (27 records)

The current deployment candidate is `NOVA_Web_Radar_27_Layer_Import_20261214.zip`. It contains 27 manifest records and all 27 referenced WebP binaries. The package was checked locally: every image exists in the archive and its SHA-256 matches the package manifest.

| Map | Records | Contents |
|---|---:|---|
| AZ3核电站 | 7 | Building/floor layers |
| 长弓溪谷 | 7 | Valley layers and radar-station floors |
| 零号大坝 | 3 | B1, 1F, 2F |
| 巴克什 | 4 | Three existing floor records plus overview |
| 潮汐监狱 | 5 | Four existing floor records plus overview |
| 航天基地 | 1 | Overview only |
| **Total** | **27** | **24 existing branch records + 3 overview records** |

The three additive overview records are `space-city-overview`, `tide-prison-overview`, and `bakhsh-overview`. They are visual overview references, not calibrated floor plans. Space City still has no verified floor/building layer in this package.

**Deployment state:** the package binaries are not yet committed to this Git branch. The branch manifest currently contains 24 records; after running the import script locally, the local manifest should contain 27 records and the 27 WebP files should be present. Do not claim the branch or hosted radar serves these images until the import, strict audit, commit, and push have all completed.

On a clean clone of `feature/web-radar-pc-phone-sync`, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\\web-radar\\import-layer-package.ps1 -ArchivePath "C:\\path\\to\\NOVA_Web_Radar_27_Layer_Import_20261214.zip"
node web-radar/layer-asset-audit.mjs --strict
```

Review `git status` and `git diff`, then commit and push the imported image binaries and updated manifest together. The script validates package completeness, current branch metadata, image dimensions declarations, safe paths, and every SHA-256 before copying. It refuses conflicting local files. It has not yet been executed on a Windows machine.

All 27 records remain `PENDING` calibration. Image availability does not establish POI coordinates, spawn/extraction pins, world-coordinate transforms, walkable paths, or valid inter-floor transitions. Keep Baksh 2.0 geometry unverified until checked against the current game client.

## Historical package note

Older notes may mention the S12 23-record deployment kit. That is a superseded package and must not be mixed with the current 27-record package or its manifest. Use only the 27-record archive and the matching `import-layer-package.ps1` workflow for this branch.

## Coordinate and version policy

- Normalized image coordinates belong only to the exact image/layer they were calibrated against.
- The Web Radar now binds each newly created manual point and live player position to the loaded image identity. Floor-layer identities include the registered layer ID, image path, declared dimensions, and SHA-256; full-map/overview identities include the normalized image path, dimensions, and a sampled pixel fingerprint.
- Existing points without a matching image identity remain stored as legacy/community data but are hidden from the current image and excluded from route planning and cross-floor transition selection. Re-mark them on the matching current image; do not silently reuse old normalized coordinates.
- The 18 Zero Dam community references documented in `data/point-catalog.json` are based on a 4096×3072 official overview screenshot, which is not the 1536×1536 JPEG placeholder declared in the current map manifest. They remain unbound until that exact image basis is recovered and independently checked.
- Never transfer points between floors, buildings, map variants, or image versions without explicit calibration.
- Verify current CN season geometry before promoting points or routes.
- Baksh 2.0, the 2026-12-03 AZ3 landmark changes, and the Zero Dam Dam Crest rope route require current-client rechecks.
- Enable a route edge only after traversal and vertical transitions are verified in the current game client.
- Keep community leads distinct from in-game verified records; no unverified lead becomes an active coordinate.
