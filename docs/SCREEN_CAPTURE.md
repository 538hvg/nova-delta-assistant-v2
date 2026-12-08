# Screen capture and first-stage OCR

## Data flow

1. The user explicitly approves Android MediaProjection.
2. `ScreenCaptureService` runs as a media-projection foreground service.
3. Frames arrive through an `ImageReader`.
4. The app converts selected RGBA frames to a downscaled bitmap.
5. ML Kit Chinese text recognition runs locally, with a throttle of approximately 3 seconds and one OCR task at a time.
6. Recognized text is used for map-name matching, conservative scene labels, and map-region text candidates.
7. Results are shown in the floating panel.

## Current scope

The OCR stage can surface visible text and match a map name if the name appears in the game UI. It can also classify a few obvious UI scenes from visible words and list map-region names found in OCR text.

These results are evidence from text only. A region-name match is not a confirmed player location, especially when several map labels are visible at once. The minimap and bright-shape probes are conservative heuristics only. A repeated bright component is not proof of the player arrow; its apparent angle is not calibrated and is deliberately not shown as a navigation heading. The app does not yet recognize random spawn markers, high-value loot icons, keycard icons, or route geometry.

## Privacy and lifecycle

- Frames are processed on-device.
- No frame upload or remote inference is implemented.
- The user can stop capture from the app or Android's system capture controls.
- MediaProjection is released with the service.
