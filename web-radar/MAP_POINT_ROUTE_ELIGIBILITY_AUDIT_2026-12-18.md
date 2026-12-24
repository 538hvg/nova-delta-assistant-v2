# Six-map point and route eligibility audit — 2026-12-18

Branch: `feature/web-radar-pc-phone-sync`

## Findings from the current branch

### Map and image inventory
- Six map selectors exist in the application.
- The floor-layer manifest contains 24 records across only five maps: AZ3 nuclear plant (7), Longbow Valley (7), Baksh (3), Tide Prison (4), and Zero Dam (3).
- Space City has no floor-layer record in the current manifest.
- All 24 floor-layer records remain `calibration: PENDING` and `assetStatus: available-in-integration-package-not-committed`.
- The `web-radar/maps/layers/` directory is absent from the branch. The 24-image package is external to this branch and must not be described as deployed.
- The six overview basemaps are declared separately in `maps/manifest.json`; their binaries are not established by this audit.

### Point research and catalog
- Research leads: 200 total, all `verification: unverified` and `coordinateStatus: not-mapped` (recounted against `data/point-research-leads.json`).
- Research-lead distribution: AZ3 50; Zero Dam 30; Longbow Valley 10; Baksh 14; Space City 18; Tide Prison 78.
- Production/import catalog: 18 Zero Dam records, all `verification: community`. They remain community reference data, not verified route coordinates.
- No point coordinates were promoted, invented, or changed in this audit.

## Route safety changes

The browser route workflow now uses a fail-closed eligibility rule for automatic route inputs:
- A point must have `verification: verified`.
- It must carry a non-empty coordinate image identity matching the currently loaded image.
- Its layer and mode must match the active map view and route mode.
- Unverified/community/legacy-unbound points are excluded from route targets, graph-node synchronization, spawn selection, extraction selection, and live rerouting.
- The independent road graph still requires verified walk edges and verified cross-floor transitions. Point verification does not make an unverified road edge navigable.
- The `autoVisitEligible` checkbox remains a separate permission for automatic visit confirmation; it is not used as a substitute for coordinate verification.

A point may remain visible as research/reference data, but it cannot silently become an automatic route objective until its coordinates are verified against the exact active image.

## Release blockers still open
1. Commit and validate the actual floor-layer image binaries; do not treat the external package as deployed.
2. Add the missing Space City floor-layer record only after its image is present and reviewed.
3. Complete the six full-map basemap asset gate.
4. Calibrate each image revision and verify POIs in the current China-server season/mode.
5. Independently verify walkable road edges and cross-floor transitions.
6. Validate PC-to-phone pairing and minimap positioning in real gameplay.

This audit records repository state and defensive code changes only. It does not claim that any map is fully populated, calibrated, or release-ready.


## Resource-category and expiry review — 2026-12-18

- The resource taxonomy contains 29 categories across six maps (174 audit rows).
- Current status distribution: 82 candidate-found, 80 needs-current-verification, 7 no-reliable-lead, and 5 not-audited. No category is marked fully audited or verified absent.
- Zero Dam's map-exclusive red category remains `no_reliable_lead`; ordinary red candidates remain a separate category. Ordinary bird nests remain distinct from the excluded golden-bird-nest reward chain. Protocol boxes remain excluded.
- The 195 research leads remain unpositioned and unverified; none are promoted to route coordinates by this review.
- Activity expiration code is fail-closed: upcoming, expired, or malformed date windows do not render active event layers; each sub-event is evaluated against its own date window. Expiring an event hides only its activity panel content, not permanent map points.
- The currently registered winter activity dataset has a main window of 2026-12-18 through 2027-01-10 (Asia/Shanghai), with the two additional supply events ending 2027-01-03. Its end-date evidence is community-reported, not independently confirmed by the official preview. Activity map research has zero georeferenced tree or airdrop locations on all six maps; the Tide Prison is excluded by the event scope.
- This is a data-quality and code-path review, not an endorsement to add event locations or permanent resource coordinates.
