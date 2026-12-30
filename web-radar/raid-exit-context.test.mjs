import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {validateRaidExitContext,createRaidExitContext,availableExits,isAllowedExit,resolveRaidOrigin,resolveSpawnSelection}=require('./raid-exit-context.js');
const points=[{id:'spawn-a',type:'spawn'},{id:'exit-a',type:'extract'},{id:'exit-b',type:'extract'},{id:'loot-a',type:'loot'}];
const identity={map:'零号大坝',mode:'normal',season:'S12'};
test('per-raid exit list is explicit, unique and bound to map/mode/season',()=>{
 const context=createRaidExitContext({...identity,spawnPointId:'spawn-a',availableExitIds:['exit-a'],confirmed:true});
 assert.equal(validateRaidExitContext(context,{...identity,points}),context);
 assert.deepEqual(availableExits(points,context,identity).exits.map(p=>p.id),['exit-a']);
 assert.equal(isAllowedExit(availableExits(points,context,identity),'exit-a'),true);
 assert.equal(isAllowedExit(availableExits(points,context,identity),'exit-b'),false);
 assert.equal(isAllowedExit(availableExits(points,null,identity),'exit-a'),false);
 assert.equal(isAllowedExit(availableExits(points,context,{...identity,season:'S13'}),'exit-a'),false);
 assert.throws(()=>validateRaidExitContext({...context,availableExitIds:['exit-a','exit-a']},{...identity,points}));
 assert.throws(()=>validateRaidExitContext(context,{...identity,mode:'confidential',points}));
});
test('unconfirmed and stale context never pretends to know this raid exits',()=>{
 assert.equal(availableExits(points,null,identity).status,'unconfirmed');
 const stale=createRaidExitContext({...identity,availableExitIds:['exit-a'],confirmed:true});
 assert.equal(availableExits(points,stale,{...identity,season:'S13'}).status,'stale');
 assert.deepEqual(availableExits(points,stale,{...identity,season:'S13'}).exits.map(p=>p.id),['exit-a','exit-b']);
});
test('only valid spawn and extraction point IDs can enter the raid context',()=>{
 const bad=createRaidExitContext({...identity,spawnPointId:'loot-a',availableExitIds:['exit-a'],confirmed:true});
 assert.throws(()=>validateRaidExitContext(bad,{...identity,points}));
 const badExit=createRaidExitContext({...identity,availableExitIds:['loot-a'],confirmed:true});
 assert.throws(()=>validateRaidExitContext(badExit,{...identity,points}));
});

test('raid context rejects unsupported map and map-mode combinations',()=>{
 const unknown=createRaidExitContext({map:'未知地图',mode:'normal',season:'S12',availableExitIds:['exit-a'],confirmed:true});
 assert.throws(()=>validateRaidExitContext(unknown,{map:'未知地图',mode:'normal',season:'S12',points}),/六图模式目录/);
 const wrongMode=createRaidExitContext({map:'零号大坝',mode:'supercritical',season:'S12',availableExitIds:['exit-a'],confirmed:true});
 assert.throws(()=>validateRaidExitContext(wrongMode,{map:'零号大坝',mode:'supercritical',season:'S12',points}),/仅适用于 AZ3/);
});
test('supercritical raid exit context is restricted to AZ3',()=>{
 const context=createRaidExitContext({map:'零号大坝',mode:'supercritical',season:'S12',spawnPointId:'spawn-a',availableExitIds:['exit-a'],confirmed:true});
 assert.throws(()=>validateRaidExitContext(context,{map:'零号大坝',mode:'supercritical',season:'S12',points}),/仅适用于 AZ3/);
});

