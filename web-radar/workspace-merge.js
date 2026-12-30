(function(root){
  'use strict';
  function stableRecordKey(value){
    if(Array.isArray(value))return '['+value.map(stableRecordKey).join(',')+']';
    if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+stableRecordKey(value[key])).join(',')+'}';
    return JSON.stringify(value);
  }
  function findConcurrentRecordConflicts(local,remote,dirtyMapNames){
    const conflicts=[];
    const compareEditDelete=(map,collection,localItems,remoteDeletes,editStamp='updatedAt')=>{
      const deleted=new Map((Array.isArray(remoteDeletes)?remoteDeletes:[]).filter(item=>item&&typeof item.id==='string'&&item.id).map(item=>[item.id,item]));
      for(const item of Array.isArray(localItems)?localItems:[]){
        const tombstone=deleted.get(item?.id);
        if(item&&tombstone&&Number.isFinite(item[editStamp])&&Number.isFinite(tombstone.deletedAt)&&item[editStamp]===tombstone.deletedAt)
          conflicts.push({map,collection,id:item.id,updatedAt:item[editStamp],kind:'edit-vs-delete'});
      }
    };
    const compare=(map,collection,localItems,remoteItems,idKey='id',stampKey='updatedAt')=>{
      const right=new Map((Array.isArray(remoteItems)?remoteItems:[]).filter(item=>item&&typeof item[idKey]==='string'&&item[idKey]).map(item=>[item[idKey],item]));
      for(const item of Array.isArray(localItems)?localItems:[]){
        if(!item||typeof item[idKey]!=='string'||!item[idKey])continue;
        const other=right.get(item[idKey]);
        if(!other||!Number.isFinite(item[stampKey])||!Number.isFinite(other[stampKey]))continue;
        const localContent={...item},remoteContent={...other};
        delete localContent[stampKey];delete remoteContent[stampKey];
        if(stableRecordKey(localContent)!==stableRecordKey(remoteContent)){
          conflicts.push(item[stampKey]===other[stampKey]
            ?{map,collection,id:item[idKey],updatedAt:item[stampKey]}
            :{map,collection,id:item[idKey],kind:'different-time',localUpdatedAt:item[stampKey],remoteUpdatedAt:other[stampKey]});
        }
      }
    };
    for(const name of dirtyMapNames||[]){
      const a=local?.maps?.[name],b=remote?.maps?.[name];
      if(!a||!b)continue;
      compare(name,'points',a.points,b.points);
      compare(name,'pointTombstones',a.pointTombstones,b.pointTombstones,'id','deletedAt');
      compareEditDelete(name,'points',a.points,b.pointTombstones);
      compareEditDelete(name,'points',b.points,a.pointTombstones);
      compare(name,'transitions',a.transitions,b.transitions);
      compare(name,'transitionTombstones',a.transitionTombstones,b.transitionTombstones,'id','deletedAt');
      compareEditDelete(name,'transitions',a.transitions,b.transitionTombstones);
      compareEditDelete(name,'transitions',b.transitions,a.transitionTombstones);
      compare(name,'raidExitHistory',a.raidExitHistory,b.raidExitHistory,'raidId','recordedAt');
      const graphs=new Map((Array.isArray(b.routeGraphs)?b.routeGraphs:[]).map(graph=>[graphIdentity(graph),graph]));
      for(const graph of Array.isArray(a.routeGraphs)?a.routeGraphs:[]){
        const other=graphs.get(graphIdentity(graph));
        if(!other)continue;
        compare(name,'routeGraph.nodes',graph.nodes,other.nodes);
        compare(name,'routeGraph.edges',graph.edges,other.edges);
        compare(name,'routeGraph.edgeTombstones',graph.edgeTombstones,other.edgeTombstones,'id','deletedAt');
        compareEditDelete(name,'routeGraph.edges',graph.edges,other.edgeTombstones);
        compareEditDelete(name,'routeGraph.edges',other.edges,graph.edgeTombstones);
      }
      const pendingKey=item=>item?.map+'::'+item?.mode+'::'+item?.season;
      const pendingMaps=new Map();
      for(const item of Array.isArray(b.pendingRouteGraphEdges)?b.pendingRouteGraphEdges:[]){
        const key=pendingKey(item)+'::'+item?.edge?.id;
        pendingMaps.set(key,item?.edge);
      }
      for(const item of Array.isArray(a.pendingRouteGraphEdges)?a.pendingRouteGraphEdges:[]){
        const key=pendingKey(item)+'::'+item?.edge?.id,other=pendingMaps.get(key),edge=item?.edge;
        if(edge&&other&&Number.isFinite(edge.updatedAt)&&Number.isFinite(other.updatedAt)){
          const localEdge={...edge},remoteEdge={...other};delete localEdge.updatedAt;delete remoteEdge.updatedAt;
          if(stableRecordKey(localEdge)!==stableRecordKey(remoteEdge))
            conflicts.push(edge.updatedAt===other.updatedAt
              ?{map:name,collection:'pendingRouteGraphEdges',id:edge.id,updatedAt:edge.updatedAt}
              :{map:name,collection:'pendingRouteGraphEdges',id:edge.id,kind:'different-time',localUpdatedAt:edge.updatedAt,remoteUpdatedAt:other.updatedAt});
        }
      }
    }
    return conflicts;
  }
  function mergeRaidExitHistory(localHistory,remoteHistory){
    const byRaidId=new Map();
    for(const item of [...(Array.isArray(remoteHistory)?remoteHistory:[]),...(Array.isArray(localHistory)?localHistory:[])]){
      if(!item||typeof item.raidId!=='string'||!item.raidId)continue;
      const previous=byRaidId.get(item.raidId);
      const stamp=Number.isFinite(item.recordedAt)?item.recordedAt:0;
      const previousStamp=Number.isFinite(previous?.recordedAt)?previous.recordedAt:0;
      if(!previous||stamp>previousStamp||(stamp===previousStamp&&stableRecordKey(item)>stableRecordKey(previous)))byRaidId.set(item.raidId,item);
    }
    return [...byRaidId.values()].sort((a,b)=>(a.recordedAt||0)-(b.recordedAt||0)||a.raidId.localeCompare(b.raidId)).slice(-1000);
  }
  function mergeIdentifiedRecords(localItems,remoteItems,localTombstones,remoteTombstones){
    const records=new Map();
    for(const item of [...(Array.isArray(remoteItems)?remoteItems:[]),...(Array.isArray(localItems)?localItems:[])]){
      if(!item||typeof item.id!=='string'||!item.id)continue;
      const previous=records.get(item.id),stamp=Number.isFinite(item.updatedAt)?item.updatedAt:0,previousStamp=Number.isFinite(previous?.updatedAt)?previous.updatedAt:0;
      if(!previous||stamp>previousStamp||(stamp===previousStamp&&stableRecordKey(item)>stableRecordKey(previous)))records.set(item.id,item);
    }
    const tombstones=new Map();
    for(const item of [...(Array.isArray(remoteTombstones)?remoteTombstones:[]),...(Array.isArray(localTombstones)?localTombstones:[])]){
      if(!item||typeof item.id!=='string'||!item.id||!Number.isFinite(item.deletedAt))continue;
      const previous=tombstones.get(item.id);
      if(!previous||item.deletedAt>previous.deletedAt||(item.deletedAt===previous.deletedAt&&stableRecordKey(item)>stableRecordKey(previous)))tombstones.set(item.id,item);
    }
    const items=[...records.values()].filter(item=>{
      const tombstone=tombstones.get(item.id),updatedAt=Number.isFinite(item.updatedAt)?item.updatedAt:0;
      return !tombstone||updatedAt>tombstone.deletedAt;
    });
    return {items,tombstones:[...tombstones.values()].sort((a,b)=>a.id.localeCompare(b.id))};
  }
  function mergePointRecords(localPoints,remotePoints,localTombstones,remoteTombstones){
    const result=mergeIdentifiedRecords(localPoints,remotePoints,localTombstones,remoteTombstones);
    return {points:result.items,pointTombstones:result.tombstones};
  }
  function graphIdentity(graph){return graph.map+'::'+graph.mode+'::'+graph.season}
  function sameCoordinateIdentity(a,b){
    const stable=value=>Object.entries(value||{}).sort(([a],[b])=>a.localeCompare(b));
    return JSON.stringify(stable(a.coordinateImageKeys))===JSON.stringify(stable(b.coordinateImageKeys));
  }
  function mergeOneRouteGraph(localGraph,remoteGraph,pointIds,pointTombstones){
    if(!sameCoordinateIdentity(localGraph,remoteGraph)){
      const localStamp=Number.isFinite(localGraph.updatedAt)?localGraph.updatedAt:0;
      const remoteStamp=Number.isFinite(remoteGraph.updatedAt)?remoteGraph.updatedAt:0;
      return localStamp>remoteStamp?localGraph:remoteStamp>localStamp?remoteGraph:(stableRecordKey(localGraph)>=stableRecordKey(remoteGraph)?localGraph:remoteGraph);
    }
    const nodeResult=mergeIdentifiedRecords(localGraph.nodes,remoteGraph.nodes,pointTombstones,[]);
    const nodes=nodeResult.items.filter(node=>pointIds.has(node.id));
    const nodeIds=new Set(nodes.map(node=>node.id));
    const edgeResult=mergeIdentifiedRecords(localGraph.edges,remoteGraph.edges,localGraph.edgeTombstones,remoteGraph.edgeTombstones);
    const edges=edgeResult.items.filter(edge=>nodeIds.has(edge.from)&&nodeIds.has(edge.to));
    return {...remoteGraph,...localGraph,nodes,edges,edgeTombstones:edgeResult.tombstones,
      updatedAt:Math.max(Number(localGraph.updatedAt)||0,Number(remoteGraph.updatedAt)||0)};
  }
  function mergeRouteGraphs(localGraphs,remoteGraphs,pointIds,pointTombstones,pointRecords){
    const pointsById=Array.isArray(pointRecords)?new Map(pointRecords.filter(point=>point&&typeof point.id==='string').map(point=>[point.id,point])):null;
    const nodeMatchesPoint=node=>{
      if(!pointsById)return pointIds.has(node.id);
      const point=pointsById.get(node.id);
      if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(node.x)||!Number.isFinite(node.y))return false;
      if(Math.abs(point.x-node.x)>1e-9||Math.abs(point.y-node.y)>1e-9)return false;
      if((point.layerId||'')!==(node.layerId||''))return false;
      return point.coordinateImageKey==null||point.coordinateImageKey===node.coordinateImageKey;
    };
    const byKey=new Map();
    for(const graph of Array.isArray(remoteGraphs)?remoteGraphs:[])if(graph&&graph.map&&graph.mode&&graph.season)byKey.set(graphIdentity(graph),graph);
    for(const graph of Array.isArray(localGraphs)?localGraphs:[]){
      if(!graph||!graph.map||!graph.mode||!graph.season)continue;
      const key=graphIdentity(graph),previous=byKey.get(key);
      byKey.set(key,previous?mergeOneRouteGraph(graph,previous,pointIds,pointTombstones):{
        ...graph,
        nodes:(Array.isArray(graph.nodes)?graph.nodes:[]).filter(node=>nodeMatchesPoint(node)),
        edges:(Array.isArray(graph.edges)?graph.edges:[]).filter(edge=>pointIds.has(edge.from)&&pointIds.has(edge.to))
      });
    }
    return [...byKey.values()].map(graph=>{
      const nodes=(Array.isArray(graph.nodes)?graph.nodes:[]).filter(node=>nodeMatchesPoint(node));
      const ids=new Set(nodes.map(node=>node.id));
      const edgeTombstones=Array.isArray(graph.edgeTombstones)?graph.edgeTombstones:[];
      const tombstoneById=new Map(edgeTombstones.map(item=>[item.id,item.deletedAt]));
      const edges=(Array.isArray(graph.edges)?graph.edges:[]).filter(edge=>ids.has(edge.from)&&ids.has(edge.to)&&
        (!tombstoneById.has(edge.id)||(Number.isFinite(edge.updatedAt)?edge.updatedAt:0)>tombstoneById.get(edge.id)));
      return {...graph,nodes,edges,edgeTombstones};
    }).slice(-18);
  }
  function mergePendingRouteGraphEdges(localPending,remotePending,routeGraphs){
    const graphs=new Map((Array.isArray(routeGraphs)?routeGraphs:[]).map(graph=>[graphIdentity(graph),graph]));
    const records=new Map();
    for(const item of [...(Array.isArray(remotePending)?remotePending:[]),...(Array.isArray(localPending)?localPending:[])]){
      if(!item||typeof item!=='object'||!item.map||!item.mode||!item.season||!item.edge||typeof item.edge.id!=='string'||!item.edge.id)continue;
      const key=graphIdentity(item)+'::'+item.edge.id,previous=records.get(key);
      const stamp=Number.isFinite(item.edge.updatedAt)?item.edge.updatedAt:0;
      const previousStamp=Number.isFinite(previous?.edge?.updatedAt)?previous.edge.updatedAt:0;
      if(!previous||stamp>previousStamp||(stamp===previousStamp&&stableRecordKey(item)>stableRecordKey(previous)))records.set(key,item);
    }
    const pending=[];
    for(const item of records.values()){
      const graph=graphs.get(graphIdentity(item));
      if(!graph)continue;
      const edge=item.edge;
      const tombstone=(Array.isArray(graph.edgeTombstones)?graph.edgeTombstones:[]).find(value=>value.id===edge.id);
      if(tombstone&&(Number.isFinite(edge.updatedAt)?edge.updatedAt:0)<=tombstone.deletedAt)continue;
      const nodes=new Set((Array.isArray(graph.nodes)?graph.nodes:[]).map(node=>node.id));
      if(nodes.has(edge.from)&&nodes.has(edge.to)){
        graph.edges=Array.isArray(graph.edges)?graph.edges:[];
        if(!graph.edges.some(value=>value.id===edge.id))graph.edges.push(edge);
        graph.edgeTombstones=(Array.isArray(graph.edgeTombstones)?graph.edgeTombstones:[]).filter(value=>value.id!==edge.id);
      }else pending.push(item);
    }
    return pending;
  }
  function raidSessionStamp(map){
    const stored=map?.raidSessionUpdatedAt;
    if(Number.isFinite(stored)&&stored>0)return stored;
    const confirmed=map?.raidContext?.confirmedAt;
    return Number.isFinite(confirmed)&&confirmed>0?confirmed:0;
  }
  function chooseRaidSession(localMap,remoteMap,pointIds,points){
    const localContext=localMap?.raidContext||null,remoteContext=remoteMap?.raidContext||null;
    const localId=localContext?.raidId||localMap?.raidSessionId||'';
    const remoteId=remoteContext?.raidId||remoteMap?.raidSessionId||'';
    const localStamp=raidSessionStamp(localMap),remoteStamp=raidSessionStamp(remoteMap);
    let winner='local';
    if(remoteStamp>localStamp)winner='remote';
    else if(remoteStamp===localStamp&&localId!==remoteId){
      if(!localId)winner='local';
      else if(!remoteId)winner='remote';
      else if(remoteId>localId)winner='remote';
    }
    const selected=winner==='remote'?remoteMap:localMap;
    const context=selected?.raidContext||null;
    const route=(Array.isArray(selected?.route)?selected.route:[]).filter(id=>pointIds.has(id));
    const selectedRoutePath=(Array.isArray(selected?.routePath)?selected.routePath:[]).filter(id=>pointIds.has(id));
    const sameRaidSession=!!localId&&localId===remoteId&&
      (localContext?.raidId||localMap?.raidSessionId)===(remoteContext?.raidId||remoteMap?.raidSessionId);
    const visitedSource=sameRaidSession?
      [...(Array.isArray(localMap?.visitedPointIds)?localMap.visitedPointIds:[]),...(Array.isArray(remoteMap?.visitedPointIds)?remoteMap.visitedPointIds:[])]:
      (Array.isArray(selected?.visitedPointIds)?selected.visitedPointIds:[]);
    const visitedPointIds=[...new Set(visitedSource.filter(id=>pointIds.has(id)))].sort();
    const endpointId=route[route.length-1];
    const endpoint=(Array.isArray(points)?points:[]).find(point=>point.id===endpointId);
    const visited=new Set(visitedPointIds);
    const filteredRoute=route.filter((id,index)=>index===route.length-1||!visited.has(id)||points?.find(point=>point.id===id)?.type==='extract');
    const routeChanged=filteredRoute.length!==route.length;
    const routePath=routeChanged?[]:selectedRoutePath;
    const legacyRoute=!context&&!localId&&!remoteId&&!localStamp&&!remoteStamp;
    const validRoute=route.length>0&&endpoint?.type==='extract'&&
      (legacyRoute||(!!context&&Array.isArray(context.availableExitIds)&&context.availableExitIds.includes(endpointId)));
    return {
      raidContext:context,
      raidSessionId:context?.raidId??selected?.raidSessionId??null,
      raidSessionKey:selected?.raidSessionKey??null,
      raidSessionUpdatedAt:raidSessionStamp(selected),
      route:validRoute?filteredRoute:[],
      routePath:validRoute?routePath:[],
      visitedPointIds
    };
  }
  function mergeRemotePreservingLocalMaps(local,remote,dirtyMapNames){
    if(!local||typeof local!=='object'||!remote||typeof remote!=='object'||
      !local.maps||typeof local.maps!=='object'||!remote.maps||typeof remote.maps!=='object')return remote;
    const maps={...remote.maps};
    for(const name of dirtyMapNames||[]){
      if(Object.prototype.hasOwnProperty.call(local.maps,name)){
        const localMap=local.maps[name],remoteMap=remote.maps[name];
        if(remoteMap&&localMap&&typeof localMap==='object'&&typeof remoteMap==='object'){
          const mergedPoints=mergePointRecords(localMap.points,remoteMap.points,localMap.pointTombstones,remoteMap.pointTombstones);
          const pointIds=new Set(mergedPoints.points.map(point=>point.id));
          const mergedTransitions=mergeIdentifiedRecords(localMap.transitions,remoteMap.transitions,localMap.transitionTombstones,remoteMap.transitionTombstones);
          const transitions=mergedTransitions.items.filter(edge=>pointIds.has(edge.from)&&pointIds.has(edge.to));
          const routeGraphs=mergeRouteGraphs(localMap.routeGraphs,remoteMap.routeGraphs,pointIds,mergedPoints.pointTombstones,mergedPoints.points);
          const pendingRouteGraphEdges=mergePendingRouteGraphEdges(localMap.pendingRouteGraphEdges,remoteMap.pendingRouteGraphEdges,routeGraphs);
          maps[name]={...remoteMap,...localMap,...mergedPoints,
            raidExitHistory:mergeRaidExitHistory(localMap.raidExitHistory,remoteMap.raidExitHistory),
            transitions,transitionTombstones:mergedTransitions.tombstones,
            routeGraphs,pendingRouteGraphEdges,
            ...chooseRaidSession(localMap,remoteMap,pointIds,mergedPoints.points)};
        }else maps[name]=localMap;
      }
    }
    const activeMapIsDirty=Array.from(dirtyMapNames||[]).includes(local.map);
    return {...remote,map:activeMapIsDirty?local.map:remote.map,maps};
  }
  root.NovaWorkspaceMerge={findConcurrentRecordConflicts,mergeRemotePreservingLocalMaps,mergeRaidExitHistory,mergePointRecords,mergeIdentifiedRecords,mergeRouteGraphs,mergePendingRouteGraphEdges,chooseRaidSession};
})(typeof globalThis!=='undefined'?globalThis:this);
