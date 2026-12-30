import test from 'node:test';
import assert from 'node:assert/strict';
import './loot-observation.js';
const api=globalThis.NovaLootObservation;
const sample={image:'data:image/webp;base64,AAAA',width:128,height:96};
test('creates human-labelled gold and red observations without prices',()=>{
  const gold=api.createObservation(sample,{id:'g1',label:'gold',map:'零号大坝',mode:'normal',season:'S12',capturedAt:100});
  const red=api.createObservation(sample,{id:'r1',label:'red',map:'AZ3核电站',mode:'supercritical',season:'S12',capturedAt:101});
  assert.equal(gold.labelSource,'human');assert.equal(gold.label,'gold');assert.equal(red.label,'red');
  assert.equal('price' in gold,false);
  assert.deepEqual(api.validateDataset(api.createDataset([gold,red])),{ok:true,count:2});
});
test('requires explicit human label and rejects unknown labels',()=>{
  assert.throws(()=>api.createObservation(sample,{label:'maybe'}),/必须选择/);
  const item=api.createObservation(sample,{id:'x',label:'uncertain'});
  item.labelSource='model';
  assert.equal(api.validateDataset(api.createDataset([])).ok,true);
  assert.equal(api.validateDataset({schema:api.SCHEMA,observations:[item]}).reason,'invalid-human-label');
});
test('rejects duplicate IDs, oversized samples, invalid dimensions and wrong MIME',()=>{
  const item=api.createObservation(sample,{id:'same',label:'other'});
  assert.equal(api.validateDataset({schema:api.SCHEMA,observations:[item,item]}).reason,'invalid-or-duplicate-id');
  assert.throws(()=>api.createObservation({...sample,image:'data:image/png;base64,AAAA'},{label:'gold'}));
  assert.throws(()=>api.createObservation({...sample,width:2048},{label:'gold'}));
  assert.equal(api.validateDataset({schema:api.SCHEMA,observations:[{...item,image:'data:image/webp;base64,'+'a'.repeat(2_000_001)}]}).reason,'invalid-image-data');
});
test('crop rejects missing video and out-of-bounds selection before touching browser APIs',()=>{
  assert.throws(()=>api.captureCrop(null,{x:0,y:0,w:1,h:1}),/尚未就绪/);
  assert.throws(()=>api.captureCrop({videoWidth:100,videoHeight:100},{x:.9,y:.9,w:.2,h:.2}),/区域无效/);
});
