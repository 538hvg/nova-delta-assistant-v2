import test from 'node:test';
import assert from 'node:assert/strict';
import './floor-transition-graph.js';
import './walkable-route-graph.js';
const build=globalThis.NovaFloorTransitionGraph.buildFloorTransitionGraph;
const route=globalThis.NovaWalkableRouteGraph;
const imageKeys={L1:'img:L1',L2:'img:L2'};
const points=[
{id:'a',x:.1,y:.1,layerId:'L1',coordinateImageKey:'img:L1',source:'test'},
{id:'b',x:.2,y:.2,layerId:'L2',coordinateImageKey:'img:L2',source:'test'}
];
test('builds explicit verified cross-floor edges with image identities',()=>{
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points,transitions:[{id:'stairs',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'本局实测：测试通道可通行'}],imageKeys});
 assert.equal(graph.edges.length,1);
 assert.equal(graph.edges[0].kind,'transition');
 assert.equal(graph.edges[0].verified,true);
 const found=route.findPath(graph,'a','b',{map:'零号大坝',mode:'normal',season:'S12',imageKeys});
 assert.deepEqual(found.nodes.map(n=>n.id),['a','b']);
 assert.equal(found.totalCost,2);
});
test('unverified or zero-cost transitions never become automatic edges',()=>{
 const {graph,skipped}=build({map:'零号大坝',mode:'normal',season:'S12',points,transitions:[
 {id:'pending',from:'a',to:'b',kind:'stairs',cost:1,verified:false},
 {id:'zero',from:'a',to:'b',kind:'elevator',cost:0,verified:true,source:'本局实测：测试通道可通行'}],imageKeys});
 assert.equal(graph.edges.length,0);
 assert.deepEqual(skipped,['zero']);
});

test('verified cross-floor transitions require a bounded non-empty field evidence note',()=>{
 const {graph,skipped}=build({map:'零号大坝',mode:'normal',season:'S12',points,transitions:[
  {id:'missing-source',from:'a',to:'b',kind:'stairs',cost:2,verified:true},
  {id:'blank-source',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'   '},
  {id:'oversized-source',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'x'.repeat(501)},
  {id:'valid-source',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'本局实测：记录完整'}
 ],imageKeys});
 assert.equal(graph.edges.length,1);
 assert.equal(graph.edges[0].id,'floor-transition:valid-source');
 assert.deepEqual(skipped,['missing-source','blank-source','oversized-source']);
});

test('preserves one-way direction and rejects malformed direction metadata',()=>{
 const {graph,skipped}=build({map:'零号大坝',mode:'normal',season:'S12',points,transitions:[
  {id:'up-only',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'本局实测：测试通道可通行',oneWay:true},
  {id:'bad-direction',from:'a',to:'b',kind:'elevator',cost:2,verified:true,source:'本局实测：测试通道可通行',oneWay:'true'}
 ],imageKeys});
 assert.equal(graph.edges.length,1);
 assert.equal(graph.edges[0].oneWay,true);
 assert.deepEqual(skipped,['bad-direction']);
 const forward=route.findPath(graph,'a','b',{map:'零号大坝',mode:'normal',season:'S12',imageKeys});
 const reverse=route.findPath(graph,'b','a',{map:'零号大坝',mode:'normal',season:'S12',imageKeys});
 assert.deepEqual(forward.nodes.map(n=>n.id),['a','b']);
 assert.equal(reverse,null);
});

