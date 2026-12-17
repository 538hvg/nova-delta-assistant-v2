(function(root){
  'use strict';
  function mergeRemotePreservingLocalMaps(local,remote,dirtyMapNames){
    if(!local||typeof local!=='object'||!remote||typeof remote!=='object'||
      !local.maps||typeof local.maps!=='object'||!remote.maps||typeof remote.maps!=='object')return remote;
    const maps={...remote.maps};
    for(const name of dirtyMapNames||[]){
      if(Object.prototype.hasOwnProperty.call(local.maps,name))maps[name]=local.maps[name];
    }
    const activeMapIsDirty=(dirtyMapNames||[]).includes?.(local.map) || (dirtyMapNames instanceof Set && dirtyMapNames.has(local.map));
    return {...remote,map:activeMapIsDirty?local.map:remote.map,maps};
  }
  root.NovaWorkspaceMerge={mergeRemotePreservingLocalMaps};
})(typeof globalThis!=='undefined'?globalThis:this);
