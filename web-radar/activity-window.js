(function (root) {
  'use strict';
  function bound(value, isEnd) {
    if (typeof value !== 'string' || !value.trim()) return NaN;
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    return Date.parse(dateOnly ? value + (isEnd ? 'T23:59:59.999+08:00' : 'T00:00:00+08:00') : value);
  }
  function getWindowState(windowData, now) {
    if (!windowData || typeof windowData !== 'object') return { state: 'unknown', startsAt: NaN, endsAt: NaN };
    const current = now instanceof Date ? now.getTime() : Number(now);
    const startsAt = bound(windowData.startsAt, false);
    const endsAt = windowData.endsAtExclusive ? bound(windowData.endsAtExclusive, false) : bound(windowData.endsAt, true);
    if (!Number.isFinite(current) || !Number.isFinite(startsAt) || !Number.isFinite(endsAt) || endsAt < startsAt) {
      return { state: 'unknown', startsAt, endsAt };
    }
    if (current < startsAt) return { state: 'upcoming', startsAt, endsAt };
    if (current >= endsAt) return { state: 'expired', startsAt, endsAt };
    return { state: 'active', startsAt, endsAt };
  }
  root.NovaActivityWindow = Object.freeze({ getWindowState });
})(typeof globalThis !== 'undefined' ? globalThis : window);
