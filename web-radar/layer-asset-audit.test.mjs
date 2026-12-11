import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const auditScript = path.join(root, 'layer-asset-audit.mjs');
const normal = spawnSync(process.execPath, [auditScript], { encoding: 'utf8' });
assert.equal(normal.status, 0, 'the default audit should report missing assets without blocking unrelated development');
const report = normal.stdout + normal.stderr;
const match = report.match(/Layer audit: (\\d+)\\/(\\d+) image files present; (\\d+) pending\\./);
assert.ok(match, 'the audit must report exact present and pending image counts');
const present = Number(match[1]);
const total = Number(match[2]);
const pending = Number(match[3]);
assert.equal(present + pending, total, 'present and pending counts must account for every registered layer');

const strict = spawnSync(process.execPath, [auditScript, '--strict'], { encoding: 'utf8' });
assert.equal(
  strict.status,
  pending > 0 ? 1 : 0,
  'strict mode must fail exactly when one or more registered image binaries are missing'
);
if (pending > 0) {
  assert.match(strict.stderr, /STRICT AUDIT FAILED/, 'strict failure must explain that missing image binaries block release');
}
console.log('Floor asset audit tests passed: ' + present + '/' + total + ' present, ' + pending + ' pending.');
