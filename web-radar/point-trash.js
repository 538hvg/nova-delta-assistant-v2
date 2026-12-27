(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NovaPointTrash=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
 const edgeKey=edge=>JSON.stringify([edge?.from,edge?.to]);
 const graphKey=graph=>[graph?.map,graph?.mode,graph?.season].join('::');
 function capturePointRelations({map={},pointId,route=[],routePath=[],player=null}={}){
  const transitions=Array.isArray(map.transitions)?map.transitions:[];
  const pending=Array.isArray(map.pendingPointTransitions)?map.pendingPointTransitions:[];
  const visited=Array.isArray(map.visitedPointIds)?map.visitedPointIds:[];
  const routeGraphs=(Array.isArray(map.routeGraphs)?map.routeGraphs:[]).flatMap(graph=>{
   const node=graph?.nodes?.find(item=>item.id===pointId);
   const pendingEdges=(Array.isArray(map.pendingRouteGraphEdges)?map.pendingRouteGraphEdges:[]).filter(item=>graphKey(item)===graphKey(graph)).map(item=>item.edge).filter(edge=>edge?.from===pointId||edge?.to===pointId);
   if(!node&&!pendingEdges.length)return [];
   const edges=[...(graph?.edges||[]).filter(edge=>edge.from===pointId||edge.to===pointId),...pendingEdges];
   return [{map:graph.map,mode:graph.mode,season:graph.season,node:node?clone(node):null,edges:clone(edges)}];
 });
  return {visited:visited.includes(pointId),transitions:clone([...transitions,...pending].filter(edge=>edge.from===pointId||edge.to===pointId)),routeIndex:route.indexOf(pointId),routePathIndex:routePath.indexOf(pointId),player:player?.id===pointId?clone(player):null,routeGraphs};
 }
 function restoreRouteGraphRelations(map,relations,restoredPointId){
  const routeGraphs=Array.isArray(map.routeGraphs)?clone(map.routeGraphs):[];
  let pending=Array.isArray(map.pendingRouteGraphEdges)?clone(map.pendingRouteGraphEdges):[];
  const findGraph=identity=>routeGraphs.find(graph=>graphKey(graph)===graphKey(identity));
  for(const relation of Array.isArray(relations.routeGraphs)?relations.routeGraphs:[]){
   const graph=findGraph(relation);
   if(!graph)continue;
   if(!relation.node||relation.node.id!==restoredPointId)continue;
   const layer=relation.node.layerId||'';
   const capturedImageKey=relation.node.coordinateImageKey;
   const currentImageKey=graph.coordinateImageKeys?.[layer];
   if(typeof capturedImageKey!=='string'||!capturedImageKey||currentImageKey!==capturedImageKey)continue;
   graph.nodes=Array.isArray(graph.nodes)?graph.nodes:[];
   const existingNode=graph.nodes.find(node=>node.id===relation.node.id);
   if(existingNode&&(existingNode.x!==relation.node.x||existingNode.y!==relation.node.y||(existingNode.layerId||'')!==(relation.node.layerId||'')||existingNode.coordinateImageKey!==relation.node.coordinateImageKey))continue;
   if(!existingNode)graph.nodes.push(clone(relation.node));
   for(const edge of Array.isArray(relation.edges)?relation.edges:[])if(edge&&(edge.from===restoredPointId||edge.to===restoredPointId))pending.push({map:relation.map,mode:relation.mode,season:relation.season,edge:clone(edge)});
  }
  const unique=new Map(),conflicts=new Set();
  for(const item of pending){if(!item?.edge?.id)continue;const key=graphKey(item)+':'+item.edge.id,prior=unique.get(key);if(!prior){unique.set(key,item);continue}const a=prior.edge,b=item.edge;if(a.from!==b.from||a.to!==b.to||a.kind!==b.kind)conflicts.add(key)}
  const remaining=[];
  for(const [key,item] of unique){if(conflicts.has(key))continue;
   const graph=findGraph(item);
   if(!graph){remaining.push(item);continue}
   const edge=item.edge;
   graph.nodes=Array.isArray(graph.nodes)?graph.nodes:[];
   const nodeIds=new Set(graph.nodes.map(node=>node.id));
   if(!nodeIds.has(edge.from)||!nodeIds.has(edge.to)){remaining.push(item);continue}
   graph.edges=Array.isArray(graph.edges)?graph.edges:[];
   const existingEdge=graph.edges.find(existing=>existing.id===edge.id);
   if(existingEdge&&(existingEdge.from!==edge.from||existingEdge.to!==edge.to||existingEdge.kind!==edge.kind))continue;
   if(!existingEdge)graph.edges.push(clone(edge));
   graph.edgeTombstones=(Array.isArray(graph.edgeTombstones)?graph.edgeTombstones:[]).filter(tombstone=>tombstone.id!==edge.id);
   graph.updatedAt=Date.now();
  }
  return {routeGraphs,pendingRouteGraphEdges:remaining};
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
  const graphRelations=restoreRouteGraphRelations(map,relations,id);
  return {visitedPointIds,transitions,pendingPointTransitions:nextPending,route:nextRoute,routePath:nextRoutePath,player:relations.player?clone(relations.player):player,...graphRelations};
 }
 function purgePointRelations(map={},pointId){
  const keep=edge=>edge.from!==pointId&&edge.to!==pointId;
  const keepGraphEdge=item=>keep(item?.edge||{});
  return {...map,pendingPointTransitions:(Array.isArray(map.pendingPointTransitions)?map.pendingPointTransitions:[]).filter(keep),pendingRouteGraphEdges:(Array.isArray(map.pendingRouteGraphEdges)?map.pendingRouteGraphEdges:[]).filter(keepGraphEdge),pointTombstones:(Array.isArray(map.pointTombstones)?map.pointTombstones:[]).map(item=>({...item,relations:{...(item.relations||{}),transitions:(Array.isArray(item.relations?.transitions)?item.relations.transitions:[]).filter(keep),routeGraphs:(Array.isArray(item.relations?.routeGraphs)?item.relations.routeGraphs:[]).map(graph=>({...graph,edges:(Array.isArray(graph.edges)?graph.edges:[]).filter(keep)}))}}))}
 }
 return {capturePointRelations,restorePointRelations,purgePointRelations};
});
