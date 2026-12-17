(function(root){
  'use strict';
  function mergeRaidExitHistory(localHistory,remoteHistory){
    const byRaidId=new Map();
    for(const item of [...(Array.isArray(remoteHistory)?remoteHistory:[]),...(Array.isArray(localHistory)?localHistory:[])]){
      if(!item||typeof item.raidId!=='string'||!item.raidId)continue;
      const previous=byRaidId.get(item.raidId);
      if(!previous||(Number.isFinite(item.recordedAt)&&(!Number.isFinite(previous.recordedAt)||item.recordedAt>=previous.recordedAt)))byRaidId.set(item.raidId,item);
    }
    return [...byRaidId.values()].sort((a,b)=>(a.recordedAt||0)-(b.recordedAt||0)||a.raidId.localeCompare(b.raidId)).slice(-1000);
  }
  function mergePointRecords(localPoints,remotePoints,localTombstones,remoteTombstones){
    const pointsById=new Map();
    for(const point of [...(Array.isArray(remotePoints)?remotePoints:[]),...(Array.isArray(localPoints)?localPoints:[])]){
      if(!point||typeof point.id!=='string'||!point.id)continue;
      const previous=pointsById.get(point.id),stamp=Number.isFinite(point.updatedAt)?point.updatedAt:0,previousStamp=Number.isFinite(previous?.updatedAt)?previous.updatedAt:0;
      if(!previous||stamp>=previousStamp)pointsById.set(point.id,point);
    }
    const tombstonesById=new Map();
    for(const tombstone of [...(Array.isArray(remoteTombstones)?remoteTombstones:[]),...(Array.isArray(localTombstones)?localTombstones:[])]){
      if(!tombstone||typeof tombstone.id!=='string'||!tombstone.id||!Number.isFinite(tombstone.deletedAt))continue;
      const previous=tombstonesById.get(tombstone.id);
      if(!previous||tombstone.deletedAt>=previous.deletedAt)tombstonesById.set(tombstone.id,tombstone);
    }
    const points=[...pointsById.values()].filter(point=>{
      const tombstone=tombstonesById.get(point.id),updatedAt=Number.isFinite(point.updatedAt)?point.updatedAt:0;
      return !tombstone||updatedAt>tombstone.deletedAt;
    });
    return {points,pointTombstones:[...tombstonesById.values()].sort((a,b)=>a.id.localeCompare(b.id))};
  }
  function mergeRemotePreservingLocalMaps(local,remote,dirtyMapNames){
    if(!local||typeof local!=='object'||!remote||typeof remote!=='object'||
      !local.maps||typeof local.maps!=='object'||!remote.maps||typeof remote.maps!=='object')return remote;
    const maps={...remote.maps};
    for(const name of dirtyMapNames||[]){
      if(Object.prototype.hasOwnProperty.call(local.maps,name)){
        const localMap=local.maps[name],remoteMap=remote.maps[name];
        if(remoteMap&&localMap&&typeof localMap==='object'&&typeof remoteMap==='object'){
          const mergedPoints=mergePointRecords(localMap.points,remoteMap.points,localMap.pointTombstones,remoteMap.pointTombstones);
          maps[name]={...remoteMap,...localMap,...mergedPoints,raidExitHistory:mergeRaidExitHistory(localMap.raidExitHistory,remoteMap.raidExitHistory)};
          const pointIds=new Set(mergedPoints.points.map(point=>point.id));
          maps[name].route=(Array.isArray(localMap.route)?localMap.route:[]).filter(id=>pointIds.has(id));
          maps[name].routePath=(Array.isArray(localMap.routePath)?localMap.routePath:[]).filter(id=>pointIds.has(id));
          maps[name].visitedPointIds=(Array.isArray(localMap.visitedPointIds)?localMap.visitedPointIds:[]).filter(id=>pointIds.has(id));
          maps[name].transitions=(Array.isArray(localMap.transitions)?localMap.transitions:[]).filter(edge=>pointIds.has(edge.from)&&pointIds.has(edge.to));
          maps[name].routeGraphs=(Array.isArray(localMap.routeGraphs)?localMap.routeGraphs:[]).map(graph=>{
            const nodes=(Array.isArray(graph.nodes)?graph.nodes:[]).filter(node=>pointIds.has(node.id));
            const ids=new Set(nodes.map(node=>node.id));
            return {...graph,nodes,edges:(Array.isArray(graph.edges)?graph.edges:[]).filter(edge=>ids.has(edge.from)&&ids.has(edge.to))};
          }).filter(graph=>graph.nodes.length>0);
        }else maps[name]=localMap;
      }
    }
    const activeMapIsDirty=Array.from(dirtyMapNames||[]).includes(local.map);
    return {...remote,map:activeMapIsDirty?local.map:remote.map,maps};
  }
  root.NovaWorkspaceMerge={mergeRemotePreservingLocalMaps,mergeRaidExitHistory,mergePointRecords};
})(typeof globalThis!=='undefined'?globalThis:this);
