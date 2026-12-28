(function(root){
'use strict';
function buildFloorTransitionGraph(input){
 const {map,mode,season,points,transitions,existingGraph,imageKeys}=input||{};
 const validModes=['normal','confidential','classified',...(map==='AZ3核电站'?['supercritical']:[])];
 if(typeof map!=='string'||!map||!validModes.includes(mode)||typeof season!=='string'||!season.trim()||!Array.isArray(points)||!Array.isArray(transitions)||!imageKeys||typeof imageKeys!=='object')throw Error('invalid floor transition graph input');
 const coordinateImageKeys={...(existingGraph?.coordinateImageKeys||{}),...imageKeys};
 const suppliedPointIds=new Set(points.filter(point=>point&&typeof point.id==='string').map(point=>point.id));
 const suppliedLayers=new Set(Object.keys(imageKeys));
 const nodes=new Map();
 for(const node of existingGraph?.nodes||[]){
  const layer=node.layerId||'';
  const layerStillCurrent=coordinateImageKeys[layer]===node.coordinateImageKey;
  const nodeStillPresent=!suppliedLayers.has(layer)||suppliedPointIds.has(node.id);
  if(layerStillCurrent&&nodeStillPresent)nodes.set(node.id,{...node,layerId:layer});
 }
 for(const point of points){
  if(!point||typeof point.id!=='string'||!point.id||!Number.isFinite(point.x)||!Number.isFinite(point.y))continue;
  const layer=point.layerId||'',key=coordinateImageKeys[layer];
  if(typeof key!=='string'||!key||point.coordinateImageKey!==key)continue;
  nodes.set(point.id,{id:point.id,x:point.x,y:point.y,layerId:layer,coordinateImageKey:key,source:point.source||('point:'+String(point.verification||'unverified')),updatedAt:Number.isFinite(point.updatedAt)?point.updatedAt:0});
 }
 const nodeIds=new Set(nodes.keys());
 const edges=(existingGraph?.edges||[]).filter(edge=>edge.kind==='walk'&&nodeIds.has(edge.from)&&nodeIds.has(edge.to));
 const seen=new Set(edges.map(edge=>edge.id));
 const tombstoned=new Set((existingGraph?.edgeTombstones||[]).map(item=>item?.id).filter(id=>typeof id==='string'));
 const skipped=[];
 for(const transition of transitions){
  if(!transition||transition.verified!==true)continue;
  const from=nodes.get(transition.from),to=nodes.get(transition.to);
  if(!from||!to||(from.layerId||'')===(to.layerId||'')){skipped.push(transition.id||null);continue}
  if(!Number.isFinite(transition.cost)||transition.cost<=0||(transition.oneWay!=null&&typeof transition.oneWay!=='boolean')||typeof transition.source!=='string'||!transition.source.trim()||transition.source.length>500){skipped.push(transition.id||null);continue}
  const id='floor-transition:'+transition.id;
  if(seen.has(id)||tombstoned.has(id))continue;
  edges.push({id,from:transition.from,to:transition.to,kind:'transition',verified:true,cost:transition.cost,oneWay:transition.oneWay===true,source:transition.source.trim(),updatedAt:Number.isFinite(transition.updatedAt)?transition.updatedAt:0});
  seen.add(id);
 }
 return {graph:{schemaVersion:1,coordinateSystem:'normalized-image-uv',map,mode,season,coordinateImageKeys,nodes:[...nodes.values()],edges,edgeTombstones:Array.isArray(existingGraph?.edgeTombstones)?existingGraph.edgeTombstones:[],updatedAt:Date.now()},skipped};
}
root.NovaFloorTransitionGraph={buildFloorTransitionGraph};
})(typeof globalThis!=='undefined'?globalThis:this);
