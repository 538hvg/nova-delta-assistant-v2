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
test('same-point edit versus deletion keeps complete local and remote map versions',()=>{const s=makeSnapshot();s.dirtyMapNames=['零号大坝'];s.localMaps['零号大坝']={points:[{id:'p1',name:'本机修改名'}],route:[{from:'a',to:'b',cost:3}]};s.remoteState.maps['零号大坝']={points:[],route:[{from:'a',to:'c',cost:5}]};const keepLocal=buildResolution(s,{'零号大坝':'local','长弓溪谷':'remote'});const keepRemote=buildResolution(s,{'零号大坝':'remote','长弓溪谷':'remote'});assert.deepEqual(keepLocal.workspace.maps['零号大坝'],s.localMaps['零号大坝']);assert.deepEqual(keepRemote.workspace.maps['零号大坝'],s.remoteState.maps['零号大坝']);assert.equal(s.localMaps['零号大坝'].points[0].name,'本机修改名');assert.equal(s.remoteState.maps['零号大坝'].points.length,0)});
test('route-edge conflicts require an explicit whole-map choice and never blend silently',()=>{const s=makeSnapshot();s.dirtyMapNames=['零号大坝'];s.localMaps['零号大坝']={points:[],route:[{id:'edge-1',from:'A',to:'B',verified:true}]};s.remoteState.maps['零号大坝']={points:[],route:[{id:'edge-1',from:'A',to:'C',verified:true}]};assert.throws(()=>buildResolution(s,{}, {pin:s.pin,origin:s.origin}),/Unknown conflict choice/);const local=buildResolution(s,{'零号大坝':'local'});const remote=buildResolution(s,{'零号大坝':'remote'});assert.equal(local.workspace.maps['零号大坝'].route[0].to,'B');assert.equal(remote.workspace.maps['零号大坝'].route[0].to,'C')});
test('recovery prefers the local map preserved in the conflict snapshot over an older draft',()=>{const s=makeSnapshot();s.savedAt=3000;s.editVersion=8;const olderDraft={schemaVersion:1,pin:s.pin,origin:s.origin,map:'航天基地',dirtyMapNames:['零号大坝','巴克什'],maps:{'零号大坝':{points:[{id:'stale'}],route:[]},'巴克什':{points:[{id:'other'}],route:[]}},savedAt:2000,editVersion:7};const recovered=globalThis.NovaSyncConflictResolution.buildRecoveryDraft(s,olderDraft,{pin:s.pin,origin:s.origin});assert.equal(recovered.maps['零号大坝'].points[0].id,'local');assert.equal(recovered.maps['长弓溪谷'].points[0].id,'local2');assert.equal(recovered.maps['巴克什'].points[0].id,'other');assert.deepEqual([...recovered.dirtyMapNames].sort(),['巴克什','零号大坝','长弓溪谷'].sort());assert.equal(recovered.savedAt,3000);assert.equal(recovered.editVersion,8)});
test('recovery rejects a conflict snapshot from another room',()=>{const s=makeSnapshot();assert.throws(()=>globalThis.NovaSyncConflictResolution.buildRecoveryDraft(s,null,{pin:'87654321'}),/wrong-room/)});
test('recovery rebuilds a missing ordinary draft entirely from the durable conflict snapshot',()=>{const s=makeSnapshot();s.savedAt=4000;s.editVersion=11;const recovered=globalThis.NovaSyncConflictResolution.buildRecoveryDraft(s,null,{pin:s.pin,origin:s.origin});assert.equal(recovered.pin,s.pin);assert.equal(recovered.origin,s.origin);assert.equal(recovered.maps['零号大坝'].points[0].id,'local');assert.equal(recovered.maps['长弓溪谷'].points[0].id,'local2');assert.deepEqual(recovered.dirtyMapNames,['零号大坝','长弓溪谷']);assert.equal(recovered.savedAt,4000);assert.equal(recovered.editVersion,11)});

