import test from 'node:test';
import assert from 'node:assert/strict';
import './sync-retry.js';

const { latestRevision } = globalThis.NovaSyncRetry;

test('sync revision never moves backwards when a late response arrives', () => {
  assert.equal(latestRevision(13, 12), 13);
});

test('sync revision advances when a newer server revision arrives', () => {
  assert.equal(latestRevision(12, 14), 14);
});

test('invalid revision candidates do not corrupt the current revision', () => {
  assert.equal(latestRevision(14, -1), 14);
  assert.equal(latestRevision(14, Number.NaN), 14);
  assert.equal(latestRevision(14, Number.MAX_SAFE_INTEGER + 1), 14);
});

test('invalid current revision safely starts from zero', () => {
  assert.equal(latestRevision(-1, 4), 4);
  assert.equal(latestRevision(Number.NaN, 2), 2);
});

test('stale async connection generations cannot continue', () => {
  assert.equal(globalThis.NovaSyncRetry.isCurrentGeneration(4, 5), false);
  assert.equal(globalThis.NovaSyncRetry.isCurrentGeneration(5, 5), true);
  assert.equal(globalThis.NovaSyncRetry.isCurrentGeneration(Number.NaN, 5), false);
});

test('sync responses are accepted only by the same room and connection generation', () => {
  const session = { pin: '12345678', generation: 7 };
  assert.equal(globalThis.NovaSyncRetry.isCurrentSession(session, { pin: '12345678', generation: 7 }), true);
  assert.equal(globalThis.NovaSyncRetry.isCurrentSession(session, { pin: '87654321', generation: 7 }), false);
  assert.equal(globalThis.NovaSyncRetry.isCurrentSession(session, { pin: '12345678', generation: 8 }), false);
  assert.equal(globalThis.NovaSyncRetry.isCurrentSession({ pin: '', generation: 7 }, { pin: '', generation: 7 }), false);
});

test('reconnect snapshots require the current room, origin, and connection generation', () => {
  const session = { pin: '12345678', generation: 7, origin: 'http://localhost:8787' };
  const current = { ...session };
  const options = { revision: 12, currentRevision: 10, state: { maps: {} } };
  const accepts = globalThis.NovaSyncRetry.shouldApplyReconnectedSnapshot;
  assert.equal(accepts(session, current, options), true);
  assert.equal(accepts(session, { ...current, pin: '87654321' }, options), false);
  assert.equal(accepts(session, { ...current, generation: 8 }, options), false);
  assert.equal(accepts(session, { ...current, origin: 'https://other.example' }, options), false);
});

test('reconnect snapshots cannot roll back revisions or bypass a pending conflict', () => {
  const session = { pin: '12345678', generation: 7, origin: 'http://localhost:8787' };
  const accepts = globalThis.NovaSyncRetry.shouldApplyReconnectedSnapshot;
  const base = { revision: 12, currentRevision: 12, state: { maps: {} } };
  assert.equal(accepts(session, session, base), false);
  assert.equal(accepts(session, session, { ...base, revision: 11 }), false);
  assert.equal(accepts(session, session, { ...base, revision: 13, conflictBlocked: true }), false);
  assert.equal(accepts(session, session, { ...base, revision: 13, state: null }), false);
  assert.equal(accepts(session, session, { ...base, revision: 13, state: { maps: {} } }), true);
});

import { readFile } from 'node:fs/promises';
const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
test('EventSource reconnect fetch uses the guarded snapshot path and preserves dirty maps', () => {
  const start = html.indexOf('eventSource.onopen=()=>');
  const end = html.indexOf('eventSource.onerror=', start);
  assert.ok(start >= 0 && end > start);
  const handler = html.slice(start, end);
  assert.match(handler, /shouldApplyReconnectedSnapshot/);
  assert.match(handler, /pin:sessionPin,generation,origin:location\.origin/);
  assert.match(handler, /applyRemotePreservingLocalEdits\(v\.state,v\.revision\)/);
  assert.match(handler, /conflictBlocked/);
});

test('reconnect replayed telemetry is gated by source-loss ordering and freshness', () => {
  const start = html.indexOf('eventSource.onmessage=e=>');
  const end = html.indexOf('eventSource.onopen=()=>', start);
  assert.ok(start >= 0 && end > start);
  const handler = html.slice(start, end);
  assert.match(handler, /isTelemetryAfterSourceLoss\(v,telemetryLosses\.get\(v\.sourceId\)\)/);
  assert.match(handler, /isFreshTelemetry\(v,/);
  assert.match(handler, /shouldAcceptTelemetrySource\(v,state\.player,Date\.now\(\),1800\)/);
  assert.match(handler, /v\.type==='telemetry_lost'/);
  assert.match(handler, /telemetryLosses\.set\(v\.sourceId/);
});

test('reconnect retry delays are bounded and invalid attempts stop retrying', () => {
  const retry = globalThis.NovaSyncRetry;
  assert.deepEqual(
    [1, 2, 3, 4, 5].map(attempt => retry.delayForAttempt(attempt)),
    [1000, 2000, 4000, 8000, 16000]
  );
  assert.equal(retry.delayForAttempt(0), null);
  assert.equal(retry.delayForAttempt(6), null);
  assert.equal(retry.delayForAttempt(Number.NaN), null);
});

test('live telemetry is restricted to the active map, floor, and coordinate image', () => {
  const start = html.indexOf("eventSource.onmessage=e=>");
  const end = html.indexOf("eventSource.onopen=()=>", start);
  assert.ok(start >= 0 && end > start);
  const handler = html.slice(start, end);
  assert.match(handler, /isTelemetryForCurrentView\(v,state\.map,current\(\)\.layerId\|\|'',currentCoordinateImageKey\(\)\)/);
  assert.match(handler, /state\.player=\{x:v\.x,y:v\.y,layerId:v\.layerId\|\|null,coordinateImageKey:v\.coordinateImageKey/);
});

test('switching maps and floors clears live player markers and resets visit tracking', () => {
  const mapStart = html.indexOf("$('mapSelect').onchange=");
  const layerStart = html.indexOf("$('layerSelect').onchange=");
  const mapEnd = html.indexOf("$('layerSelect').onchange=", mapStart);
  const layerEnd = html.indexOf("$('mapFile').onchange=", layerStart);
  assert.ok(mapStart >= 0 && mapEnd > mapStart && layerEnd > layerStart);
  const mapHandler = html.slice(mapStart, mapEnd);
  const layerHandler = html.slice(layerStart, layerEnd);
  for (const handler of [mapHandler, layerHandler]) {
    assert.match(handler, /clearLivePlayerOnViewChange/);
    assert.match(handler, /autoVisitTracker\?\.reset\(\)/);
    assert.match(handler, /lastLiveReroutePosition=null/);
  }
});
