import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
require('./workspace-merge.js');
const {mergeRemotePreservingLocalMaps,mergePointRecords,mergeRaidExitHistory}=globalThis.NovaWorkspaceMerge;

test('preserves unrelated remote maps while merging point IDs in a dirty map',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local',updatedAt:20}]},'长弓溪谷':{points:[]}}};
  const remote={map:'长弓溪谷',revision:8,maps:{'零号大坝':{points:[{id:'remote',updatedAt:10}]},'长弓溪谷':{points:[{id:'remote-longbow'}]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set(['零号大坝']));
  assert.deepEqual(merged.maps['零号大坝'].points.map(p=>p.id).sort(),['local','remote']);
  assert.equal(merged.maps['长弓溪谷'].points[0].id,'remote-longbow');
  assert.equal(merged.map,'零号大坝');
  assert.equal(merged.revision,8);
});


test('dirty-map merge preserves missing local maps and never mutates either workspace',()=>{
  const localGraph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'base:a'},
    nodes:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:a'},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:a'}],edges:[{id:'local-edge',from:'a',to:'b',updatedAt:20}],updatedAt:20};
  const remoteGraph={...localGraph,nodes:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:a'},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:a'}],edges:[{id:'remote-edge',from:'a',to:'b',updatedAt:10}],updatedAt:10};
  const local={map:'零号大坝',maps:{
    '零号大坝':{points:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:a'},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:a'}],routeGraphs:[localGraph]},
    '长弓溪谷':{points:[{id:'local-longbow'}]}
  }};
  const remote={map:'航天基地',revision:11,maps:{
    '零号大坝':{points:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:a'},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:a'}],routeGraphs:[remoteGraph]},
    '航天基地':{points:[{id:'remote-space'}]}
  }};
  const beforeLocal=JSON.stringify(local),beforeRemote=JSON.stringify(remote);
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set(['零号大坝','长弓溪谷']));
  assert.deepEqual(merged.maps['零号大坝'].routeGraphs[0].edges.map(edge=>edge.id).sort(),['local-edge','remote-edge']);
  assert.deepEqual(merged.maps['长弓溪谷'].points.map(point=>point.id),['local-longbow']);
  assert.deepEqual(merged.maps['航天基地'].points.map(point=>point.id),['remote-space']);
  assert.equal(merged.map,'零号大坝','the locally selected map remains selected while it is dirty');
  assert.equal(JSON.stringify(local),beforeLocal,'local workspace must remain immutable');
  assert.equal(JSON.stringify(remote),beforeRemote,'remote workspace must remain immutable');
});

test('does not keep a stale local map selection when no local map is dirty',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[]}}};
  const remote={map:'航天基地',revision:9,maps:{'航天基地':{points:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set());
  assert.equal(merged.map,'航天基地');
});

test('retains the local selection when the selected map itself is dirty',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local'}]}}};
  const remote={map:'航天基地',maps:{'航天基地':{points:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']);
  assert.equal(merged.map,'零号大坝');
});

test('merges confirmed raid history from both devices without duplicate raid IDs',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local'}],raidExitHistory:[
    {raidId:'raid-a',recordedAt:100,spawnPointId:'west',availableExitIds:['east-exit']},
    {raidId:'raid-shared',recordedAt:300,spawnPointId:'east',availableExitIds:['west-exit-local']}
  ]}}};
  const remote={map:'零号大坝',maps:{'零号大坝':{points:[{id:'remote'}],raidExitHistory:[
    {raidId:'raid-b',recordedAt:200,spawnPointId:'east',availableExitIds:['west-exit']},
    {raidId:'raid-shared',recordedAt:250,spawnPointId:'east',availableExitIds:['old-exit']}
  ]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set(['零号大坝']));
  const history=merged.maps['零号大坝'].raidExitHistory;
  assert.deepEqual(history.map(item=>item.raidId),['raid-a','raid-b','raid-shared']);
  assert.equal(history.find(item=>item.raidId==='raid-shared').availableExitIds[0],'west-exit-local');
  assert.deepEqual(merged.maps['零号大坝'].points.map(p=>p.id).sort(),['local','remote']);
  assert.equal(remote.maps['零号大坝'].raidExitHistory.length,2,'merge must not mutate remote history');
});

