import test from 'node:test';
import assert from 'node:assert/strict';
import './walkable-route-graph.js';
import './route-path-builder.js';
const build=globalThis.NovaRoutePathBuilder.buildObjectivePath;
const api=globalThis.NovaWalkableRouteGraph;
function graph(){return {schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img'},nodes:[
{id:'spawn',x:.1,y:.1,layerId:'',coordinateImageKey:'img',source:'test'},
{id:'road',x:.4,y:.1,layerId:'',coordinateImageKey:'img',source:'test'},
{id:'loot',x:.7,y:.1,layerId:'',coordinateImageKey:'img',source:'test'},
{id:'exit',x:.9,y:.1,layerId:'',coordinateImageKey:'img',source:'test'}],
edges:[{id:'sr',from:'spawn',to:'road',kind:'walk',verified:true,cost:.3},{id:'rl',from:'road',to:'loot',kind:'walk',verified:true,cost:.3},{id:'le',from:'loot',to:'exit',kind:'walk',verified:true,cost:.2}]};}
test('builds objective route with verified A* road nodes',()=>{const g=graph();const r=build(g,[{id:'loot'},{id:'exit'}],{id:'spawn'},api);assert.equal(r.status,'ok');assert.deepEqual(r.pathNodes,['spawn','road','loot','exit']);assert.equal(r.startConnected,true);assert.equal(r.totalCost,.8)});
test('does not invent a link from live position absent from graph',()=>{const r=build(graph(),[{id:'loot'},{id:'exit'}],{id:'live-player'},api);assert.equal(r.status,'ok');assert.deepEqual(r.pathNodes,['loot','exit']);assert.equal(r.startConnected,false);assert.equal(r.needsStartConnection,true)});
test('fails when any objective is not represented by a graph node',()=>{const r=build(graph(),[{id:'unknown'},{id:'exit'}],null,api);assert.equal(r.status,'missing-node')});
test('fails closed when a verified road path is missing',()=>{const g=graph();g.edges=g.edges.slice(0,1);const r=build(g,[{id:'loot'},{id:'exit'}],{id:'spawn'},api);assert.equal(r.status,'unreachable');assert.equal(r.fromId,'spawn');assert.equal(r.toId,'loot')});
test('does not include a route start twice',()=>{const r=build(graph(),[{id:'spawn'},{id:'loot'},{id:'exit'}],{id:'spawn'},api);assert.deepEqual(r.pathNodes,['spawn','road','loot','exit'])});
test('reports no path if objective list is empty',()=>{assert.equal(build(graph(),[],null,api).status,'invalid')});

test('road-aware ordering minimizes verified path cost and keeps extraction last',()=>{
 const g={schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img'},
 nodes:[
 {id:'spawn',x:.1,y:.1,layerId:'',coordinateImageKey:'img',source:'test'},
 {id:'a',x:.8,y:.1,layerId:'',coordinateImageKey:'img',source:'test'},
 {id:'b',x:.2,y:.1,layerId:'',coordinateImageKey:'img',source:'test'},
 {id:'exit',x:.9,y:.1,layerId:'',coordinateImageKey:'img',source:'test'}],
 edges:[
 {id:'sb',from:'spawn',to:'b',kind:'walk',verified:true,cost:.1},
 {id:'sa',from:'spawn',to:'a',kind:'walk',verified:true,cost:.7},
 {id:'ba',from:'b',to:'a',kind:'walk',verified:true,cost:.6},
 {id:'be',from:'b',to:'exit',kind:'walk',verified:true,cost:.7},
 {id:'ae',from:'a',to:'exit',kind:'walk',verified:true,cost:.1}]};
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[{id:'a'},{id:'b'}],{id:'exit'},{id:'spawn'},[{id:'a'},{id:'b'},{id:'exit'}],api);
 assert.equal(result.status,'ok');
 assert.deepEqual(result.orderedPoints.map(p=>p.id),['b','a','exit']);
 assert.equal(result.pathNodes[0],'spawn');
 assert.equal(result.pathNodes.at(-1),'exit');
 assert.ok(Math.abs(result.totalCost-.8)<1e-9);
});
test('road-aware ordering fails closed when extraction is unreachable',()=>{
 const g=graph();g.edges=g.edges.filter(e=>e.id!=='le');
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[{id:'loot'}],{id:'exit'},{id:'spawn'},[{id:'loot'},{id:'exit'}],api);
 assert.equal(result.status,'unreachable');
 assert.equal(result.fromId,'loot');
 assert.equal(result.toId,'exit');
});

