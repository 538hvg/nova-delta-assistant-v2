import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptTelemetryUpdate, classifyTelemetryTimestamp } from './telemetry-ordering.mjs';

test('accepts the first telemetry event and strictly newer samples', () => {
  const store = new Map();
  assert.equal(acceptTelemetryUpdate(store, 'zero\\0pc-a', 100, 110, { type: 'telemetry', x: .2 }), true);
  assert.equal(acceptTelemetryUpdate(store, 'zero\\0pc-a', 101, 111, { type: 'telemetry', x: .3 }), true);
  assert.equal(store.get('zero\\0pc-a').payload.x, .3);
});

test('rejects delayed frames and delayed loss events after a newer event', () => {
  const store = new Map();
  acceptTelemetryUpdate(store, 'zero\\0pc-a', 200, 210, { type: 'telemetry', x: .4 });
  assert.equal(acceptTelemetryUpdate(store, 'zero\\0pc-a', 199, 220, { type: 'telemetry_lost' }), false);
  assert.equal(acceptTelemetryUpdate(store, 'zero\\0pc-a', 200, 221, { type: 'telemetry_lost' }), false);
  assert.equal(store.get('zero\\0pc-a').type, 'telemetry');
});

test('a newer loss event blocks delayed positions but allows a later recovery sample', () => {
  const store = new Map();
  acceptTelemetryUpdate(store, 'zero\\0pc-a', 300, 310, { type: 'telemetry_lost' });
  assert.equal(acceptTelemetryUpdate(store, 'zero\\0pc-a', 299, 320, { type: 'telemetry', x: .5 }), false);
  assert.equal(acceptTelemetryUpdate(store, 'zero\\0pc-a', 301, 321, { type: 'telemetry', x: .6 }), true);
  assert.equal(store.get('zero\\0pc-a').type, 'telemetry');
});

test('map and capture-session keys are independently ordered', () => {
  const store = new Map();
  acceptTelemetryUpdate(store, 'zero\\0pc-a', 500, 510, { type: 'telemetry', x: .1 });
  assert.equal(acceptTelemetryUpdate(store, 'longbow\\0pc-a', 450, 511, { type: 'telemetry', x: .2 }), true);
  assert.equal(acceptTelemetryUpdate(store, 'zero\\0pc-b', 400, 512, { type: 'telemetry', x: .3 }), true);
  assert.equal(store.size, 3);
});

test('the source cache remains bounded with FIFO eviction', () => {
  const store = new Map();
  acceptTelemetryUpdate(store, 'a', 1, 1, { type: 'telemetry' }, 2);
  acceptTelemetryUpdate(store, 'b', 1, 1, { type: 'telemetry' }, 2);
  acceptTelemetryUpdate(store, 'c', 1, 1, { type: 'telemetry' }, 2);
  assert.deepEqual([...store.keys()], ['b', 'c']);
});

test('rejects invalid ordering inputs', () => {
  assert.throws(() => acceptTelemetryUpdate([], 'a', 1, 1, {}), /Invalid telemetry ordering input/);
  assert.throws(() => acceptTelemetryUpdate(new Map(), '', 1, 1, {}), /Invalid telemetry ordering input/);
  assert.throws(() => acceptTelemetryUpdate(new Map(), 'a', NaN, 1, {}), /Invalid telemetry ordering input/);
});

test('classifies telemetry timestamps with explicit stale and future boundaries', () => {
  assert.equal(classifyTelemetryTimestamp(10000, 10000), 'fresh');
  assert.equal(classifyTelemetryTimestamp(8200, 10000), 'fresh', 'the maximum age boundary is accepted');
  assert.equal(classifyTelemetryTimestamp(8199, 10000), 'stale');
  assert.equal(classifyTelemetryTimestamp(11000, 10000), 'fresh', 'one second of device clock skew is tolerated');
  assert.equal(classifyTelemetryTimestamp(11001, 10000), 'future');
  assert.equal(classifyTelemetryTimestamp(NaN, 10000), 'invalid');
  assert.equal(classifyTelemetryTimestamp(10000, 10000, -1), 'invalid');
});
