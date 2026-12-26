import test from 'node:test';
import assert from 'node:assert/strict';
import './loot-observation.js';
import './loot-split.js';
const api=globalThis.NovaLootObservation,split=globalThis.NovaLootSplit.splitDataset;
function item(id,label,image){return api.createObservation({image:image||'data:image/webp;base64,'+id,width:256,height:160},{id,label,map:'Zero Dam',mode:'normal',season:'S12',capturedAt:100});}
test('split is deterministic and produces an integrity manifest',()=>{
 const data=api.createDataset(Array.from({length:40},(_,i)=>item('id'+i,['gold','red','other','uncertain'][i%4])));
 const a=split(data,{seed:'fixed'}),b=split(data,{seed:'fixed'});
 assert.deepEqual(a.assignments,b.assignments);
 assert.equal(Object.keys(a.assignments).length,40);
 assert.equal(a.schema,'nova-loot-split-manifest-v1');
 assert.ok(a.counts.train+a.counts.validation+a.counts.test===40);
});
test('identical screenshots never cross train validation and test',()=>{
 const data=api.createDataset([item('a','gold','data:image/webp;base64,SAME'),item('b','red','data:image/webp;base64,SAME'),...Array.from({length:30},(_,i)=>item('x'+i,['gold','red','other'][i%3]))]);
 const result=split(data,{seed:'duplicates'});
 assert.equal(result.assignments.a,result.assignments.b);
 assert.equal(result.uniqueImageGroups,31);
});
test('small and empty datasets produce explicit warnings',()=>{
 const empty=split(api.createDataset([]));
 assert.ok(empty.warnings.some(x=>x.includes('为空')||x.includes('少于20')));
 const small=split(api.createDataset([item('a','gold')]));
 assert.ok(small.warnings.some(x=>x.includes('少于20')));
 assert.ok(small.warnings.some(x=>x.includes('集为空')));
});
test('manifest preserves every sample id and reports missing class coverage',()=>{
 const data=api.createDataset(Array.from({length:24},(_,i)=>item('z'+i,'gold')));
 const result=split(data);
 assert.deepEqual(Object.keys(result.assignments).sort(),data.observations.map(x=>x.id).sort());
 assert.ok(result.warnings.some(x=>x.includes('缺少 red')));
 assert.match(result.disclaimer,/不训练模型/);
});