test('prioritizes valuable loot when its detour stays within the configured budget',()=>{
 const g={schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img'},
 nodes:['spawn','near','valuable','exit'].map(id=>({id,x:0,y:0,layerId:'',coordinateImageKey:'img',source:'test'})),
 edges:[
 {id:'sn',from:'spawn',to:'near',kind:'walk',verified:true,cost:.1},
 {id:'sv',from:'spawn',to:'valuable',kind:'walk',verified:true,cost:.2},
 {id:'nv',from:'near',to:'valuable',kind:'walk',verified:true,cost:.1},
 {id:'ve',from:'valuable',to:'exit',kind:'walk',verified:true,cost:.1},
 {id:'ne',from:'near',to:'exit',kind:'walk',verified:true,cost:.5}]};
 const targets=[{id:'near',type:'loot',category:'other'},{id:'valuable',type:'loot',category:'valuable'}];
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,targets,{id:'exit'},{id:'spawn'},targets,api);
 assert.equal(result.status,'ok');
 assert.deepEqual(result.orderedPoints.map(p=>p.id),['valuable','near','exit']);
});
test('does not make a long detour solely for a high-priority loot point',()=>{
 const g={schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img'},
 nodes:['spawn','near','valuable','exit'].map(id=>({id,x:0,y:0,layerId:'',coordinateImageKey:'img',source:'test'})),
 edges:[
 {id:'sn',from:'spawn',to:'near',kind:'walk',verified:true,cost:.1},
 {id:'sv',from:'spawn',to:'valuable',kind:'walk',verified:true,cost:2},
 {id:'nv',from:'near',to:'valuable',kind:'walk',verified:true,cost:1.9},
 {id:'ve',from:'valuable',to:'exit',kind:'walk',verified:true,cost:.1},
 {id:'ne',from:'near',to:'exit',kind:'walk',verified:true,cost:.5}]};
 const targets=[{id:'near',type:'loot',category:'other'},{id:'valuable',type:'loot',category:'valuable'}];
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,targets,{id:'exit'},{id:'spawn'},targets,api);
 assert.equal(result.status,'ok');
 assert.deepEqual(result.orderedPoints.map(p=>p.id),['near','valuable','exit']);
});
test('priority tiers use only catalog fields and keep extraction last',()=>{
 assert.equal(globalThis.NovaRoutePathBuilder.defaultPriority({type:'loot',category:'valuable'}),4);
 assert.equal(globalThis.NovaRoutePathBuilder.defaultPriority({type:'key',category:'other'}),3);
 assert.equal(globalThis.NovaRoutePathBuilder.defaultPriority({type:'loot',category:'outdoor'}),2);
 assert.equal(globalThis.NovaRoutePathBuilder.defaultPriority({type:'loot',category:'other'}),1);
 assert.equal(globalThis.NovaRoutePathBuilder.defaultPriority({type:'loot',category:'unknown'}),0);
 assert.equal(globalThis.NovaRoutePathBuilder.defaultPriority({type:'extract'}),-100);
});

test('live position snaps only to a nearby graph node on the exact same floor image',()=>{
 const graph={coordinateImageKeys:{L1:'image-one',L2:'image-two'},nodes:[
  {id:'a',x:.5,y:.5,layerId:'L1',coordinateImageKey:'image-one'},
  {id:'b',x:.501,y:.5,layerId:'L2',coordinateImageKey:'image-two'},
  {id:'c',x:.9,y:.9,layerId:'L1',coordinateImageKey:'image-one'}]};
 const found=globalThis.NovaRoutePathBuilder.findNearestGraphNode(graph,{x:.502,y:.5,layerId:'L1',coordinateImageKey:'image-one'},.01);
 assert.equal(found.node.id,'a');
 assert.ok(found.distance<.01);
 assert.equal(globalThis.NovaRoutePathBuilder.findNearestGraphNode(graph,{x:.502,y:.5,layerId:'L2',coordinateImageKey:'image-one'},.01),null);
 assert.equal(globalThis.NovaRoutePathBuilder.findNearestGraphNode(graph,{x:.7,y:.7,layerId:'L1',coordinateImageKey:'image-one'},.01),null);
});

