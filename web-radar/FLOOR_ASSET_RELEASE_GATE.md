# Floor-layer asset release gate

The floor-layer registry is deliberately allowed to exist before every image binary is deployed. The normal audit reports the exact number of bundled and pending images, while keeping unrelated development checks runnable:

```bash
node web-radar/layer-asset-audit.mjs
```

Before publishing a radar build that exposes every registered floor, run the strict release gate:

```bash
node web-radar/layer-asset-audit.mjs --strict
```

Strict mode exits non-zero if even one registered WebP is missing. Both modes verify each present file's WebP signature, decoded dimensions, and SHA-256 against the manifest. A passing asset audit does not calibrate a floor and does not validate POI coordinates; all layer calibration remains pending until checked against in-game references.

CI tests both modes and checks that the strict result matches the pending-image count.