test('newer edit wins for the same point ID',()=>{
  const result=mergePointRecords(
    [{id:'p1',name:'local edit',updatedAt:200}],
    [{id:'p1',name:'remote edit',updatedAt:100}],
    [],[]
  );
  assert.equal(result.points[0].name,'local edit');
});

test('equal-timestamp point edits and tombstones merge deterministically in either device order',()=>{
  const local=[{id:'same-point',name:'local version',updatedAt:500,details:{label:'local'}}];
  const remote=[{id:'same-point',name:'remote version',updatedAt:500,details:{label:'remote'}}];
  const localTombstones=[{id:'deleted-point',deletedAt:700,reason:'local'}];
  const remoteTombstones=[{id:'deleted-point',deletedAt:700,reason:'remote'}];
  const lr=mergePointRecords(local,remote,localTombstones,remoteTombstones);
  const rl=mergePointRecords(remote,local,remoteTombstones,localTombstones);
  assert.deepEqual(lr,rl);
  assert.equal(lr.points.length,1);
  assert.equal(lr.pointTombstones.length,1);
});

test('remote newer edit wins for the same point ID',()=>{
  const result=mergePointRecords(
    [{id:'p1',name:'local edit',updatedAt:100}],
    [{id:'p1',name:'remote edit',updatedAt:200}],
    [],[]
  );
  assert.equal(result.points[0].name,'remote edit');
});

test('detects equal-time point edits before an SSE merge can silently choose one',()=>{
  const local={maps:{'零号大坝':{points:[{id:'same-point',name:'本机修改',updatedAt:500}]}}};
  const remote={maps:{'零号大坝':{points:[{id:'same-point',name:'另一设备修改',updatedAt:500}]}}};
  assert.deepEqual(globalThis.NovaWorkspaceMerge.findConcurrentRecordConflicts(local,remote,['零号大坝']),[
    {map:'零号大坝',collection:'points',id:'same-point',updatedAt:500}
  ]);
});
test('detects overlapping point edits even when device clocks produce different timestamps',()=>{
  const local={maps:{'零号大坝':{points:[{id:'same-point',name:'local edit',updatedAt:501}]}}};
  const remote={maps:{'零号大坝':{points:[{id:'same-point',name:'remote edit',updatedAt:900}]}}};
  assert.deepEqual(globalThis.NovaWorkspaceMerge.findConcurrentRecordConflicts(local,remote,['零号大坝']),[
    {map:'零号大坝',collection:'points',id:'same-point',kind:'different-time',localUpdatedAt:501,remoteUpdatedAt:900}
  ]);
});
test('detects pending route-edge conflicts when device timestamps differ',()=>{
  const local={maps:{'零号大坝':{pendingRouteGraphEdges:[{map:'零号大坝',mode:'normal',season:'current',edge:{id:'edge-1',from:'A',to:'B',updatedAt:501}}]}}};
  const remote={maps:{'零号大坝':{pendingRouteGraphEdges:[{map:'零号大坝',mode:'normal',season:'current',edge:{id:'edge-1',from:'A',to:'C',updatedAt:900}}]}}};
  assert.deepEqual(globalThis.NovaWorkspaceMerge.findConcurrentRecordConflicts(local,remote,['零号大坝']),[
    {map:'零号大坝',collection:'pendingRouteGraphEdges',id:'edge-1',kind:'different-time',localUpdatedAt:501,remoteUpdatedAt:900}
  ]);
});
test('does not flag timestamp-only changes when record content is unchanged',()=>{
  const local={maps:{'零号大坝':{points:[{id:'same-point',name:'unchanged',updatedAt:501}]}}};
  const remote={maps:{'零号大坝':{points:[{id:'same-point',name:'unchanged',updatedAt:900}]}}};
  assert.deepEqual(globalThis.NovaWorkspaceMerge.findConcurrentRecordConflicts(local,remote,['零号大坝']),[]);
});
test('detects equal-time point edit-versus-delete conflicts across devices',()=>{
  const local={maps:{'零号大坝':{points:[{id:'same-point',name:'edited locally',updatedAt:500}],pointTombstones:[]}}};
  const remote={maps:{'零号大坝':{points:[],pointTombstones:[{id:'same-point',deletedAt:500}]}}};
  assert.deepEqual(globalThis.NovaWorkspaceMerge.findConcurrentRecordConflicts(local,remote,['零号大坝']),[
    {map:'零号大坝',collection:'points',id:'same-point',updatedAt:500,kind:'edit-vs-delete'}
  ]);
});
test('does not flag independent records or equal records as concurrent conflicts',()=>{
  const local={maps:{'零号大坝':{points:[{id:'local',name:'A',updatedAt:500},{id:'same',name:'same',updatedAt:500}]}}};
  const remote={maps:{'零号大坝':{points:[{id:'remote',name:'B',updatedAt:500},{id:'same',name:'same',updatedAt:500}]}}};
  assert.deepEqual(globalThis.NovaWorkspaceMerge.findConcurrentRecordConflicts(local,remote,['零号大坝']),[]);
});
test('equal-time floor transition conflicts resolve identically in either merge direction',()=>{
  const make=(label)=>({map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'a'},{id:'b'}],
    transitions:[{id:'same-transition',from:'a',to:'b',updatedAt:500,label}]
  }}});
  const a=make('local'),b=make('remote');
  const ab=mergeRemotePreservingLocalMaps(a,b,['零号大坝']).maps['零号大坝'].transitions;
  const ba=mergeRemotePreservingLocalMaps(b,a,['零号大坝']).maps['零号大坝'].transitions;
  assert.deepEqual(ab,ba);
});

