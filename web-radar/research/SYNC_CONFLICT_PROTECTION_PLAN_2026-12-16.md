# NOVA Web Radar — Multi-device Sync Conflict Protection
Date: 2026-12-16
Branch: feature/web-radar-pc-phone-sync

## Current verified behavior

- `GET /api/state` returns the latest workspace snapshot and server revision.
- `POST /api/state` currently accepts a full workspace without an expected/base revision.
- Writes are serialized through `persistQueue`, so revision allocation and persistence are ordered.
- Serialized writes are still last-writer-wins: serialization prevents simultaneous file writes, but does not prevent a stale client from replacing newer workspace data.
- The browser currently posts `{ sourceId, state }` without a base revision.
- The browser preserves locally dirty maps when applying remote snapshots. This is useful for offline recovery, but it is not a same-map conflict-resolution protocol.
- Local drafts are persisted before sync and cleared only after an unchanged successful save.

## Required safety properties

1. A client must never silently overwrite a workspace revision it has not seen.
2. A rejected save must not clear its local draft or dirty-map markers.
3. Changes to unrelated maps should be mergeable without discarding either side.
4. Concurrent edits to the same map must be retained as an explicit conflict; neither side may silently win.
5. A conflict must survive page reload and reconnect.
6. SSE snapshots must not cause a stale client to re-submit stale data as if it were based on the newest revision.
7. A successful retry must advance the acknowledged server revision only after the server confirms persistence.

## Recommended implementation sequence

### Phase A — server compare-and-swap
- Require a valid `baseRevision` on workspace POSTs.
- Check it inside the existing serialized `persistQueue`, immediately before persistence.
- If it differs from the current server revision, return HTTP 409 with the current revision and latest workspace snapshot.
- Do not mutate `latest`, `revision`, or the state file on a 409 response.
- Keep GET and SSE revision values consistent.

### Phase B — client revision tracking
- Store the acknowledged server revision after initial GET, successful POST, and accepted SSE snapshots.
- Send that revision as `baseRevision` with each save.
- Do not advance the acknowledged revision when a POST fails or returns 409.
- Ignore stale SSE snapshots whose revision is older than the client's acknowledged revision.

### Phase C — conflict-safe merge
- Capture a per-map baseline when a map first becomes dirty.
- On HTTP 409, compare baseline, local map, and latest remote map.
- If only one side changed a map, merge that map automatically.
- If both sides changed the same map, preserve both complete versions in a durable conflict record and keep the local draft intact.
- Do not auto-retry a same-map conflict until the user explicitly resolves it or a deterministic, lossless merge is proven.
- Keep unrelated remote map changes while retaining the local conflicting map.

### Phase D — tests before release
- Two clients editing different maps: both edits survive.
- Two clients editing the same map: 409 is returned and both versions remain recoverable.
- A stale client cannot overwrite a newer snapshot.
- A failed disk write does not advance the revision.
- Offline draft survives reload, 409, reconnect, and server restart.
- SSE reconnect snapshot cannot downgrade client revision.
- First save when no server state exists (revision 0) succeeds.
- Legacy client without a base revision receives a clear upgrade-required response rather than silently writing.

## Release gate

Do not call this feature complete until the server and browser changes above are implemented and the concurrency tests pass. The existing map-level dirty preservation and offline draft behavior should remain covered by the current smoke tests.
