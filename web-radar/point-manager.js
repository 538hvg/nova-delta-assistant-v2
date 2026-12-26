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
      const searchableFields=['id','name','type','category','spawnBehavior','mode','floor','subtype','condition','source','sourceTitle','sourceUrl','verification','layerName','building','location','room','description','notes','remark','remarks','detail','itemName','lootName','resourceName','alias','aliases','accessMethod','entryMethod'];
      const values=[];
      for(const key of searchableFields){const value=point[key];if(typeof value==='string'||typeof value==='number')values.push(String(value));else if(Array.isArray(value))values.push(...value.filter(item=>typeof item==='string'||typeof item==='number').map(String));}
      return normalize(values.join(' ')).includes(query);
    });
  }
  root.NovaPointManager={filterPoints,normalize};
})(typeof globalThis!=='undefined'?globalThis:this);
