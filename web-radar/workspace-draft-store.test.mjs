import test from 'node:test';
import assert from 'node:assert/strict';
import './workspace-draft-store.js';

const { matchesExpectedDraft, isAtOrBeforeExpectedDraft } = globalThis.NovaWorkspaceDraftStore;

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

test('conflict snapshot survives save and reload through the localStorage fallback', async () => {
  const values = new Map();
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousIndexedDB = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: undefined });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem(key, value) { values.set(key, String(value)); },
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    removeItem(key) { values.delete(key); }
  }});
  try {
    const key = 'server:http://localhost:8787:12345678:conflict';
    const snapshot = {
      schemaVersion: 1, pin: '12345678', origin: 'http://localhost:8787',
      map: '零号大坝', dirtyMapNames: ['零号大坝'],
      localMaps: { '零号大坝': { points: [{ id: 'local' }], route: [] } },
      remoteState: { map: '零号大坝', maps: { '零号大坝': { points: [{ id: 'remote' }], route: [] } } },
      remoteRevision: 12, savedAt: 2000, editVersion: 7
    };
    await globalThis.NovaWorkspaceDraftStore.save(key, snapshot);
    assert.deepEqual(await globalThis.NovaWorkspaceDraftStore.load(key), snapshot);

    assert.equal(await globalThis.NovaWorkspaceDraftStore.clear(key, {
      pin: snapshot.pin, savedAt: snapshot.savedAt - 1, editVersion: snapshot.editVersion
    }), false);
    assert.deepEqual(await globalThis.NovaWorkspaceDraftStore.load(key), snapshot);

    assert.equal(await globalThis.NovaWorkspaceDraftStore.clear(key, {
      pin: snapshot.pin, savedAt: snapshot.savedAt, editVersion: snapshot.editVersion
    }), true);
    assert.equal(await globalThis.NovaWorkspaceDraftStore.load(key), null);
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
    if (previousIndexedDB) Object.defineProperty(globalThis, 'indexedDB', previousIndexedDB);
    else delete globalThis.indexedDB;
  }
});

test('load returns null when IndexedDB successfully confirms no draft exists', async () => {
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousIndexedDB = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  const database = {
    objectStoreNames: { contains() { return true; } },
    transaction() {
      const tx = {
        objectStore() {
          return {
            get() {
              const request = {};
              queueMicrotask(() => {
                request.result = undefined;
                request.onsuccess?.();
                tx.oncomplete?.();
              });
              return request;
            }
          };
        }
      };
      return tx;
    }
  };
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.result = database;
        request.onsuccess?.();
      });
      return request;
    }
  }});
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem() { return null; }
  }});
  try {
    assert.equal(
      await globalThis.NovaWorkspaceDraftStore.load('server:http://localhost:8787:12345678'),
      null
    );
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
    if (previousIndexedDB) Object.defineProperty(globalThis, 'indexedDB', previousIndexedDB);
    else delete globalThis.indexedDB;
  }
});

test('load fails closed when IndexedDB errors and fallback has no copy', async () => {
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousIndexedDB = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.error = new Error('IndexedDB read denied');
        request.onerror?.();
      });
      return request;
    }
  }});
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem() { return null; }
  }});
  try {
    await assert.rejects(
      globalThis.NovaWorkspaceDraftStore.load('server:http://localhost:8787:12345678'),
      /IndexedDB草稿读取失败/
    );
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
    if (previousIndexedDB) Object.defineProperty(globalThis, 'indexedDB', previousIndexedDB);
    else delete globalThis.indexedDB;
  }
});

test('load uses a readable fallback copy when IndexedDB errors', async () => {
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousIndexedDB = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  const draft = { pin: '12345678', savedAt: 10, editVersion: 2 };
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.error = new Error('IndexedDB read denied');
        request.onerror?.();
      });
      return request;
    }
  }});
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem() { return JSON.stringify(draft); }
  }});
  try {
    assert.deepEqual(
      await globalThis.NovaWorkspaceDraftStore.load('server:http://localhost:8787:12345678'),
      draft
    );
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
    if (previousIndexedDB) Object.defineProperty(globalThis, 'indexedDB', previousIndexedDB);
    else delete globalThis.indexedDB;
  }
});

test('conflict backup reports failure when IndexedDB and localStorage are unavailable', async () => {
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousIndexedDB = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: undefined });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem() { throw new Error('quota exceeded'); },
    getItem() { return null; },
    removeItem() {}
  }});
  try {
    await assert.rejects(
      globalThis.NovaWorkspaceDraftStore.save('conflict-test', { pin: '12345678', savedAt: 1 }),
      /quota exceeded/
    );
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
    if (previousIndexedDB) Object.defineProperty(globalThis, 'indexedDB', previousIndexedDB);
    else delete globalThis.indexedDB;
  }
});


test('cleanup recognizes stale copies but never removes a newer draft', () => {
  const expected = { pin: '12345678', savedAt: 2000, editVersion: 7 };
  assert.equal(isAtOrBeforeExpectedDraft(
    { pin: '12345678', savedAt: 1999, editVersion: 99 }, expected
  ), true);
  assert.equal(isAtOrBeforeExpectedDraft(
    { pin: '12345678', savedAt: 2000, editVersion: 6 }, expected
  ), true);
  assert.equal(isAtOrBeforeExpectedDraft(
    { pin: '12345678', savedAt: 2000, editVersion: 8 }, expected
  ), false);
  assert.equal(isAtOrBeforeExpectedDraft(
    { pin: '12345678', savedAt: 2001, editVersion: 1 }, expected
  ), false);
  assert.equal(isAtOrBeforeExpectedDraft(
    { pin: '87654321', savedAt: 1999, editVersion: 1 }, expected
  ), false);
});
