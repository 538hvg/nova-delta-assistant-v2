import test from 'node:test';
import assert from 'node:assert/strict';
import './auto-visit-tracker.js';

const create=globalThis.NovaAutoVisitTracker.createAutoVisitTracker;
const player=(capturedAt=1000,confidence=.9)=>({x:.5,y:.5,layerId:'floor-a',coordinateImageKey:'image-a',capturedAt,confidence,source:'PC游戏画面'});
const points=[
  {id:'loot',type:'loot',x:.505,y:.5,layerId:'floor-a',coordinateImageKey:'image-a',autoVisitEligible:true},
  {id:'key',type:'key',x:.51,y:.5,layerId:'floor-a',coordinateImageKey:'image-a',autoVisitEligible:true},
  {id:'extract',type:'extract',x:.5,y:.5,layerId:'floor-a',coordinateImageKey:'image-a',autoVisitEligible:false}
];

test('auto visit requires repeated high-confidence proximity observations',()=>{
  const tracker=create();
  assert.deepEqual(tracker.observe(player(1000),points,[],1000),[]);
  assert.deepEqual(tracker.observe(player(1200),points,[],1200),[]);
  assert.deepEqual(tracker.observe(player(1400),points,[],1400),[],'brief pass-by must not count as searched');
  assert.deepEqual(tracker.observe(player(1600),points,[],1600),[]);
  assert.deepEqual(tracker.observe(player(1800),points,[],1800),[]);
  assert.deepEqual(tracker.observe(player(2200),points,[],2200),['loot'],'stable dwell plus repeated frames confirms visit');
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
  for(const at of [1000,1200,1400,1600,1800]) assert.deepEqual(tracker.observe(player(at),points,['loot'],at),[]);
  assert.deepEqual(tracker.observe(player(2200),points,['loot'],2200),['key'],'the next eligible point still requires the full confirmation and dwell window');
  tracker.reset();
  assert.deepEqual(tracker.observe({...player(1600),x:.8},points,[],1600),[]);
});

test('manual estimates cannot trigger automatic visit completion',()=>{
  const tracker=create();
  for(const at of [1000,1300,1600,1900,2200,2500]){
    assert.deepEqual(tracker.observe({...player(at),source:'人工点选',confidence:.99},points,[],at),[]);
  }
});

test('a tracking gap restarts the dwell window',()=>{
  const tracker=create();
  assert.deepEqual(tracker.observe(player(1000),points,[],1000),[]);
  assert.deepEqual(tracker.observe(player(1200),points,[],1200),[]);
  assert.deepEqual(tracker.observe(player(1400),points,[],1400),[]);
  assert.deepEqual(tracker.observe(player(2400),points,[],2400),[]);
  assert.deepEqual(tracker.observe(player(2600),points,[],2600),[]);
  assert.deepEqual(tracker.observe(player(2800),points,[],2800),[]);
  assert.deepEqual(tracker.observe(player(3000),points,[],3000),[]);
  assert.deepEqual(tracker.observe(player(3200),points,[],3200),[]);
  assert.deepEqual(tracker.observe(player(3400),points,[],3400),[]);
  assert.deepEqual(tracker.observe(player(3600),points,[],3600),['loot'],'the dwell timer restarts after the tracking gap');
});

test('stale telemetry interrupts auto-visit dwell and recovery starts a fresh window',()=>{
  const tracker=create();
  for(const at of [1000,1200,1400]) assert.deepEqual(tracker.observe(player(at),points,[],at),[]);
  assert.deepEqual(tracker.observe(player(1600),points,[],4001),[],
    'a stale frame must clear the in-progress candidate');
  for(const at of [4200,4400,4600,4800,5000,5200]){
    assert.deepEqual(tracker.observe(player(at),points,[],at),[],
      'fresh recovery frames must not inherit the pre-loss dwell timer');
  }
  assert.deepEqual(tracker.observe(player(5400),points,[],5400),['loot'],
    'only a complete new dwell window may confirm the visit');
});

test('auto visit only considers explicitly eligible individual points',()=>{
  const tracker=create();
  const ineligible=points.map(p=>({...p,autoVisitEligible:false}));
  for(const at of [1000,1300,1600,1900,2200,2500]) assert.deepEqual(tracker.observe(player(at),ineligible,[],at),[]);
  const eligible=points.map(p=>({...p,autoVisitEligible:p.id==='loot'}));
  for(const at of [3000,3300,3600,3900,4200]){
    const result=tracker.observe(player(at),eligible,[],at);
    if(at<4200)assert.deepEqual(result,[]);
    else assert.deepEqual(result,['loot']);
  }
});


test('auto visit tolerates small PC-to-phone clock skew but rejects implausibly future telemetry',()=>{
  const tracker=create();
  const futurePlayer=(capturedAt)=>({...player(capturedAt),capturedAt});
  for(const at of [1000,1200,1400,1600,1800]){
    assert.deepEqual(tracker.observe(futurePlayer(at+400),points,[],at),[]);
  }
  assert.deepEqual(tracker.observe(futurePlayer(2200+400),points,[],2200),['loot'],
    'a consistent 400ms clock offset must not reset dwell confirmations');
  tracker.reset();
  for(const at of [3000,3200,3400,3600,3800,4000]){
    assert.deepEqual(tracker.observe(futurePlayer(at+1200),points,[],at),[],
      'timestamps more than one second in the future must be rejected');
  }
});

test('auto visit rejects impossible normalized coordinates and confidence values',()=>{
  const tracker=create();
  const invalidPlayers=[
    {...player(1000),x:-0.01},
    {...player(1000),y:1.01},
    {...player(1000),x:NaN},
    {...player(1000),confidence:1.01}
  ];
  for(const invalid of invalidPlayers){
    for(const at of [1000,1300,1600,1900,2200,2500]){
      assert.deepEqual(tracker.observe({...invalid,capturedAt:at},points,[],at),[]);
    }
  }
  const invalidPoint=points.map(point=>({...point,x:1.2}));
  for(const at of [3000,3300,3600,3900,4200,4500]) assert.deepEqual(tracker.observe(player(at),invalidPoint,[],at),[]);
});
test('equidistant eligible targets never auto-mark an arbitrary point',()=>{
  const tracker=create();
  const tied=[
    {...points[0],x:.495,y:.5},
    {...points[1],x:.505,y:.5}
  ];
  for(const at of [1000,1200,1400,1600,1800,2000,2200]){
    assert.deepEqual(tracker.observe(player(at),tied,[],at),[],
      'ambiguous nearest targets must remain unvisited until location evidence distinguishes them');
  }
});
test('duplicate eligible point IDs cannot be auto-marked as one visit',()=>{
  const tracker=create();
  const duplicated=[
    {...points[0],x:.501,y:.5},
    {...points[0],x:.51,y:.5}
  ];
  for(const at of [1000,1200,1400,1600,1800,2000,2200]){
    assert.deepEqual(tracker.observe(player(at),duplicated,[],at),[],
      'duplicate IDs make the target identity ambiguous even when one copy is nearer');
  }
});

test('an extraction can never be auto-marked visited, even if misconfigured as eligible',()=>{
  const tracker=create();
  const extraction={...points[2],autoVisitEligible:true};
  for(const at of [1000,1200,1400,1600,1800,2000,2200]){
    assert.deepEqual(tracker.observe(player(at),[extraction],[],at),[],
      'the selected extraction must remain a route endpoint, never an auto-visited loot objective');
  }
});
