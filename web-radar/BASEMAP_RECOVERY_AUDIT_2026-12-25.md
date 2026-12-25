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

A Library metadata scan for ZIP/JPG/JPEG files did not surface a six-basemap archive or the previously discussed `NOVA_ALL_MAPS.zip`. This is a search result, not proof that no copy exists elsewhere (for example, on the user's Windows desktop).

## Safe next steps

1. Recover the six original authorized JPEGs from the original source folder/archive.
2. Verify each file's JPEG signature, dimensions, decode success, and SHA-256.
3. Update `web-radar/maps/manifest.json` with the exact verified hashes; do not infer hashes or silently resize/re-encode source images.
4. Run `node web-radar/map-asset-audit.mjs --strict`.
5. Keep the release blocked until all six files pass.

## Calibration boundary

Passing the asset audit verifies file identity and dimensions only. It does not calibrate image coordinates, certify POIs, confirm spawn/extract positions, or validate walkable routes.
