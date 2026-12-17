import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {validateHistory,recordObservation,summarize,rankExitCandidates}=require('./raid-exit-history.js');
const context=(raidId,overrides={})=>({schemaVersion:1,raidId,map:'零号大坝',mode:'normal',season:'S12',spawnPointId:'spawn-west-1',availableExitIds:['exit-east','exit-river'],source:'in-raid-exit-panel',confirmed:true,...overrides});
test('only explicitly confirmed spawn and exit combinations are recorded',()=>{
 const skipped=recordObservation([], {...context('no-spawn'),spawnPointId:null});
 assert.equal(skipped.recorded,false);assert.equal(skipped.history.length,0);
 const added=recordObservation([],context('raid-1'),{recordedAt:100});
 assert.equal(added.recorded,true);assert.deepEqual(added.observation.availableExitIds,['exit-east','exit-river']);
 assert.equal(validateHistory(added.history),added.history);
});
test('same raid ID updates rather than double-counting',()=>{
 let h=recordObservation([],context('raid-1'),{recordedAt:100}).history;
 h=recordObservation(h,context('raid-1',{availableExitIds:['exit-west']}),{recordedAt:200}).history;
 assert.equal(h.length,1);assert.deepEqual(h[0].availableExitIds,['exit-west']);
});
test('summary isolates map, mode, season and spawn; counts exact combinations',()=>{
 let h=[];
 for(let i=0;i<3;i++)h=recordObservation(h,context('raid-'+i),{recordedAt:100+i}).history;
 h=recordObservation(h,context('raid-other',{mode:'confidential'}),{recordedAt:200}).history;
 h=recordObservation(h,context('raid-other-spawn',{spawnPointId:'spawn-east'}),{recordedAt:201}).history;
 const result=summarize(h,{map:'零号大坝',mode:'normal',season:'S12',spawnPointId:'spawn-west-1'});
 assert.equal(result.sampleCount,3);assert.equal(result.combinations[0].count,3);assert.equal(result.combinations[0].label,'多次出现');
 assert.deepEqual(result.exits.map(x=>[x.id,x.count]),[['exit-east',3],['exit-river',3]]);
});
test('one or two samples are labeled insufficient and never called a probability',()=>{
 let h=recordObservation([],context('raid-1'),{recordedAt:100}).history;
 const result=summarize(h,{map:'零号大坝',mode:'normal',season:'S12',spawnPointId:'spawn-west-1'});
 assert.equal(result.combinations[0].label,'样本不足');assert.equal(result.combinations[0].frequency,1);
});
test('invalid and duplicate observations are rejected',()=>{
 assert.throws(()=>validateHistory([{...context('x'),recordedAt:100},{...context('x'),recordedAt:101}]));
 assert.throws(()=>validateHistory([{...context('x'),availableExitIds:['exit-a','exit-a'],recordedAt:100}]));
});

test('history only accepts the six maps and their supported modes',()=>{
 const invalidMap=context('raid-invalid',{map:'未知地图'});
 assert.throws(()=>recordObservation([],invalidMap,{recordedAt:300}),/无效的本局出生点/);
 const invalidMode=context('raid-invalid-mode',{map:'零号大坝',mode:'supercritical'});
 assert.throws(()=>recordObservation([],invalidMode,{recordedAt:301}),/无效的本局出生点/);
 const az3=context('raid-az3-supercritical',{map:'AZ3核电站',mode:'supercritical'});
 assert.equal(recordObservation([],az3,{recordedAt:302}).recorded,true);
});
test('supercritical history cannot be recorded outside AZ3',()=>{
 const invalid=context('raid-supercritical',{mode:'supercritical'});
 assert.throws(()=>recordObservation([],invalid,{recordedAt:300}),/无效的本局出生点/);
});

test('exit candidate ranking is isolated by map, mode, season and spawn',()=>{
 const observations=[];
 const add=(raidId,map,mode,season,spawnPointId,availableExitIds,recordedAt)=>observations.push({raidId,map,mode,season,spawnPointId,availableExitIds,source:'in-raid-exit-panel',confirmed:true,recordedAt});
 add('d1','零号大坝','normal','S12','dam-west',['exit-a','exit-b'],1);
 add('d2','零号大坝','normal','S12','dam-west',['exit-a'],2);
 add('d3','零号大坝','normal','S12','dam-west',['exit-a'],3);
 add('d4','零号大坝','normal','S12','dam-east',['exit-b'],4);
 add('l1','长弓溪谷','normal','S12','longbow-north',['exit-c'],5);
 add('l2','长弓溪谷','normal','S12','longbow-north',['exit-c','exit-d'],6);
 add('a1','AZ3核电站','normal','S12','az3-east',['exit-e'],7);
 add('a2','AZ3核电站','normal','S12','az3-east',['exit-f'],8);
 const dam=rankExitCandidates(observations,{map:'零号大坝',mode:'normal',season:'S12',spawnPointId:'dam-west'});
 assert.equal(dam.sampleCount,3);
 assert.deepEqual(dam.ranked.map(x=>[x.id,x.count]),[['exit-a',3],['exit-b',1]]);
 const damOtherSpawn=rankExitCandidates(observations,{map:'零号大坝',mode:'normal',season:'S12',spawnPointId:'dam-east'});
 assert.deepEqual(damOtherSpawn.ranked.map(x=>x.id),['exit-b']);
 const longbow=rankExitCandidates(observations,{map:'长弓溪谷',mode:'normal',season:'S12',spawnPointId:'longbow-north'});
 assert.deepEqual(longbow.ranked.map(x=>[x.id,x.count]),[['exit-c',2],['exit-d',1]]);
 const az3=rankExitCandidates(observations,{map:'AZ3核电站',mode:'normal',season:'S12',spawnPointId:'az3-east'});
 assert.deepEqual(az3.ranked.map(x=>x.id),['exit-e','exit-f']);
 const otherMode=rankExitCandidates(observations,{map:'零号大坝',mode:'confidential',season:'S12',spawnPointId:'dam-west'});
 assert.equal(otherMode.sampleCount,0);
});
