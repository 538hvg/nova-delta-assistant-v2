import test from 'node:test';
import assert from 'node:assert/strict';
import './workspace-draft-store.js';

const { matchesExpectedDraft } = globalThis.NovaWorkspaceDraftStore;

test('draft cleanup matches the exact room and saved snapshot', () => {
  const stored = { pin: '12345678', savedAt: 1000, editVersion: 4 };
  assert.equal(matchesExpectedDraft(stored, { pin: '12345678', savedAt: 1000, editVersion: 4 }), true);
});

test('draft cleanup refuses a newer edit in the same room', () => {
  const newer = { pin: '12345678', savedAt: 1001, editVersion: 5 };
  assert.equal(matchesExpectedDraft(newer, { pin: '12345678', savedAt: 1000, editVersion: 4 }), false);
});

test('draft cleanup refuses a draft belonging to another room', () => {
  const otherRoom = { pin: '87654321', savedAt: 1000, editVersion: 4 };
  assert.equal(matchesExpectedDraft(otherRoom, { pin: '12345678', savedAt: 1000, editVersion: 4 }), false);
});

test('draft cleanup refuses legacy or malformed snapshots when an exact version is expected', () => {
  assert.equal(matchesExpectedDraft({ pin: '12345678', savedAt: 1000 }, { pin: '12345678', savedAt: 1000, editVersion: 4 }), false);
  assert.equal(matchesExpectedDraft(null, { pin: '12345678', savedAt: 1000, editVersion: 4 }), false);
});