test('route origin prefers live same-floor player position, then only the confirmed raid spawn',()=>{
 const floorPoints=[{id:'spawn-a',type:'spawn',layerId:'ground'},{id:'spawn-b',type:'spawn',layerId:'ground'},{id:'spawn-upper',type:'spawn',layerId:'upper'}];
 const confirmed={spawnPointId:'spawn-b'};
 const live={id:'player-live',type:'player',layerId:'ground'};
 assert.equal(resolveRaidOrigin({activePlayer:live,raidContext:confirmed,points:floorPoints,layerId:'ground'}),live);
 assert.equal(resolveRaidOrigin({activePlayer:{x:.5,y:.5,layerId:'ground'},raidContext:confirmed,points:floorPoints,layerId:'ground'}).id,'spawn-b','an unsnapped live coordinate must not replace the confirmed graph-bound spawn');
 assert.equal(resolveRaidOrigin({activePlayer:{id:'player-upper',layerId:'upper'},raidContext:confirmed,points:floorPoints,layerId:'ground'}).id,'spawn-b');
 assert.equal(resolveRaidOrigin({raidContext:null,points:floorPoints,layerId:'ground'}),null,'must not guess the first spawn when this raid has no confirmed spawn');
 assert.equal(resolveRaidOrigin({raidContext:{spawnPointId:'spawn-upper'},points:floorPoints,layerId:'ground'}).id,'spawn-upper','a confirmed spawn on another floor is a valid cross-floor route origin');
 assert.equal(resolveRaidOrigin({raidContext:{spawnPointId:'missing'},points:floorPoints,layerId:'ground'}),null,'must reject a missing confirmed spawn');
});

test('spawn selector never carries a saved spawn across map, mode or season changes',()=>{
 const points=[{id:'spawn-a',type:'spawn'},{id:'spawn-b',type:'spawn'}];
 const identity={map:'零号大坝',mode:'normal',season:'S12'};
 const context={...identity,spawnPointId:'spawn-a'};
 assert.equal(resolveSpawnSelection({context,identity,spawnPoints:points,previousSelection:'spawn-b'}),'spawn-a');
 assert.equal(resolveSpawnSelection({context,identity:{...identity,mode:'confidential'},spawnPoints:points,previousSelection:'spawn-b'}),'');
 assert.equal(resolveSpawnSelection({context,identity:{...identity,map:'长弓溪谷'},spawnPoints:points,previousSelection:'spawn-b'}),'');
 assert.equal(resolveSpawnSelection({context,identity:{...identity,season:'S13'},spawnPoints:points,previousSelection:'spawn-b'}),'');
 assert.equal(resolveSpawnSelection({context:null,identity,spawnPoints:points,previousSelection:'spawn-b'}),'spawn-b','manual selection remains usable before a raid context is confirmed');
 assert.equal(resolveSpawnSelection({context:{...identity,spawnPointId:'missing'},identity,spawnPoints:points,previousSelection:'spawn-b'}),'');
});


test('raid exit validation rejects spawn and extraction IDs from another mode',()=>{
 const mixed=[...points,{id:'spawn-confidential',type:'spawn',mode:'confidential'},{id:'exit-confidential',type:'extract',mode:'confidential'}];
 const badSpawn=createRaidExitContext({...identity,spawnPointId:'spawn-confidential',availableExitIds:['exit-a'],confirmed:true});
 assert.throws(()=>validateRaidExitContext(badSpawn,{...identity,points:mixed}),/其他模式|当前行动模式/);
 const badExit=createRaidExitContext({...identity,spawnPointId:'spawn-a',availableExitIds:['exit-confidential'],confirmed:true});
 assert.throws(()=>validateRaidExitContext(badExit,{...identity,points:mixed}),/其他模式/);
 const result=availableExits(mixed,null,identity);
 assert.deepEqual(result.exits.map(point=>point.id),['exit-a','exit-b']);
});

test('supercritical exit lists remain exclusive to AZ3 supercritical identity',()=>{
 const az3={map:'AZ3核电站',mode:'supercritical',season:'S12'};
 const mixed=[{id:'spawn-super',type:'spawn',mode:'supercritical'},{id:'exit-super',type:'extract',mode:'supercritical'},{id:'exit-normal',type:'extract',mode:'normal'}];
 const context=createRaidExitContext({...az3,spawnPointId:'spawn-super',availableExitIds:['exit-super'],confirmed:true});
 assert.deepEqual(availableExits(mixed,context,az3).exits.map(point=>point.id),['exit-super']);
 assert.deepEqual(availableExits(mixed,null,{...az3,map:'零号大坝',mode:'normal'}).exits.map(point=>point.id),['exit-normal']);
});
