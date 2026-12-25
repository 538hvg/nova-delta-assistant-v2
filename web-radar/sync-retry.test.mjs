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
