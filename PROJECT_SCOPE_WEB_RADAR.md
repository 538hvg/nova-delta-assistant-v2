# NOVA active project scope

Last updated: 2026-12-15

## Active product

NOVA is being developed as a **PC-to-phone Web Radar** for Delta Force Operations.

- **Windows PC:** runs Delta Force and the NOVA desktop-side companion/data-capture process.
- **Phone:** opens the NOVA radar in a normal mobile browser; it is a display and control surface, not an Android app.
- **Transport:** trusted local-network pairing and state synchronization.
- **Core product:** six-map browser radar, calibrated map layers, sourced POIs, verified walkable routes, player position/orientation display, and route planning.

## Explicitly deferred

Android APK packaging, Android floating-window UI, and the earlier Android overlay/capture app are **out of the active scope**. Do not spend implementation or release effort on APK builds, installation, or Android overlay testing unless the user explicitly reopens that work later.

Historical Android source and pull requests may remain in repository history for reference. Their existence does not make them active deliverables.

## Current release gates

1. Six authorized full-map basemaps are present and pass the strict map-asset audit.
2. Floor/building layers are committed, visually checked, and calibrated to the exact map revision.
3. POIs carry source, season/mode, map revision, confidence, and verification status.
4. Route edges are independently verified for walkability, direction, floor transition, and access conditions.
5. PC-to-phone LAN pairing, reconnect, persistence, and live gameplay capture are tested on the target Windows PC and phone browser.
6. Minimap localization and heading are validated against real match captures; experimental or synthetic-only results must not be presented as accurate live positioning.

## Data and safety rules

- Target the current China-server season and mode. Historical or cross-region data remains clearly labeled and cannot silently enter active route planning.
- Do not copy or redistribute third-party map images, tiles, POIs, or navigation meshes without confirmed permission.
- Do not infer walkable roads from straight-line proximity or from POI ordering.
- Keep the companion external to the game: no process-memory reading, game-file modification, code injection, or input automation.
- The user has excluded protocol crates, golden bird nests, inventory OCR, loot-price lookup, and bag-value calculations from the active scope.
