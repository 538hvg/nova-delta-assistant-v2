# Map asset fingerprint policy

Status: implemented in the map catalog model, validator, and import path; packaged map assets are not yet bound.

## Required binding

Every map that contains coordinate points must include:

```json
{
  "canonical_map_asset": {
    "file": "maps/<canonical-image-file>",
    "sha256": "<64 hexadecimal SHA-256 characters>"
  }
}
```

The file must exist inside the application's packaged assets. The application computes SHA-256 from the actual bytes; a declared hash is not trusted by itself.

## Enforcement

- A map with no coordinate points may remain unbound while its region and extraction text references are being researched.
- A map with coordinate points must declare a safe `maps/` asset path and a valid 64-character SHA-256.
- Import rejects coordinate catalogs if the packaged image is missing or its actual hash differs.
- Loading a previously imported catalog repeats the fingerprint check. If it fails, the imported catalog is ignored and the built-in catalog remains active.
- Coordinates remain separate from evidence grade: matching an image proves only which image the coordinates reference, not that the in-game point itself has been verified.
- Only independently verified points and connections are eligible for route planning.

## Current six-map state

The built-in `catalog.json` currently has six map entries, but each map has empty `points` and `connections` arrays and no canonical image binding. They are intentionally shown as unbound. Do not fill in guessed hashes or attach a similar-looking image to make the status appear complete.

The next data step is to identify the exact canonical image file for each map, then compute its SHA-256 from the actual image bytes and record the image dimensions/crop variant before any coordinates are calibrated.
