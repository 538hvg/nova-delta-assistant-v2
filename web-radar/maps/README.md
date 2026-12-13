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

The source intake contains 24 floor/building images: 21 non-Brakkesh images are in the proposed CN S12 active layer set, while three Brakkesh floor plans are held in `review-only/brakkesh-layout-pending/`. Those three files were organized into the intake package on 2026-12-10/11, after S12 launched, but their screenshot/build version cannot be established from that date; they are not assumed pre-S12 or current-S12. A separate Brakkesh overview visually matches the pre-S12 layout and is historical-only. The dated deployment kit contains 23 proposed active assets (21 floor/building images plus Space City and Tide Prison overview images), but has not yet been committed to this branch. All proposed layers remain uncalibrated; their POI coordinates and inter-floor connections must be verified separately.
