import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {applyBulkPatch,normalizePatch}=require('./point-bulk-edit.js');

test('bulk patch changes only selected points and preserves coordinates and unrelated metadata',()=>{
 const points=[{id:'a',x:.1,y:.2,name:'A',notes:'keep'},{id:'b',x:.3,y:.4,name:'B'},{id:'c',x:.5,y:.6,name:'C'}];
 const result=applyBulkPatch(points,['a','c'],{verification:'community',floor:'1F'});
 assert.equal(result.changedCount,2);
 assert.deepEqual(result.changedIds,['a','c']);
 assert.deepEqual(result.points.map(p=>p.name),['A','B','C']);
 assert.deepEqual(result.points.map(p=>[p.x,p.y]),[[.1,.2],[.3,.4],[.5,.6]]);
 assert.equal(result.points[0].notes,'keep');
 assert.equal(points[0].verification,undefined,'input must remain immutable');
});
test('duplicate selected IDs are applied once and missing IDs are reported',()=>{
 const result=applyBulkPatch([{id:'a',name:'old'}],['a','a','missing'],{name:'new'});
 assert.equal(result.selectedCount,2);
 assert.equal(result.matchedCount,1);
 assert.equal(result.changedCount,1);
 assert.deepEqual(result.missingIds,['missing']);
});
test('empty patch and empty selection are rejected',()=>{
 assert.throws(()=>applyBulkPatch([{id:'a'}],['a'],{}),/至少填写/);
 assert.throws(()=>applyBulkPatch([{id:'a'}],[],{name:'x'}),/至少选择/);
});
test('coordinates, identity, image keys, and relation fields cannot be bulk-edited',()=>{
 for(const key of ['id','x','y','coords','coordinateImageKey','layerId','routeGraphs','pointTombstones']){
  assert.throws(()=>normalizePatch({[key]:'bad'}),/不允许批量修改字段/);
 }
});
test('auto-visit eligibility requires a boolean',()=>{
 assert.throws(()=>normalizePatch({autoVisitEligible:'true'}),/布尔值/);
 assert.deepEqual(normalizePatch({autoVisitEligible:false}),{autoVisitEligible:false});
});
test('only text and the explicit boolean field are accepted',()=>{
 assert.throws(()=>normalizePatch({name:{text:'bad'}}),/只能设置为文本/);
 assert.throws(()=>normalizePatch([]),/必须是对象/);
});
test('unchanged patches do not create replacement point objects',()=>{
 const point={id:'a',name:'same'};
 const result=applyBulkPatch([point],['a'],{name:'same'});
 assert.equal(result.changedCount,0);
 assert.equal(result.points[0],point);
});

test('bulk editing cannot promote points to in-game verified status',()=>{
 assert.throws(()=>applyBulkPatch([{id:'a',name:'A'}],['a'],{verification:'verified'}),/不能将点位标记为已实测/);
 assert.equal(applyBulkPatch([{id:'a',name:'A',verification:'verified'}],['a'],{verification:'community'}).points[0].verification,'community','bulk downgrade remains available');
});

test('bulk edit validates enumerated metadata values',()=>{
 for(const patch of [{verification:'trusted'},{category:'weapon'},{mode:'ranked'},{spawnBehavior:'always'}])assert.throws(()=>normalizePatch(patch),/取值无效/);
 assert.deepEqual(normalizePatch({verification:'community',category:'valuable',mode:'normal',spawnBehavior:'random'}),{verification:'community',category:'valuable',mode:'normal',spawnBehavior:'random'});
});