test('keeps the selected extraction endpoint exactly once at the end even if targets contain it',()=>{
 const g=graph();
 const endpoint={id:'exit',type:'extract',name:'Selected exit'};
 const targets=[{id:'loot',type:'loot',category:'valuable'},endpoint,{id:'exit',type:'extract',name:'duplicate exit'}];
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,targets,endpoint,{id:'spawn'},targets,api);
 assert.equal(result.status,'ok');
 assert.deepEqual(result.orderedPoints.map(point=>point.id),['loot','exit']);
 assert.equal(result.orderedPoints.filter(point=>point.type==='extract').length,1);
 assert.equal(result.orderedPoints.at(-1),endpoint);
 assert.equal(result.pathNodes.at(-1),'exit');
});


test('automatic route eligibility rejects unverified, community, legacy, and mismatched image points',()=>{
 const eligible={id:'loot',type:'loot',x:0.4,y:0.6,verification:'verified',coordinateImageKey:'image-a',layerId:'L1',mode:'normal'};
 const check=globalThis.NovaRoutePathBuilder.isVerifiedRoutePoint;
 assert.equal(check(eligible,{imageKey:'image-a',layerId:'L1',mode:'normal'}),true);
 assert.equal(check({...eligible,verification:'community'},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,verification:'unverified'},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,coordinateImageKey:''},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,coordinateImageKey:'image-b'},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,layerId:'L2'},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,mode:'confidential'},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,x:NaN},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,x:1.01},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,y:-0.01},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,layerId:''},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check({...eligible,layerId:undefined},{imageKey:'image-a',layerId:'L1',mode:'normal'}),false);
 assert.equal(check(eligible,{layerId:'L1',mode:'normal'}),false);
 assert.equal(check(eligible,{imageKey:'image-a',mode:'normal'}),false);
 assert.equal(check(eligible,{imageKey:'image-a',layerId:'L1'}),false);
 assert.equal(check({...eligible,layerId:''},{imageKey:'image-a',layerId:'',mode:'normal'}),true,'the base map is a valid coordinate layer when its image identity is exact');
 assert.equal(check({...eligible,layerId:null},{imageKey:'image-a',layerId:'',mode:'normal'}),true,'legacy null layer IDs represent the base map');
});

test('road-aware routing rejects target points bound to stale floor image or mode',()=>{
 const g=graph();
 const staleImage={id:'loot',type:'loot',layerId:'',coordinateImageKey:'old-image'};
 const staleFloor={id:'loot',type:'loot',layerId:'1F',coordinateImageKey:'img'};
 const wrongMode={id:'loot',type:'loot',layerId:'',coordinateImageKey:'img',mode:'confidential'};
 const endpoint={id:'exit',type:'extract',layerId:'',coordinateImageKey:'img',mode:'normal'};
 assert.equal(globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[staleImage],endpoint,{id:'spawn'},[],api).status,'identity-mismatch');
 assert.equal(globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[staleFloor],endpoint,{id:'spawn'},[],api).status,'identity-mismatch');
 assert.equal(globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[wrongMode],endpoint,{id:'spawn'},[],api).status,'identity-mismatch');
});

test('ignores a route origin bound to a stale floor image or mode',()=>{
 const g=graph();
 const targets=[{id:'loot',type:'loot',layerId:'',coordinateImageKey:'img',mode:'normal'}];
 const endpoint={id:'exit',type:'extract',layerId:'',coordinateImageKey:'img',mode:'normal'};
 const staleOrigin={id:'spawn',layerId:'1F',coordinateImageKey:'upper-image',mode:'normal'};
 const wrongModeOrigin={id:'spawn',layerId:'',coordinateImageKey:'img',mode:'confidential'};
 const stale=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,targets,endpoint,staleOrigin,targets,api);
 const wrongMode=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,targets,endpoint,wrongModeOrigin,targets,api);
 assert.equal(stale.status,'ok');
 assert.equal(stale.startConnected,false);
 assert.equal(wrongMode.status,'ok');
 assert.equal(wrongMode.startConnected,false);
});


test('objective path rejects ordered points bound to stale floor image or mode',()=>{
 const g=graph();
 const staleImage={id:'loot',layerId:'',coordinateImageKey:'old-image',mode:'normal'};
 const staleFloor={id:'loot',layerId:'1F',coordinateImageKey:'img',mode:'normal'};
 const wrongMode={id:'loot',layerId:'',coordinateImageKey:'img',mode:'confidential'};
 for(const point of [staleImage,staleFloor,wrongMode]){
  const result=globalThis.NovaRoutePathBuilder.buildObjectivePath(g,[point],{id:'spawn'},api);
  assert.equal(result.status,'identity-mismatch');
  assert.equal(result.pointId,'loot');
 }
});


