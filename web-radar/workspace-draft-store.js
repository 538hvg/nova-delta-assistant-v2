(function(root){
  'use strict';
  const DB_NAME='nova-web-radar-drafts';
  const STORE_NAME='drafts';
  const FALLBACK_PREFIX='nova-web-radar-draft:';
  let databasePromise=null;
  function openDatabase(){
    if(!root.indexedDB)return Promise.reject(new Error('IndexedDB unavailable'));
    if(databasePromise)return databasePromise;
    databasePromise=new Promise((resolve,reject)=>{
      const request=root.indexedDB.open(DB_NAME,1);
      request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME)};
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error||new Error('IndexedDB open failed'));
      request.onblocked=()=>reject(new Error('IndexedDB upgrade blocked'));
    }).catch(error=>{databasePromise=null;throw error});
    return databasePromise;
  }
  function runTransaction(mode,operation){
    return openDatabase().then(db=>new Promise((resolve,reject)=>{
      let result;
      const tx=db.transaction(STORE_NAME,mode);
      const store=tx.objectStore(STORE_NAME);
      try{
        const request=operation(store);
        if(request){request.onsuccess=()=>{result=request.result};request.onerror=()=>reject(request.error||new Error('IndexedDB request failed'))}
      }catch(error){reject(error);return}
      tx.oncomplete=()=>resolve(result);
      tx.onerror=()=>reject(tx.error||new Error('IndexedDB transaction failed'));
      tx.onabort=()=>reject(tx.error||new Error('IndexedDB transaction aborted'));
    }));
  }
  function fallbackSave(key,value){
    if(!root.localStorage)throw new Error('Browser storage unavailable');
    root.localStorage.setItem(FALLBACK_PREFIX+key,JSON.stringify(value));
  }
  async function save(key,value){
    if(typeof key!=='string'||!key)throw new TypeError('Draft key required');
    try{await runTransaction('readwrite',store=>store.put(value,key))}
    catch(error){fallbackSave(key,value)}
    return true;
  }
  async function load(key){
    if(typeof key!=='string'||!key)throw new TypeError('Draft key required');
    try{
      const value=await runTransaction('readonly',store=>store.get(key));
      if(value!==undefined)return value;
    }catch{}
    if(!root.localStorage)return null;
    try{const raw=root.localStorage.getItem(FALLBACK_PREFIX+key);return raw?JSON.parse(raw):null}catch{return null}
  }
  async function clear(key){
    if(typeof key!=='string'||!key)throw new TypeError('Draft key required');
    try{await runTransaction('readwrite',store=>store.delete(key))}catch{}
    try{root.localStorage?.removeItem(FALLBACK_PREFIX+key)}catch{}
    return true;
  }
  root.NovaWorkspaceDraftStore={save,load,clear};
})(typeof globalThis!=='undefined'?globalThis:this);
