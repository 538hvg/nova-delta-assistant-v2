(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NovaPointTrash=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
 const edgeKey=edge=>JSON.stringify([edge?.from,edge?.to]);
 function capturePointRelations({map={},pointId,route=[],routePath=[],player=null}={}){
  const transitions=Array.isArray(map.transitions)?map.transitions:[];
  const pending=Array.isArray(map.pendingPointTransitions)?map.pendingPointTransitions:[];
  const visited=Array.isArray(map.visitedPointIds)?map.visitedPointIds:[];
  return {visited:visited.includes(pointId),transitions:clone([...transitions,...pending].filter(edge=>edge.from===pointId||edge.to===pointId)),routeIndex:route.indexOf(pointId),routePathIndex:routePath.indexOf(pointId),player:player?.id===pointId?clone(player):null};
 }
 function restorePointRelations({map={},point,relations={},route=[],routePath=[],player=null}={}){
  const id=point?.id,visitedPointIds=Array.isArray(map.visitedPointIds)?map.visitedPointIds.slice():[];
  const transitions=Array.isArray(map.transitions)?clone(map.transitions):[];
  const pending=Array.isArray(map.pendingPointTransitions)?clone(map.pendingPointTransitions):[];
  const nextRoute=Array.isArray(route)?route.slice():[],nextRoutePath=Array.isArray(routePath)?routePath.slice():[];
  if(relations.visited&&!visitedPointIds.includes(id))visitedPointIds.push(id);
  if(Number.isInteger(relations.routeIndex)&&relations.routeIndex>=0&&!nextRoute.includes(id))nextRoute.splice(Math.min(relations.routeIndex,nextRoute.length),0,id);
  if(Number.isInteger(relations.routePathIndex)&&relations.routePathIndex>=0&&!nextRoutePath.includes(id))nextRoutePath.splice(Math.min(relations.routePathIndex,nextRoutePath.length),0,id);
  const candidates=[...pending,...(Array.isArray(relations.transitions)?relations.transitions:[])];
  const seen=new Set(),pointIds=new Set((Array.isArray(map.points)?map.points:[]).map(p=>p.id));pointIds.add(id);
  const nextPending=[],activeKeys=new Set(transitions.map(edgeKey));
  for(const edge of candidates){if(!edge||edge.from==null||edge.to==null)continue;const key=edgeKey(edge);if(seen.has(key)||activeKeys.has(key))continue;seen.add(key);if(pointIds.has(edge.from)&&pointIds.has(edge.to)){transitions.push(clone(edge));activeKeys.add(key)}else nextPending.push(clone(edge))}
  return {visitedPointIds,transitions,pendingPointTransitions:nextPending,route:nextRoute,routePath:nextRoutePath,player:relations.player?clone(relations.player):player};
 }
 function purgePointRelations(map={},pointId){const keep=edge=>edge.from!==pointId&&edge.to!==pointId;return {...map,pendingPointTransitions:(Array.isArray(map.pendingPointTransitions)?map.pendingPointTransitions:[]).filter(keep),pointTombstones:(Array.isArray(map.pointTombstones)?map.pointTombstones:[]).map(item=>({...item,relations:{...(item.relations||{}),transitions:(Array.isArray(item.relations?.transitions)?item.relations.transitions:[]).filter(keep)}}))}}
 return {capturePointRelations,restorePointRelations,purgePointRelations};
});
