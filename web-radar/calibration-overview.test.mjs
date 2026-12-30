import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context={};
vm.runInNewContext(fs.readFileSync(new URL('./calibration-overview.js',import.meta.url),'utf8'),context);
const summarize=context.NovaCalibrationOverview.summarizeCalibrationCoverage;

test('reports all manifest layers and keeps fitted separate from independently reviewable',()=>{
 const layers=[{id:'dam-1f',map:'零号大坝',floor:'1F'},{id:'dam-2f',map:'零号大坝',floor:'2F'},{id:'az3-1f',map:'AZ3核电站',floor:'1F'}];
 const states={'零号大坝':{calibrationSets:{
  'dam-1f':{signature:'sha:a',pairs:[1,2,3,4],validationPairs:[1,2,3,4],transform:{rms:.001}},
  'dam-2f':{signature:'sha:b',pairs:[1,2,3,4],validationPairs:[1],transform:{rms:.001}}
 }}};
 const rows=summarize(states,layers);
 const dam=rows.find(x=>x.map==='零号大坝');
 assert.equal(dam.expectedLayers,2);
 assert.equal(dam.fittedLayers,2);
 assert.equal(dam.reviewableLayers,1);
 assert.equal(dam.pendingLayers,0);
 assert.equal(rows.find(x=>x.map==='AZ3核电站').pendingLayers,1);
});

test('does not claim calibration for missing transforms or missing signatures',()=>{
 const layers=[{id:'layer-a',map:'长弓溪谷',floor:'1F'}];
 const states={'长弓溪谷':{calibrationSets:{'layer-a':{signature:'',pairs:[1,2,3,4],validationPairs:[1,2,3,4],transform:null}}}};
 const row=summarize(states,layers)[0];
 assert.equal(row.fittedLayers,0);
 assert.equal(row.reviewableLayers,0);
 assert.equal(row.layers[0].signaturePresent,false);
});

test('includes base-map calibration separately and tolerates absent workspace state',()=>{
 const rows=summarize({},[{id:'b1',map:'巴克什'}]);
 assert.equal(rows[0].base.hasFit,false);
 assert.equal(rows[0].expectedLayers,1);
 assert.equal(rows[0].pendingLayers,1);
});

test('includes all six known maps even when a map has no registered floor layers yet',()=>{
 const rows=summarize({},[],['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站']);
 assert.equal(rows.length,6);
 const space=rows.find(x=>x.map==='航天基地');
 assert.equal(space.expectedLayers,0);
 assert.equal(space.fittedLayers,0);
});
