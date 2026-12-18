# NOVA Web Radar sync conflict status — 2026-12-19

Branch: `feature/web-radar-pc-phone-sync`

## Verified implementation

- Workspace writes include `baseRevision`.
- The server checks the expected revision inside the serialized persistence queue.
- A stale or concurrent write receives HTTP 409 with the latest server snapshot; it does not persist or advance the revision.
- A successful persisted write advances the revision once and broadcasts the new snapshot.
- The browser captures the acknowledged revision before sending a write.
- The browser retains dirty local maps and durable local drafts after failed saves.
- SSE snapshots older than the acknowledged revision are ignored.
- The smoke test covers missing/invalid revision rejection, concurrent writers (one 200 and one 409), stale whole-workspace overwrite rejection, revision persistence across restart, and route-graph image identity validation.
- The current head's Web Radar validation workflow completed successfully (run 2324).

## Remaining limitation

The current HTTP 409 handler merges the latest server snapshot into locally dirty maps and schedules another save. The merge helper resolves records sharing an ID using timestamps. This is useful for independent point additions and map-level preservation, but it is not a complete three-way conflict protocol for two devices editing the same record or related route graph concurrently.

Therefore:
- Do not describe same-map concurrent editing as fully conflict-safe.
- Preserve a durable copy of both local and remote conflicting map versions before any destructive resolution.
- Keep local draft and dirty markers until the user resolves the conflict or a proven lossless merge is available.
- Do not auto-retry a same-map conflict merely because the server returned a newer revision.

## Next implementation gate

1. Capture a per-map baseline when a map first becomes dirty.
2. On 409, compare baseline/local/remote per map.
3. Auto-merge only when edits are disjoint and the merge is demonstrably lossless.
4. For overlapping edits, persist both full map versions and conflict metadata in the local draft store; surface a conflict state in the UI.
5. Add two-client tests for same-point edits, point deletion versus edit, route-edge edits, and conflict survival across reload/reconnect.
6. Keep the existing compare-and-swap server behavior and regression tests.

This is a status and engineering gate only. It does not claim same-map conflict resolution is complete.
