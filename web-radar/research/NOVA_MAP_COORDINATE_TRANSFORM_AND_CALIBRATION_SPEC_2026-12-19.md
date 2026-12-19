# NOVA Map Coordinate Transform and Calibration Specification

Date: 2026-12-19  
Scope: PC browser map canvas + phone browser sync; first target Zero Dam.  
Status: implementation specification; no claim that Zero Dam coordinates have already been calibrated.

## 1. Why this is required

The Zero Dam public map sources do not all use the same map image, marker taxonomy, floor model, or season snapshot. DeltaForceDB exposes a 316-marker / 35-layer map; the Level Infinite map-tool mirror reports 280 Easy and 278 Normal container markers and explicitly says its positions come from the Genesis season. These are distinct datasets and must not be merged as if they were one current CN S12 coordinate set.

References:
- https://deltaforcedb.com/maps/zerodam/
- https://senseos.gg/wiki/delta-force/interactive-map/
- https://deltaforce.th.gl/maps/Zero%20Dam%20%C2%B7%201F
- https://deltaforce.th.gl/maps/Zero%20Dam%20%C2%B7%202F

## 2. Canonical coordinate space

Use normalized map coordinates as the canonical stored representation:
- `x_norm`: horizontal coordinate in [0, 1], left to right.
- `y_norm`: vertical coordinate in [0, 1], top to bottom.
- Origin: top-left of the calibrated base-map image.
- Coordinates describe the map plane, not screen pixels and not CSS pixels.

Never store the current viewport pixel position as a POI coordinate.

Each map image asset must declare:
- `asset_id`, `map_id`, `season_scope`, `mode_scope`, `floor_id`
- `source_url`, `source_credit`, `image_width_px`, `image_height_px`
- `crop_left_px`, `crop_top_px`, `crop_width_px`, `crop_height_px`
- `calibration_status`, `calibration_version`, `checksum`

If a floor has a separate image, it is a separate asset/floor plane. Do not project a 2F point onto a 1F image.

## 3. Screen projection

For an image rendered at scale `s` with top-left viewport offset `t_x, t_y`, and map image size `W, H`:
- `screen_x = t_x + x_norm * W * s`
- `screen_y = t_y + y_norm * H * s`

Inverse pointer conversion:
- `x_norm = (pointer_x - t_x) / (W * s)`
- `y_norm = (pointer_y - t_y) / (H * s)`

Clamp only after rejecting points outside the image bounds. Do not silently clamp an out-of-map click onto the nearest map edge.

For CSS/device-pixel-ratio handling, all pointer and viewport values must be in the same CSS-pixel coordinate space. Do not multiply the pointer by devicePixelRatio unless the canvas backing store is being addressed explicitly.

## 4. Pan and zoom behavior

- Use one authoritative transform state: scale + translation.
- Zoom around the pointer anchor: the map coordinate under the pointer must remain under that pointer after zoom.
- Pan changes translation only; it never mutates stored POI coordinates.
- Resize must preserve the visible map center and scale policy.
- Keep marker hit-testing in map coordinates, not fixed screen pixels.
- Keep marker icon size in screen/CSS pixels so icons remain legible while map zooms.
- Provide a reset-to-fit action and a recenter-selected-POI action.
- Use minimum and maximum zoom limits; do not let translation leave the map permanently unreachable.

## 5. Calibration procedure

A map is not calibrated just because it looks visually similar.

1. Select the exact base-map asset, floor and mode/season scope.
2. Identify at least four stable landmarks distributed across the image (not four points in one corner).
3. Record each landmark in source-image pixel coordinates and reference-map normalized coordinates.
4. Fit an affine transform if the source has translation, scale, rotation or skew. If the source is only uniformly resized/cropped, use a simpler scale + offset transform.
5. Calculate residual error for every control point and record max/RMS error.
6. Validate with at least two independent landmarks not used to fit the transform.
7. Test at fit-to-screen, medium zoom, high zoom, after pan, and after viewport resize.
8. Store calibration version and reviewer/date. If the base image changes, invalidate the old calibration.
9. Only after independent validation may POIs move from Supported / unverified to coordinate-calibrated status.

Suggested initial acceptance threshold for a static image overlay: max residual <= 0.5% of the shorter map-image dimension, with no obvious landmark drift at 100% zoom. This is a project engineering threshold, not a game-publisher guarantee.

## 6. POI schema

Required fields:
- `poi_id`, `map_id`, `season`, `mode`, `floor_id`
- `area_id`, `subarea_id`, `poi_type`, `source_label`, `canonical_label`
- `x_norm`, `y_norm`, `coordinate_asset_id`, `coordinate_status`
- `evidence_source`, `evidence_date`, `confidence`, `reviewed_at`
- `access_type`, `active`, `duplicate_group`

Allowed coordinate statuses:
- `no_coordinate`: text-only lead.
- `approximate`: visual estimate; not used for precise navigation.
- `calibrated_external`: aligned to a specific third-party map asset.
- `verified_cn_s12`: current CN S12 client-confirmed and aligned to the production asset.

A `verified_cn_s12` record must include reviewer, verification date, evidence reference and calibration version.

## 7. Data isolation and promotion rules

- Never combine DeltaForceDB 316 markers with Level Infinite mirror counts or GGGuides' historical 280 supply-point count.
- The SenseOS mirror states that the publisher tool data is Genesis-season and covers Easy/Normal; it is not automatically S12-current.
- Keep Normal and Confidential mode data separate; do not assume English Easy/Normal labels map one-to-one to CN mode labels without an explicit mapping record.
- Keep floors separate; current third-party 1F/2F maps are different assets.
- Do not promote a prose-only lead to a coordinate.
- Locked rooms: door and access metadata only; no room-interior contents.
- Exclude underground route research, expired event layers, protocol crates and reward chains.
- Random red-item candidate leads must not become guaranteed red markers.

## 8. Automated validation checklist

Reject a production POI when:
- x/y is missing, non-numeric, NaN, infinite, or outside [0,1].
- coordinate asset is missing or points to a different map/floor.
- mode or season is missing.
- confidence says verified but verification metadata is missing.
- source provenance is missing.
- a text-only lead has been assigned a precise coordinate without a calibration record.
- a locked-room interior resource has been added.
- an expired event or excluded reward-chain type is active.

## 9. Current status

This document defines how NOVA should store and project coordinates. It does not assert that any Zero Dam production POI has been calibrated. The 24 existing layer images and any base-map images must be treated as distinct assets; an image count alone does not prove complete map coverage or coordinate alignment.

Next engineering tasks:
1. Inspect the existing map renderer and replace any screen-pixel POI storage with normalized coordinates.
2. Add per-floor base-map asset metadata and transform tests.
3. Add calibration fixture points and automated residual checks.
4. Only then migrate verified POIs and test PC-to-phone rendering parity.