test('equal-time route edge conflicts resolve identically in either merge direction',()=>{
  const base={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'base:hash'},
    nodes:[{id:'a'},{id:'b'}],updatedAt:500};
  const a={...base,edges:[{id:'same-edge',from:'a',to:'b',kind:'walk',updatedAt:500,label:'local'}]};
  const b={...base,edges:[{id:'same-edge',from:'a',to:'b',kind:'walk',updatedAt:500,label:'remote'}]};
  const ab=globalThis.NovaWorkspaceMerge.mergeRouteGraphs([a],[b],new Set(['a','b']),[]);
  const ba=globalThis.NovaWorkspaceMerge.mergeRouteGraphs([b],[a],new Set(['a','b']),[]);
  assert.deepEqual(ab,ba);
});

test('deletion tombstone prevents an older point snapshot from resurrecting',()=>{
  const result=mergePointRecords(
    [],[{id:'deleted',name:'old snapshot',updatedAt:100}],
    [{id:'deleted',deletedAt:150}],[]
  );
  assert.deepEqual(result.points,[]);
  assert.deepEqual(result.pointTombstones,[{id:'deleted',deletedAt:150}]);
});

test('a genuinely newer point edit can supersede an older tombstone',()=>{
  const result=mergePointRecords(
    [{id:'p1',name:'recreated',updatedAt:300}],
    [],[{id:'p1',deletedAt:200}],[]
  );
  assert.equal(result.points[0].name,'recreated');
});

test('point merge is idempotent and does not mutate inputs',()=>{
  const local=[{id:'local',updatedAt:10}],remote=[{id:'remote',updatedAt:20}],tombstones=[{id:'gone',deletedAt:30}];
  const once=mergePointRecords(local,remote,tombstones,[]);  const twice=mergePointRecords(once.points,once.points,once.pointTombstones,once.pointTombstones);
  assert.deepEqual(twice,once);
  assert.deepEqual(local,[{id:'local',updatedAt:10}]);
  assert.deepEqual(remote,[{id:'remote',updatedAt:20}]);
});

test('caps merged raid history at the supported observation limit',()=>{
  const history=Array.from({length:1005},(_,i)=>({raidId:'raid-'+i,recordedAt:i+1}));
  const merged=globalThis.NovaWorkspaceMerge.mergeRaidExitHistory(history,[]);
  assert.equal(merged.length,1000);
  assert.equal(merged[0].raidId,'raid-5');
});

