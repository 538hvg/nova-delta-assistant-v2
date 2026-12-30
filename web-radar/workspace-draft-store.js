(function(root){
  'use strict';
  const DB_NAME='nova-web-radar-drafts';
  const STORE_NAME='drafts';
  const FALLBACK_PREFIX='nova-web-radar-draft:';
  let databasePromise=null;
  let databaseFactory=null;
  function openDatabase(){
    if(!root.indexedDB)return Promise.reject(new Error('IndexedDB unavailable'));
    if(databaseFactory!==root.indexedDB){databaseFactory=root.indexedDB;databasePromise=null;}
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
    let indexedDbError=null;
    if(root.indexedDB){
      try{
        const value=await runTransaction('readonly',store=>store.get(key));
        if(value!==undefined&&value!==null)return value;
      }catch(error){indexedDbError=error}
    }
    if(!root.localStorage){
      if(indexedDbError)throw indexedDbError;
      return null;
    }
    try{
      const raw=root.localStorage.getItem(FALLBACK_PREFIX+key);
      if(raw)return JSON.parse(raw);
      if(indexedDbError)throw new Error('IndexedDB草稿读取失败，且本机备用存储中没有可确认的副本：'+(indexedDbError.message||'存储读取错误'));
      return null;
    }catch(error){
      if(indexedDbError&&error?.message?.startsWith('IndexedDB草稿读取失败'))throw error;
      throw new Error('本机备用草稿读取失败：'+(error?.message||'浏览器存储不可用'));
    }
  }
  function matchesExpectedDraft(value,expected){
    return !!value&&!!expected&&typeof expected.pin==='string'&&value.pin===expected.pin&&Number.isFinite(expected.savedAt)&&value.savedAt===expected.savedAt&&(!Number.isSafeInteger(expected.editVersion)||value.editVersion===expected.editVersion);
  }
  function isAtOrBeforeExpectedDraft(value,expected){
    if(!value||!expected||typeof expected.pin!=='string'||value.pin!==expected.pin||!Number.isFinite(value.savedAt)||!Number.isFinite(expected.savedAt))return false;
    if(value.savedAt<expected.savedAt)return true;
    if(value.savedAt>expected.savedAt)return false;
    if(Number.isSafeInteger(expected.editVersion)&&Number.isSafeInteger(value.editVersion))return value.editVersion<=expected.editVersion;
    return matchesExpectedDraft(value,expected);
  }
  async function clear(key,expected){
    if(typeof key!=='string'||!key)throw new TypeError('Draft key required');
    if(!expected){try{await runTransaction('readwrite',store=>store.delete(key))}catch{}try{root.localStorage?.removeItem(FALLBACK_PREFIX+key)}catch{}return true;}
    let cleared=false;
    try{cleared=await openDatabase().then(db=>new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE_NAME,'readwrite'),store=tx.objectStore(STORE_NAME),request=store.get(key);let matched=false;
      request.onsuccess=()=>{if(isAtOrBeforeExpectedDraft(request.result,expected)){matched=true;store.delete(key)}};
      request.onerror=()=>reject(request.error||new Error('Draft lookup failed'));
      tx.oncomplete=()=>resolve(matched);
      tx.onerror=()=>reject(tx.error||new Error('Draft clear transaction failed'));
      tx.onabort=()=>reject(tx.error||new Error('Draft clear transaction aborted'));
    }))}catch{}
    try{const storageKey=FALLBACK_PREFIX+key,raw=root.localStorage?.getItem(storageKey);if(raw){const value=JSON.parse(raw);if(isAtOrBeforeExpectedDraft(value,expected)){root.localStorage.removeItem(storageKey);cleared=true;}}}catch{}
    return cleared;
  }
  async function exportAll(){
    const entries=[];
    try{
      const db=await openDatabase();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE_NAME,'readonly'),store=tx.objectStore(STORE_NAME),request=store.openCursor();
        request.onsuccess=()=>{const cursor=request.result;if(cursor){entries.push({key:String(cursor.key),value:cursor.value});cursor.continue();}};
        request.onerror=()=>reject(request.error||new Error('Draft export failed'));
        tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Draft export transaction failed'));
      });
    }catch(error){if(!root.localStorage)throw error;}
    if(root.localStorage){
      for(let i=0;i<root.localStorage.length;i++){
        const storageKey=root.localStorage.key(i);
        if(!storageKey||!storageKey.startsWith(FALLBACK_PREFIX))continue;
        const key=storageKey.slice(FALLBACK_PREFIX.length);
        if(entries.some(item=>item.key===key))continue;
        const raw=root.localStorage.getItem(storageKey);
        if(raw)try{entries.push({key,value:JSON.parse(raw),fallback:true})}catch{}
      }
    }
    return entries;
  }
  async function importAll(entries){
    if(!Array.isArray(entries)||entries.length>5000)throw new TypeError('Invalid draft backup');
    const clean=entries.filter(item=>item&&typeof item.key==='string'&&item.key.length>0&&item.key.length<=512&&Object.prototype.hasOwnProperty.call(item,'value'));
    if(clean.length!==entries.length)throw new TypeError('Draft backup contains invalid entries');
    try{
      const db=await openDatabase();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE_NAME,'readwrite'),store=tx.objectStore(STORE_NAME);
        for(const item of clean)store.put(item.value,item.key);
        tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Draft restore transaction failed'));tx.onabort=()=>reject(tx.error||new Error('Draft restore transaction aborted'));
      });
    }catch(error){
      if(!root.localStorage)throw error;
      for(const item of clean)root.localStorage.setItem(FALLBACK_PREFIX+item.key,JSON.stringify(item.value));
    }
    return clean.length;
  }
  root.NovaWorkspaceDraftStore={save,load,clear,exportAll,importAll,matchesExpectedDraft,isAtOrBeforeExpectedDraft};
})(typeof globalThis!=='undefined'?globalThis:this);
