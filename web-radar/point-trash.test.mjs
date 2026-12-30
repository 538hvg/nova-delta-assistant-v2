import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {capturePointRelations,restorePointRelations,purgePointRelations}=require('./point-trash.js');
test('capture preserves visit, route positions, player and incident edges',()=>{const map={visitedPointIds:['a'],transitions:[{from:'a',to:'b'},{from:'x',to:'y'}]};assert.deepEqual(capturePointRelations({map,pointId:'a',route:['x','a'],routePath:['a','b'],player:{id:'a',x:1}}),{visited:true,transitions:[{from:'a',to:'b'}],routeIndex:1,routePathIndex:0,player:{id:'a',x:1},routeGraphs:[]})});
test('restore queues edge until both endpoints exist, then activates it once',()=>{let map={points:[],transitions:[],pendingPointTransitions:[]};let a=restorePointRelations({map,point:{id:'a'},relations:{transitions:[{from:'a',to:'b'}]}});map={...map,...a,points:[{id:'a'}]};assert.deepEqual(map.pendingPointTransitions,[{from:'a',to:'b'}]);let b=restorePointRelations({map,point:{id:'b'},relations:{transitions:[{from:'a',to:'b'}]}});assert.deepEqual(b.transitions,[{from:'a',to:'b'}]);assert.deepEqual(b.pendingPointTransitions,[])});
test('restore is idempotent for visits, routes and duplicate edges',()=>{const map={points:[{id:'a'},{id:'b'}],visitedPointIds:['a'],transitions:[{from:'a',to:'b'}],pendingPointTransitions:[{from:'a',to:'b'}]};const relations={visited:true,routeIndex:0,routePathIndex:0,transitions:[{from:'a',to:'b'}]};const r=restorePointRelations({map,point:{id:'a'},relations,route:['a'],routePath:['a']});assert.deepEqual(r.visitedPointIds,['a']);assert.deepEqual(r.route,['a']);assert.deepEqual(r.routePath,['a']);assert.deepEqual(r.transitions,[{from:'a',to:'b'}]);assert.deepEqual(r.pendingPointTransitions,[])});
test('legacy tombstones without relations restore safely',()=>{const r=restorePointRelations({map:{points:[],transitions:[]},point:{id:'legacy'}});assert.deepEqual(r.visitedPointIds,[]);assert.deepEqual(r.transitions,[]);assert.deepEqual(r.pendingPointTransitions,[]);assert.deepEqual(r.route,[])});
test('purge removes only pending edges connected to the purged point',()=>{const map={pendingPointTransitions:[{from:'a',to:'b'},{from:'x',to:'y'}]};assert.deepEqual(purgePointRelations(map,'a').pendingPointTransitions,[{from:'x',to:'y'}])});
test('purge also removes references from other recoverable tombstones',()=>{const map={pendingPointTransitions:[{from:'a',to:'b'},{from:'x',to:'y'}],pointTombstones:[{id:'b',relations:{transitions:[{from:'a',to:'b'},{from:'b',to:'c'},{from:'c',to:'d'}]}}]};const purged=purgePointRelations(map,'a');assert.deepEqual(purged.pendingPointTransitions,[{from:'x',to:'y'}]);assert.deepEqual(purged.pointTombstones[0].relations.transitions,[{from:'b',to:'c'},{from:'c',to:'d'}]);assert.deepEqual(map.pointTombstones[0].relations.transitions,[{from:'a',to:'b'},{from:'b',to:'c'},{from:'c',to:'d'}],'purge must not mutate the original tombstone snapshot')});
test('capture does not mutate source arrays',()=>{const map={visitedPointIds:['a'],transitions:[{from:'a',to:'b'}]};const before=JSON.stringify(map);capturePointRelations({map,pointId:'a'});assert.equal(JSON.stringify(map),before)});