test('recovered draft is detached from the durable conflict snapshot',()=>{
  const s=makeSnapshot();
  const recovered=globalThis.NovaSyncConflictResolution.buildRecoveryDraft(s,null,{pin:s.pin,origin:s.origin});
  recovered.maps['零号大坝'].points[0].id='edited-after-restore';
  recovered.maps['长弓溪谷'].route.push({from:'x',to:'y'});
  assert.equal(s.localMaps['零号大坝'].points[0].id,'local');
  assert.deepEqual(s.localMaps['长弓溪谷'].route,[]);
  assert.equal(s.remoteState.maps['零号大坝'].points[0].id,'remote');
});

import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
test('conflict resolution is bound to its original room and connection generation across awaits',()=>{
 const start=html.indexOf("$('resolveSyncConflict').onclick=async()=>{");
 const end=html.indexOf("\nasync function restoreLocalDraft",start);
 assert.ok(start>=0&&end>start);
 const handler=html.slice(start,end);
 assert.match(handler,/const session=\{pin,generation:connectGeneration,origin:location\.origin\}/);
 assert.match(handler,/isCurrentSession\(session,\{pin,generation:connectGeneration\}\)/);
 assert.match(handler,/localEditVersion!==resolutionVersion/);
 assert.ok(handler.includes("'server:'+session.origin+':'+session.pin"));
 assert.ok(handler.includes("'server:'+session.origin+':'+session.pin+':conflict'"));
});

test('choosing remote cannot clear a newer local draft created while cleanup awaits storage',()=>{
 const start=html.indexOf("$('resolveSyncConflict').onclick=async()=>{");
 const end=html.indexOf("\nasync function restoreLocalDraft",start);
 const handler=html.slice(start,end);
 assert.match(handler,/const clearVersion=localEditVersion,draftKey=/);
 assert.ok((handler.match(/localEditVersion!==clearVersion\|\|dirtyMapNames\.size\|\|activeConflictSnapshot!==null/g)||[]).length>=2);
 assert.match(handler,/const pendingDraft=await window\.NovaWorkspaceDraftStore\?\.load\(draftKey\)/);
 assert.match(handler,/clear\(draftKey,\{pin:session\.pin,savedAt:pendingDraft\.savedAt,editVersion:pendingDraft\.editVersion\}\)/);
});

test('stale room draft loads are rejected before they can display or block a conflict',()=>{
 const start=html.indexOf('async function restoreLocalDraft');
 const conflict=html.indexOf('if(conflictDraft){',start);
 const guard=html.indexOf('isCurrentSession(session,{pin,generation:connectGeneration})||pin!==session.pin',start);
 assert.ok(start>=0&&conflict>start&&guard>start&&guard<conflict);
});

test('conflict resolution preserves per-floor pixel-space calibration slots without sharing mutable references',()=>{
 const s=makeSnapshot();
 const slot={signature:'base.jpg|4096x4096|sha256:test',pairs:[{sx:287,sy:193,tx:.42,ty:.61}],transform:{a:.001,b:0,c:0,d:.001,e:.1,f:.2,rms:.002,pairs:3}};
 s.localMaps['零号大坝'].calibrationSets={'__base__':{...slot,pairs:slot.pairs.map(p=>({...p}))},'floor-2':{...slot,signature:'floor-2.png|1200x980|sha256:floor',pairs:slot.pairs.map(p=>({...p}))}};
 s.remoteState.maps['零号大坝'].calibrationSets={'__base__':{signature:'remote-image',pairs:[],transform:null}};
 const local=buildResolution(s,{'零号大坝':'local','长弓溪谷':'remote'});
 const remote=buildResolution(s,{'零号大坝':'remote','长弓溪谷':'remote'});
 assert.deepEqual(local.workspace.maps['零号大坝'].calibrationSets,s.localMaps['零号大坝'].calibrationSets);
 assert.deepEqual(remote.workspace.maps['零号大坝'].calibrationSets,s.remoteState.maps['零号大坝'].calibrationSets);
 local.workspace.maps['零号大坝'].calibrationSets['__base__'].pairs[0].sx=999;
 assert.equal(s.localMaps['零号大坝'].calibrationSets['__base__'].pairs[0].sx,287);
 assert.equal(s.remoteState.maps['零号大坝'].calibrationSets['__base__'].signature,'remote-image');
});
