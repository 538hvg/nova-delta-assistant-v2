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
  function mergeRemotePreservingLocalMaps(local,remote,dirtyMapNames){
    if(!local||typeof local!=='object'||!remote||typeof remote!=='object'||
      !local.maps||typeof local.maps!=='object'||!remote.maps||typeof remote.maps!=='object')return remote;
    const maps={...remote.maps};
    for(const name of dirtyMapNames||[]){
      if(Object.prototype.hasOwnProperty.call(local.maps,name)){
        const localMap=local.maps[name],remoteMap=remote.maps[name];
        maps[name]=remoteMap&&localMap&&typeof localMap==='object'&&typeof remoteMap==='object'
          ? {...localMap,raidExitHistory:mergeRaidExitHistory(localMap.raidExitHistory,remoteMap.raidExitHistory)}
          : localMap;
      }
    }
    const activeMapIsDirty=Array.from(dirtyMapNames||[]).includes(local.map);
    return {...remote,map:activeMapIsDirty?local.map:remote.map,maps};
  }
  root.NovaWorkspaceMerge={mergeRemotePreservingLocalMaps,mergeRaidExitHistory};
})(typeof globalThis!=='undefined'?globalThis:this);
