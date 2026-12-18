(function(root){
 'use strict';
 function deriveRouteProgress(input={}){
  const points=Array.isArray(input.points)?input.points:[];
  const routeIds=Array.isArray(input.routeIds)?input.routeIds:[];
  const visited=new Set(Array.isArray(input.visitedIds)?input.visitedIds:[]);
  const byId=new Map(points.filter(point=>point&&typeof point.id==='string').map(point=>[point.id,point]));
  const route=routeIds.map(id=>byId.get(id)).filter(Boolean);
  const extraction=route.length&&route[route.length-1].type==='extract'?route[route.length-1]:null;
  const objectives=route.filter(point=>point.type!=='extract');
  const visitedCount=points.filter(point=>(point.type==='loot'||point.type==='key')&&visited.has(point.id)).length;
  const nextPoint=objectives[0]||extraction||null;
  let status='no-route',label='尚未规划路线';
  if(route.length){
   if(input.trackingState==='lost'){status='position-lost';label='定位中断 · 目标已保留'}
   else if(input.hasPosition!==true){status='waiting-position';label='等待实时定位'}
   else if(!objectives.length&&extraction){status='extraction-next';label='前往最终撤离点'}
   else{status='navigating';label='路线执行中'}
  }
  return {
   status,label,nextPoint:nextPoint?{id:nextPoint.id,name:nextPoint.name||nextPoint.id,type:nextPoint.type}:null,
   extraction:extraction?{id:extraction.id,name:extraction.name||extraction.id}:null,
   visitedCount,remainingObjectives:objectives.length,routeStopCount:route.length
  };
 }
 root.NovaRouteProgress={deriveRouteProgress};
})(typeof globalThis!=='undefined'?globalThis:this);
