# Map data format

The catalog uses normalized coordinates relative to a canonical, verified map image:

- Origin: top-left.
- X and Y: 0.0 through 1.0.
- Each point has a type and verification status.
- Connections have positive costs and their own verification status.
- The route planner accepts only `VERIFIED` points and `VERIFIED` connections.

## Text references versus navigable points

Each map may also contain:

- `regions`: named map areas used for text lookup.
- `extraction_references`: text-only extraction names, nearby regions, and conditions.

These fields are **not coordinates** and cannot be used to calculate routes. Exact point coordinates must be imported from a trusted map source and verified against the current game version before being added to `points`. Do not convert phrases such as “near the visitor center” into guessed normalized coordinates.

## Point example

```json
{
  "id": "verified_spawn_a",
  "name": "Spawn A",
  "type": "SPAWN",
  "x": 0.25,
  "y": 0.40,
  "verification": "VERIFIED",
  "note": "Checked against the canonical map image and current game version"
}
```

The example values above are illustrative only and must not be copied into a real map dataset.
