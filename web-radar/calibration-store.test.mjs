import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context={};
vm.runInNewContext(fs.readFileSync(new URL('./calibration-store.js',import.meta.url),'utf8'),context);
const store=context.NovaCalibrationStore;

test('calibration resets when exact image signature changes',()=>{
 const state={};
 let slot=store.getCalibrationSlot(state,'__base__','overview:image-A');
 slot.pairs.push({sx:1,sy:1,tx:.1,ty:.1});
 slot.transform={a:1,b:0,c:0,d:0,e:1,f:0,rms:.001,pairs:3};
 slot=store.getCalibrationSlot(state,'__base__','overview:image-B');
 assert.equal(slot.pairs.length,0);
 assert.equal(slot.transform,null);
 assert.equal(slot.signature,'overview:image-B');
});

test('calibration remains stable for the same image and is isolated per layer',()=>{
 const state={};
 const a=store.getCalibrationSlot(state,'layer-a','sha:A');
 a.pairs.push({sx:.2,sy:.3,tx:.2,ty:.2});
 const same=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(same.pairs.length,1);
 const b=store.getCalibrationSlot(state,'layer-b','sha:B');
 assert.equal(b.pairs.length,0);
});

test('legacy calibration without an exact image identity is not reused',()=>{
 const state={calibrationPairs:[{sx:1,sy:1,tx:.2,ty:.2}],calibration:{rms:.01}};
 const base=store.getCalibrationSlot(state,'','');
 assert.equal(base.pairs.length,0);
 assert.equal(base.transform,null);
 assert.equal(base.signature,'');
 const floor=store.getCalibrationSlot(state,'floor-1','sha:floor');
 assert.equal(floor.pairs.length,0);
});

test('missing image identity blocks calibration without erasing the saved image-bound slot',()=>{
 const state={};
 const slot=store.getCalibrationSlot(state,'floor-1','sha:known');
 slot.pairs.push({sx:1,sy:1,tx:.1,ty:.1},{sx:2,sy:2,tx:.2,ty:.2},{sx:3,sy:3,tx:.3,ty:.3},{sx:4,sy:4,tx:.4,ty:.4});
 slot.transform={a:1,b:0,c:0,d:0,e:1,f:0,rms:.001,pairs:4};
 const blocked=store.getCalibrationSlot(state,'floor-1','');
 assert.equal(blocked.pairs.length,0);
 assert.equal(blocked.transform,null);
 assert.equal(blocked.signature,'');
 const restored=store.getCalibrationSlot(state,'floor-1','sha:known');
 assert.equal(restored.pairs.length,4);
 assert.equal(restored.transform.rms,.001);
});


test('invalid persisted anchors are discarded and invalidate their transform',()=>{
 const state={calibrationSets:{'layer-a':{signature:'sha:A',pairs:[
  {sx:.1,sy:.2,tx:.3,ty:.4},
  {sx:NaN,sy:.2,tx:.3,ty:.4},
  {sx:5000,sy:.2,tx:.3,ty:.4},
  null
 ],transform:{rms:.001}}}};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(slot.pairs.length,1);
 assert.equal(slot.transform,null);
});



test('pixel-space minimap anchors survive persistence while map UVs stay normalized',()=>{
 const state={};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 slot.pairs.push({sx:287,sy:193,tx:.73,ty:.64},{sx:18,sy:12,tx:.12,ty:.09});
 const restored=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(restored.pairs.length,2);
 assert.equal(restored.pairs[0].sx,287);
 assert.equal(restored.pairs[0].sy,193);
 assert.equal(restored.pairs[0].tx,.73);
});

test('inherited calibration slots cannot be reused',()=>{
 const inherited={signature:'sha:evil',pairs:[{sx:.1,sy:.2,tx:.3,ty:.4}],transform:{rms:0}};
 const state={calibrationSets:Object.create({evil:inherited})};
 const slot=store.getCalibrationSlot(state,'evil','sha:evil');
 assert.equal(slot.pairs.length,0);
 assert.equal(slot.transform,null);
 assert.equal(Object.getPrototypeOf(state.calibrationSets),null);
});


test('malformed persisted affine transforms are rejected without discarding valid anchors',()=>{
 const state={calibrationSets:{'layer-a':{signature:'sha:A',pairs:[{sx:.1,sy:.2,tx:.3,ty:.4},{sx:.2,sy:.3,tx:.4,ty:.5},{sx:.3,sy:.4,tx:.5,ty:.6},{sx:.4,sy:.5,tx:.6,ty:.7}],transform:{a:1,b:0,c:0,d:0,e:1,f:0,rms:'bad',pairs:4}}}};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(slot.pairs.length,4);
 assert.equal(slot.transform,null);
});

test('persisted transforms outside the accepted calibration error bound are rejected',()=>{
 const state={calibrationSets:{'layer-a':{signature:'sha:A',pairs:[{sx:1,sy:1,tx:.1,ty:.1},{sx:2,sy:2,tx:.2,ty:.2},{sx:3,sy:3,tx:.3,ty:.3},{sx:4,sy:4,tx:.4,ty:.4}],transform:{a:1,b:0,c:0,d:0,e:1,f:0,rms:.2,pairs:4}}}};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(slot.transform,null);
});


test('singular persisted affine transforms are rejected while anchors remain available',()=>{
 const state={calibrationSets:{'layer-a':{signature:'sha:A',pairs:[
  {sx:10,sy:10,tx:.1,ty:.1},
  {sx:20,sy:10,tx:.2,ty:.1},
  {sx:10,sy:20,tx:.1,ty:.2},
  {sx:20,sy:20,tx:.2,ty:.2}
 ],transform:{a:1,b:2,c:2,d:4,e:4,f:8,rms:.001,pairs:4}}}};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(slot.pairs.length,4);
 assert.equal(slot.transform,null);
});

test('persisted three-anchor affine transforms are rejected while four anchors remain available',()=>{
 const state={calibrationSets:{'layer-a':{signature:'sha:A',pairs:[
  {sx:10,sy:10,tx:.1,ty:.1},{sx:20,sy:10,tx:.2,ty:.1},{sx:10,sy:20,tx:.1,ty:.2}
 ],transform:{a:1,b:0,c:0,d:0,e:1,f:0,rms:.001,pairs:3}}}};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(slot.pairs.length,3);
 assert.equal(slot.transform,null);
});


test('independent validation anchors persist separately and are cleared on image identity change',()=>{
 const state={};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 slot.pairs.push({sx:10,sy:10,tx:.1,ty:.1},{sx:20,sy:10,tx:.2,ty:.1},{sx:10,sy:20,tx:.1,ty:.2},{sx:20,sy:20,tx:.2,ty:.2});
 slot.validationPairs.push({sx:30,sy:30,tx:.3,ty:.3});
 const restored=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(restored.pairs.length,4);
 assert.equal(restored.validationPairs.length,1);
 const changed=store.getCalibrationSlot(state,'layer-a','sha:B');
 assert.equal(changed.pairs.length,0);
 assert.equal(changed.validationPairs.length,0);
 assert.equal(changed.transform,null);
});
test('invalid persisted independent validation anchors are discarded',()=>{
 const state={calibrationSets:{'layer-a':{signature:'sha:A',pairs:[],validationPairs:[
  {sx:10,sy:10,tx:.1,ty:.1},{sx:-1,sy:10,tx:.2,ty:.2},null
 ],transform:null}}};
 const slot=store.getCalibrationSlot(state,'layer-a','sha:A');
 assert.equal(slot.validationPairs.length,1);
});
