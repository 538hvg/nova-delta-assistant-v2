import test from 'node:test';
import assert from 'node:assert/strict';
import './sync-conflict-resolution.js';
const {validateSnapshot,buildResolution}=globalThis.NovaSyncConflictResolution;
const makeSnapshot=()=>({schemaVersion:1,pin:'12345678',origin:'http://localhost:8787',map:'零号大坝',dirtyMapNames:['零号大坝','长弓溪谷'],localMaps:{'零号大坝':{points:[{id:'local'}],route:[]},'长弓溪谷':{points:[{id:'local2'}],route:[]}},remoteRevision:9,remoteState:{map:'航天基地',maps:{'零号大坝':{points:[{id:'remote'}],route:[]},'长弓溪谷':{points:[{id:'remote2'}],route:[]},'航天基地':{points:[],route:[]}}}});
test('accepts a complete conflict snapshot for the active room',()=>{assert.deepEqual(validateSnapshot(makeSnapshot(),{pin:'12345678',origin:'http://localhost:8787'}),{ok:true})});
test('rejects snapshots from another room or origin',()=>{const s=makeSnapshot();assert.equal(validateSnapshot(s,{pin:'87654321'}).reason,'wrong-room');assert.equal(validateSnapshot(s,{origin:'https://other.example'}).reason,'wrong-origin')});
test('keeps both versions addressable and defaults to local only for dirty maps',()=>{const s=makeSnapshot();const result=buildResolution(s,{'零号大坝':'local','长弓溪谷':'remote'},{pin:s.pin,origin:s.origin});assert.equal(result.workspace.maps['零号大坝'].points[0].id,'local');assert.equal(result.workspace.maps['长弓溪谷'].points[0].id,'remote2');assert.equal(result.workspace.maps['航天基地'].points.length,0);assert.deepEqual(result.selectedLocalMaps,['零号大坝']);assert.equal(result.remoteRevision,9)});
test('rejects malformed local maps and unknown choices',()=>{const s=makeSnapshot();s.localMaps['零号大坝'].route='bad';assert.equal(validateSnapshot(s).reason,'invalid-local-map');const good=makeSnapshot();assert.throws(()=>buildResolution(good,{'零号大坝':'overwrite-everything'}));assert.throws(()=>buildResolution(good,{'零号大坝':'local'}),/Unknown conflict choice/)});

test('rejects duplicate dirty map names before resolving',()=>{const s=makeSnapshot();s.dirtyMapNames.push('零号大坝');assert.equal(validateSnapshot(s).reason,'duplicate-dirty-map')});
test('rejects malformed remote maps and array-shaped remote state',()=>{const s=makeSnapshot();s.remoteState.maps['长弓溪谷'].route='bad';assert.equal(validateSnapshot(s).reason,'invalid-remote-map');const other=makeSnapshot();other.remoteState=[];assert.equal(validateSnapshot(other).reason,'invalid-versions')});


test('same-point edit versus deletion keeps complete local and remote map versions',()=>{
  const s=makeSnapshot();
  s.dirtyMapNames=['零号大坝'];
  s.localMaps['零号大坝']={points:[{id:'p1',name:'本机修改名'}],route:[{from:'a',to:'b',cost:3}]};
  s.remoteState.maps['零号大坝']={points:[],route:[{from:'a',to:'c',cost:5}]};
  const keepLocal=buildResolution(s,{'零号大坝':'local'});
  const keepRemote=buildResolution(s,{'零号大坝':'remote'});
  assert.deepEqual(keepLocal.workspace.maps['零号大坝'],s.localMaps['零号大坝']);
  assert.deepEqual(keepRemote.workspace.maps['零号大坝'],s.remoteState.maps['零号大坝']);
  assert.equal(s.localMaps['零号大坝'].points[0].name,'本机修改名');
  assert.equal(s.remoteState.maps['零号大坝'].points.length,0);
});

test('route-edge conflicts require an explicit whole-map choice and never blend silently',()=>{
  const s=makeSnapshot();
  s.dirtyMapNames=['零号大坝'];
  s.localMaps['零号大坝']={points:[],route:[{id:'edge-1',from:'A',to:'B',verified:true}]};
  s.remoteState.maps['零号大坝']={points:[],route:[{id:'edge-1',from:'A',to:'C',verified:true}]};
  assert.throws(()=>buildResolution(s,{}, {pin:s.pin,origin:s.origin}),/Unknown conflict choice/);
  const local=buildResolution(s,{'零号大坝':'local'});
  const remote=buildResolution(s,{'零号大坝':'remote'});
  assert.equal(local.workspace.maps['零号大坝'].route[0].to,'B');
  assert.equal(remote.workspace.maps['零号大坝'].route[0].to,'C');
});
