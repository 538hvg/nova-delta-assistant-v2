import test from 'node:test';
import assert from 'node:assert/strict';
import './auto-visit-tracker.js';

const create=globalThis.NovaAutoVisitTracker.createAutoVisitTracker;
const player=(capturedAt=1000,confidence=.9)=>({x:.5,y:.5,layerId:'floor-a',coordinateImageKey:'image-a',capturedAt,confidence});
const points=[
  {id:'loot',type:'loot',x:.505,y:.5,layerId:'floor-a',coordinateImageKey:'image-a'},
  {id:'key',type:'key',x:.51,y:.5,layerId:'floor-a',coordinateImageKey:'image-a'},
  {id:'extract',type:'extract',x:.5,y:.5,layerId:'floor-a',coordinateImageKey:'image-a'}
];

test('auto visit requires repeated high-confidence proximity observations',()=>{
  const tracker=create();
  assert.deepEqual(tracker.observe(player(1000),points,[],1000),[]);
  assert.deepEqual(tracker.observe(player(1200),points,[],1200),[]);
  assert.deepEqual(tracker.observe(player(1400),points,[],1400),['loot']);
});

test('auto visit ignores low confidence, stale, wrong image, wrong floor and extraction points',()=>{
  const tracker=create();
  assert.deepEqual(tracker.observe(player(1000,.6),points,[],1000),[]);
  assert.deepEqual(tracker.observe(player(1000),points.map(p=>({...p,coordinateImageKey:'other'})),[],1000),[]);
  assert.deepEqual(tracker.observe({...player(1000),layerId:'floor-b'},points,[],1000),[]);
  assert.deepEqual(tracker.observe(player(1000),[points[2]],[],1000),[]);
  assert.deepEqual(tracker.observe(player(0),points,[],3000),[]);
});

test('auto visit respects already visited points and resets after leaving the radius',()=>{
  const tracker=create();
  assert.deepEqual(tracker.observe(player(1000),points,['loot'],1000),[]);
  assert.deepEqual(tracker.observe(player(1200),points,['loot'],1200),[]);
  assert.deepEqual(tracker.observe(player(1400),points,['loot'],1400),['key']);
  tracker.reset();
  assert.deepEqual(tracker.observe({...player(1600),x:.8},points,[],1600),[]);
});
