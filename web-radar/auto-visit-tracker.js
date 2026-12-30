(function(root){
  'use strict';
  function validUnitCoordinate(value){return Number.isFinite(value)&&value>=0&&value<=1}
  function createAutoVisitTracker(options={}){
    const radius=Number.isFinite(options.radius)?options.radius:0.012;
    const confirmations=Number.isInteger(options.confirmations)?options.confirmations:5;
    const minIntervalMs=Number.isFinite(options.minIntervalMs)?options.minIntervalMs:200;
    const maxGapMs=Number.isFinite(options.maxGapMs)?options.maxGapMs:700;
    const minDwellMs=Number.isFinite(options.minDwellMs)?options.minDwellMs:1200;
    const candidates=new Map();
    let lastCapturedAt=null;
    function observe(player,points,visitedPointIds=[],now=Date.now()){
      if(!player||!Array.isArray(points)||!Number.isFinite(now)||
         !Number.isFinite(player.x)||!Number.isFinite(player.y)||
         !Number.isFinite(player.confidence)||player.confidence<0.82||player.confidence>1||
         !validUnitCoordinate(player.x)||!validUnitCoordinate(player.y)||player.source!=='PC游戏画面'||
         !Number.isFinite(player.capturedAt)||now-player.capturedAt< -1000||now-player.capturedAt>1800){
        candidates.clear();return [];
      }
      // A repeated or out-of-order capture frame is not a new dwell confirmation.
      if(lastCapturedAt!==null&&player.capturedAt<=lastCapturedAt){candidates.clear();return []}
      lastCapturedAt=player.capturedAt;
      const visited=new Set(Array.isArray(visitedPointIds)?visitedPointIds:[]);
      const eligible=points.filter(point=>point&&
        (point.type==='loot'||point.type==='key')&&point.autoVisitEligible===true&&typeof point.id==='string'&&
        !visited.has(point.id)&&(point.layerId||'')===(player.layerId||'')&&
        typeof player.coordinateImageKey==='string'&&player.coordinateImageKey.length>0&&
        point.coordinateImageKey===player.coordinateImageKey&&
        validUnitCoordinate(point.x)&&validUnitCoordinate(point.y));
      const eligibleIds=new Set();
      for(const point of eligible){
        if(eligibleIds.has(point.id)){candidates.clear();return []}
        eligibleIds.add(point.id);
      }
      eligible.sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y));
      const nearest=eligible[0];
      const nearestDistance=nearest?Math.hypot(nearest.x-player.x,nearest.y-player.y):Infinity;
      const secondDistance=eligible[1]?Math.hypot(eligible[1].x-player.x,eligible[1].y-player.y):Infinity;
      // If two eligible targets are effectively tied, location alone cannot tell
      // which one was searched. Fail closed rather than marking the wrong point.
      if(!nearest||nearestDistance>radius||Math.abs(secondDistance-nearestDistance)<=1e-6){
        candidates.clear();return [];
      }
      for(const id of candidates.keys())if(id!==nearest.id)candidates.delete(id);
      const previous=candidates.get(nearest.id);
      if(previous&&now-previous.at<minIntervalMs)return [];
      const continuous=previous&&now-previous.at<=maxGapMs;
      const count=continuous?previous.count+1:1;
      const startedAt=continuous?previous.startedAt:now;
      if(count>=confirmations&&now-startedAt>=minDwellMs){candidates.delete(nearest.id);return [nearest.id]}
      candidates.set(nearest.id,{count,at:now,startedAt});
      return [];
    }
    function reset(){candidates.clear();lastCapturedAt=null}
    return {observe,reset};
  }
  root.NovaAutoVisitTracker={createAutoVisitTracker};
})(typeof globalThis!=='undefined'?globalThis:this);