test('merges floor transitions by ID and preserves deletions against stale snapshots',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'a'},{id:'b'},{id:'c'},{id:'d'}],
    transitions:[{id:'local-edge',from:'a',to:'b',updatedAt:200}],
    transitionTombstones:[{id:'deleted-edge',deletedAt:300}]
  }}};
  const remote={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'a'},{id:'b'},{id:'c'},{id:'d'}],
    transitions:[
      {id:'remote-edge',from:'c',to:'d',updatedAt:100},
      {id:'deleted-edge',from:'a',to:'c',updatedAt:250}
    ],
    transitionTombstones:[]
  }}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(merged.transitions.map(x=>x.id).sort(),['local-edge','remote-edge']);
  assert.deepEqual(merged.transitionTombstones,[{id:'deleted-edge',deletedAt:300}]);
});

test('merges independent route graph edges and applies edge deletion tombstones',()=>{
  const base={schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',
    coordinateImageKeys:{'':'base:sha256-a'},
    nodes:[
      {id:'a',x:0,y:0,layerId:'',coordinateImageKey:'base:sha256-a',source:'manual',updatedAt:10},
      {id:'b',x:0.5,y:0,layerId:'',coordinateImageKey:'base:sha256-a',source:'manual',updatedAt:10},
      {id:'c',x:0.5,y:0.5,layerId:'',coordinateImageKey:'base:sha256-a',source:'manual',updatedAt:10},
      {id:'d',x:0,y:0.5,layerId:'',coordinateImageKey:'base:sha256-a',source:'manual',updatedAt:10}
    ],edges:[],updatedAt:10};
  const localGraph={...base,edges:[{id:'local-edge',from:'a',to:'b',kind:'walk',verified:true,cost:0.5,updatedAt:200}],
    edgeTombstones:[{id:'deleted-edge',deletedAt:300}]};
  const remoteGraph={...base,edges:[
    {id:'remote-edge',from:'c',to:'d',kind:'walk',verified:true,cost:0.5,updatedAt:100},
    {id:'deleted-edge',from:'a',to:'c',kind:'walk',verified:true,cost:0.8,updatedAt:250}
  ]};
  const merged=mergeRemotePreservingLocalMaps(
    {map:'零号大坝',maps:{'零号大坝':{points:base.nodes,route:[],routeGraphs:[localGraph]}}},
    {map:'零号大坝',maps:{'零号大坝':{points:base.nodes,route:[],routeGraphs:[remoteGraph]}}},
    ['零号大坝']
  ).maps['零号大坝'].routeGraphs[0];
  assert.deepEqual(merged.edges.map(x=>x.id).sort(),['local-edge','remote-edge']);
  assert.deepEqual(merged.edgeTombstones,[{id:'deleted-edge',deletedAt:300}]);
});

test('does not combine route graphs that use different base-map identities',()=>{
  const graphA={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'hash-a'},nodes:[{id:'a'}],edges:[],updatedAt:100};
  const graphB={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'hash-b'},nodes:[{id:'b'}],edges:[],updatedAt:200};
  const merged=globalThis.NovaWorkspaceMerge.mergeRouteGraphs([graphA],[graphB],new Set(['a','b']),[]);
  assert.deepEqual(merged[0].nodes.map(x=>x.id),['b']);
  assert.deepEqual(merged[0].coordinateImageKeys,{'':'hash-b'});
});


