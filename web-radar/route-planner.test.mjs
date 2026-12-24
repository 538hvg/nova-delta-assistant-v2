import test from 'node:test';
import assert from 'node:assert/strict';
import './route-planner.js';

const api=globalThis.NovaRoutePlanner;

test('nearest-neighbour route visits each target once and improves route ordering',()=>{
  const points=[{id:'a',x:8,y:0},{id:'b',x:1,y:0},{id:'c',x:2,y:0}];
  const route=api.buildRoute(points,{x:0,y:0});
  assert.deepEqual(route.map(p=>p.id),['b','c','a']);
  assert.equal(new Set(route.map(p=>p.id)).size,3);
});

test('route length includes origin and each consecutive segment',()=>{
  assert.equal(api.routeLength({x:0,y:0},[{x:3,y:4},{x:6,y:8}]),10);
});

test('routeForLayer rejects missing IDs and points from another floor',()=>{
  const points=[{id:'a',layerId:'1f'},{id:'b',layerId:'2f'}];
  assert.deepEqual(api.routeForLayer(['a'],points,'1f'),['a']);
  assert.deepEqual(api.routeForLayer(['a','b'],points,'1f'),[]);
  assert.deepEqual(api.routeForLayer(['missing'],points,'1f'),[]);
  assert.deepEqual(api.routeForLayer('a',points,'1f'),[]);
});

test('routeForLayer treats the base map as its own layer only',()=>{
  const points=[{id:'base'},{id:'floor',layerId:'1f'}];
  assert.deepEqual(api.routeForLayer(['base'],points,''),['base']);
  assert.deepEqual(api.routeForLayer(['floor'],points,''),[]);
});

test('overview sheets are not eligible for physical floor navigation',()=>{
  assert.equal(api.isFloorNavigationLayer({building:'全图总览',floor:'总览'}),false);
  assert.equal(api.isFloorNavigationLayer({building:'全图分层',floor:'总览'}),false);
  assert.equal(api.isFloorNavigationLayer({building:'雷达站',floor:'1F'}),true);
  assert.equal(api.isFloorNavigationLayer({building:'雷达站',floor:'B1'}),true);
  assert.equal(api.isFloorNavigationLayer(null),false);
});

test('buildLayerPath uses only verified cross-floor transitions and shortest cost',()=>{
  const nodes=[
    {id:'start',layerId:'1f'},
    {id:'stairs',layerId:'2f'},
    {id:'lift',layerId:'2f'},
    {id:'goal',layerId:'3f'}
  ];
  const edges=[
    {id:'unverified',from:'start',to:'goal',cost:1,verified:false},
    {id:'stairs-up',from:'start',to:'stairs',cost:4,verified:true},
    {id:'stairs-down',from:'stairs',to:'goal',cost:4,verified:true},
    {id:'lift-up',from:'start',to:'lift',cost:2,verified:true},
    {id:'lift-down',from:'lift',to:'goal',cost:2,verified:true}
  ];
  const result=api.buildLayerPath(nodes,edges,'start','goal');
  assert.equal(result.totalCost,4);
  assert.deepEqual(result.nodes.map(n=>n.id),['start','lift','goal']);
  assert.deepEqual(result.nodes.map(n=>n.viaTransition),[null,'lift-up','lift-down']);
});

test('buildLayerPath respects one-way cross-floor transitions',()=>{
  const nodes=[{id:'lower',layerId:'1f'},{id:'upper',layerId:'2f'}];
  const oneWay=[{id:'stairs-up',from:'lower',to:'upper',cost:1,verified:true,oneWay:true}];
  assert.equal(api.buildLayerPath(nodes,oneWay,'lower','upper').totalCost,1);
  assert.equal(api.buildLayerPath(nodes,oneWay,'upper','lower'),null);
  const bidirectional=[{id:'stairs',from:'lower',to:'upper',cost:1,verified:true,oneWay:false}];
  assert.equal(api.buildLayerPath(nodes,bidirectional,'upper','lower').totalCost,1);
});

test('buildLayerPath fails closed on malformed direction and nonpositive connector cost',()=>{
  const nodes=[{id:'lower',layerId:'1f'},{id:'upper',layerId:'2f'}];
  assert.equal(api.buildLayerPath(nodes,[{id:'bad-direction',from:'lower',to:'upper',cost:1,verified:true,oneWay:'true'}],'upper','lower'),null);
  assert.equal(api.buildLayerPath(nodes,[{id:'zero-cost',from:'lower',to:'upper',cost:0,verified:true}],'lower','upper'),null);
  assert.equal(api.buildLayerPath(nodes,[{id:'negative-cost',from:'lower',to:'upper',cost:-1,verified:true}],'lower','upper'),null);
});

test('buildLayerPath ignores missing, oversized, and duplicate transition IDs',()=>{
  const nodes=[{id:'a',layerId:'1f'},{id:'b',layerId:'2f'}];
  assert.equal(api.buildLayerPath(nodes,[{from:'a',to:'b',cost:1,verified:true}],'a','b'),null);
  assert.equal(api.buildLayerPath(nodes,[{id:'x'.repeat(129),from:'a',to:'b',cost:1,verified:true}],'a','b'),null);
  const duplicates=[
    {id:'same',from:'a',to:'b',cost:1,verified:true},
    {id:'same',from:'a',to:'b',cost:2,verified:true}
  ];
  assert.equal(api.buildLayerPath(nodes,duplicates,'a','b'),null);
});

