(function(root){
 'use strict';
 function indexUniquePoints(points){
  const byId=new Map(),duplicates=new Set();
  for(const point of Array.isArray(points)?points:[]){
   if(!point||typeof point.id!=='string'||!point.id)continue;
   if(byId.has(point.id)){byId.delete(point.id);duplicates.add(point.id);continue}
   if(!duplicates.has(point.id))byId.set(point.id,point);
  }
  return byId;
 }
 function uniqueRouteIds(routeIds){
  const seen=new Set(),result=[];
  for(const id of Array.isArray(routeIds)?routeIds:[]){
   if(typeof id!=='string'||!id||seen.has(id))continue;
   seen.add(id);result.push(id);
  }
  return result;
 }
 function pruneCompletedRouteIds(points,routeIds,visitedIds){
  const byId=indexUniquePoints(points),visited=new Set(Array.isArray(visitedIds)?visitedIds:[]);
  const ids=uniqueRouteIds(routeIds);
  return ids.filter((id,index)=>{
   const point=byId.get(id);
   const finalExtraction=index===ids.length-1&&point?.type==='extract';
   const completedObjective=(point?.type==='loot'||point?.type==='key')&&visited.has(id);
   return !!point&&(finalExtraction||!completedObjective);
  });
 }
 function deriveRouteProgress(input={}){
  const points=Array.isArray(input.points)?input.points:[];
  const routeIds=uniqueRouteIds(input.routeIds);
  const visited=new Set(Array.isArray(input.visitedIds)?input.visitedIds:[]);
  const byId=indexUniquePoints(points);
  // Synced route IDs are advisory. Drop unknown/ambiguous IDs and duplicate IDs;
  // only a final extraction is a valid route endpoint.
  const route=routeIds.map(id=>byId.get(id)).filter(Boolean);
  // An extraction is valid only when the original final route ID resolves to it.
  // Do not promote an earlier exit after a trailing unknown/ambiguous ID is dropped.
  const finalRoutePoint=routeIds.length?byId.get(routeIds[routeIds.length-1]):null;
  const extraction=finalRoutePoint?.type==='extract'?finalRoutePoint:null;
  const objectives=route.filter(point=>point.type!=='extract'&&
   !((point.type==='loot'||point.type==='key')&&visited.has(point.id)));
  const activeRoute=[...objectives,...(extraction?[extraction]:[])];
  const visitedCount=[...byId.values()].filter(point=>(point.type==='loot'||point.type==='key')&&visited.has(point.id)).length;
  const nextPoint=objectives[0]||extraction||null;
  let status='no-route',label='尚未规划路线';
  if(activeRoute.length){
   if(input.trackingState==='lost'){status='position-lost';label='定位中断 · 目标已保留'}
   else if(input.hasPosition!==true){status='waiting-position';label='等待实时定位'}
   else if(!objectives.length&&extraction){status='extraction-next';label='物资目标已完成 · 前往最终撤离点'}
   else{status='navigating';label='路线执行中'}
  }
  return {
   status,label,nextPoint:nextPoint?{id:nextPoint.id,name:nextPoint.name||nextPoint.id,type:nextPoint.type}:null,
   extraction:extraction?{id:extraction.id,name:extraction.name||extraction.id}:null,
   extractionReminder:status==='extraction-next',
   visitedCount,remainingObjectives:objectives.length,routeStopCount:activeRoute.length
  };
 }
 root.NovaRouteProgress={deriveRouteProgress,pruneCompletedRouteIds};
})(typeof globalThis!=='undefined'?globalThis:this);
