# SIX-MAP POINT-COORDINATE SOURCE DISCOVERY — 2026-12-15

## New finding: DFCarry exposes point-level coordinates interactively
DFCarry's public map tool states that clicking an icon displays pickup conditions and X/Y coordinates, and describes its map data as updated every season. The map index includes Zero Dam, Layali Grove, Space City, Brakkesh and Tide Prison. Search result/page metadata indicates AZ3 is also in its map tool index, but this needs direct per-map verification before treating coverage as complete.

The page's server-readable HTML is only a shell; it does not expose the marker list or raw X/Y values. Therefore:
- point-level coordinate inspection is possible interactively in a browser;
- a bulk export or public machine-readable endpoint has not been established;
- do not scrape, reverse engineer, or assume a hidden API based only on this shell;
- a manual, point-by-point capture may be considered only where site terms and normal user-facing access permit it, preserving source, date, map, mode, point label, X/Y, pickup conditions and confidence.

DFCarry explicitly states it is not affiliated with Team Jade / Tencent / Garena. Its coordinates are third-party community data, not official coordinates.

## Official map tool scope
The official Level Infinite map tool's accessible shell lists only:
- Zero Dam
- Layali Grove
- Space City
- Brakkesh

It offers Ordinary, Confidential and Top Secret selectors. The accessible HTML does not expose individual coordinates. Tide Prison and AZ3 are not present in the official tool's visible map selector.

## Six-map source coverage status
| Map | Official tool visible | DFCarry index evidence | Current coordinate status |
|---|---|---|---|
| Zero Dam | Yes | Yes | Interactive X/Y claim; no values exported |
| Layali Grove | Yes | Yes | Interactive X/Y claim; no values exported |
| Space City | Yes | Yes | Interactive X/Y claim; no values exported |
| Brakkesh | Yes | Yes | Interactive X/Y claim; no values exported |
| Tide Prison | No | Yes | Third-party only; per-map coordinate verification pending |
| AZ3 | No | Search/index evidence only | Per-map availability and coordinate verification pending |

## NOVA ingestion rules
1. Treat DFCarry as a candidate coordinate source, not an authoritative source.
2. Store coordinates only after a human can see the selected marker's X/Y in the ordinary map UI.
3. Record map, mode, layer/category, marker label, pickup condition, source URL, retrieval date, and reviewer.
4. Keep map-image pixel coordinates separate from in-game/world X/Y.
5. Never infer coordinates from the icon's visual location or from a region anchor.
6. Keep old/Genesis data isolated from current S12 Aurora data.
7. Confirm coordinate axis orientation, scale, and map calibration before using coordinates to position a live player marker.
8. No coordinate rows are added to production data in this research pass.

## Sources
- https://dfcarry.com/map?m=ops%2Fsc%2F0
- https://dfcarry.com/map-tool/map.html?embed=1&lang=en
- https://www.playdeltaforce.com/act/mapswiki/
- https://deltaforce.th.gl/maps
