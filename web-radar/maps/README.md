# Bundled map basemaps

The radar client has a default asset registry for six user-provided map screenshots:

| Map | Static asset | Dimensions |
|---|---|---:|
| Zero Dam | `zero-dam.jpg` | 1536×1536 |
| Layali Grove / Longbow Valley | `longbow-valley.jpg` | 4096×4096 |
| Baksh | `bakhsh.jpg` | 1536×1536 |
| Space City | `space-city.jpg` | 1536×1536 |
| Tide Prison | `tide-prison.jpg` | 1536×1536 |
| AZ3 Nuclear Plant | `az3-nuclear-plant.jpg` | 1536×1536 |

Place the corresponding JPEGs in this directory. The PC and phone clients then load the same static asset by map selection. A workspace-specific imported image takes precedence over the default asset.

The images are visual basemaps only. Their normalized image coordinates are not world-coordinate calibration, and no loot, keycard, spawn, or extraction locations are inferred from the image alone. The source screenshots were supplied by the user; an identical duplicate upload was excluded.

## Registered floor layers

The branch manifest registers 24 floor layers: AZ3 (7), Longbow Valley (7), Baksh (3), Tide Prison (4), and Zero Dam (3). Space City currently has no supplied floor-layer image in the package. The corresponding 24 normalized WebP binaries are in `nova-radar-24-layer-integration-20261211.zip`, under `web-radar/maps/layers/`. Extract the archive at the repository root so the images land in this directory. The manifest's dimensions and SHA-256 values match the archive. Until extraction and commit, the browser will show the floor options as registered but unavailable. All 24 layers remain uncalibrated; their POI coordinates and inter-floor connections must be verified separately.
