(function(root){
  'use strict';
  function clone(value){return JSON.parse(JSON.stringify(value))}
  function validRecord(value){return !!value&&typeof value==='object'&&!Array.isArray(value)}
  function validMap(value){return validRecord(value)&&Array.isArray(value.points)&&Array.isArray(value.route)}
  function validateSnapshot(snapshot,expected){
    if(!snapshot||snapshot.schemaVersion!==1||typeof snapshot.pin!=='string'||typeof snapshot.origin!=='string')return {ok:false,reason:'invalid-snapshot'};
    if(expected?.pin&&snapshot.pin!==expected.pin)return {ok:false,reason:'wrong-room'};
    if(expected?.origin&&snapshot.origin!==expected.origin)return {ok:false,reason:'wrong-origin'};
    if(!Number.isSafeInteger(snapshot.remoteRevision)||snapshot.remoteRevision<0||!validRecord(snapshot.remoteState)||!validRecord(snapshot.localMaps))return {ok:false,reason:'invalid-versions'};
    if(!Array.isArray(snapshot.dirtyMapNames)||!snapshot.dirtyMapNames.length)return {ok:false,reason:'no-local-maps'};
    if(new Set(snapshot.dirtyMapNames).size!==snapshot.dirtyMapNames.length)return {ok:false,reason:'duplicate-dirty-map'};
    for(const name of snapshot.dirtyMapNames){
      if(typeof name!=='string'||!name||!Object.prototype.hasOwnProperty.call(snapshot.localMaps,name)||!validMap(snapshot.localMaps[name]))return {ok:false,reason:'invalid-local-map'};
    }
    if(!validRecord(snapshot.remoteState.maps))return {ok:false,reason:'invalid-remote-state'};
    for(const [name,map] of Object.entries(snapshot.remoteState.maps)){
      if(!name||!validMap(map))return {ok:false,reason:'invalid-remote-map'};
    }
    return {ok:true};
  }
  function buildResolution(snapshot,choices,expected){
    const check=validateSnapshot(snapshot,expected);
    if(!check.ok)throw new Error('Cannot resolve conflict: '+check.reason);
    const remote=clone(snapshot.remoteState);
    const maps={...(remote.maps||{})};
    const selected=[];
    for(const name of snapshot.dirtyMapNames){
      const choice=choices?.[name];
      if(choice==='local'){maps[name]=clone(snapshot.localMaps[name]);selected.push(name)}
      else if(choice!=='remote')throw new Error('Unknown conflict choice for '+name);
    }
    const workspace={...remote,maps};
    if(selected.includes(snapshot.map))workspace.map=snapshot.map;
    return {workspace,selectedLocalMaps:selected,remoteRevision:snapshot.remoteRevision};
  }
  root.NovaSyncConflictResolution={validateSnapshot,buildResolution};
})(typeof globalThis!=='undefined'?globalThis:this);
