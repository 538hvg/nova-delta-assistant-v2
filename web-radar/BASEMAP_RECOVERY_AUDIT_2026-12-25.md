# Full-Map Basemap Recovery Audit — 2026-12-25

## Purpose

Keep the six full-map JPEG basemaps separate from the 27 WebP floor/overview layer package. An overview layer is not a substitute for a full-map basemap.

## Current branch manifest

File: `web-radar/maps/manifest.json`

| Map | Expected file | Declared dimensions | SHA-256 |
|---|---|---:|---|
| 零号大坝 | `zero-dam.jpg` | 1536×1536 | Not pinned |
| 长弓溪谷 | `longbow-valley.jpg` | 4096×4096 | Not pinned |
| 巴克什 | `bakhsh.jpg` | 1536×1536 | Not pinned |
| 航天基地 | `space-city.jpg` | 1536×1536 | Not pinned |
| 潮汐监狱 | `tide-prison.jpg` | 1536×1536 | Not pinned |
| AZ3核电站 | `az3-nuclear-plant.jpg` | 1536×1536 | Not pinned |

These are the repository manifest's declared dimensions, not a claim that the corresponding image files have been recovered or checked.

## Verified repository state

- The six manifest entries exist.
- The six JPEG binaries are absent from the feature branch tree at this checkpoint.
- The existing `map-asset-audit.mjs` checks JPEG signature, decoded dimensions, and SHA-256 when present.
- The strict audit fails if any map image is missing or has no valid SHA-256.
- The 27-image WebP integration package is a separate asset set; its three overview images do not satisfy this six-JPEG requirement.

## Recovery search

- A recursive Library listing returned 86 items and no further page cursor.
- Among those items, 11 files had a `.jpg` extension. All 11 were materialized and visually inspected; none is one of the six full-map game basemaps.
- The same inventory contained no ZIP archive, including the previously discussed `NOVA_ALL_MAPS.zip`.
- This only rules out the files visible in the current Library inventory. It does not establish that no copy exists on the user's Windows desktop, external storage, or another source folder.
- The user's earlier local importer report had described six 4096×4096 JPG basemaps in a local `新建文件夹/底图/` folder. Those local files are not currently available to this workspace and cannot be hash-verified from that earlier report alone.

## Safe next steps

1. Recover the six original authorized JPEGs from the original source folder/archive.
2. Verify each file's JPEG signature, dimensions, decode success, and SHA-256.
3. Update `web-radar/maps/manifest.json` with the exact verified hashes; do not infer hashes or silently resize/re-encode source images.
4. Run `node web-radar/map-asset-audit.mjs --strict`.
5. Keep the release blocked until all six files pass.

## Calibration boundary

Passing the asset audit verifies file identity and dimensions only. It does not calibrate image coordinates, certify POIs, confirm spawn/extract positions, or validate walkable routes.
