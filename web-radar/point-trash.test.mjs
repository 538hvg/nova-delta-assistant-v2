import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {capturePointRelations,restorePointRelations,purgePointRelations}=require('./point-trash.js');
test('capture preserves visit, route positions, player and incident edges',()=>{const map={visitedPointIds:['a'],transitions:[{from:'a',to:'b'},{from:'x',to:'y'}]};assert.deepEqual(capturePointRelations({map,pointId:'a',route:['x','a'],routePath:['a','b'],player:{id:'a',x:1}}),{visited:true,transitions:[{from:'a',to:'b'}],routeIndex:1,routePathIndex:0,player:{id:'a',x:1}})});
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
