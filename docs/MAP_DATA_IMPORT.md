# Importing verified map point data

NOVA V2 can import a JSON file from Android's document picker. Imported data is stored inside the app's private files directory and merged over the built-in catalog by map ID. It does not upload the file.

## Workflow

1. Copy `map-data-import-template.json` and edit it with a JSON editor.
2. Use one or more known map IDs: `zero_dam`, `layali_grove`, `space_city`, `brakkesh`, `tide_prison`, `az3`.
3. Add points only after checking them against the matching map image and mode/version.
4. Set `x` and `y` to normalized coordinates from 0.0 to 1.0, measured from the top-left of the exact map image used for calibration.
5. Add connections only when the route between two point IDs has been checked.
6. In the app, choose **导入地图点位 JSON** and select the file.

## Point schema

- `id`: unique within this map.
- `name`: visible label.
- `type`: `SPAWN`, `HIGH_VALUE_LOOT`, `KEYCARD`, `EXTRACTION`, `LANDMARK`, or `DANGER`.
- `x`, `y`: normalized map coordinates in [0, 1].
- `verification`: `UNKNOWN`, `PROVISIONAL`, or `VERIFIED`.
- `note`: evidence, game mode, map variant, source, and last checked date.

Map imports are rejected if map IDs are unknown or duplicated, point IDs are blank or duplicated, enum values are missing or invalid, coordinates fall outside [0, 1], connection costs are not finite and positive, or a connection references a missing point. Invalid imports leave the previous imported catalog intact. Connection costs must be positive. Both endpoint IDs must exist in the same map. Route planning uses only `VERIFIED` points and `VERIFIED` connections.

## Accuracy rules

- The numeric coordinates in the template are placeholders only. They are not game locations.
- Do not mark a point VERIFIED unless its position is confirmed against the same canonical map image and current game variant.
- Do not mix map variants or floor levels in one coordinate plane.
- Extraction references are not proof that an extraction is available in a live match.
- Importing a partial map replaces that map's point and connection lists but preserves built-in region and extraction text references.
