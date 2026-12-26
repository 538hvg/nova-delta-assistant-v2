(function(root){
'use strict';
function coordinatesMatch(point,node){
 if(point?.x==null&&point?.y==null)return true;
 return Number.isFinite(point.x)&&Number.isFinite(point.y)&&
  Math.abs(point.x-node.x)<=1e-9&&Math.abs(point.y-node.y)<=1e-9;
}
function buildObjectivePath(graph,orderedPoints,origin,graphApi){
 if(!graph||!Array.isArray(orderedPoints)||!orderedPoints.length||!graphApi||typeof graphApi.findPath!=='function')return {status:'invalid',reason:'missing-graph-or-objectives'};
 const graphNodes=new Map((graph.nodes||[]).map(node=>[node.id,node]));
 const nodeIds=new Set(graphNodes.keys());
 for(const point of orderedPoints){
  if(!point||!nodeIds.has(point.id))return {status:'missing-node',pointId:point?.id||null};
  const node=graphNodes.get(point.id);
  if((point.layerId!=null&&(point.layerId||'')!==(node.layerId||''))||
     (point.coordinateImageKey!=null&&point.coordinateImageKey!==node.coordinateImageKey)||
     !coordinatesMatch(point,node)||
     (point.mode!=null&&point.mode!=='all'&&point.mode!==graph.mode))return {status:'identity-mismatch',pointId:point.id};
 }
 const originNode=origin&&graphNodes.get(origin.id);
 const originMatches=originNode&&
  (origin.layerId==null||(origin.layerId||'')===(originNode.layerId||''))&&
  (origin.coordinateImageKey==null||origin.coordinateImageKey===originNode.coordinateImageKey)&&
  coordinatesMatch(origin,originNode)&&
  (origin.mode==null||origin.mode==='all'||origin.mode===graph.mode);
 const start=originMatches?origin:null;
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
function isVerifiedRoutePoint(point,expected={}){
 if(!point||point.verification!=='verified'||typeof point.coordinateImageKey!=='string'||!point.coordinateImageKey)return false;
 if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>1||point.y<0||point.y>1)return false;
 const pointLayerId=point.layerId==null?'':point.layerId;if(typeof pointLayerId!=='string')return false;
 if(!expected||typeof expected.imageKey!=='string'||!expected.imageKey||point.coordinateImageKey!==expected.imageKey)return false;
 if(typeof expected.layerId!=='string'||pointLayerId!==expected.layerId)return false;
 if(typeof expected.mode!=='string'||!expected.mode)return false;
 if(point.mode!=null&&point.mode!=='all'&&point.mode!==expected.mode)return false;
 return true;
}
function defaultPriority(point){
 if(!point)return 0;
 if(point.type==='extract')return -100;
 if(point.category==='valuable')return 4;
 if(point.category==='card'||point.type==='key')return 3;
 if(point.category==='outdoor')return 2;
 if(point.category==='other')return 1;
 return 0;
}
function buildRoadAwareObjectiveRoute(graph,targets,endpoint,origin,seedOrder,graphApi,options={}){
 if(!graph||!Array.isArray(targets)||!endpoint||!graphApi||typeof graphApi.findPath!=='function')return {status:'invalid'};
 const priorityOf=typeof options.priorityOf==='function'?options.priorityOf:defaultPriority;
 const detourRatio=Number.isFinite(options.detourRatio)?Math.max(0,Math.min(3,options.detourRatio)):0.5;
 const detourFloor=Number.isFinite(options.detourFloor)?Math.max(0,options.detourFloor):0.15;
 const graphNodes=new Map((graph.nodes||[]).map(node=>[node.id,node]));
 const objectives=targets.filter(point=>point&&point.id!==endpoint.id);
 for(const point of [...objectives,endpoint]){
  const node=graphNodes.get(point.id);
  if(!node)return {status:'missing-node',pointId:point.id};
  if((point.layerId!=null&&(point.layerId||'')!==(node.layerId||''))||(point.coordinateImageKey!=null&&point.coordinateImageKey!==node.coordinateImageKey)||!coordinatesMatch(point,node))return {status:'identity-mismatch',pointId:point.id};
  if(point.mode!=null&&point.mode!=='all'&&point.mode!==graph.mode)return {status:'identity-mismatch',pointId:point.id};
 }
 const originNode=origin&&graphNodes.get(origin.id);
 const originMatches=originNode&&
  (origin.layerId==null||(origin.layerId||'')===(originNode.layerId||''))&&
  (origin.coordinateImageKey==null||origin.coordinateImageKey===originNode.coordinateImageKey)&&
  coordinatesMatch(origin,originNode)&&
  (origin.mode==null||origin.mode==='all'||origin.mode===graph.mode);
 const start=originMatches?origin:null;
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
  const candidates=[];
  for(const candidate of remaining.values()){
   const path=connectPreview(graph,current,candidate,graphApi);
   if(path)candidates.push({point:candidate,path,cost:path.totalCost,priority:Number(priorityOf(candidate))||0});
  }
  if(!candidates.length)return {status:'unreachable',fromId:current?.id||null,toId:null,remainingIds:[...remaining.keys()]};
  const cheapest=Math.min(...candidates.map(item=>item.cost));
  const detourLimit=cheapest+Math.max(detourFloor,cheapest*detourRatio);
  const reasonable=candidates.filter(item=>item.cost<=detourLimit+1e-9);
  const pool=reasonable.length?reasonable:candidates;
  pool.sort((a,b)=>b.priority-a.priority||a.cost-b.cost||String(a.point.id).localeCompare(String(b.point.id)));
  const best=pool[0].point;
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
function findNearestGraphNode(graph,position,maxDistance=.025){
 if(!graph||!position||!Number.isFinite(position.x)||!Number.isFinite(position.y)||!Number.isFinite(maxDistance)||maxDistance<0)return null;
 const layerId=position.layerId||'',imageKey=position.coordinateImageKey;
 if(typeof imageKey!=='string'||!imageKey||graph.coordinateImageKeys?.[layerId]!==imageKey)return null;
 let best=null;
 for(const node of graph.nodes||[]){
  if((node.layerId||'')!==layerId||node.coordinateImageKey!==imageKey||!Number.isFinite(node.x)||!Number.isFinite(node.y))continue;
  const distance=Math.hypot(node.x-position.x,node.y-position.y);
  if(distance<=maxDistance&&(!best||distance<best.distance))best={node,distance};
 }
 return best;
}
function connectPreview(graph,from,to,graphApi){
 return graphApi.findPath(graph,from.id,to.id,{map:graph.map,mode:graph.mode,season:graph.season,imageKeys:graph.coordinateImageKeys});
}
root.NovaRoutePathBuilder={buildObjectivePath,buildRoadAwareObjectiveRoute,defaultPriority,findNearestGraphNode,isVerifiedRoutePoint};
})(typeof globalThis!=='undefined'?globalThis:this);
