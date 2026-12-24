# NOVA Web Radar layer package rebuild — 2026-12-24

## Rebuilt artifact

- Archive: `NOVA_Web_Radar_27_Layer_Import_20261224.zip`
- Size: 3,709,487 bytes
- SHA-256: `acab248687ee6160b2bf96e1d93fbbb1fd5406bf6de25005969e0c43ef6aa210`
- Manifest records: 27
- Referenced WebP binaries: 27
- ZIP CRC: PASS
- Image decode: PASS (27/27)
- Manifest dimensions: PASS (27/27)
- SHA-256 checks: PASS (27/27)
- Unique layer IDs and image paths: PASS
- Calibration: PENDING (27/27)

## Inputs

- `nova-radar-24-layer-integration-20261211_2.zip` — 24 branch-compatible layer assets.
- `NOVA_Overview_Map_Recovery_Candidates.zip` — three recovered overview images.

The 24 existing branch records were preserved. Three overview records were added:

| Map | Layer ID | Original image | Role |
|---|---|---|---|
| 航天基地 | `space-city-overview` | `1000013097.webp` | Overview only |
| 潮汐监狱 | `tide-prison-overview` | `1000013101.webp` | Overview only |
| 巴克什 | `bakhsh-overview` | `1000013102.webp` | Overview only |

The duplicate `1000013100.webp` remains excluded because it is byte-identical to the Space City overview.

## Layer distribution

- AZ3核电站: 7
- 长弓溪谷: 7
- 巴克什: 4
- 潮汐监狱: 5
- 零号大坝: 3
- 航天基地: 1

## Import

From the Windows repository root:

```powershell
powershell -ExecutionPolicy Bypass -File .\\web-radar\\import-layer-package.ps1 -ArchivePath "C:\\path\\to\\NOVA_Web_Radar_27_Layer_Import_20261224.zip"
node .\\web-radar\\layer-asset-audit.mjs --strict
```

Review `git diff` and `git status`, then commit the imported binaries and updated manifest together. The archive itself is an import artifact and is not committed to the repository branch.

## Scope limits

- This archive contains the 27 WebP floor/building/overview layers only.
- It does not contain the six separate full-map JPEG basemaps; their repository gate remains 0/6.
- The previously inventoried local 30-image JPG set is separate and must not be renamed or mapped onto these WebP layer IDs without file-by-file identity, dimension, and hash reconciliation.
- Overview images are not floor plans. In particular, Space City still has no verified floor/building layer.
- All 27 layers remain PENDING calibration.
- No POIs, spawn/extraction coordinates, world-coordinate transforms, or route edges were added.