test('preserves the dirty map raid context, visited marks, and extraction-terminated objective order',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{
    points:[
      {id:'loot-a',type:'loot',name:'高价值物资',updatedAt:20},
      {id:'loot-b',type:'loot',name:'钥匙点',updatedAt:20},
      {id:'exit-final',type:'extract',name:'最终撤离点',updatedAt:20}
    ],
    route:['loot-a','loot-b','exit-final'],
    routePath:['loot-a','loot-b','exit-final'],
    visitedPointIds:['loot-a'],
    raidContext:{status:'confirmed',raidId:'raid-live',availableExitIds:['exit-final'],confirmedAt:500},
    raidSessionId:'raid-live',
    raidSessionKey:'raid-live-key'
  }}};
  const remote={map:'长弓溪谷',revision:21,maps:{
    '零号大坝':{points:[{id:'remote-point',type:'loot',updatedAt:30}],route:[],visitedPointIds:[]},
    '长弓溪谷':{points:[{id:'longbow-point'}]}
  }};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']);
  const map=merged.maps['零号大坝'];
  assert.deepEqual(map.route,['loot-b','exit-final']);
  assert.deepEqual(map.routePath,[]);
  assert.deepEqual(map.visitedPointIds,['loot-a']);
  assert.deepEqual(map.raidContext,local.maps['零号大坝'].raidContext);
  assert.equal(map.raidSessionId,'raid-live');
  assert.equal(map.raidSessionKey,'raid-live-key');
  assert.deepEqual(map.points.map(point=>point.id).sort(),['exit-final','loot-a','loot-b','remote-point']);
  assert.equal(merged.map,'零号大坝');
  assert.equal(merged.revision,21);
});

test('does not restore a route objective whose point was deleted locally during a remote merge',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'keep',type:'loot',updatedAt:20},{id:'exit',type:'extract',updatedAt:20}],
    pointTombstones:[{id:'removed',deletedAt:40}],
    route:['keep','removed','exit'],
    routePath:['keep','removed','exit'],
    visitedPointIds:['removed']
  }}};
  const remote={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'keep',type:'loot',updatedAt:20},{id:'removed',type:'loot',updatedAt:30},{id:'exit',type:'extract',updatedAt:20}]
  }}};
  const map=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(map.route,['keep','exit']);
  assert.deepEqual(map.routePath,['keep','exit']);
  assert.deepEqual(map.visitedPointIds,[]);
  assert.deepEqual(map.points.map(point=>point.id).sort(),['exit','keep']);
});


test('newer raid confirmation wins a cross-device conflict together with its matching route',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{
    points:[
      {id:'loot-old',type:'loot',updatedAt:10},{id:'exit-old',type:'extract',updatedAt:10},
      {id:'loot-new',type:'loot',updatedAt:20},{id:'exit-new',type:'extract',updatedAt:20}
    ],
    raidContext:{raidId:'raid-old',availableExitIds:['exit-old'],confirmed:true,confirmedAt:100},
    raidSessionId:'raid-old',raidSessionKey:'old-key',raidSessionUpdatedAt:100,
    route:['loot-old','exit-old'],routePath:['loot-old','exit-old'],visitedPointIds:['loot-old']
  }}};
  const remote={map:'零号大坝',maps:{'零号大坝':{
    points:local.maps['零号大坝'].points,
    raidContext:{raidId:'raid-new',availableExitIds:['exit-new'],confirmed:true,confirmedAt:200},
    raidSessionId:'raid-new',raidSessionKey:'new-key',raidSessionUpdatedAt:200,
    route:['loot-new','exit-new'],routePath:['loot-new','exit-new'],visitedPointIds:['loot-new']
  }}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.equal(merged.raidContext.raidId,'raid-new');
  assert.equal(merged.raidSessionId,'raid-new');
  assert.equal(merged.raidSessionKey,'new-key');
  assert.deepEqual(merged.route,['exit-new']);
  assert.deepEqual(merged.routePath,[]);
  assert.deepEqual(merged.visitedPointIds,['loot-new']);
});

test('newer explicit raid-context clear prevents an older device session and route from returning',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'loot',type:'loot'},{id:'exit',type:'extract'}],
    raidContext:{raidId:'old-raid',availableExitIds:['exit'],confirmed:true,confirmedAt:100},
    raidSessionId:'old-raid',raidSessionKey:'old-key',raidSessionUpdatedAt:100,
    route:['loot','exit'],routePath:['loot','exit'],visitedPointIds:['loot']
  }}};
  const remote={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'loot',type:'loot'},{id:'exit',type:'extract'}],
    raidContext:null,raidSessionId:null,raidSessionKey:null,raidSessionUpdatedAt:200,
    route:[],routePath:[],visitedPointIds:[]
  }}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.equal(merged.raidContext,null);
  assert.equal(merged.raidSessionId,null);
  assert.deepEqual(merged.route,[]);
  assert.deepEqual(merged.routePath,[]);
  assert.deepEqual(merged.visitedPointIds,[]);
});

