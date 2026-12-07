# NOVA Delta Assistant V2

Android companion app for Delta Force Operations navigation.

## Implemented in the current development build

- Six map families: 零号大坝、长弓溪谷、航天基地、巴克什、潮汐监狱、AZ3 / 超临界.
- Draggable floating panel with collapse, expand, close, and live capture/OCR status.
- User-authorized Android MediaProjection capture.
- On-device Chinese ML Kit OCR, throttled to approximately one frame analysis per 1.2 seconds.
- OCR text evidence can identify a map name when that name appears in the visible game UI. The app filters its own overlay label to reduce self-identification.
- Region and extraction-condition text references for all six maps, with a source URL stored in the catalog.
- Local JSON map catalog, typed point models, and verification metadata.
- Dijkstra route planner that refuses unverified points and unverified connections.
- GitHub Actions build, unit tests, and debug APK artifact.

## Current limitations — do not treat this as a finished navigation product yet

- OCR is a first-stage screen-text recognizer, not a trained game HUD/map classifier.
- Random spawn-point recognition, minimap localization, high-value loot/red-item recognition, keycard recognition, and live turn-by-turn guidance are not complete.
- The current map catalog has region and extraction-condition references, but **no verified map coordinates, map images, spawn points, loot points, or route edges have been imported yet**.
- Extraction references are text-only; the actual exit availability and conditions must be checked in the current match.
- The reference page's region/extraction descriptions are not a substitute for exact map coordinates. The app intentionally refuses to invent coordinates.

## Data provenance

The catalog's region and extraction text references were transcribed from:
https://cn.nbtesportsclub.online/games/Delta/maps

That page states that its map base images, floor plans, icons, and points come from the official Delta Force map tool. The current app does not redistribute those map images or claim that text-only references are exact coordinate data.

Official map tool entry:
https://df.qq.com/cp/a20240729directory/

## Safety and accuracy

NOVA is an external companion. It does not inject into the game, read process memory, alter game files, automate combat, or provide hidden-information overlays. Screen capture requires Android system consent. Screen frames are processed locally; no frame-upload function is implemented. Only verified points and connections may be used by the route planner.

## Build

Requires JDK 17, Android SDK Platform 35, and Gradle 8.9.

Run: `gradle :app:testDebugUnitTest :app:assembleDebug --no-daemon`

A successful GitHub Actions run publishes the debug APK as the `NOVA-Delta-Assistant-debug` artifact.
