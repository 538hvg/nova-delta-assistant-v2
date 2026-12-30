# ZERO DAM PUBLIC COORDINATE SOURCE AND OFFICIAL MAP VALIDATION — 2026-12-15

## Findings
A public Delta Game Hub Zero Dam planning page exposes a region/exit selector and one selected region record (Administrative Area). Its own metadata states:
- data baseline date: 2026-08-22;
- coordinates for 8 regions, 14 spawns and 8 exits were compared with the official public source on 2026-10-12;
- comparison means coordinate agreement, not in-game field verification;
- selected region is a region/container-group anchor, not an entrance;
- floor map is not provided and this selected point has no floor information;
- connecting lines indicate point relationships only, not traversable navigation.

The page lists quick selectors for Barracks, Cement Plant, Administrative Area, Administration East/West Wings, Major Substation, Visitor Center and Pipeline Area, and eight exit selectors. The accessible text does not expose raw numeric X/Y coordinates or individual container marker records.

Clicking the page's official-source link leads to the publisher's official map tool. Its accessible HTML text confirms map/mode controls for Zero Dam, Layali Grove, Space City and Brakkesh, with Ordinary/Confidential/Top Secret mode selectors. The text extraction does not expose coordinate records or a machine-readable marker export. This is a positive confirmation of the official map source and its scope, not evidence that the coordinates can be exported from the rendered page.

## Consequences for NOVA
- Delta Game Hub region and extraction records may be retained as candidate region/route anchors with their original date and provenance.
- Do not call them current S12-verified coordinates.
- Do not turn a region anchor into a container location, entrance, floor marker, or route waypoint.
- Do not use straight connecting lines as walkable routes.
- No raw X/Y values or point-level container coordinates were visible in the accessible page text; leave those fields null.
- Continue to distinguish ordinary, confidential and top-secret modes. The official tool's existence of mode selectors does not mean all marker positions are mode-invariant.
- Current in-game verification remains required before operational route guidance.

## Source URLs
- https://deltagamehub.com/zh-hant/maps/zero-dam-starter-route
- https://www.playdeltaforce.com/act/mapswiki/
- https://ggguides.uk/hot-games/delta-force/maps/zero-dam/
