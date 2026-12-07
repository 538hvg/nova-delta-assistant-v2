# NOVA Delta Assistant V2

NOVA is an Android companion for **Delta Force / Warfare & Operations**. It provides lawful, on-screen navigation assistance using user-visible game information. It does not modify the game, inject code, read game memory, automate combat, or provide wallhacks.

## Current status
This repository starts as a clean Android application scaffold. The first milestone is a buildable Android app with a permission-gated floating panel and a data-driven map/navigation foundation.

## Build
Open this repository in Android Studio (Jellyfish or newer), use JDK 17, and let Gradle sync. Build the `app` configuration.

## Architecture
- `app/src/main/java/com/nova/deltaassistant/`: Android app and overlay service.
- `app/src/main/assets/maps/`: versioned map metadata and point datasets.
- `docs/`: data format, map coverage and development notes.

Map points must be verified against legitimate in-game observations or reliable public references. Unknown coordinates are not fabricated.
