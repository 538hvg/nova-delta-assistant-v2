(()=>{'use strict';
const CATEGORY_ORDER=['card','valuable','container'];
const MAPS=['零号大坝','长弓溪谷','航天基地','巴克什','潮汐监狱','AZ3核电站'];
function validate(data){
 if(!data||data.schemaVersion!==1||data.status!=='research-only'||!Array.isArray(data.maps)||!Array.isArray(data.maps)||!Number.isInteger(data.mapCount)||!Number.isInteger(data.totalLeads))throw new Error('六图推荐索引结构不匹配');
 if(data.mapCount!==6||data.maps.length!==6||data.totalLeads!==200)throw new Error('六图推荐索引数量不匹配');
 const names=new Set(data.maps.map(item=>item.map));
 if(MAPS.some(name=>!names.has(name)))throw new Error('六图推荐索引缺少地图');
 const leads=data.maps.flatMap(item=>Array.isArray(item.leads)?item.leads:[]);
 if(leads.length!==200||leads.some(item=>item.verification!=='unverified'||item.coordinateStatus!=='not-mapped'))throw new Error('推荐索引包含非研究态或已映射记录，已阻止加载');
 return data;
}
function categoryRank(category){const index=CATEGORY_ORDER.indexOf(category);return index<0?CATEGORY_ORDER.length:index}
function sortLeads(leads){return [...leads].sort((a,b)=>categoryRank(a.category)-categoryRank(b.category))}
function summary(data,map){const groups=map==='全部地图'?data.maps:data.maps.filter(item=>item.map===map);return {mapCount:groups.length,leadCount:groups.reduce((sum,item)=>sum+item.leadCount,0),categoryOrder:CATEGORY_ORDER}}
window.NovaSixMapRecommendations={validate,sortLeads,summary};
})();