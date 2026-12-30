import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const root = path.dirname(fileURLToPath(import.meta.url));
const auditScript = path.join(root, 'map-asset-audit.mjs');
const normal = spawnSync(process.execPath, [auditScript], { encoding: 'utf8' });
assert.equal(normal.status, 0, 'the default basemap audit should report missing files without blocking development');
const report = normal.stdout + normal.stderr;
const match = report.match(/Map asset audit: (\d+)\/(\d+) basemaps present; (\d+) missing; (\d+) without pinned SHA-256\./);
assert.ok(match, 'the audit must report exact present and missing basemap counts');
const present = Number(match[1]);
const total = Number(match[2]);
const missing = Number(match[3]);
const unhashed = Number(match[4]);
assert.equal(total, 6, 'the release baseline must contain exactly six maps');
assert.equal(present + missing, total, 'present and missing counts must account for every basemap');

const strict = spawnSync(process.execPath, [auditScript, '--strict'], { encoding: 'utf8' });
assert.equal(strict.status, missing > 0 || unhashed > 0 ? 1 : 0, 'strict mode must fail when a basemap is missing or lacks a pinned SHA-256');
if (missing > 0 || unhashed > 0) {
  assert.match(strict.stderr, /STRICT AUDIT FAILED/, 'strict failure must explain the release requirement');
}
console.log('Basemap audit tests passed: ' + present + '/' + total + ' present, ' + missing + ' missing, ' + unhashed + ' without pinned SHA-256.');


{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'nova-map-audit-'));
 try{
  const maps=path.join(temp,'maps');fs.mkdirSync(maps);
  fs.copyFileSync(auditScript,path.join(temp,'map-asset-audit.mjs'));
  const entries=Object.fromEntries(Array.from({length:6},(_,i)=>['map-'+i,{image:'/maps/map-'+i+'.png',width:1,height:1,sha256:'0'.repeat(64)}]));
  fs.writeFileSync(path.join(maps,'manifest.json'),JSON.stringify({maps:entries}));
  const result=spawnSync(process.execPath,[path.join(temp,'map-asset-audit.mjs')],{encoding:'utf8'});
  assert.equal(result.status,1,'the audit must reject non-JPEG manifest paths');
  assert.match(result.stderr,/basemap path must use a JPEG extension/);
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
console.log('Basemap audit rejects non-JPEG manifest paths.');
