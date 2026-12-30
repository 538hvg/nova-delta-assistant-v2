import test from 'node:test';
import assert from 'node:assert/strict';
import './walkable-route-graph.js';

const api=globalThis.NovaWalkableRouteGraph;
const imageKey='map:zero-dam:v1';
const expected={map:'零号大坝',mode:'normal',season:'S12',imageKeys:{'':imageKey}};
function graph(edges){
 return {schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',
  nodes:[
   {id:'a',x:0.1,y:0.1,layerId:'',coordinateImageKey:imageKey,source:'verified-map'},
   {id:'b',x:0.5,y:0.1,layerId:'',coordinateImageKey:imageKey,source:'verified-map'},
   {id:'c',x:0.9,y:0.1,layerId:'',coordinateImageKey:imageKey,source:'verified-map'}
  ],edges};
}

test('findPath chooses the lowest total verified walk cost',()=>{
 const g=graph([
  {id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:0.4},
  {id:'bc',from:'b',to:'c',kind:'walk',verified:true,cost:0.4},
  {id:'ac',from:'a',to:'c',kind:'walk',verified:true,cost:1.2}
 ]);
 const result=api.findPath(g,'a','c',expected);
 assert.deepEqual(result.nodes.map(n=>n.id),['a','b','c']);
 assert.equal(result.totalCost,0.8);
});

test('unverified edges are never used for automatic routing',()=>{
 const g=graph([{id:'ab',from:'a',to:'b',kind:'walk',verified:false,cost:0.4}]);
 assert.equal(api.findPath(g,'a','b',expected),null);
});

test('danger and terrain penalties contribute to route cost and warnings',()=>{
 const g=graph([
  {id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:0.4,dangerPenalty:0.3,terrainPenalty:0.1},
  {id:'bc',from:'b',to:'c',kind:'walk',verified:true,cost:0.4}
 ]);
 const result=api.findPath(g,'a','c',expected);
 assert.ok(Math.abs(result.totalCost-1.2)<1e-9);
 assert.deepEqual(result.warnings,[{edgeId:'ab',type:'danger',penalty:0.3}]);
});

test('one-way edges cannot be traversed backwards',()=>{
 const g=graph([{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:0.4,oneWay:true}]);
 assert.equal(api.findPath(g,'a','b',expected).totalCost,0.4);
 assert.equal(api.findPath(g,'b','a',expected),null);
});

test('cross-floor transitions require verified explicit transition edges',()=>{
 const g=graph([]);
 g.nodes.push({id:'upper',x:0.2,y:0.2,layerId:'1f',coordinateImageKey:'layer:1f',source:'verified-map'});
 g.edges.push({id:'stairs',from:'a',to:'upper',kind:'transition',verified:true,cost:2});
 const context={...expected,imageKeys:{'':imageKey,'1f':'layer:1f'}};
 assert.equal(api.findPath(g,'a','upper',context).totalCost,2);
 g.edges[0].verified=false;
 assert.throws(()=>api.validateGraph(g,context),/must be verified/);
});

test('stale image, map, mode, and season data are rejected',()=>{
 const g=graph([]);
 assert.throws(()=>api.validateGraph(g,{...expected,imageKeys:{'':'map:changed'}}),/image identity/);
 assert.throws(()=>api.validateGraph(g,{...expected,mode:'confidential'}),/does not match/);
 assert.throws(()=>api.validateGraph(g,{...expected,season:'S11'}),/does not match/);
 assert.throws(()=>api.validateGraph(g,{...expected,map:'AZ3核电站'}),/does not match/);
});

test('supercritical graphs are accepted only for AZ3',()=>{
 const g=graph([]);g.map='AZ3核电站';g.mode='supercritical';
 for(const node of g.nodes)node.coordinateImageKey='az3-supercritical-s12-image';
 const context={map:'AZ3核电站',mode:'supercritical',season:'S12',imageKeys:{'':'az3-supercritical-s12-image'}};
 assert.equal(api.validateGraph(g,context).graph,g);
 const wrongMap=graph([]);wrongMap.mode='supercritical';
 assert.throws(()=>api.validateGraph(wrongMap),/invalid schema/);
});

test('invalid edge kind, duplicate IDs, and inadmissible same-floor costs are rejected',()=>{
 const g=graph([{id:'bad',from:'a',to:'b',kind:'transition',verified:true,cost:1}]);
 assert.throws(()=>api.validateGraph(g),/edge kind/);
 const duplicate=graph([
  {id:'same',from:'a',to:'b',kind:'walk',verified:true,cost:0.4},
  {id:'same',from:'b',to:'c',kind:'walk',verified:true,cost:0.4}
 ]);
 assert.throws(()=>api.validateGraph(duplicate),/invalid or duplicate edge/);
 const tooCheap=graph([{id:'short',from:'a',to:'c',kind:'walk',verified:true,cost:0.1}]);
 assert.throws(()=>api.validateGraph(tooCheap),/straight-line lower bound/);
});

test('routes across multiple floors only through verified transition edges and reports each connector',()=>{
 const g={schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',
  coordinateImageKeys:{'':imageKey,'1F':'layer:1f','2F':'layer:2f'},
  nodes:[
   {id:'ground',x:.1,y:.1,layerId:'',coordinateImageKey:imageKey,source:'verified-map'},
   {id:'stairs-1f',x:.2,y:.2,layerId:'1F',coordinateImageKey:'layer:1f',source:'verified-map'},
   {id:'hall-1f',x:.5,y:.2,layerId:'1F',coordinateImageKey:'layer:1f',source:'verified-map'},
   {id:'exit-2f',x:.8,y:.2,layerId:'2F',coordinateImageKey:'layer:2f',source:'verified-map'}
  ],
  edges:[
   {id:'ground-stairs',from:'ground',to:'stairs-1f',kind:'transition',verified:true,cost:1,source:'verified-stairs'},
   {id:'stairs-hall',from:'stairs-1f',to:'hall-1f',kind:'walk',verified:true,cost:.3,dangerPenalty:.2},
   {id:'hall-exit',from:'hall-1f',to:'exit-2f',kind:'transition',verified:true,cost:.5,oneWay:true,source:'verified-elevator'}
  ]};
 const context={...expected,imageKeys:g.coordinateImageKeys};
 const result=api.findPath(g,'ground','exit-2f',context);
 assert.deepEqual(result.nodes.map(node=>node.id),['ground','stairs-1f','hall-1f','exit-2f']);
 assert.deepEqual(result.edges.map(edge=>edge.id),['ground-stairs','stairs-hall','hall-exit']);
 assert.equal(result.totalCost,2);
 assert.deepEqual(result.warnings.map(warning=>warning.type),['floor-transition','danger','floor-transition']);
 assert.equal(result.warnings[0].fromLayer,'');
 assert.equal(result.warnings[0].toLayer,'1F');
 assert.equal(result.warnings[2].fromLayer,'1F');
 assert.equal(result.warnings[2].toLayer,'2F');
 assert.equal(api.findPath(g,'exit-2f','hall-1f',context),null);
});
