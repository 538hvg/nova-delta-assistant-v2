# NOVA Web Radar (LAN MVP)

A responsive browser-based map workspace for desktop and phone. **The game runs on the PC; the phone is the radar display.** The PC runs the Node.js server and will host the game-screen capture/recognition source. The phone on the same trusted Wi-Fi opens the PC's LAN URL and receives the live player marker and shared map state.

## Requirements

- Node.js 18 or newer on the desktop.
- Desktop and phone on the same trusted local network.
- No npm packages or external services are required.

## Start on Windows

1. Install Node.js 18+ if it is not already installed.
2. Double-click `启动雷达.bat` in this folder. Alternatively, open PowerShell here and run `node server.mjs`.
3. On the desktop, open `http://localhost:8787`.
4. The terminal prints one or more LAN addresses and an 8-digit pairing PIN. On the phone, open one of those LAN addresses in its browser. The desktop page displays the PIN locally. On the phone, enter that PIN in the pairing field.
5. Keep the terminal window open while using phone/desktop sync.

If Windows Firewall asks, allow Node.js only on **Private networks**. Do not expose port 8787 to the public internet or configure router port forwarding.

## Map reference source

- Official Delta Force map tool: https://df.qq.com/cp/a20240729directory/ . Use it to verify current map layers, floor variants, spawn points, loot locations, and extraction coordinates before entering them into this workspace.
- The radar deliberately does not scrape or silently copy third-party map assets. The current workflow is to import a map image you are authorized to use, then calibrate points against the selected image. Do not treat text-only region references as precise coordinates.

## Current MVP capabilities

- Responsive desktop and mobile radar interface.
- Six map tabs: Zero Dam, Layali Grove, Baksh, Space City, Tide Prison, and AZ3 Nuclear Plant.
- Import a local top-down map image (up to 6 MiB per map; the shared workspace accepts up to 50 MiB total).
- Add, move, and remove manually calibrated spawn, specialty-loot, keycard, extraction, landmark, and player-position markers.
- Zoom and pan the map.
- Build a multi-target order using nearest-neighbour initialization plus 2-opt straight-line distance improvement; show the estimated normalized straight-line distance when an origin is set.
- Export/import map data as JSON, with client-side workspace shape and coordinate validation before applying an import.
- Real-time LAN synchronization of map selection, map image, markers, player position, and route state.\n- Automatic full-state snapshot on every SSE connection/reconnection, plus keepalive heartbeats.\n- Server-side validation rejects unknown map names, unsupported marker types, malformed point data, and coordinates outside the normalized 0–1 map range.
- Serialized, atomic state-file replacement so interrupted writes do not leave a partially written workspace.
- Server persists the latest shared workspace in `data/radar-state.json`.

## PC game capture preview (first stage)

- Open the radar on the gaming PC using **http://localhost:8787** (not the LAN address). This exposes the PC-only capture panel; the phone continues to open the PC's LAN address and acts only as the radar display.
- Click **选择游戏窗口** and choose the Delta Force game window or the display containing it in the browser's native screen-sharing picker. The browser requires a real user gesture and explicit system permission; capture cannot start silently.
- The selected video is previewed locally in the PC browser. The capture preview adopts the source video's aspect ratio so the crop rectangle maps to the correct video pixels rather than letterboxed display space. Drag over the preview to mark the minimap rectangle; a second local canvas shows the cropped minimap at a throttled preview cadence (about 5 fps). Captured frames remain in the PC browser and are not uploaded, persisted, or transmitted to the phone.
- Use borderless-window mode if exclusive fullscreen capture is unavailable in the browser/driver combination. The actual result must be checked on the target PC.

This stage provides capture permission, local preview, aspect-ratio-correct crop selection, and a throttled local crop preview. A first local-only vision probe now scans a compact center region of the cropped minimap for a bright, near-white elongated marker and reports a candidate screen-space heading and confidence in the PC preview. The probe does not upload or persist frames. It is an experimental detector, not yet validated against real Delta Force captures; it can miss differently colored/animated markers or report false candidates. It does **not** identify the map, estimate the scrolling background transform, or convert the minimap's player-centered view into full-map coordinates. A reusable affine calibration solver has also been added: it fits a 2D transform from at least three non-collinear minimap-to-full-map landmark pairs, reports RMS residual, and rejects degenerate anchor geometry. A robust patch-matching motion probe now estimates frame-to-frame background translation, and a tested transform-rebasing helper adjusts the calibrated pixel-to-world transform for that translation while rejecting low-confidence or implausibly large motion. The PC preview displays the measured local pixel shift and confidence. These are still algorithm primitives/diagnostics only: there is not yet a UI to collect landmark pairs, automatic matching against a full-map reference image, rotation/scale-aware registration, or an automatic telemetry producer. It therefore does not emit automatic player-position telemetry. The phone's full-map live position remains unavailable until map registration/calibration is implemented and validated.

## Important accuracy and safety limits

- The project does **not** ship guessed or unverified in-game map coordinates. Import the correct map variant/layer and manually calibrate points against that image.
- The route order is a straight-line ordering aid. It does not know walls, floors, locked doors, traversal restrictions, or actual in-game walkable paths.
- The PC-to-phone telemetry transport is implemented and covered by a smoke test, but the PC game-screen capture, minimap recognition, and conversion from minimap pixels to calibrated full-map coordinates are **not implemented yet**. Until that PC recognition pipeline is complete, the live player marker must be set manually. The Android screen-capture app is not the intended game capture device for this architecture.
- LAN pairing is intended for a trusted private network only. The PIN is shown only to loopback (desktop-local) requests; LAN clients cannot retrieve it from `/api/info`. The PIN is a room access code, not an internet-grade authentication system. Do not share it publicly.
- The server uses plain HTTP on the local network. Avoid untrusted Wi-Fi. The pairing PIN is sent in the local request URL; use only a trusted LAN and do not expose server logs or URLs publicly.

## Data and privacy

The server stores the current shared workspace locally in `data/radar-state.json`; imported map images are embedded in that file. Stop the server to stop LAN access. Back up this file if you need to preserve the workspace.