test('bulk deletion restored in reverse order rebuilds shared edge once',()=>{
 const source={visitedPointIds:['a','b'],transitions:[{from:'a',to:'b'}]};
 const route=['a','b'],routePath=['a','b'];
 const ta={id:'a',relations:capturePointRelations({map:source,pointId:'a',route,routePath,player:{id:'a',x:7}})};
 const tb={id:'b',relations:capturePointRelations({map:source,pointId:'b',route,routePath,player:null})};
 let map={points:[],visitedPointIds:[],transitions:[],pendingPointTransitions:[]};
 let currentRoute=[],currentPath=[],player=null;
 for(const item of [tb,ta]){
  const point={id:item.id};
  const restored=restorePointRelations({map,point,relations:item.relations,route:currentRoute,routePath:currentPath,player});
  map={...map,points:[...map.points,point],visitedPointIds:restored.visitedPointIds,transitions:restored.transitions,pendingPointTransitions:restored.pendingPointTransitions};
  currentRoute=restored.route;currentPath=restored.routePath;player=restored.player;
 }
 assert.deepEqual(map.transitions,[{from:'a',to:'b'}]);
 assert.deepEqual(map.pendingPointTransitions,[]);
 assert.deepEqual(map.visitedPointIds,['b','a']);
 assert.deepEqual(currentRoute,['a','b']);
 assert.deepEqual(currentPath,['a','b']);
 assert.deepEqual(player,{id:'a',x:7});
});
test('transition identity safely distinguishes delimiter-containing point IDs',()=>{
 const map={points:[{id:'a\\u0000b'},{id:'c'},{id:'a'},{id:'b\\u0000c'}],transitions:[],pendingPointTransitions:[]};
 const r=restorePointRelations({map,point:{id:'a\\u0000b'},relations:{transitions:[{from:'a\\u0000b',to:'c'}]}});
 assert.deepEqual(r.transitions,[{from:'a\\u0000b',to:'c'}]);
});

test('capture includes pending incident edges so deletion and restore preserve unresolved links',()=>{const map={visitedPointIds:[],transitions:[{from:'a',to:'b'}],pendingPointTransitions:[{from:'a',to:'c'},{from:'x',to:'y'}]};const captured=capturePointRelations({map,pointId:'a'});assert.deepEqual(captured.transitions,[{from:'a',to:'b'},{from:'a',to:'c'}]);});

test('capture and restore preserves verified route graph node and incident edges',()=>{
 const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img:base'},nodes:[
  {id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base',source:'test'},
  {id:'b',x:.5,y:.1,layerId:'',coordinateImageKey:'img:base',source:'test'},
  {id:'c',x:.8,y:.1,layerId:'',coordinateImageKey:'img:base',source:'test'}
 ],edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4},{id:'bc',from:'b',to:'c',kind:'walk',verified:true,cost:.3}],edgeTombstones:[]};
 const map={points:[{id:'a'},{id:'b'},{id:'c'}],routeGraphs:[graph]};
 const relations=capturePointRelations({map,pointId:'a'});
 assert.equal(relations.routeGraphs.length,1);
 assert.deepEqual(relations.routeGraphs[0].edges.map(edge=>edge.id),['ab']);
 graph.nodes=graph.nodes.filter(node=>node.id!=='a');
 graph.edges=graph.edges.filter(edge=>edge.from!=='a'&&edge.to!=='a');
 graph.edgeTombstones=[{id:'ab',deletedAt:1}];
 map.points=map.points.filter(point=>point.id!=='a');
 map.routeGraphs=[graph];
 map.points.push({id:'a'});
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].nodes.map(node=>node.id),['b','c','a']);
 assert.ok(restored.routeGraphs[0].edges.some(edge=>edge.id==='ab'));
 assert.deepEqual(restored.routeGraphs[0].edgeTombstones,[]);
 assert.deepEqual(restored.pendingRouteGraphEdges,[]);
});
test('bulk recycle restore resolves a shared route edge after both endpoints return',()=>{
 const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img:base'},nodes:[
  {id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base',source:'test'},
  {id:'b',x:.5,y:.1,layerId:'',coordinateImageKey:'img:base',source:'test'}
 ],edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}],edgeTombstones:[]};
 const source={points:[{id:'a'},{id:'b'}],routeGraphs:[graph]};
 const ta={id:'a',relations:capturePointRelations({map:source,pointId:'a'})};
 const tb={id:'b',relations:capturePointRelations({map:source,pointId:'b'})};
 graph.nodes=[];graph.edges=[];graph.edgeTombstones=[{id:'ab',deletedAt:1}];source.points=[];
 let map={...source,points:[],routeGraphs:[graph],pendingRouteGraphEdges:[]};
 let pending=[];
 for(const item of [tb,ta]){
  map.points.push({id:item.id});
  const restored=restorePointRelations({map,point:{id:item.id},relations:item.relations});
  map={...map,routeGraphs:restored.routeGraphs,pendingRouteGraphEdges:restored.pendingRouteGraphEdges};
  pending=restored.pendingRouteGraphEdges;
 }
 assert.deepEqual(pending,[]);
 assert.deepEqual(map.routeGraphs[0].nodes.map(node=>node.id).sort(),['a','b']);
 assert.deepEqual(map.routeGraphs[0].edges.map(edge=>edge.id),['ab']);
 assert.deepEqual(map.routeGraphs[0].edgeTombstones,[]);
});
test('restore refuses graph nodes bound to an obsolete image identity',()=>{
 const map={points:[{id:'a'},{id:'b'}],routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'new-image'},nodes:[{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'new-image',source:'test'}],edges:[],edgeTombstones:[{id:'ab',deletedAt:1}]}]};
 const relations={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'old-image',source:'test'},edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}]}]};
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].nodes.map(node=>node.id),['b']);
 assert.deepEqual(restored.routeGraphs[0].edges,[]);
 assert.equal(restored.pendingRouteGraphEdges.length,0);
});
test('purge removes pending graph edges and references from other recycle records',()=>{
 const map={pendingRouteGraphEdges:[{map:'m',mode:'normal',season:'S',edge:{id:'ab',from:'a',to:'b'}},{map:'m',mode:'normal',season:'S',edge:{id:'xy',from:'x',to:'y'}}],pointTombstones:[{id:'b',relations:{routeGraphs:[{edges:[{id:'ab',from:'a',to:'b'},{id:'bc',from:'b',to:'c'}]}]}}]};
 const purged=purgePointRelations(map,'a');
 assert.deepEqual(purged.pendingRouteGraphEdges.map(item=>item.edge.id),['xy']);
 assert.deepEqual(purged.pointTombstones[0].relations.routeGraphs[0].edges.map(edge=>edge.id),['bc']);
});

