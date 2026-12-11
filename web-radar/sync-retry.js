(function(root){
  'use strict';
  const delays=[1000,2000,4000,8000,16000];
  function delayForAttempt(attempt){
    if(!Number.isInteger(attempt)||attempt<1||attempt>delays.length)return null;
    return delays[attempt-1];
  }
  root.NovaSyncRetry={delayForAttempt,maxAttempts:delays.length};
})(typeof globalThis!=='undefined'?globalThis:this);
