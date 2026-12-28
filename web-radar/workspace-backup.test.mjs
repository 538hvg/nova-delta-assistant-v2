import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const source = await readFile(new URL('./workspace-backup.js', import.meta.url), 'utf8');
const context = { crypto: webcrypto, TextEncoder, TextDecoder, Date, unescape, encodeURIComponent };
vm.runInNewContext(source, context);
const backupApi = context.NovaWorkspaceBackup;

test('backup round-trips a complete workspace payload and verifies its digest', async () => {
  const payload = {
    workspace: { maps: { '零号大坝': { points: [{ id: 'p1', x: 0.25, y: 0.75 }] } } },
    calibrations: { '零号大坝': { status: 'PENDING', anchors: [] } },
    routeGraphs: {},
    assets: { manifest: [{ id: 'base-1', sha256: 'a'.repeat(64) }] },
    metadata: { season: 'CN-S12' }
  };
  const backup = await backupApi.create(payload, { includeAssets: true });
  const inspected = await backupApi.inspect(JSON.stringify(backup));
  assert.equal(inspected.valid, true);
  assert.equal(inspected.includeAssets, true);
  assert.equal(inspected.payload.workspace.maps['零号大坝'].points[0].id, 'p1');
  assert.equal(inspected.payload.calibrations['零号大坝'].status, 'PENDING');
});

test('rejects payload tampering even when the JSON remains valid', async () => {
  const backup = await backupApi.create({ workspace: { maps: {} } });
  backup.payload.workspace.maps['零号大坝'] = { points: [] };
  await assert.rejects(() => backupApi.inspect(backup), /SHA-256/);
});

test('rejects unsupported versions and missing workspace data', async () => {
  const backup = await backupApi.create({ workspace: {} });
  backup.version = 99;
  await assert.rejects(() => backupApi.inspect(backup), /版本/);
  await assert.rejects(() => backupApi.create({ calibrations: {} }), /缺少地图工作区/);
});

test('rejects prototype-pollution keys', async () => {
  const payload = JSON.parse('{"workspace":{},"__proto__":{"polluted":true}}');
  await assert.rejects(() => backupApi.create(payload), /forbidden/);
});

test('rejects unsupported top-level partitions', async () => {
  await assert.rejects(() => backupApi.create({ workspace: {}, secrets: {} }), /未知数据分区/);
});


test('backup restore delegates to the full workspace validator before importing or replacing data', async () => {
  const ui = await readFile(new URL('./workspace-backup-ui.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  assert.match(ui, /function validateWorkspaceForRestore\(workspace\)/);
  assert.match(ui, /api\.validateWorkspace\(candidate\)/);
  assert.match(ui, /const validatedWorkspace=validateWorkspaceForRestore\(payload\.workspace\)/);
  assert.match(ui, /api\.replaceWorkspace\(clone\(validatedWorkspace\)\)/);
  assert.match(html, /validateWorkspace:next=>validateWorkspace\(next\)/);
});