test('recaptures a deferred graph edge when a restored endpoint is deleted again',()=>{
 const map={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',nodes:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base',source:'test'}],edges:[],edgeTombstones:[{id:'ab',deletedAt:1}]}],pendingRouteGraphEdges:[{map:'零号大坝',mode:'normal',season:'S12',edge:{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}}]};
 const captured=capturePointRelations({map,pointId:'a'});
 assert.equal(captured.routeGraphs.length,1);
 assert.deepEqual(captured.routeGraphs[0].edges.map(edge=>edge.id),['ab']);
 const purged=purgePointRelations(map,'a');
 assert.deepEqual(purged.pendingRouteGraphEdges,[]);
});

test('stale image identity blocks restoration of the point and all its captured graph edges',()=>{
 const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'new-image'},nodes:[{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'new-image'}],edges:[],edgeTombstones:[]};
 const map={points:[{id:'a'},{id:'b'}],routeGraphs:[graph],pendingRouteGraphEdges:[]};
 const relations={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'old-image'},edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}]}]};
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].nodes.map(node=>node.id),['b']);
 assert.deepEqual(restored.routeGraphs[0].edges,[]);
 assert.deepEqual(restored.pendingRouteGraphEdges,[],'stale graph edges must not be deferred for a future accidental match');
});


test('restore refuses pending graph edges when the captured node is missing',()=>{
 const map={points:[{id:'a'},{id:'b'}],routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'new-image'},nodes:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'new-image'},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'new-image'}],edges:[],edgeTombstones:[]}]};
 const relations={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:null,edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}]}]};
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].edges,[]);
 assert.deepEqual(restored.pendingRouteGraphEdges,[],'unverifiable edges must not enter the deferred queue');
});

test('restore refuses graph relations when both captured and current image keys are missing',()=>{
 const map={points:[{id:'a'},{id:'b'}],routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{},nodes:[{id:'b',x:.5,y:.5,layerId:''}],edges:[],edgeTombstones:[]}]};
 const relations={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'a',x:.1,y:.1,layerId:''},edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}]}]};
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].nodes.map(node=>node.id),['b']);
 assert.deepEqual(restored.routeGraphs[0].edges,[]);
 assert.deepEqual(restored.pendingRouteGraphEdges,[]);
});