test('equal-time conflicting raid sessions resolve deterministically on both devices',()=>{
  const make=(id,loot,exit)=>({map:'零号大坝',maps:{'零号大坝':{
    points:[{id:loot,type:'loot'},{id:exit,type:'extract'}],
    raidContext:{raidId:id,availableExitIds:[exit],confirmed:true,confirmedAt:500},
    raidSessionId:id,raidSessionKey:id,raidSessionUpdatedAt:500,
    route:[loot,exit],routePath:[loot,exit],visitedPointIds:[loot]
  }}});
  const a=make('raid-a','loot-a','exit-a'),b=make('raid-b','loot-b','exit-b');
  const ab=mergeRemotePreservingLocalMaps(a,b,['零号大坝']).maps['零号大坝'];
  const ba=mergeRemotePreservingLocalMaps(b,a,['零号大坝']).maps['零号大坝'];
  assert.equal(ab.raidSessionId,'raid-b');
  assert.equal(ba.raidSessionId,'raid-b');
  assert.deepEqual(ab.route,['exit-b']);
  assert.deepEqual(ba.route,['exit-b']);
  assert.deepEqual(ab.routePath,[]);
  assert.deepEqual(ba.routePath,[]);
});

test('merged raid route is cleared when its endpoint is not an allowed extraction point',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{    points:[{id:'loot',type:'loot'},{id:'other-exit',type:'extract'}],
    raidContext:{raidId:'raid-x',availableExitIds:['allowed-exit'],confirmed:true,confirmedAt:100},
    raidSessionId:'raid-x',raidSessionUpdatedAt:100,
    route:['loot','other-exit'],routePath:['loot','other-exit']
  }}};
  const remote={map:'零号大坝',maps:{'零号大坝':{points:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(merged.route,[]);
  assert.deepEqual(merged.routePath,[]);
});


test('an explicit raid clear wins a same-timestamp conflict against an active session',()=>{
  const active={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'loot',type:'loot'},{id:'exit',type:'extract'}],
    raidContext:{raidId:'active-raid',availableExitIds:['exit'],confirmed:true,confirmedAt:500},
    raidSessionId:'active-raid',raidSessionKey:'active-key',raidSessionUpdatedAt:500,
    route:['loot','exit'],routePath:['loot','exit'],visitedPointIds:['loot']
  }}};
  const cleared={map:'零号大坝',maps:{'零号大坝':{
    points:[{id:'loot',type:'loot'},{id:'exit',type:'extract'}],
    raidContext:null,raidSessionId:null,raidSessionKey:null,raidSessionUpdatedAt:500,
    route:[],routePath:[],visitedPointIds:[]
  }}};
  for(const [local,remote] of [[active,cleared],[cleared,active]]){
    const map=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
    assert.equal(map.raidContext,null);
    assert.equal(map.raidSessionId,null);
    assert.deepEqual(map.route,[]);
    assert.deepEqual(map.routePath,[]);
  }
});


test('equal-time duplicate raid history observations merge deterministically across devices',()=>{
  const a={raidId:'shared-raid',map:'零号大坝',mode:'normal',season:'S12',spawnPointId:'spawn-a',availableExitIds:['exit-a'],source:'in-raid-exit-panel',confirmed:true,recordedAt:100};
  const b={raidId:'shared-raid',map:'零号大坝',mode:'normal',season:'S12',spawnPointId:'spawn-a',availableExitIds:['exit-b'],source:'in-raid-exit-panel',confirmed:true,recordedAt:100};
  const ab=mergeRaidExitHistory([a],[b]);
  const ba=mergeRaidExitHistory([b],[a]);
  assert.deepEqual(ab,ba);
  assert.equal(ab.length,1);
});

