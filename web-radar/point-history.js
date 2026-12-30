(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NovaPointHistory=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function clone(value){if(typeof structuredClone==='function')return structuredClone(value);return JSON.parse(JSON.stringify(value))}
 function createHistory(options={}){
  const limit=Math.max(2,Math.floor(Number(options.limit)||50));
  let past=[],future=[];
  function record(snapshot){past.push(clone(snapshot));if(past.length>limit)past.shift();future=[];return state()}
  function undo(current){if(past.length<2)return null;future.push(clone(current));past.pop();return clone(past[past.length-1])}
  function redo(current){if(!future.length)return null;const next=future.pop();past.push(clone(next));if(past.length>limit)past.shift();return clone(next)}
  function reset(snapshot){past=[clone(snapshot)];future=[];return state()}
  function state(){return{canUndo:past.length>1,canRedo:future.length>0,undoCount:Math.max(0,past.length-1),redoCount:future.length}}
  return{record,undo,redo,reset,state}
 }
 return{createHistory,clone}
});
