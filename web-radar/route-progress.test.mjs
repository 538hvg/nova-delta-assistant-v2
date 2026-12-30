import test from 'node:test';
import assert from 'node:assert/strict';
import './route-progress.js';
const derive=globalThis.NovaRouteProgress.deriveRouteProgress;
const deriveModule=globalThis.NovaRouteProgress;
const points=[
 {id:'loot-a',name:'行政楼保险柜',type:'loot'},
 {id:'key-a',name:'门禁卡点',type:'key'},
 {id:'exit-a',name:'北侧撤离点',type:'extract'}
];
test('route progress distinguishes an active route from no route',()=>{
 const result=derive({points,routeIds:[],visitedIds:[],hasPosition:false});
 assert.equal(result.status,'no-route');
 assert.equal(result.nextPoint,null);
 assert.equal(result.extractionReminder,false);
});
test('route progress reports interruption while preserving remaining goals and extraction',()=>{
 const result=derive({points,routeIds:['loot-a','key-a','exit-a'],visitedIds:[],trackingState:'lost',hasPosition:false});
 assert.equal(result.status,'position-lost');
 assert.equal(result.remainingObjectives,2);
 assert.equal(result.extraction.id,'exit-a');
 assert.equal(result.nextPoint.id,'loot-a');
});
test('route progress selects the next unvisited target and counts visited loot/key points',()=>{
 const result=derive({points,routeIds:['key-a','exit-a'],visitedIds:['loot-a'],hasPosition:true});
 assert.equal(result.status,'navigating');
 assert.equal(result.visitedCount,1);
 assert.equal(result.remainingObjectives,1);
 assert.equal(result.nextPoint.id,'key-a');
 assert.equal(result.extraction.id,'exit-a');
});
test('stale visited objectives are skipped while extraction remains the final stop',()=>{
 const result=derive({points,routeIds:['loot-a','key-a','exit-a'],visitedIds:['loot-a'],hasPosition:true});
 assert.equal(result.nextPoint.id,'key-a');
 assert.equal(result.remainingObjectives,1);
 assert.equal(result.routeStopCount,2);
 assert.equal(result.extraction.id,'exit-a');
});
test('route progress labels extraction as the next stop only after all loot goals are done',()=>{
 const result=derive({points,routeIds:['loot-a','key-a','exit-a'],visitedIds:['loot-a','key-a'],hasPosition:true});
 assert.equal(result.status,'extraction-next');
 assert.equal(result.nextPoint.type,'extract');
 assert.equal(result.remainingObjectives,0);
 assert.equal(result.routeStopCount,1);
 assert.equal(result.extractionReminder,true);
 assert.match(result.label,/物资目标已完成/);
});
test('route progress waits for position rather than pretending navigation is active',()=>{
 const result=derive({points,routeIds:['loot-a','exit-a'],visitedIds:[],hasPosition:false});
 assert.equal(result.status,'waiting-position');
 assert.equal(result.nextPoint.id,'loot-a');
 assert.equal(result.extractionReminder,false);
});
test('completed objectives without a selected extraction do not claim an extraction reminder',()=>{
 const result=derive({points,routeIds:['loot-a','key-a'],visitedIds:['loot-a','key-a'],hasPosition:true});
 assert.equal(result.status,'no-route');
 assert.equal(result.nextPoint,null);
 assert.equal(result.extractionReminder,false);
});

test('workspace route pruning removes a visited final loot stop but keeps a final extraction',()=>{
 const lootOnly=deriveModule.pruneCompletedRouteIds(points,['loot-a'],['loot-a']);
 assert.deepEqual(lootOnly,[],'a visited last objective must not be preserved just because it is last');
 const withExit=deriveModule.pruneCompletedRouteIds(points,['loot-a','key-a','exit-a'],['loot-a','key-a']);
 assert.deepEqual(withExit,['exit-a'],'the selected extraction remains the final stop');
});

test('tracking loss and recovery keep the original extraction while skipping completed objectives',()=>{
 const lost=derive({points,routeIds:['loot-a','key-a','exit-a'],visitedIds:['loot-a'],trackingState:'lost',hasPosition:false});
 assert.equal(lost.status,'position-lost');
 assert.equal(lost.nextPoint.id,'key-a');
 assert.equal(lost.extraction.id,'exit-a');
 const recovered=derive({points,routeIds:['loot-a','key-a','exit-a'],visitedIds:['loot-a'],trackingState:'available',hasPosition:true});
 assert.equal(recovered.status,'navigating');
 assert.equal(recovered.nextPoint.id,'key-a');
 assert.equal(recovered.extraction.id,'exit-a');
 assert.equal(recovered.routeStopCount,2);
});

test('duplicate route IDs are collapsed without duplicating navigation stops',()=>{
 const result=derive({points,routeIds:['loot-a','loot-a','key-a','exit-a','exit-a'],visitedIds:[],hasPosition:true});
 assert.equal(result.remainingObjectives,2);
 assert.equal(result.routeStopCount,3);
 assert.equal(result.nextPoint.id,'loot-a');
 assert.equal(result.extraction.id,'exit-a');
});
test('ambiguous duplicate point IDs are rejected instead of choosing an arbitrary target',()=>{
 const duplicated=[...points,{id:'loot-a',name:'冲突点位',type:'loot'}];
 const result=derive({points:duplicated,routeIds:['loot-a','key-a','exit-a'],visitedIds:[],hasPosition:true});
 assert.equal(result.nextPoint.id,'key-a');
 assert.equal(result.remainingObjectives,1);
 assert.equal(result.routeStopCount,2);
});
test('an extraction appearing before the final route stop is never treated as the endpoint',()=>{
 const result=derive({points,routeIds:['loot-a','exit-a','key-a'],visitedIds:[],hasPosition:true});
 assert.equal(result.extraction,null);
 assert.equal(result.remainingObjectives,2);
 assert.equal(result.routeStopCount,2);
 assert.equal(result.status,'navigating');
});
test('route pruning drops unknown and ambiguous IDs but preserves a valid final extraction',()=>{
 const duplicated=[...points,{id:'key-a',name:'冲突门禁点',type:'key'}];
 assert.deepEqual(deriveModule.pruneCompletedRouteIds(duplicated,['missing','loot-a','key-a','exit-a'],['loot-a']),['exit-a']);
});

test('visited objective count does not inflate when the point catalog has duplicate IDs',()=>{
 const duplicated=[...points,{id:'loot-a',name:'重复资源点记录',type:'loot'}];
 const result=derive({points:duplicated,routeIds:['key-a','exit-a'],visitedIds:['loot-a','key-a'],hasPosition:true});
 assert.equal(result.visitedCount,1,'ambiguous IDs are excluded from the unique point index');
 assert.equal(result.remainingObjectives,0,'the remaining unique key objective is already visited');
});
test('an unknown trailing route ID cannot promote an earlier extraction to the endpoint',()=>{
 const result=derive({points,routeIds:['loot-a','exit-a','missing-point'],visitedIds:[],hasPosition:true});
 assert.equal(result.extraction,null);
 assert.equal(result.remainingObjectives,1);
 assert.equal(result.routeStopCount,1);
 assert.equal(result.nextPoint.id,'loot-a');
});
