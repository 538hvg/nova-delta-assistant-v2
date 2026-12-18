(function(root){
 'use strict';

 function pruneCompletedRouteIds(points,routeIds,visitedIds){
  const byId=new Map((Array.isArray(points)?points:[]).filter(point=>point&&typeof point.id==='string').map(point=>[point.id,point]));
  const visited=new Set(Array.isArray(visitedIds)?visitedIds:[]);
  const ids=Array.isArray(routeIds)?routeIds:[];
  return ids.filter((id,index)=>{
   const point=byId.get(id);
   const finalExtraction=index===ids.length-1&&point?.type==='extract';
   const completedObjective=(point?.type==='loot'||point?.type==='key')&&visited.has(id);
   return finalExtraction||!completedObjective;
  });
 }
 function deriveRouteProgress(input={}){
  const points=Array.isArray(input.points)?input.points:[];
  const routeIds=Array.isArray(input.routeIds)?input.routeIds:[];
  const visited=new Set(Array.isArray(input.visitedIds)?input.visitedIds:[]);
  const byId=new Map(points.filter(point=>point&&typeof point.id==='string').map(point=>[point.id,point]));
  // Treat synced route IDs as advisory: completed loot/key objectives are skipped,
  // while the chosen extraction endpoint is always retained as the final stop.
  const route=routeIds.map(id=>byId.get(id)).filter(Boolean);
  const extraction=route.length&&route[route.length-1].type==='extract'?route[route.length-1]:null;
  const objectives=route.filter(point=>point.type!=='extract'&&
   !((point.type==='loot'||point.type==='key')&&visited.has(point.id)));
  const activeRoute=[...objectives,...(extraction?[extraction]:[])];
  const visitedCount=points.filter(point=>(point.type==='loot'||point.type==='key')&&visited.has(point.id)).length;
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
