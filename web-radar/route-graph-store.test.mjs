import test from 'node:test';
import assert from 'node:assert/strict';
import './walkable-route-graph.js';
import './route-graph-store.js';
const store=globalThis.NovaRouteGraphStore;
const key='zero-dam:normal:S12:sha256-a';
function graph(){
 return {schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':key},
  nodes:[{id:'a',x:0.1,y:0.1,layerId:'',coordinateImageKey:key,source:'manual-verified'},{id:'b',x:0.5,y:0.1,layerId:'',coordinateImageKey:key,source:'manual-verified'}],
  edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,source:'test-evidence',cost:0.4}],updatedAt:1760000000000};
}
test('validates and round-trips one map/mode/season graph',()=>{
 const g=graph(),encoded=store.exportRouteGraph(g),decoded=store.importRouteGraph(encoded,{map:'零号大坝',mode:'normal',season:'S12'});
 assert.deepEqual(decoded,g);
});
test('round-trips one-way direction metadata without converting it to bidirectional',()=>{
 const g=graph();
 g.nodes[1].layerId='1F';
 g.coordinateImageKeys['1F']='upper:sha256-b';
 g.nodes[1].coordinateImageKey='upper:sha256-b';
 g.edges[0]={id:'stairs-up',from:'a',to:'b',kind:'transition',verified:true,source:'test-evidence',cost:2,oneWay:true};
 const decoded=store.importRouteGraph(store.exportRouteGraph(g));
 assert.equal(decoded.edges[0].oneWay,true);
 assert.deepEqual(decoded,g);
});

test('rejects cross-map, mode, season and stale image identities',()=>{
 const g=graph();
 assert.throws(()=>store.validateRouteGraph(g,{map:'AZ3核电站',mode:'normal',season:'S12'}),/不匹配/);
 assert.throws(()=>store.validateRouteGraph(g,{map:'零号大坝',mode:'confidential',season:'S12'}),/不匹配/);
 assert.throws(()=>store.validateRouteGraph(g,{map:'零号大坝',mode:'normal',season:'S11'}),/不匹配/);
 const stale=graph();stale.coordinateImageKeys['']='new-image';
 assert.throws(()=>store.validateRouteGraph(stale),/底图身份/);
});
test('stores separate graphs by mode and season without overwriting each other',()=>{
 const state={routeGraphs:[]},normal=graph(),confidential=graph();confidential.mode='confidential';
 const oldSeason=graph();oldSeason.season='S11';
 store.putRouteGraph(state,normal);store.putRouteGraph(state,confidential);store.putRouteGraph(state,oldSeason);
 assert.equal(state.routeGraphs.length,3);
 assert.equal(store.getRouteGraph(state,'normal','S12').mode,'normal');
 assert.equal(store.getRouteGraph(state,'confidential','S12').mode,'confidential');
 assert.equal(store.getRouteGraph(state,'normal','S11').season,'S11');
});
test('rejects unverified cross-floor transitions and mismatched edge kinds',()=>{
 const g=graph();g.coordinateImageKeys['1F']='upper:sha256-b';
 g.nodes.push({id:'upper',x:0.2,y:0.2,layerId:'1F',coordinateImageKey:'upper:sha256-b',source:'manual'});
 g.edges.push({id:'stairs',from:'a',to:'upper',kind:'transition',verified:false,source:'test-evidence',cost:2});
 assert.throws(()=>store.validateRouteGraph(g),/跨楼层/);
 g.edges[1].verified=true;g.edges[1].kind='walk';
 assert.throws(()=>store.validateRouteGraph(g),/楼层不匹配/);
});
test('unverified same-floor edges remain stored but cannot be used by A*',()=>{
 const g=graph();g.edges[0].verified=false;
 store.validateRouteGraph(g);
 assert.equal(globalThis.NovaWalkableRouteGraph.findPath(g,'a','b'),null);
});
test('remove only the selected mode and season graph',()=>{
 const state={routeGraphs:[]};store.putRouteGraph(state,graph());
 const other=graph();other.season='S11';store.putRouteGraph(state,other);
 assert.equal(store.removeRouteGraph(state,'normal','S12'),true);
 assert.equal(state.routeGraphs.length,1);
 assert.equal(state.routeGraphs[0].season,'S11');
});

