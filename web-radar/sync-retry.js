(function(root){
  'use strict';
  const delays=[1000,2000,4000,8000,16000];
  function latestRevision(current,candidate){
    const base=Number.isSafeInteger(current)&&current>=0?current:0;
    return Number.isSafeInteger(candidate)&&candidate>=0?Math.max(base,candidate):base;
  }
  function isCurrentGeneration(generation,currentGeneration){return Number.isSafeInteger(generation)&&generation===currentGeneration;}
  function isCurrentSession(snapshot,current){return !!snapshot&&!!current&&typeof snapshot.pin==='string'&&snapshot.pin.length>0&&snapshot.pin===current.pin&&Number.isSafeInteger(snapshot.generation)&&snapshot.generation===current.generation;}
  function shouldApplyReconnectedSnapshot(snapshot,current,options={}){
    if(!isCurrentSession(snapshot,current)||snapshot.origin!==current.origin||options.conflictBlocked===true)return false;
    if(!Number.isSafeInteger(options.revision)||!Number.isSafeInteger(options.currentRevision)||options.revision<=options.currentRevision)return false;
    return !!options.state&&typeof options.state==='object'&&!Array.isArray(options.state)&&!!options.state.maps&&typeof options.state.maps==='object'&&!Array.isArray(options.state.maps);
  }
  function delayForAttempt(attempt){
    if(!Number.isInteger(attempt)||attempt<1||attempt>delays.length)return null;
    return delays[attempt-1];
  }
  root.NovaSyncRetry={delayForAttempt,isCurrentGeneration,isCurrentSession,latestRevision,shouldApplyReconnectedSnapshot,maxAttempts:delays.length};
})(typeof globalThis!=='undefined'?globalThis:this);
