(function(root){
'use strict';
function buildObjectivePath(graph,orderedPoints,origin,graphApi){
 if(!graph||!Array.isArray(orderedPoints)||!orderedPoints.length||!graphApi||typeof graphApi.findPath!=='function')return {status:'invalid',reason:'missing-graph-or-objectives'};
 const nodeIds=new Set((graph.nodes||[]).map(node=>node.id));
 for(const point of orderedPoints)if(!point||!nodeIds.has(point.id))return {status:'missing-node',pointId:point?.id||null};
 const start=origin&&nodeIds.has(origin.id)?origin:null;
 const sequence=start&&start.id!==orderedPoints[0].id?[start,...orderedPoints]:orderedPoints.slice();
 const pathNodes=[],pathEdges=[],warnings=[];
 let totalCost=0;
 for(let i=0;i<sequence.length;i++){
  if(i===0&&!start){pathNodes.push(sequence[i].id);continue}
  if(i===0) {pathNodes.push(sequence[i].id);continue}
  const from=sequence[i-1],to=sequence[i];
  const result=graphApi.findPath(graph,from.id,to.id,{map:graph.map,mode:graph.mode,season:graph.season,imageKeys:graph.coordinateImageKeys});
  if(!result)return {status:'unreachable',fromId:from.id,toId:to.id,completedSegments:i-1};
  for(let j=1;j<result.nodes.length;j++)pathNodes.push(result.nodes[j].id);
  for(const edge of result.edges)pathEdges.push(edge.id);
  totalCost+=result.totalCost;
  warnings.push(...(result.warnings||[]));
 }
 return {status:'ok',pathNodes,pathEdges,totalCost,warnings,startConnected:!!start,needsStartConnection:!start};
}
function buildRoadAwareObjectiveRoute(graph,targets,endpoint,origin,seedOrder,graphApi){
 if(!graph||!Array.isArray(targets)||!endpoint||!graphApi||typeof graphApi.findPath!=='function')return {status:'invalid'};
 const nodeIds=new Set((graph.nodes||[]).map(node=>node.id));
 const objectives=targets.filter(point=>point&&point.id!==endpoint.id);
 for(const point of [...objectives,endpoint])if(!nodeIds.has(point.id))return {status:'missing-node',pointId:point.id};
 const start=origin&&nodeIds.has(origin.id)?origin:null;
 const remaining=new Map(objectives.map(point=>[point.id,point]));
 const ordered=[],pathNodes=[],pathEdges=[],warnings=[];
 let current=start||null,totalCost=0;
 if(!current&&remaining.size){
  const first=(seedOrder||[]).find(point=>point&&remaining.has(point.id))||remaining.values().next().value;
  ordered.push(first);remaining.delete(first.id);current=first;
  pathNodes.push(first.id);
 }else if(current){pathNodes.push(current.id)}
 function connect(from,to){
  const result=graphApi.findPath(graph,from.id,to.id,{map:graph.map,mode:graph.mode,season:graph.season,imageKeys:graph.coordinateImageKeys});
  if(!result)return null;
  for(let i=1;i<result.nodes.length;i++)pathNodes.push(result.nodes[i].id);
  for(const edge of result.edges)pathEdges.push(edge.id);
  totalCost+=result.totalCost;warnings.push(...(result.warnings||[]));
  return result;
 }
 while(remaining.size){
  let best=null,bestPath=null,bestCost=Infinity;
  for(const candidate of remaining.values()){
   const path=connectPreview(graph,current,candidate,graphApi);
   if(path&&path.totalCost<bestCost){best=candidate;bestPath=path;bestCost=path.totalCost}
  }
  if(!best)return {status:'unreachable',fromId:current?.id||null,toId:null,remainingIds:[...remaining.keys()]};
  const path=connect(current,best);
  if(!path)return {status:'unreachable',fromId:current.id,toId:best.id};
  ordered.push(best);remaining.delete(best.id);current=best;
 }
 if(!current){current=endpoint;pathNodes.push(endpoint.id)}
 else if(current.id!==endpoint.id){
  const path=connect(current,endpoint);
  if(!path)return {status:'unreachable',fromId:current.id,toId:endpoint.id};
 }
 ordered.push(endpoint);
 return {status:'ok',orderedPoints:ordered,pathNodes,pathEdges,totalCost,warnings,startConnected:!!start,needsStartConnection:!start};
}
function connectPreview(graph,from,to,graphApi){
 return graphApi.findPath(graph,from.id,to.id,{map:graph.map,mode:graph.mode,season:graph.season,imageKeys:graph.coordinateImageKeys});
}
root.NovaRoutePathBuilder={buildObjectivePath,buildRoadAwareObjectiveRoute};
})(typeof globalThis!=='undefined'?globalThis:this);