test('relocating a point updates its graph node and invalidates only connected edges',()=>{
 const g=graph(),state={routeGraphs:[g],pendingRouteGraphEdges:[{edge:{id:'pending',from:'a',to:'c'}}]};
 const result=store.relocatePoint(state,'a',{id:'a',x:0.2,y:0.3,layerId:null,coordinateImageKey:key},1760000000123);
 assert.deepEqual(result,{graphsUpdated:1,nodesUpdated:1,nodesRemoved:0,edgesInvalidated:1});
 assert.deepEqual(g.nodes.find(n=>n.id==='a'),{id:'a',x:0.2,y:0.3,layerId:'',coordinateImageKey:key,source:'manual-verified',updatedAt:1760000000123});
 assert.equal(g.nodes.some(n=>n.id==='b'),true,'unrelated nodes remain');
 assert.equal(g.edges.length,0,'old geometry edge is invalidated');
 assert.deepEqual(g.edgeTombstones,[{id:'ab',deletedAt:1760000000123}]);
 assert.equal(state.pendingRouteGraphEdges.length,0);
});
test('relocating a point onto a different image identity removes the stale graph node',()=>{
 const g=graph(),state={routeGraphs:[g]};
 const result=store.relocatePoint(state,'a',{id:'a',x:0.2,y:0.3,layerId:null,coordinateImageKey:'new-image'},1760000000456);
 assert.equal(result.nodesRemoved,1);
 assert.equal(result.edgesInvalidated,1);
 assert.equal(g.nodes.some(n=>n.id==='a'),false);
 assert.equal(g.nodes.some(n=>n.id==='b'),true);
 assert.deepEqual(g.edgeTombstones,[{id:'ab',deletedAt:1760000000456}]);
});
test('rejects invalid point coordinates and image identity during graph relocation',()=>{
 const state={routeGraphs:[graph()]};
 assert.throws(()=>store.relocatePoint(state,'a',{id:'a',x:2,y:0.3,layerId:null,coordinateImageKey:key}),/无效/);
 assert.throws(()=>store.relocatePoint(state,'a',{id:'a',x:0.2,y:0.3,layerId:null,coordinateImageKey:''}),/无效/);
});
test('supports supercritical graphs only for AZ3 and isolates them by mode',()=>{
 const g=graph();g.map='AZ3核电站';g.mode='supercritical';
 assert.equal(store.validateRouteGraph(g).mode,'supercritical');
 assert.throws(()=>store.validateRouteGraph({...g,map:'零号大坝'}),/仅适用于 AZ3/);
});

test('validates route node version timestamps',()=>{
 const g=graph();g.nodes[0].updatedAt=1760000000000;assert.equal(store.validateRouteGraph(g),g);
 const invalid=graph();invalid.nodes[0].updatedAt=-1;assert.throws(()=>store.validateRouteGraph(invalid),/路网节点/);
});

test('validates route edge timestamps and deletion tombstones',()=>{
 const g=graph();
 g.edges[0].updatedAt=1760000000001;
 g.edgeTombstones=[{id:'old-edge',deletedAt:1760000000002}];
 assert.equal(store.validateRouteGraph(g),g);
 const invalid=graph();invalid.edgeTombstones=[{id:'bad',deletedAt:-1}];
 assert.throws(()=>store.validateRouteGraph(invalid),/删除记录/);
 const invalidEdge=graph();invalidEdge.edges[0].updatedAt=NaN;
 assert.throws(()=>store.validateRouteGraph(invalidEdge),/路网边/);
});

test('rejects verified roads without a traceable field record',()=>{
 const g=graph();
 delete g.edges[0].source;
 assert.throws(()=>store.validateRouteGraph(g),/必须填写实测记录/);
 g.edges[0].source='  ';
 assert.throws(()=>store.validateRouteGraph(g),/必须填写实测记录/);
 g.edges[0].source='本局实测：从A点沿通道步行到B点';
 assert.equal(store.validateRouteGraph(g),g);
 g.edges[0].source='x'.repeat(501);
 assert.throws(()=>store.validateRouteGraph(g),/必须填写实测记录/);
});
