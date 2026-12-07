# Screen capture and recognition pipeline

## Current stage: capture foundation

1. The user taps 开启屏幕识别.
2. Android displays its own MediaProjection consent dialog.
3. Only after explicit approval does NOVA start a foreground service.
4. The service creates one virtual display and receives screen frames through ImageReader.
5. The current implementation records frame dimensions and capture count, then closes each frame promptly.

## Not yet implemented

- Cropping and detecting the in-game minimap.
- Map/floor classification.
- Spawn-point recognition.
- Matching the recognized spawn to verified map coordinates.
- Live route recalculation and guidance.

These are separate milestones. Capture permission alone does not mean the app can already recognize the game map. Recognition requires current-version reference map images and a verified training/template set.

## Android behavior

- Capture can be stopped by the user from NOVA.
- Android's MediaProjection consent is required for each new capture session.
- A persistent foreground notification indicates screen capture is active.
- No screen frames are uploaded to a server by this implementation.