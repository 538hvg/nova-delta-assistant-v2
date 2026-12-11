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

The branch manifest registers 24 floor layers: AZ3 (7), Longbow Valley (7), Baksh (3), Tide Prison (4), and Zero Dam (3). The corresponding WebP binaries are currently distributed in the separate 24-layer integration ZIP and are not yet committed to this directory. Install those files under `layers/` before expecting the browser to load them. All 24 layers remain uncalibrated; their POI coordinates and inter-floor connections must be verified separately.
