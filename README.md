# NOVA Delta Assistant V2

Android companion app for Delta Force Operations navigation.

## Implemented in the current development build

- Six map families: 零号大坝、长弓溪谷、航天基地、巴克什、潮汐监狱、AZ3 / 超临界.
- Draggable floating panel with collapse, expand, close, and live capture/OCR status.
- User-authorized Android MediaProjection capture.
- On-device Chinese ML Kit OCR, throttled to approximately one frame analysis per 1.2 seconds.
- OCR text evidence can identify a map name when the name appears in visible game UI.
- Conservative OCR scene labels: deployment, in-match, extraction, or unconfirmed.
- Region-name text candidates are shown only when the OCR actually contains those names; multiple matches remain candidates and are not treated as a confirmed player position.
- Region and extraction-condition text references for all six maps.
- Embedded community interactive map viewer, plus shortcuts to the official map tool.
- Dijkstra route planner that refuses unverified points and unverified connections.
- GitHub Actions build, unit tests, and debug APK artifact.

## Current limitations — this is not yet the finished automatic navigation product

- OCR is a first-stage screen-text recognizer, not a trained game HUD/minimap classifier.
- Random spawn-point recognition, minimap localization, high-value loot/red-item recognition, keycard recognition, and live turn-by-turn guidance are not complete.
- The local map catalog has region and extraction-condition references, but **no verified map coordinates, map images, spawn points, loot points, keycard points, or route edges have been imported yet**.
- Region OCR results are candidates only. They do not prove the player's exact position.
- Extraction references are text-only; actual exit availability and conditions must be checked in the current match.
- The embedded community map viewer is an online reference, not a locally cached coordinate database.

## Data provenance

Region and extraction text references were transcribed from:
https://cn.nbtesportsclub.online/games/Delta/maps

Community interactive map reference:
https://dfloadout.gg/zh/ban-do

Official map tool:
https://df.qq.com/cp/a20240729directory/

The app does not redistribute third-party map images or claim that text-only references are exact coordinates.

## Safety and accuracy

NOVA is an external companion. It does not inject into the game, read process memory, alter game files, automate combat, or provide hidden-information overlays. Screen capture requires Android system consent. Screen frames are processed locally; no frame-upload function is implemented. Only verified points and connections may be used by the route planner.

## Build

Requires JDK 17, Android SDK Platform 35, and Gradle 8.9.

Run: `gradle :app:testDebugUnitTest :app:assembleDebug --no-daemon`

A successful GitHub Actions run publishes the debug APK as the `NOVA-Delta-Assistant-debug` artifact.
