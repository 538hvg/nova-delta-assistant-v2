# Floor-layer asset release gate

The floor-layer registry is deliberately allowed to exist before every image binary is deployed. The normal audit reports the exact number of bundled and pending images, while keeping unrelated development checks runnable:

```bash
node web-radar/layer-asset-audit.mjs
```

Before publishing a radar build that exposes every registered floor, run the strict release gate:

```bash
node web-radar/layer-asset-audit.mjs --strict
```

Strict mode exits non-zero if even one registered floor image is missing. Both modes accept PNG or WebP image bytes (the filename extension must match the manifest path), verify the actual image signature and decoded dimensions, and compare SHA-256 against the manifest. The current user archive contains 24 PNG-encoded floor images whose original filenames end in `.jpg`; the importer stores them as `.png` so the extension matches the bytes. The web server serves PNG with the correct `image/png` MIME type, and `/api/layer-assets` reports an image as available only when its SHA-256 matches the manifest. A passing asset audit does not calibrate a floor and does not validate POI coordinates; all layer calibration remains pending until checked against in-game references.

CI tests both modes and checks that the strict result matches the pending-image count.
