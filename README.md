# NOVA Delta Assistant V2

Android companion app for Delta Force Operations navigation.

## Current implementation
- Permission-gated Android overlay service with draggable panel.
- Data-driven map catalog stored in app assets.
- Normalized map-point model with verification status.
- Local JSON catalog loader.
- Dijkstra route planner that only follows explicitly authored map connections.
- GitHub Actions debug APK build.

## Safety and accuracy
NOVA is an external companion. It does not inject into the game, read process memory, alter game files, automate combat, or provide hidden-information overlays. Map locations and route connections must be verified before being marked verified. Empty map data is intentional; the app must not fabricate coordinates.

## Build
Requires JDK 17, Android SDK Platform 35, and Gradle 8.9. Open the repository in Android Studio or run `gradle :app:assembleDebug`.