test('workspace merge preserves deferred route graph edges while one endpoint is recycled',()=>{
  const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'base:hash'},nodes:[
    {id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',source:'manual',updatedAt:10}
  ],edges:[],edgeTombstones:[],updatedAt:10};
  const deferred={map:'零号大坝',mode:'normal',season:'S12',edge:{id:'edge-ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4,updatedAt:20}};
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',updatedAt:10}],routeGraphs:[graph],pendingRouteGraphEdges:[deferred]}}};
  const remote={map:'零号大坝',maps:{'零号大坝':{points:[{id:'a',updatedAt:10}],routeGraphs:[graph],pendingRouteGraphEdges:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(merged.pendingRouteGraphEdges,[deferred]);
  assert.deepEqual(merged.routeGraphs[0].edges,[]);
});
test('workspace merge activates a deferred route edge after both endpoints are restored',()=>{
  const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'base:hash'},nodes:[
    {id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',source:'manual',updatedAt:10},
    {id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:hash',source:'manual',updatedAt:10}
  ],edges:[],edgeTombstones:[],updatedAt:10};
  const deferred={map:'零号大坝',mode:'normal',season:'S12',edge:{id:'edge-ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4,updatedAt:20}};
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',updatedAt:10},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:hash',updatedAt:10}],routeGraphs:[graph],pendingRouteGraphEdges:[deferred]}}};
  const remote={map:'零号大坝',maps:{'零号大坝':{points:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',updatedAt:10},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:hash',updatedAt:10}],routeGraphs:[graph],pendingRouteGraphEdges:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(merged.pendingRouteGraphEdges,[]);
  assert.deepEqual(merged.routeGraphs[0].edges.map(edge=>edge.id),['edge-ab']);
});
test('workspace merge does not resurrect a deferred edge covered by a newer edge tombstone',()=>{
  const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'base:hash'},nodes:[
    {id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',source:'manual',updatedAt:10},
    {id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:hash',source:'manual',updatedAt:10}
  ],edges:[],edgeTombstones:[{id:'edge-ab',deletedAt:30}],updatedAt:30};
  const deferred={map:'零号大坝',mode:'normal',season:'S12',edge:{id:'edge-ab',from:'a',to:'b',kind:'walk',verified:true,cost:.4,updatedAt:20}};
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',updatedAt:10},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:hash',updatedAt:10}],routeGraphs:[graph],pendingRouteGraphEdges:[deferred]}}};
  const remote={map:'零号大坝',maps:{'零号大坝':{points:[{id:'a',x:.1,y:.1,layerId:'',coordinateImageKey:'base:hash',updatedAt:10},{id:'b',x:.5,y:.5,layerId:'',coordinateImageKey:'base:hash',updatedAt:10}],routeGraphs:[graph],pendingRouteGraphEdges:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(merged.pendingRouteGraphEdges,[]);
  assert.deepEqual(merged.routeGraphs[0].edges,[]);
  assert.deepEqual(merged.routeGraphs[0].edgeTombstones,[{id:'edge-ab',deletedAt:30}]);
});

test('same active raid merges visited marks from both devices and preserves the selected extraction endpoint',()=>{
  const make=(visited,route)=>({map:'零号大坝',maps:{'零号大坝':{
    points:[
      {id:'loot-a',type:'loot'},{id:'loot-b',type:'key'},{id:'loot-c',type:'loot'},
      {id:'exit-final',type:'extract'}
    ],
    raidContext:{raidId:'shared-raid',availableExitIds:['exit-final'],confirmed:true,confirmedAt:500},
    raidSessionId:'shared-raid',raidSessionKey:'shared-key',raidSessionUpdatedAt:500,
    route,routePath:route.slice(),visitedPointIds:visited
  }}});
  const local=make(['loot-a'],['loot-a','loot-b','loot-c','exit-final']);
  const remote=make(['loot-b'],['loot-a','loot-b','loot-c','exit-final']);
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(merged.visitedPointIds,['loot-a','loot-b']);
  assert.deepEqual(merged.route,['loot-c','exit-final']);
  assert.deepEqual(merged.routePath,[],
    'the old navigation path must be invalidated when a visited objective is removed');
  assert.equal(merged.route.at(-1),'exit-final');
  assert.equal(merged.route.filter(id=>id==='exit-final').length,1);
});

test('visited marks are not carried across different raid sessions',()=>{
  const make=(raidId,visited,loot,exit,stamp)=>({map:'零号大坝',maps:{'零号大坝':{
    points:[{id:loot,type:'loot'},{id:exit,type:'extract'}],
    raidContext:{raidId,availableExitIds:[exit],confirmed:true,confirmedAt:stamp},
    raidSessionId:raidId,raidSessionKey:raidId,raidSessionUpdatedAt:stamp,
    route:[loot,exit],routePath:[loot,exit],visitedPointIds:visited
  }}});
  const local=make('old-raid',['old-loot'],'old-loot','old-exit',100);
  const remote=make('new-raid',[],'new-loot','new-exit',200);
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'];
  assert.deepEqual(merged.visitedPointIds,[]);
  assert.deepEqual(merged.route,['new-loot','new-exit']);
  assert.deepEqual(merged.routePath,['new-loot','new-exit']);
});


test('remote workspace merge never combines route nodes or edges across replaced base-map identities',()=>{
  const makeGraph=(imageKey,updatedAt,nodeIds,edgeId)=>{
    const nodes=nodeIds.map((id,index)=>({id,x:index?0.6:0.1,y:0.2,layerId:'',
      coordinateImageKey:imageKey,source:'manual-verified',updatedAt}));
    return {schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'零号大坝',mode:'normal',season:'S12',
      coordinateImageKeys:{'':imageKey},nodes,
      edges:[{id:edgeId,from:nodeIds[0],to:nodeIds[1],kind:'walk',verified:true,cost:0.5,updatedAt}],
      updatedAt};
  };
  const oldGraph=makeGraph('base:old',100,['old-a','old-b'],'old-edge');
  const newGraph=makeGraph('base:new',200,['new-a','new-b'],'new-edge');
  const local={map:'零号大坝',maps:{'零号大坝':{points:[
    ...oldGraph.nodes.map(node=>({id:node.id,x:node.x,y:node.y,layerId:node.layerId,coordinateImageKey:node.coordinateImageKey,updatedAt:100})),
    ...newGraph.nodes.map(node=>({id:node.id,x:node.x,y:node.y,layerId:node.layerId,coordinateImageKey:node.coordinateImageKey,updatedAt:200}))
  ],routeGraphs:[oldGraph]}}};
  const remote={map:'零号大坝',maps:{'零号大坝':{points:local.maps['零号大坝'].points,routeGraphs:[newGraph]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']).maps['零号大坝'].routeGraphs[0];
  assert.deepEqual(merged.coordinateImageKeys,{'':'base:new'});
  assert.deepEqual(merged.nodes.map(node=>node.id),['new-a','new-b']);
  assert.deepEqual(merged.edges.map(edge=>edge.id),['new-edge']);
});


test('drops route graph nodes whose merged point coordinates or image identity changed',()=>{
  const graph={map:'零号大坝',mode:'normal',season:'S12',coordinateImageKeys:{'':'base:new'},
    nodes:[
      {id:'moved',x:.1,y:.1,layerId:'',coordinateImageKey:'base:new',updatedAt:100},
      {id:'reimaged',x:.2,y:.2,layerId:'',coordinateImageKey:'base:old',updatedAt:100},
      {id:'valid',x:.3,y:.3,layerId:'',coordinateImageKey:'base:new',updatedAt:100}
    ],edges:[
      {id:'stale-move',from:'moved',to:'valid',updatedAt:100},
      {id:'stale-image',from:'reimaged',to:'valid',updatedAt:100},
      {id:'valid-edge',from:'valid',to:'missing',updatedAt:100}
    ]};
  const points=[
    {id:'moved',x:.15,y:.1,layerId:'',coordinateImageKey:'base:new'},
    {id:'reimaged',x:.2,y:.2,layerId:'',coordinateImageKey:'base:new'},
    {id:'valid',x:.3,y:.3,layerId:'',coordinateImageKey:'base:new'}
  ];
  const merged=globalThis.NovaWorkspaceMerge.mergeRouteGraphs([graph],[],new Set(points.map(point=>point.id)),[],points)[0];
  assert.deepEqual(merged.nodes.map(node=>node.id),['valid']);
  assert.deepEqual(merged.edges,[]);
});