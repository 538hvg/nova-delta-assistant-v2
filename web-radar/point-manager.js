(function(root){
  'use strict';
  const normalize=value=>String(value??'').normalize('NFKC').toLocaleLowerCase('zh-CN').trim();
  function filterPoints(points,filters={}){
    const query=normalize(filters.query);
    const type=filters.type||'all',category=filters.category||'all',verification=filters.verification||'all';
    return (Array.isArray(points)?points:[]).filter(point=>{
      if(!point||typeof point!=='object')return false;
      if(type!=='all'&&point.type!==type)return false;
      if(category!=='all'&&(point.category||'other')!==category)return false;
      if(verification!=='all'&&(point.verification||'unverified')!==verification)return false;
      if(!query)return true;
      const haystack=normalize([point.name,point.type,point.category,point.spawnBehavior,point.mode,point.floor,point.subtype,point.condition,point.source,point.verification,point.layerName].join(' '));
      return haystack.includes(query);
    });
  }
  root.NovaPointManager={filterPoints,normalize};
})(typeof globalThis!=='undefined'?globalThis:this);
