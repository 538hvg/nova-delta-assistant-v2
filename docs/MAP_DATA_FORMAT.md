# Map data format

Each map entry should include a stable `id`, localized `name`, source/version metadata, and a list of points.

Each point:
- `id`: stable identifier
- `type`: spawn, loot, keycard, extraction, landmark, danger
- `x`, `y`: normalized map coordinates in [0, 1]
- `confidence`: verified, provisional, or unknown
- `source`: observation/reference note

Do not publish invented coordinates. Confirm map image orientation and scale before accepting any point.
