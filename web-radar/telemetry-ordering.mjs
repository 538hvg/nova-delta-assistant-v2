// Classify client capture timestamps before they enter the ordering cache or SSE.
export function classifyTelemetryTimestamp(capturedAt, now, maxAge = 1800, maxFutureSkew = 1000) {
  if (!Number.isFinite(capturedAt) || !Number.isFinite(now) ||
      !Number.isFinite(maxAge) || maxAge < 0 ||
      !Number.isFinite(maxFutureSkew) || maxFutureSkew < 0) return 'invalid';
  if (capturedAt > now + maxFutureSkew) return 'future';
  if (now - capturedAt > maxAge) return 'stale';
  return 'fresh';
}

// Keep the newest accepted telemetry event per capture source.
// Request bodies can finish out of order, so both position and loss events
// must pass through the same monotonic timestamp gate.
export function acceptTelemetryUpdate(store, sourceKey, capturedAt, receivedAt, payload, maxEntries = 256) {
  if (!(store instanceof Map) || typeof sourceKey !== 'string' || !sourceKey ||
      !Number.isFinite(capturedAt) || !Number.isFinite(receivedAt) ||
      !Number.isSafeInteger(maxEntries) || maxEntries < 1) {
    throw new TypeError('Invalid telemetry ordering input');
  }
  const previous = store.get(sourceKey);
  if (previous && capturedAt <= previous.capturedAt) return false;
  store.set(sourceKey, { capturedAt, receivedAt, type: payload?.type, payload });
  if (store.size > maxEntries) {
    const oldestKey = store.keys().next().value;
    store.delete(oldestKey);
  }
  return true;
}