test('keeps valid same-floor walk edges from existing graph',()=>{
 const existingGraph={coordinateImageKeys:{L1:'img:L1'},nodes:[{id:'a',x:.1,y:.1,layerId:'L1',coordinateImageKey:'img:L1',source:'old'},{id:'c',x:.4,y:.1,layerId:'L1',coordinateImageKey:'img:L1',source:'old'}],edges:[{id:'walk-ac',from:'a',to:'c',kind:'walk',verified:true,source:'本局实测：测试通道可通行',cost:.4}]};
 const withC=[...points,{id:'c',x:.4,y:.1,layerId:'L1',coordinateImageKey:'img:L1',source:'test'}];
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points:withC,transitions:[],existingGraph,imageKeys});
 assert.ok(graph.edges.some(e=>e.id==='walk-ac'));
 assert.ok(graph.nodes.some(n=>n.id==='b'));
});
test('drops walk edges whose endpoints are no longer present',()=>{
 const existingGraph={coordinateImageKeys:{L1:'img:L1'},nodes:[{id:'a',x:.1,y:.1,layerId:'L1',coordinateImageKey:'img:L1',source:'old'},{id:'stale',x:.4,y:.1,layerId:'L1',coordinateImageKey:'img:L1',source:'old'}],edges:[{id:'walk-stale',from:'a',to:'stale',kind:'walk',verified:true,source:'本局实测：测试通道可通行',cost:.4}]};
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points,transitions:[],existingGraph,imageKeys});
 assert.equal(graph.edges.length,0);
});
test('refuses stale image identities for floor nodes',()=>{
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points,transitions:[{id:'stairs',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'本局实测：测试通道可通行'}],imageKeys:{L1:'img:changed',L2:'img:L2'}});
 assert.ok(!graph.nodes.some(n=>n.id==='a'));
 assert.equal(graph.edges.length,0);
});
test('drops base-map nodes and walk edges when the base image identity changes',()=>{
 const oldImage='img:base-old',newImage='img:base-new';
 const existingGraph={coordinateImageKeys:{'':oldImage,L1:'img:L1'},nodes:[
  {id:'outside-old',x:.1,y:.1,layerId:'',coordinateImageKey:oldImage,source:'old'},
  {id:'inside',x:.2,y:.2,layerId:'L1',coordinateImageKey:'img:L1',source:'old'}
 ],edges:[{id:'old-base-walk',from:'outside-old',to:'inside',kind:'transition',verified:true,source:'本局实测：测试通道可通行',cost:1}]};
 const currentPoints=[
  {id:'outside-new',x:.3,y:.3,layerId:'',coordinateImageKey:newImage,source:'new'},
  {id:'inside',x:.2,y:.2,layerId:'L1',coordinateImageKey:'img:L1',source:'new'}
 ];
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points:currentPoints,transitions:[],existingGraph,imageKeys:{'':newImage,L1:'img:L1'}});
 assert.ok(!graph.nodes.some(node=>node.id==='outside-old'));
 assert.ok(graph.nodes.some(node=>node.id==='outside-new'&&node.coordinateImageKey===newImage));
 assert.equal(graph.edges.length,0,'edges referencing stale base-map coordinates must be discarded');
});
test('does not create transition edges between points on same floor',()=>{
 const same=[...points,{id:'c',x:.5,y:.5,layerId:'L1',coordinateImageKey:'img:L1',source:'test'}];
 const {graph,skipped}=build({map:'零号大坝',mode:'normal',season:'S12',points:same,transitions:[{id:'bad',from:'a',to:'c',kind:'stairs',cost:1,verified:true,source:'本局实测：测试通道可通行'}],imageKeys});
 assert.equal(graph.edges.length,0);
 assert.deepEqual(skipped,['bad']);
});

test('carries point and transition update timestamps into graph records',()=>{
 const timestamp=1760000000000;
 const versionedPoints=points.map(point=>({...point,updatedAt:timestamp}));
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points:versionedPoints,
   transitions:[{id:'stairs-versioned',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'本局实测：测试通道可通行',updatedAt:timestamp+1}],
   imageKeys,existingGraph:{edgeTombstones:[{id:'removed-edge',deletedAt:timestamp+2}]}});
 assert.equal(graph.nodes.find(node=>node.id==='a').updatedAt,timestamp);
 assert.equal(graph.edges[0].updatedAt,timestamp+1);
 assert.deepEqual(graph.edgeTombstones,[{id:'removed-edge',deletedAt:timestamp+2}]);
});


test('does not recreate a deleted cross-floor edge when syncing the graph again',()=>{
 const existingGraph={coordinateImageKeys:imageKeys,nodes:points.map(point=>({...point,source:'test'})),edges:[],edgeTombstones:[{id:'floor-transition:stairs',deletedAt:1760000000000}]};
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points,transitions:[{id:'stairs',from:'a',to:'b',kind:'stairs',cost:2,verified:true,source:'本局实测：测试通道可通行'}],existingGraph,imageKeys});
 assert.equal(graph.edges.length,0);
 assert.deepEqual(graph.edgeTombstones,existingGraph.edgeTombstones);
});

test('allows supercritical floor graphs only on AZ3',()=>{
 const az3=build({map:'AZ3核电站',mode:'supercritical',season:'S12',points,transitions:[],imageKeys});
 assert.equal(az3.graph.map,'AZ3核电站');
 assert.equal(az3.graph.mode,'supercritical');
 assert.throws(()=>build({map:'零号大坝',mode:'supercritical',season:'S12',points,transitions:[],imageKeys}),/invalid floor transition graph input/);
});

test('supports a verified connector between the full-map base layer and a physical floor',()=>{
 const baseAndFloor=[
  {id:'outside',x:.25,y:.3,layerId:null,coordinateImageKey:'img:base',source:'verified-base'},
  {id:'inside',x:.4,y:.5,layerId:'L1',coordinateImageKey:'img:L1',source:'verified-floor'}
 ];
 const keys={'':'img:base',L1:'img:L1'};
 const {graph}=build({map:'零号大坝',mode:'normal',season:'S12',points:baseAndFloor,
  transitions:[{id:'building-entry',from:'outside',to:'inside',kind:'passage',cost:1.5,verified:true,source:'本局实测：测试通道可通行'}],
  imageKeys:keys});
 assert.equal(graph.nodes.length,2);
 assert.equal(graph.edges.length,1);
 assert.equal(graph.edges[0].kind,'transition');
 const result=route.findPath(graph,'outside','inside',{map:'零号大坝',mode:'normal',season:'S12',imageKeys:keys});
 assert.deepEqual(result.nodes.map(node=>node.id),['outside','inside']);
 assert.equal(result.totalCost,1.5);
});
