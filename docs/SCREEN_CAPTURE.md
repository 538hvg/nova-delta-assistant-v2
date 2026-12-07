# Screen capture and first-stage OCR

## Data flow

1. The user explicitly approves Android MediaProjection.
2. `ScreenCaptureService` runs as a media-projection foreground service.
3. Frames arrive through an `ImageReader`.
4. The app converts selected RGBA frames to a downscaled bitmap.
5. ML Kit Chinese text recognition runs locally, with a throttle of approximately 1.2 seconds and one OCR task at a time.
6. Recognized text is stored in process memory and shown in the floating panel.

## Current scope

The current OCR stage can surface visible text and match a map name if the name appears in the game UI. The app filters its own overlay label before map-name matching to reduce false positives.

This is **not** yet a game-specific visual classifier. It does not recognize the minimap, player arrow, random spawn point, high-value loot icons, keycard icons, or route geometry. OCR text matching alone must never be treated as proof of a spawn location.

## Privacy and lifecycle

- Frames are processed on-device.
- No frame upload or remote inference is implemented.
- The user can stop capture from the app or Android's system capture controls.
- MediaProjection is released with the service.