test('restore refuses a same-ID graph node whose coordinates or image identity differ',()=>{
 const map={points:[{id:'a'}],routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img:base'},nodes:[{id:'a',x:.9,y:.9,layerId:'',coordinateImageKey:'img:base'}],edges:[],edgeTombstones:[]}]};
 const relations={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base'},edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}]}]};
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].nodes,[{id:'a',x:.9,y:.9,layerId:'',coordinateImageKey:'img:base'}]);
 assert.deepEqual(restored.routeGraphs[0].edges,[]);
 assert.deepEqual(restored.pendingRouteGraphEdges,[]);
});
test('restore refuses a same-ID route edge with conflicting endpoints or kind',()=>{
 const map={points:[{id:'a'},{id:'b'},{id:'c'}],routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img:base'},nodes:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base'},{id:'b',x:.5,y:.1,layerId:'',coordinateImageKey:'img:base'},{id:'c',x:.8,y:.1,layerId:'',coordinateImageKey:'img:base'}],edges:[{id:'ab',from:'a',to:'c',kind:'walk',verified:true,cost:.8}],edgeTombstones:[{id:'ab',deletedAt:1}]}]};
 const relations={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base'},edges:[{id:'ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4}]}]};
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].edges,[{id:'ab',from:'a',to:'c',kind:'walk',verified:true,cost:.8}]);
 assert.deepEqual(restored.routeGraphs[0].edgeTombstones,[{id:'ab',deletedAt:1}]);
 assert.deepEqual(restored.pendingRouteGraphEdges,[]);
});


test('restore rejects graph relations whose captured node is not the point being restored and ignores non-incident edges',()=>{
 const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img:base'},nodes:[
  {id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base'},
  {id:'b',x:.5,y:.1,layerId:'',coordinateImageKey:'img:base'},
  {id:'c',x:.7,y:.1,layerId:'',coordinateImageKey:'img:base'},
  {id:'d',x:.9,y:.1,layerId:'',coordinateImageKey:'img:base'}
 ],edges:[],edgeTombstones:[]};
 const mismatched=restorePointRelations({map:{routeGraphs:[graph]},point:{id:'a'},relations:{routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'b',x:.5,y:.1,layerId:'',coordinateImageKey:'img:base'},edges:[{id:'bc',from:'b',to:'c',kind:'walk'}]}]}});
 assert.deepEqual(mismatched.routeGraphs[0].edges,[]);
 const incident=restorePointRelations({map:{routeGraphs:[graph]},point:{id:'a'},relations:{routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base'},edges:[{id:'ab',from:'a',to:'b',kind:'walk'},{id:'cd',from:'c',to:'d',kind:'walk'}]}]}});
 assert.deepEqual(incident.routeGraphs[0].edges.map(edge=>edge.id),['ab']);
});

test('restore rejects conflicting duplicate pending edge IDs instead of choosing the last relation',()=>{
 const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'img:base'},nodes:[
  {id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base'},
  {id:'b',x:.5,y:.1,layerId:'',coordinateImageKey:'img:base'},
  {id:'c',x:.8,y:.1,layerId:'',coordinateImageKey:'img:base'}
 ],edges:[],edgeTombstones:[{id:'ab',deletedAt:1}]};
 const map={routeGraphs:[graph],pendingRouteGraphEdges:[{map:'零号大坝',mode:'normal',season:'S12',edge:{id:'same',from:'a',to:'b',kind:'walk'}}]};
 const relations={routeGraphs:[{map:'零号大坝',mode:'normal',season:'S12',node:{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'img:base'},edges:[{id:'same',from:'a',to:'c',kind:'walk'}]}]};
 const restored=restorePointRelations({map,point:{id:'a'},relations});
 assert.deepEqual(restored.routeGraphs[0].edges,[]);
 assert.deepEqual(restored.routeGraphs[0].edgeTombstones,[{id:'ab',deletedAt:1}]);
 assert.deepEqual(restored.pendingRouteGraphEdges,[]);
});
