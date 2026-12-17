import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {validateHistory,recordObservation,summarize}=require('./raid-exit-history.js');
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

test('supercritical history cannot be recorded outside AZ3',()=>{
 const invalid=context('raid-supercritical',{mode:'supercritical'});
 assert.throws(()=>recordObservation([],invalid,{recordedAt:300}),/无效的本局出生点/);
});
