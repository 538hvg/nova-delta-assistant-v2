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
root.NovaRoutePathBuilder={buildObjectivePath};
})(typeof globalThis!=='undefined'?globalThis:this);
