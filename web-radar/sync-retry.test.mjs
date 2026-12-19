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