test('buildLayerPath ignores self-links and keeps transition IDs traceable',()=>{
  const nodes=[{id:'a',layerId:'1f'},{id:'b',layerId:'2f'}];
  const result=api.buildLayerPath(nodes,[
    {id:'self',from:'a',to:'a',cost:0,verified:true},
    {id:'valid',from:'a',to:'b',cost:3,verified:true}
  ],'a','b');
  assert.equal(result.totalCost,3);
  assert.equal(result.nodes[1].viaTransition,'valid');
});

test('buildLayerPath returns null when no verified cross-floor path exists',()=>{
  const nodes=[{id:'a',layerId:'1f'},{id:'b',layerId:'2f'}];
  assert.equal(api.buildLayerPath(nodes,[{from:'a',to:'b',cost:1,verified:false}],'a','b'),null);
});

test('buildLayerPath ignores invalid costs and same-floor edges',()=>{
  const nodes=[{id:'a',layerId:'1f'},{id:'same',layerId:'1f'},{id:'b',layerId:'2f'}];
  const edges=[
    {from:'a',to:'same',cost:0,verified:true},
    {from:'a',to:'b',cost:-1,verified:true},
    {from:'a',to:'b',cost:Infinity,verified:true}
  ];
  assert.equal(api.buildLayerPath(nodes,edges,'a','b'),null);
});

test('buildLayerPath rejects malformed or ambiguous node collections',()=>{
  assert.equal(api.buildLayerPath(null,[],'a','b'),null);
  assert.equal(api.buildLayerPath([{id:'a',layerId:'1f'},{id:'a',layerId:'2f'}],[],'a','a'),null);
  assert.equal(api.buildLayerPath([{id:'a'}],[],'a','a'),null);
  assert.equal(api.buildLayerPath([{id:'a',layerId:'1f'}],[],'a','missing'),null);
});


test('buildRoute keeps an explicitly selected extraction point as the final stop',()=>{
  const points=[
    {id:'loot-near',type:'loot',x:1,y:0},
    {id:'loot-far',type:'loot',x:9,y:0},
    {id:'extract',type:'extract',x:10,y:0}
  ];
  const route=api.buildRoute(points,{x:0,y:0},'extract');
  assert.deepEqual(route.map(p=>p.id),['loot-near','loot-far','extract']);
  assert.equal(route.at(-1).type,'extract');
});

test('buildRoute excludes alternative extraction points when one endpoint is selected',()=>{
  const points=[
    {id:'loot',type:'loot',x:1,y:0},
    {id:'alternate-extract',type:'extract',x:2,y:0},
    {id:'selected-extract',type:'extract',x:3,y:0}
  ];
  const route=api.buildRoute(points,{x:0,y:0},'selected-extract');
  assert.deepEqual(route.map(point=>point.id),['loot','selected-extract']);
  assert.equal(route.at(-1).id,'selected-extract');
});

test('buildRoute refuses an endpoint that is not an extraction point',()=>{
  const points=[{id:'loot',type:'loot',x:1,y:0}];
  assert.deepEqual(api.buildRoute(points,{x:0,y:0},'loot'),[]);
  assert.deepEqual(api.buildRoute(points,{x:0,y:0},'missing'),[]);
});

test('buildRoute with no explicit endpoint preserves existing behavior',()=>{
  const points=[{id:'a',x:8,y:0},{id:'b',x:1,y:0},{id:'c',x:2,y:0}];
  assert.deepEqual(api.buildRoute(points,{x:0,y:0}).map(p=>p.id),['b','c','a']);
});

test('route planning prioritizes valuable and card points only within a bounded detour',()=>{
  const near=[{id:'ordinary',category:'other',x:0.01,y:0},{id:'valuable',category:'valuable',x:0.02,y:0},{id:'card',category:'card',x:0.025,y:0},{id:'outdoor',category:'outdoor',x:0.03,y:0}];
  const route=api.buildRoute(near,{x:0,y:0});
  assert.equal(route[0].id,'valuable');
  assert.equal(route[1].id,'card');
  assert.equal(route[2].id,'outdoor');
  const far=[{id:'near-ordinary',category:'other',x:0.01,y:0},{id:'far-valuable',category:'valuable',x:0.9,y:0}];
  assert.equal(api.buildRoute(far,{x:0,y:0})[0].id,'near-ordinary','a distant valuable point must not force a large detour');
});
test('key points share the card priority tier and unknown categories remain lowest',()=>{
  assert.equal(api.priorityRank({type:'key',category:'other'}),1);
  assert.equal(api.priorityRank({type:'loot',category:'card'}),1);
  assert.equal(api.priorityRank({type:'loot',category:'unknown'}),4);
  const route=api.buildRoute([
    {id:'unknown',category:'unknown',x:.01,y:0},
    {id:'ordinary',category:'other',x:.02,y:0},
    {id:'key',type:'key',category:'other',x:.03,y:0}
  ],{x:0,y:0});
  assert.deepEqual(route.map(point=>point.id),['key','ordinary','unknown']);
});

test('route priority order is not reversed by distance optimization',()=>{
  const points=[
    {id:'other',category:'other',x:0.01,y:0},
    {id:'valuable',category:'valuable',x:0.02,y:0},
    {id:'valuable-2',category:'valuable',x:0.03,y:0}
  ];
  const route=api.buildRoute(points,{x:0,y:0});
  const ranks=route.map(api.priorityRank);
  assert.deepEqual(ranks,[0,0,3]);
});
