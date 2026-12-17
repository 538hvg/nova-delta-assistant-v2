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
