(function(root){
  'use strict';
  function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
  function routeLength(origin,points){
    let total=0,previous=origin;
    for(const point of points){total+=distance(previous,point);previous=point}
    return total;
  }
  function buildRoute(points,origin,endpointId){
    const remaining=points.slice(),ordered=[];
    let endpoint=null;
    if(endpointId!==undefined&&endpointId!==null&&endpointId!==''){
      const index=remaining.findIndex(point=>point&&point.id===endpointId&&point.type==='extract');
      if(index<0)return [];
      endpoint=remaining.splice(index,1)[0];
    }
    let current=origin||null;
    if(!current&&remaining.length){current=remaining.shift();ordered.push(current)}
    while(remaining.length){
      let bestIndex=0,bestDistance=Infinity;
      for(let i=0;i<remaining.length;i++){
        const candidate=distance(current,remaining[i]);
        if(candidate<bestDistance){bestDistance=candidate;bestIndex=i}
      }
      current=remaining.splice(bestIndex,1)[0];
      ordered.push(current);
    }
    if(origin&&ordered.length>2){
      let improved=true,passes=0;
      while(improved&&passes++<20){
        improved=false;
        for(let i=0;i<ordered.length-1;i++){
          for(let k=i+1;k<ordered.length;k++){
            const before=i===0?origin:ordered[i-1];
            const after=k===ordered.length-1?null:ordered[k+1];
            const oldCost=distance(before,ordered[i])+(after?distance(ordered[k],after):0);
            const newCost=distance(before,ordered[k])+(after?distance(ordered[i],after):0);
            if(newCost+1e-9<oldCost){
              const reversed=ordered.slice(i,k+1).reverse();
              ordered.splice(i,k-i+1,...reversed);
              improved=true;
            }
          }
        }
      }
    }
    if(endpoint)ordered.push(endpoint);
    return ordered;
  }

  // Cross-floor travel is permitted only through explicit, verified transitions.
  // Coordinates are local to each layer and are never compared across layers.
  function routeForLayer(route,points,layerId){
    if(!Array.isArray(route)||!Array.isArray(points))return [];
    const byId=new Map(points.filter(point=>point&&typeof point.id==='string').map(point=>[point.id,point]));
    if(!route.every(id=>byId.has(id)&&(byId.get(id).layerId||'')===(layerId||'')))return [];
    return route.slice();
  }

  // Overview sheets are visual references, not physical floors; never route between them and floor layers.
  function isFloorNavigationLayer(layer){
    return !!layer && typeof layer==='object' && layer.floor!=='总览' && layer.building!=='全图总览' && layer.kind!=='overview';
  }

  function buildLayerPath(nodes,transitions,startId,endId){
    if(!Array.isArray(nodes)||!Array.isArray(transitions))return null;
    const byId=new Map();
    for(const node of nodes){
      if(!node||typeof node.id!=='string'||!node.id||typeof node.layerId!=='string'||!node.layerId||byId.has(node.id))return null;
      byId.set(node.id,node);
    }
    if(!byId.has(startId)||!byId.has(endId))return null;
    const edges=new Map([...byId.keys()].map(id=>[id,[]]));
    // A route must be traceable to one unambiguous, explicitly identified transition.
    // If an ID is duplicated, ignore every edge using that ID rather than guessing.
    const idCounts=new Map();
    for(const edge of transitions)if(edge&&typeof edge.id==='string'&&edge.id.length>0&&edge.id.length<=128)idCounts.set(edge.id,(idCounts.get(edge.id)||0)+1);
    for(const edge of transitions){
      if(!edge||typeof edge.id!=='string'||!edge.id||edge.id.length>128||idCounts.get(edge.id)!==1||edge.verified!==true||!byId.has(edge.from)||!byId.has(edge.to)||edge.from===edge.to)continue;
      if(byId.get(edge.from).layerId===byId.get(edge.to).layerId)continue;
      const cost=edge.cost;
      if(!Number.isFinite(cost)||cost<0||cost>100000)continue;
      edges.get(edge.from).push({id:edge.to,cost,transitionId:edge.id});
      edges.get(edge.to).push({id:edge.from,cost,transitionId:edge.id});
    }
    const costs=new Map([[startId,0]]),previous=new Map(),visited=new Set();
    while(true){
      let current=null,best=Infinity;
      for(const [id,cost] of costs)if(!visited.has(id)&&cost<best){current=id;best=cost}
      if(current===null)return null;
      if(current===endId)break;
      visited.add(current);
      for(const edge of edges.get(current)){
        if(visited.has(edge.id))continue;
        const next=best+edge.cost;
        if(next<(costs.get(edge.id)??Infinity)){
          costs.set(edge.id,next);
          previous.set(edge.id,{from:current,transitionId:edge.transitionId});
        }
      }
    }
    const path=[];
    let cursor=endId;
    while(cursor!==startId){
      const node=byId.get(cursor),step=previous.get(cursor);
      if(!node||!step)return null;
      path.push({...node,viaTransition:step.transitionId});
      cursor=step.from;
    }
    path.push({...byId.get(startId),viaTransition:null});
    path.reverse();
    return {nodes:path,totalCost:costs.get(endId)};
  }

  root.NovaRoutePlanner={buildRoute,routeLength,distance,buildLayerPath,routeForLayer,isFloorNavigationLayer};
})(typeof globalThis!=='undefined'?globalThis:this);
