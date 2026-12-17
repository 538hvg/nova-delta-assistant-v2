import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
require('./workspace-merge.js');
const {mergeRemotePreservingLocalMaps,mergePointRecords}=globalThis.NovaWorkspaceMerge;

test('preserves unrelated remote maps while merging point IDs in a dirty map',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local',updatedAt:20}]},'长弓溪谷':{points:[]}}};
  const remote={map:'长弓溪谷',revision:8,maps:{'零号大坝':{points:[{id:'remote',updatedAt:10}]},'长弓溪谷':{points:[{id:'remote-longbow'}]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set(['零号大坝']));
  assert.deepEqual(merged.maps['零号大坝'].points.map(p=>p.id).sort(),['local','remote']);
  assert.equal(merged.maps['长弓溪谷'].points[0].id,'remote-longbow');
  assert.equal(merged.map,'零号大坝');
  assert.equal(merged.revision,8);
});

test('does not keep a stale local map selection when no local map is dirty',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[]}}};
  const remote={map:'航天基地',revision:9,maps:{'航天基地':{points:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set());
  assert.equal(merged.map,'航天基地');
});

test('retains the local selection when the selected map itself is dirty',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local'}]}}};
  const remote={map:'航天基地',maps:{'航天基地':{points:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']);
  assert.equal(merged.map,'零号大坝');
});

test('merges confirmed raid history from both devices without duplicate raid IDs',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local'}],raidExitHistory:[
    {raidId:'raid-a',recordedAt:100,spawnPointId:'west',availableExitIds:['east-exit']},
    {raidId:'raid-shared',recordedAt:300,spawnPointId:'east',availableExitIds:['west-exit-local']}
  ]}}};
  const remote={map:'零号大坝',maps:{'零号大坝':{points:[{id:'remote'}],raidExitHistory:[
    {raidId:'raid-b',recordedAt:200,spawnPointId:'east',availableExitIds:['west-exit']},
    {raidId:'raid-shared',recordedAt:250,spawnPointId:'east',availableExitIds:['old-exit']}
  ]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set(['零号大坝']));
  const history=merged.maps['零号大坝'].raidExitHistory;
  assert.deepEqual(history.map(item=>item.raidId),['raid-a','raid-b','raid-shared']);
  assert.equal(history.find(item=>item.raidId==='raid-shared').availableExitIds[0],'west-exit-local');
  assert.deepEqual(merged.maps['零号大坝'].points.map(p=>p.id).sort(),['local','remote']);
  assert.equal(remote.maps['零号大坝'].raidExitHistory.length,2,'merge must not mutate remote history');
});

test('newer edit wins for the same point ID',()=>{
  const result=mergePointRecords(
    [{id:'p1',name:'local edit',updatedAt:200}],
    [{id:'p1',name:'remote edit',updatedAt:100}],
    [],[]
  );
  assert.equal(result.points[0].name,'local edit');
});

test('remote newer edit wins for the same point ID',()=>{
  const result=mergePointRecords(
    [{id:'p1',name:'local edit',updatedAt:100}],
    [{id:'p1',name:'remote edit',updatedAt:200}],
    [],[]
  );
  assert.equal(result.points[0].name,'remote edit');
});

test('deletion tombstone prevents an older point snapshot from resurrecting',()=>{
  const result=mergePointRecords(
    [],[{id:'deleted',name:'old snapshot',updatedAt:100}],
    [{id:'deleted',deletedAt:150}],[]
  );
  assert.deepEqual(result.points,[]);
  assert.deepEqual(result.pointTombstones,[{id:'deleted',deletedAt:150}]);
});

test('a genuinely newer point edit can supersede an older tombstone',()=>{
  const result=mergePointRecords(
    [{id:'p1',name:'recreated',updatedAt:300}],
    [],[{id:'p1',deletedAt:200}],[]
  );
  assert.equal(result.points[0].name,'recreated');
});

test('point merge is idempotent and does not mutate inputs',()=>{
  const local=[{id:'local',updatedAt:10}],remote=[{id:'remote',updatedAt:20}],tombstones=[{id:'gone',deletedAt:30}];
  const once=mergePointRecords(local,remote,tombstones,[]);
  const twice=mergePointRecords(once.points,once.points,once.pointTombstones,once.pointTombstones);
  assert.deepEqual(twice,once);
  assert.deepEqual(local,[{id:'local',updatedAt:10}]);
  assert.deepEqual(remote,[{id:'remote',updatedAt:20}]);
});

test('caps merged raid history at the supported observation limit',()=>{
  const history=Array.from({length:1005},(_,i)=>({raidId:'raid-'+i,recordedAt:i+1}));
  const merged=globalThis.NovaWorkspaceMerge.mergeRaidExitHistory(history,[]);
  assert.equal(merged.length,1000);
  assert.equal(merged[0].raidId,'raid-5');
});