test('rejects objectives whose coordinates changed after the route graph was synchronized',()=>{
 const g=graph();
 const moved={id:'loot',type:'loot',x:.71,y:.1,layerId:'',coordinateImageKey:'img',mode:'normal'};
 const endpoint={id:'exit',type:'extract',x:.9,y:.1,layerId:'',coordinateImageKey:'img',mode:'normal'};
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[moved],endpoint,{id:'spawn'},[],api);
 assert.equal(result.status,'identity-mismatch');
 assert.equal(result.pointId,'loot');
});

test('rejects a moved extraction endpoint instead of routing to its old graph coordinate',()=>{
 const g=graph();
 const target={id:'loot',type:'loot',x:.7,y:.1,layerId:'',coordinateImageKey:'img',mode:'normal'};
 const movedExit={id:'exit',type:'extract',x:.91,y:.1,layerId:'',coordinateImageKey:'img',mode:'normal'};
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[target],movedExit,{id:'spawn'},[],api);
 assert.equal(result.status,'identity-mismatch');
 assert.equal(result.pointId,'exit');
});

test('ignores a live origin carrying stale coordinates even when its id is unchanged',()=>{
 const g=graph();
 const targets=[{id:'loot',x:.7,y:.1,layerId:'',coordinateImageKey:'img',mode:'normal'}];
 const endpoint={id:'exit',x:.9,y:.1,layerId:'',coordinateImageKey:'img',mode:'normal'};
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,targets,endpoint,
  {id:'spawn',x:.15,y:.1,layerId:'',coordinateImageKey:'img',mode:'normal'},targets,api);
 assert.equal(result.status,'ok');
 assert.equal(result.startConnected,false);
 assert.equal(result.needsStartConnection,true);
});

test('objective path rejects moved points but remains compatible with id-only route references',()=>{
 const g=graph();
 const moved=globalThis.NovaRoutePathBuilder.buildObjectivePath(g,[{id:'loot',x:.71,y:.1}],null,api);
 assert.equal(moved.status,'identity-mismatch');
 assert.equal(moved.pointId,'loot');
 const unchanged=globalThis.NovaRoutePathBuilder.buildObjectivePath(g,[{id:'loot'}],null,api);
 assert.equal(unchanged.status,'ok');
});

test('road-aware objective routing connects a confirmed base spawn to objectives and extraction across floors',()=>{
 const g={schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',
  coordinateImageKeys:{'':'base-image','1F':'floor-one','2F':'floor-two'},
  nodes:[
   {id:'spawn',x:.1,y:.1,layerId:'',coordinateImageKey:'base-image',source:'verified'},
   {id:'loot',x:.4,y:.4,layerId:'1F',coordinateImageKey:'floor-one',source:'verified'},
   {id:'exit',x:.8,y:.8,layerId:'2F',coordinateImageKey:'floor-two',source:'verified'}
  ],
  edges:[
   {id:'stairs',from:'spawn',to:'loot',kind:'transition',verified:true,cost:1},
   {id:'lift',from:'loot',to:'exit',kind:'transition',verified:true,cost:1}
  ]};
 const spawn={id:'spawn',type:'spawn',x:.1,y:.1,layerId:'',coordinateImageKey:'base-image',mode:'normal'};
 const loot={id:'loot',type:'loot',category:'valuable',x:.4,y:.4,layerId:'1F',coordinateImageKey:'floor-one',mode:'normal'};
 const exit={id:'exit',type:'extract',x:.8,y:.8,layerId:'2F',coordinateImageKey:'floor-two',mode:'normal'};
 const result=globalThis.NovaRoutePathBuilder.buildRoadAwareObjectiveRoute(g,[loot],exit,spawn,[loot,exit],api);
 assert.equal(result.status,'ok');
 assert.deepEqual(result.orderedPoints.map(point=>point.id),['loot','exit']);
 assert.deepEqual(result.pathNodes,['spawn','loot','exit']);
 assert.deepEqual(result.warnings.map(warning=>warning.type),['floor-transition','floor-transition']);
 assert.equal(result.startConnected,true);
});
