# Zero Dam layer calibration plan — 2026-12-19

## Scope

This plan covers only the three registered Zero Dam floor/building layers:

| Layer ID | Floor | Declared image size | Current calibration |
|---|---:|---:|---|
| `zero-dam-b1` | B1 | 1536×1370 | PENDING |
| `zero-dam-1f` | 1F | 1536×1217 | PENDING |
| `zero-dam-2f` | 2F | 1536×1210 | PENDING |

The manifest currently records these images as available in an integration package but not committed to this branch. This plan does not claim the images are currently served by the hosted radar.

## Two different calibrations — do not mix them

1. **Layer/image identity and registration:** confirms that the selected floor image is the exact expected asset (path, dimensions and SHA-256). This only establishes which image is loaded.
2. **PC minimap-to-map affine calibration:** pairs landmarks selected in the live minimap crop with the same landmarks on the loaded map. This is used by experimental live-position estimation. A low mathematical RMS alone does not prove the clicks refer to the same in-game locations.

Neither operation verifies loot POIs, spawn/extraction points, floor transitions, or walkable roads.

## Required procedure per floor

1. Import the exact layer package and run `node web-radar/layer-asset-audit.mjs --strict`. Do not substitute resized, recompressed, redrawn, or visually similar images.
2. Select the correct map and floor. Confirm the loaded image dimensions match the manifest exactly.
3. Capture the game window at a stable display scale and crop the minimap tightly. Do not change crop, game resolution, UI scale, or display scaling after collecting anchors.
4. Select at least **4** clear, widely separated landmarks (the UI minimum remains 3 non-collinear pairs). Prefer fixed road bends, building corners, bridge ends, or other geometry that is unmistakable in both views. Avoid moving markers, fog edges, shadows, icons, and vague terrain boundaries.
5. For each landmark, click the same physical feature first in the minimap preview and then on the matching floor image. Spread anchors across the usable minimap area; do not cluster them in one corner or arrange them nearly in a straight line.
6. Check the reported inlier count and RMS. If the fit is unstable, the inliers are low, or a click may be mismatched, clear the calibration and repeat. Never keep adding uncertain pairs just to make the status appear valid.
7. Repeat from scratch for B1, 1F, and 2F. Calibration is isolated by image identity and floor; never copy pairs or transforms between floors.
8. Validate in several real matches against known fixed landmarks at different parts of the map. Record false jumps, missed updates, crop changes, and display-scale changes. Until these checks pass, keep automatic position telemetry experimental and do not use it to drive routes.

## Point promotion rules

- The 18 Zero Dam community spawn/extraction references (14 spawn, 4 extraction) remain community references. Their source coordinate basis is 4096×3072; it is not interchangeable with the three 1536-wide floor images.
- Do not attach those references to B1/1F/2F by visual guesswork. Re-locate each point against the exact matching source image and verify it in the current client first.
- Text-only administrative-building container leads remain unverified, unmapped research leads. They are not seven confirmed containers, not seven coordinates, and not route nodes.
- Only independently checked, current-client points with exact image identity may be promoted. A point's verification does not automatically verify a walkable path to it.
- Do not connect floors until the actual vertical transition is confirmed in the current client. Do not add underground passages or daily password rooms to this workstream.

## Per-floor acceptance record

For each floor, keep a record of: layer ID; manifest SHA-256; actual image dimensions; game build/season; PC resolution and display scale; minimap crop rectangle; anchor descriptions; anchor count; inlier count; RMS; test-match observations; reviewer; date; and final status.

A floor is **not calibrated** merely because its image loads, its dimensions match, or a transform can be fitted. Keep the manifest at `PENDING` until the complete real-client review is done.
