(function(root){
  'use strict';
  const delays=[1000,2000,4000,8000,16000];
  function latestRevision(current,candidate){
    const base=Number.isSafeInteger(current)&&current>=0?current:0;
    return Number.isSafeInteger(candidate)&&candidate>=0?Math.max(base,candidate):base;
  }
  function isCurrentGeneration(generation,currentGeneration){return Number.isSafeInteger(generation)&&generation===currentGeneration;}
  function delayForAttempt(attempt){
    if(!Number.isInteger(attempt)||attempt<1||attempt>delays.length)return null;
    return delays[attempt-1];
  }
  root.NovaSyncRetry={delayForAttempt,isCurrentGeneration,latestRevision,maxAttempts:delays.length};
})(typeof globalThis!=='undefined'?globalThis:this);
