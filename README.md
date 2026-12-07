# NOVA Delta Assistant V2

Android companion app for Delta Force Operations navigation.

## Implemented

- Select from the six currently registered Operations map families: 零号大坝、长弓溪谷、航天基地、巴克什、潮汐监狱、AZ3 / 超临界.
- Draggable floating panel with collapse, expand, close, and selected-map display.
- Local JSON map catalog with map variants, typed points, and verification metadata.
- Dijkstra route planner that refuses unverified points and unverified connections.
- Explicit Android MediaProjection consent flow and foreground screen-capture service.
- GitHub Actions build, unit tests, and debug APK artifact.

## Important current limitations

The map directory is populated, but map images, exact spawn coordinates, high-value loot, keycard locations, extraction locations, and route connections are not yet fully verified and imported. The app intentionally does not fabricate coordinates.

The screen-capture service currently obtains user-authorized frames and tracks frame dimensions/count. It is the capture foundation; visual map identification, spawn-point classification, and live route guidance are not yet implemented.

## Safety and accuracy

NOVA is an external companion. It does not inject into the game, read process memory, alter game files, automate combat, or provide hidden-information overlays. Screen capture requires the Android system's explicit consent. Map locations and route connections must be verified before being used for navigation.

## Build

Requires JDK 17, Android SDK Platform 35, and Gradle 8.9.

Run: gradle :app:testDebugUnitTest :app:assembleDebug --no-daemon

A successful GitHub Actions run publishes the debug APK as the NOVA-Delta-Assistant-debug artifact.