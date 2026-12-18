(function(root){
'use strict';
const MODES=['normal','confidential','classified','supercritical'];
const MAPS=['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站'];
function identityKey(graph){return [graph.map,graph.mode,graph.season].join('::')}
function validateRouteGraph(graph,expected){
 if(!graph||typeof graph!=='object'||Array.isArray(graph)||graph.schemaVersion!==1||graph.coordinateSystem!=='normalized-image-uv'||!MAPS.includes(graph.map)||!MODES.includes(graph.mode)||typeof graph.season!=='string'||!graph.season.trim()||graph.season.length>64||!graph.coordinateImageKeys||typeof graph.coordinateImageKeys!=='object'||Array.isArray(graph.coordinateImageKeys)||!Array.isArray(graph.nodes)||graph.nodes.length<1||graph.nodes.length>20000||!Array.isArray(graph.edges)||graph.edges.length>60000)throw Error('路网结构无效');
 if(expected&&(expected.map!==graph.map||expected.mode!==graph.mode||expected.season!==graph.season))throw Error('地图、模式或赛季不匹配');
 if(graph.mode==='supercritical'&&graph.map!=='AZ3核电站')throw Error('超临界模式仅适用于 AZ3 核电站');
 const keys=graph.coordinateImageKeys;
 for(const [layer,key] of Object.entries(keys))if(layer.length>128||typeof key!=='string'||!key||key.length>2048)throw Error('底图身份清单无效');
 const nodes=new Map();
 for(const n of graph.nodes){
  if(!n||typeof n!=='object'||typeof n.id!=='string'||!n.id||n.id.length>128||nodes.has(n.id)||!Number.isFinite(n.x)||n.x<0||n.x>1||!Number.isFinite(n.y)||n.y<0||n.y>1||(n.layerId!=null&&(typeof n.layerId!=='string'||n.layerId.length>128))||typeof n.coordinateImageKey!=='string'||!n.coordinateImageKey||n.coordinateImageKey.length>2048||typeof n.source!=='string'||!n.source.trim()||n.source.length>500||(n.updatedAt!=null&&(!Number.isFinite(n.updatedAt)||n.updatedAt<0)))throw Error('路网节点无效或重复');
  const layer=n.layerId||'',key=keys[layer];
  if(typeof key!=='string'||key!==n.coordinateImageKey)throw Error('节点绑定的底图身份不匹配');
  nodes.set(n.id,n);
 }
 const edgeIds=new Set();
 for(const e of graph.edges){
  if(!e||typeof e!=='object'||typeof e.id!=='string'||!e.id||e.id.length>128||edgeIds.has(e.id)||typeof e.from!=='string'||typeof e.to!=='string'||e.from===e.to||!nodes.has(e.from)||!nodes.has(e.to)||!['walk','transition'].includes(e.kind)||typeof e.verified!=='boolean'||!Number.isFinite(e.cost)||e.cost<=0||e.cost>100000||(e.terrainPenalty!=null&&(!Number.isFinite(e.terrainPenalty)||e.terrainPenalty<0||e.terrainPenalty>100000))||(e.dangerPenalty!=null&&(!Number.isFinite(e.dangerPenalty)||e.dangerPenalty<0||e.dangerPenalty>100000))||(e.oneWay!=null&&typeof e.oneWay!=='boolean')||(e.updatedAt!=null&&(!Number.isFinite(e.updatedAt)||e.updatedAt<0)))throw Error('路网边无效或重复');
  const a=nodes.get(e.from),b=nodes.get(e.to),same=(a.layerId||'')===(b.layerId||'');
  if((same&&e.kind!=='walk')||(!same&&e.kind!=='transition'))throw Error('路网边类型与楼层不匹配');
  if(!same&&e.verified!==true)throw Error('跨楼层连接必须先核实，未核实连接只能作为候选资料保存到研究记录');
  if(same&&e.cost+(e.terrainPenalty||0)+(e.dangerPenalty||0)+1e-9<Math.hypot(a.x-b.x,a.y-b.y))throw Error('路网边成本低于直线距离下限');
  edgeIds.add(e.id);
 }
 if(graph.edgeTombstones!=null){if(!Array.isArray(graph.edgeTombstones)||graph.edgeTombstones.length>60000)throw Error('路网删除记录无效');const ids=new Set();for(const item of graph.edgeTombstones){if(!item||typeof item.id!=='string'||!item.id||item.id.length>128||!Number.isFinite(item.deletedAt)||item.deletedAt<0||ids.has(item.id))throw Error('路网删除记录包含无效或重复 ID');ids.add(item.id)}}
 if(graph.updatedAt!=null&&(!Number.isFinite(graph.updatedAt)||graph.updatedAt<0))throw Error('路网更新时间无效');
 return graph;
}
function listRouteGraphs(mapState){return Array.isArray(mapState?.routeGraphs)?mapState.routeGraphs.slice():[]}
function putRouteGraph(mapState,graph,expected){
 if(!mapState||typeof mapState!=='object'||Array.isArray(mapState))throw Error('地图数据不存在');
 validateRouteGraph(graph,expected);
 const list=listRouteGraphs(mapState),key=identityKey(graph),index=list.findIndex(g=>g&&identityKey(g)===key);
 const clean=JSON.parse(JSON.stringify(graph));
 if(index<0)list.push(clean);else list[index]=clean;
 if(list.length>18)throw Error('单张地图最多保存18套模式/赛季路网');
 mapState.routeGraphs=list;
 return clean;
}
function getRouteGraph(mapState,mode,season){return listRouteGraphs(mapState).find(g=>g&&g.mode===mode&&g.season===season)||null}
function removeRouteGraph(mapState,mode,season){
 if(!mapState||!Array.isArray(mapState.routeGraphs))return false;
 const before=mapState.routeGraphs.length;
 mapState.routeGraphs=mapState.routeGraphs.filter(g=>!(g&&g.mode===mode&&g.season===season));
 return mapState.routeGraphs.length!==before;
}
function exportRouteGraph(graph){validateRouteGraph(graph);return JSON.stringify(graph,null,2)}
function importRouteGraph(text,expected){
 const value=typeof text==='string'?JSON.parse(text):text;
 validateRouteGraph(value,expected);
 return JSON.parse(JSON.stringify(value));
}
root.NovaRouteGraphStore={validateRouteGraph,listRouteGraphs,putRouteGraph,getRouteGraph,removeRouteGraph,exportRouteGraph,importRouteGraph};
})(typeof globalThis!=='undefined'?globalThis:this);
