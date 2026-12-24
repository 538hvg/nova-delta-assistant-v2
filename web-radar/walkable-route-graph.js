(function(root){
'use strict';

const MODES = ['normal','confidential','classified','supercritical'];
const LAYERS = value => typeof value === 'string' ? value : '';

function validateGraph(graph, expected) {
  const fail = message => { throw new Error('Invalid walkable route graph: ' + message); };
  if (!graph || typeof graph !== 'object' || Array.isArray(graph) ||
      graph.schemaVersion !== 1 || graph.coordinateSystem !== 'normalized-image-uv' ||
      typeof graph.map !== 'string' || !graph.map.trim() ||
      !MODES.includes(graph.mode) || (graph.mode === 'supercritical' && graph.map !== 'AZ3核电站') ||
      typeof graph.season !== 'string' || !graph.season.trim() ||
      !Array.isArray(graph.nodes) || graph.nodes.length < 1 || graph.nodes.length > 20000 ||
      !Array.isArray(graph.edges) || graph.edges.length > 60000) {
    fail('invalid schema, map, mode, season, nodes, or edges');
  }
  if (expected && (expected.map !== graph.map || expected.mode !== graph.mode || expected.season !== graph.season)) {
    fail('map, mode, or season does not match the active session');
  }
  const nodeById = new Map();
  for (const node of graph.nodes) {
    if (!node || typeof node !== 'object' || Array.isArray(node) ||
        typeof node.id !== 'string' || !node.id || node.id.length > 128 || nodeById.has(node.id) ||
        !Number.isFinite(node.x) || node.x < 0 || node.x > 1 ||
        !Number.isFinite(node.y) || node.y < 0 || node.y > 1 ||
        (node.layerId != null && (typeof node.layerId !== 'string' || node.layerId.length > 128)) ||
        typeof node.coordinateImageKey !== 'string' || !node.coordinateImageKey || node.coordinateImageKey.length > 2048 ||
        typeof node.source !== 'string' || !node.source.trim() || node.source.length > 500) {
      fail('invalid or duplicate node');
    }
    const layerId = LAYERS(node.layerId);
    const expectedKey = expected?.imageKeys?.[layerId];
    if (expected && (typeof expectedKey !== 'string' || expectedKey !== node.coordinateImageKey)) {
      fail('node image identity does not match the loaded map or floor image');
    }
    nodeById.set(node.id, node);
  }
  const edgeIds = new Set();
  for (const edge of graph.edges) {
    if (!edge || typeof edge !== 'object' || Array.isArray(edge) ||
        typeof edge.id !== 'string' || !edge.id || edge.id.length > 128 || edgeIds.has(edge.id) ||
        typeof edge.from !== 'string' || typeof edge.to !== 'string' || edge.from === edge.to ||
        !nodeById.has(edge.from) || !nodeById.has(edge.to) ||
        !['walk','transition'].includes(edge.kind) ||
        typeof edge.verified !== 'boolean' ||
        !Number.isFinite(edge.cost) || edge.cost <= 0 || edge.cost > 100000 ||
        (edge.terrainPenalty != null && (!Number.isFinite(edge.terrainPenalty) || edge.terrainPenalty < 0 || edge.terrainPenalty > 100000)) ||
        (edge.dangerPenalty != null && (!Number.isFinite(edge.dangerPenalty) || edge.dangerPenalty < 0 || edge.dangerPenalty > 100000)) ||
        (edge.oneWay != null && typeof edge.oneWay !== 'boolean')) {
      fail('invalid or duplicate edge');
    }
    const from = nodeById.get(edge.from), to = nodeById.get(edge.to);
    const sameLayer = LAYERS(from.layerId) === LAYERS(to.layerId);
    if ((sameLayer && edge.kind !== 'walk') || (!sameLayer && edge.kind !== 'transition')) {
      fail('edge kind does not match its floor transition');
    }
    if (edge.kind === 'transition' && edge.verified !== true) {
      fail('cross-floor transitions must be verified');
    }
    const totalCost = edge.cost + (edge.terrainPenalty || 0) + (edge.dangerPenalty || 0);
    if (sameLayer && totalCost + 1e-9 < Math.hypot(from.x - to.x, from.y - to.y)) {
      fail('same-floor edge cost must not be shorter than its straight-line lower bound');
    }
    edgeIds.add(edge.id);
  }
  return { graph, nodeById };
}

class MinHeap {
  constructor(){ this.items=[]; }
  push(item){
    const a=this.items; a.push(item); let i=a.length-1;
    while(i>0){const p=(i-1)>>1;if(a[p].priority<=item.priority)break;a[i]=a[p];i=p;}
    a[i]=item;
  }
  pop(){
    const a=this.items;if(!a.length)return null;
    const first=a[0],last=a.pop();
    if(a.length){let i=0;while(true){let l=i*2+1,r=l+1,b=i;if(l<a.length&&a[l].priority<a[b].priority)b=l;if(r<a.length&&a[r].priority<a[b].priority)b=r;if(b===i)break;a[i]=a[b];i=b;}a[i]=last;}
    return first;
  }
  get size(){return this.items.length;}
}

function findPath(graph, startId, endId, expected) {
  const checked = validateGraph(graph, expected);
  const {nodeById} = checked;
  if (!nodeById.has(startId) || !nodeById.has(endId)) return null;
  if (startId === endId) return {status:'ok',nodes:[nodeById.get(startId)],edges:[],totalCost:0};
  const adjacency = new Map([...nodeById.keys()].map(id=>[id,[]]));
  for (const edge of graph.edges) {
    if (edge.verified !== true) continue;
    adjacency.get(edge.from).push({edge,to:edge.to});
    if (edge.oneWay !== true) adjacency.get(edge.to).push({edge,to:edge.from});
  }
  const heuristic = (id) => {
    const a=nodeById.get(id),b=nodeById.get(endId);
    if (LAYERS(a.layerId)!==LAYERS(b.layerId)) return 0;
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  const open = new MinHeap();
  const costs = new Map([[startId,0]]);
  const previous = new Map();
  const closed = new Set();
  open.push({id:startId,priority:heuristic(startId)});
  while(open.size){
    const current=open.pop();
    if(closed.has(current.id))continue;
    if(current.id===endId)break;
    closed.add(current.id);
    for(const item of adjacency.get(current.id)){
      if(closed.has(item.to))continue;
      const edge=item.edge;
      const nextCost=costs.get(current.id)+edge.cost+(edge.terrainPenalty||0)+(edge.dangerPenalty||0);
      if(nextCost+1e-9<(costs.get(item.to)??Infinity)){
        costs.set(item.to,nextCost);
        previous.set(item.to,{from:current.id,edge});
        open.push({id:item.to,priority:nextCost+heuristic(item.to)});
      }
    }
  }
  if(!costs.has(endId))return null;
  const nodes=[],edges=[];
  let cursor=endId;
  while(cursor!==startId){
    const step=previous.get(cursor);
    if(!step)return null;
    nodes.push(nodeById.get(cursor));
    edges.push(step.edge);
    cursor=step.from;
  }
  nodes.push(nodeById.get(startId));
  nodes.reverse();edges.reverse();
  return {
    status:'ok',
    nodes,
    edges,
    totalCost:costs.get(endId),
    warnings:edges.flatMap(edge=>{const warnings=[];if((edge.dangerPenalty||0)>0)warnings.push({edgeId:edge.id,type:'danger',penalty:edge.dangerPenalty});if(edge.kind==='transition'){const from=nodeById.get(edge.from),to=nodeById.get(edge.to);warnings.push({edgeId:edge.id,type:'floor-transition',fromLayer:LAYERS(from.layerId),toLayer:LAYERS(to.layerId),source:edge.source||null})}return warnings})
  };
}

root.NovaWalkableRouteGraph={validateGraph,findPath};
})(typeof globalThis!=='undefined'?globalThis:this);
