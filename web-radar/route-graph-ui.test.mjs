import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
test('loads route graph store, A* engine and objective path builder in dependency order',()=>{
 const store=html.indexOf('<script src="/route-graph-store.js"></script>');
 const graph=html.indexOf('<script src="/walkable-route-graph.js"></script>');
 const builder=html.indexOf('<script src="/route-path-builder.js"></script>');
 const app=html.indexOf('<script>\n(()=>{');
 assert.ok(store>=0&&graph>=0&&builder>=0&&app>builder);
 assert.ok(store<app&&graph<builder&&builder<app);
});
test('exposes graph creation, mode/season isolation and manual road editing controls',()=>{
 for(const id of ['routeGraphMode','routeGraphSeason','routeGraphLoad','routeGraphSyncNodes','routeGraphFrom','routeGraphTo','routeGraphCost','routeGraphTerrain','routeGraphDanger','routeGraphVerified','routeGraphSource','routeGraphAddEdge','routeGraphEdges'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/routeGraphSyncNodes/);
 assert.match(html,/putRouteGraph/);
});
test('route generation calls A* path builder and refuses unreachable segments',()=>{
 assert.match(html,/NovaRoutePathBuilder\.buildRoadAwareObjectiveRoute/);
 assert.match(html,/result\.status==='unreachable'/);
 assert.match(html,/不会用直线冒充实际路线/);
});
test('A* path geometry is drawn and route path state is saved and validated',()=>{
 assert.match(html,/state\.routePath\?\.length/);
 assert.match(html,/m\.routePath=state\.routePath/);
 assert.match(html,/A\* 路径节点记录无效/);
});
test('route graph only uses verified roads and current image-bound points',()=>{
 assert.match(html,/pointBelongsToImage\(p,imageKey\)/);
 assert.match(html,/routeGraphVerified/);
 assert.match(html,/已核实道路/);
});

test('loads verified floor-transition graph builder before browser application code',()=>{
 const graph=html.indexOf('<script src="/walkable-route-graph.js"></script>');
 const floors=html.indexOf('<script src="/floor-transition-graph.js"></script>');
 const app=html.indexOf('<script>\n(()=>{');
 assert.ok(graph>=0&&floors>graph&&app>floors);
});
test('cross-floor route test uses the shared A* graph with image-bound floor nodes',()=>{
 assert.match(html,/NovaFloorTransitionGraph\.buildFloorTransitionGraph/);
 assert.match(html,/NovaWalkableRouteGraph\.findPath\(built\.graph,from,to/);
 assert.match(html,/不会用直线代替通道/);
 assert.match(html,/transitionVerified/);
 assert.match(html,/id="transitionSource"/);
 assert.match(html,/已核实通道必须填写实测记录/);
 assert.match(html,/已核实道路必须填写实测记录/);
 assert.match(html,/id="transitionOneWay"/);
 assert.match(html,/oneWay=\$\('transitionOneWay'\)\.checked/);
 assert.match(html,/kind:\$\('transitionKind'\)\.value,cost,verified,source,oneWay,updatedAt:Date\.now\(\)/);
 assert.match(html,/t\.oneWay\?'→':'↔'/);
});
test('verified floor transitions are rebuilt per selected mode and season',()=>{
 assert.match(html,/transitionPoints\(mode=/);
 assert.match(html,/refreshTransitionEditor\(\)/);
 assert.match(html,/floor-transition:/);
});

test('live position rerouting uses the verified A* graph and preserves the old route on failure',()=>{
 const start=html.indexOf('function rerouteFromLivePlayer(){');
 const end=html.indexOf('\n}',start);
 assert.ok(start>=0&&end>start);
 const body=html.slice(start,end);
 assert.match(body,/routeGraphMatchesCurrentImages\(graph\)/);
 assert.match(body,/findNearestGraphNode\(graph,livePlayer/);
 assert.match(body,/buildRoadAwareObjectiveRoute\(graph,targets,endpoint,snap\.node/);
 assert.match(body,/state\.routePath=nextPath/);
 assert.match(body,/原路线保留/);
 assert.doesNotMatch(body,/NovaRoutePlanner\.buildRoute/);
});

test('per-raid exit confirmation filters route endpoints and blocks unconfirmed planning',()=>{
 assert.match(html,/raid-exit-context\.js/);
 assert.match(html,/raidContextConfirm/);
 assert.match(html,/availableExits\(modePoints,current\(\)\.raidContext,identity\)/);
 assert.match(html,/raidResult\.status!==['"]confirmed['"]/);
 assert.match(html,/本局游戏内撤离界面/);
 assert.match(html,/本局出生点不会自动推断撤离点|出生点不会自动推断撤离点/);
});
test('route graph mode or season changes invalidate stale navigation paths and refresh raid exit context',()=>{
 assert.match(html,/function invalidateRouteForGraphIdentityChange\(label\)/);
 assert.match(html,/state\.routePath=\[\]/);
 assert.match(html,/lastLiveReroutePosition=null/);
 assert.match(html,/invalidateRouteForGraphIdentityChange\('行动模式'\)/);
 assert.match(html,/invalidateRouteForGraphIdentityChange\('赛季'\)/);
 assert.match(html,/list\(\);draw\(\);scheduleSync\(\)/);
});

test('supercritical mode is a separate selectable context for AZ3 exit history',()=>{
 assert.match(html,/<option value="supercritical">超临界<\/option>/);
 assert.match(html,/const identity=raidExitIdentity\(\)/);
 assert.match(html,/mode:\$\('routeGraphMode'\)\.value/);
});

test('workspace export and import preserve raid exit history while round reset keeps it',()=>{
 assert.match(html,/JSON\.stringify\(state,null,2\)/);
 assert.match(html,/const v=validateWorkspace\(JSON\.parse\(r\.result\)\)/);
 const reset=html.slice(html.indexOf("$('roundReset').addEventListener"),html.indexOf("$('mapSelect').addEventListener",html.indexOf("$('roundReset').addEventListener")));
 assert.match(reset,/current\(\)\.raidContext=null/);
 assert.doesNotMatch(reset,/raidExitHistory\s*=\s*\[\]/);
 assert.match(html,/m\.raidExitHistory!==undefined/);
});

test('confirmed spawn-exit history is persisted and displayed as non-authoritative guidance',()=>{
 assert.match(html,/<script src="\/raid-exit-history\.js"><\/script>/);
 assert.match(html,/NovaRaidExitHistory\.recordObservation/);
 assert.match(html,/NovaRaidExitHistory\.summarize/);
 assert.match(html,/历史出现频率，不代表本局必然可用/);
});

test('new round reset clears per-raid exits, visited loot and stale route but keeps calibration',()=>{
 assert.match(html,/current\(\)\.raidContext=null;current\(\)\.raidSessionId=null;current\(\)\.raidSessionKey=null;current\(\)\.raidSessionUpdatedAt=Date\.now\(\);current\(\)\.visitedPointIds=\[\];state\.route=\[\];state\.routePath=\[\];saveCurrent\(\)/);
 assert.match(html,/地图校准已保留/);
});

test('per-raid spawn and extraction selectors exclude points belonging to other modes',()=>{
 const editor=html.slice(html.indexOf('function refreshRaidExitEditor(){'),html.indexOf('function refreshRouteEndpointOptions(){'));
 const endpoints=html.slice(html.indexOf('function refreshRouteEndpointOptions(){'),html.indexOf('function list(){'));
 assert.match(editor,/points=verifiedRoutePoints\(identity\.mode\)/);
 assert.match(endpoints,/modePoints=verifiedRoutePoints\(identity\.mode\)/);
 assert.match(endpoints,/availableExits\(modePoints,current\(\)\.raidContext,identity\)/);
});


test('automatic route planning rejects stale base or unavailable floor images before A*',()=>{
 const start=html.indexOf("const graph=selectedRouteGraph();",html.indexOf("$('routeGenerate').onclick"));
 const end=html.indexOf("window.NovaRouteGraphStore.validateRouteGraph",start);
 assert.ok(start>=0&&end>start);
 assert.match(html.slice(start,end),/routeGraphMatchesCurrentImages\(graph\)/);
});

test('route graph editor rejects stale base and floor image identities before loading',()=>{
 assert.match(html,/function routeGraphMatchesCurrentImages\(graph\)/);
 assert.match(html,/graph\.coordinateImageKeys\[layerId\]===key&&node\.coordinateImageKey===key/);
 assert.match(html,/currentBaseCoordinateImageKey\(\)/);
 assert.match(html,/if\(!layer&&!validationLayer\)\{baseCoordinateImageKeys\.set\(state\.map,currentCoordinateImageKey\(\)\);baseCoordinateImageSources\.set/);
 assert.match(html,/if\(!layer\)\{baseCoordinateImageKeys\.delete\(state\.map\);baseCoordinateImageSources\.delete\(state\.map\);\}/);
 assert.match(html,/layerAssetStatus\.get\(layerId\)\?\.available!==true/);
 assert.match(html,/if\(!routeGraphMatchesCurrentImages\(graph\)\)throw Error\(/);
});
test('base-map graph nodes retain their own image identity while a floor layer is selected',()=>{
 assert.match(html,/function ensureBaseCoordinateImageKey\(mapName=state\.map\)/);
 assert.match(html,/if\(layer\)ensureBaseCoordinateImageKey\(state\.map\)/);
 assert.match(html,/coordinateImageKeyForImage\(img,mapName,null\)/);
 assert.match(html,/if\(activeLayer\(\)\)\{ensureBaseCoordinateImageKey\(state\.map\);return ''\}/);
 assert.match(html,/baseCoordinateImageKeys\.set\(mapName,key\)/);
 assert.match(html,/baseCoordinateImageSources\.get\(mapName\)===source/);
 assert.match(html,/currentSource!==source\?'':coordinateImageKeyForImage/);
 assert.match(html,/baseCoordinateImageSources\.delete\(state\.map\)/);
 assert.match(html,/if\(!layer\)\{baseCoordinateImageKeys\.delete\(state\.map\);baseCoordinateImageSources\.delete\(state\.map\);\}/);
});

test('coordinate image cache is invalidated when map image source or layer changes',()=>{
 const start=html.indexOf('function coordinateImageKeyForImage(');
 const end=html.indexOf('function currentCoordinateImageKey()',start);
 const fn=html.slice(start,end);
 assert.match(fn,/isImageCoordinateCacheEntryCurrent\(cached,\{map:mapName,layerId,layerIdentity,source:loadedSource,width,height\}\)/);
 assert.match(fn,/imageCoordinateKeyCache\.set\(img,\{map:mapName,layerId,layerIdentity,source:loadedSource,width,height,key\}\)/);
 assert.match(html,/function currentCoordinateImageKey\(\)\{return coordinateImageKeyForImage\(baseImage\(\),state\.map,activeLayer\(\)\)\}/);
});


test('map and floor switches clear stale navigation paths and reload the selected image',()=>{
 const mapStart=html.indexOf("$('mapSelect').onchange=");
 const mapEnd=html.indexOf("$('layerSelect').onchange=",mapStart);
 const mapHandler=html.slice(mapStart,mapEnd);
 const layerStart=mapEnd;
 const layerEnd=html.indexOf("$('mapFile').onchange=",layerStart);
 const layerHandler=html.slice(layerStart,layerEnd);
 assert.match(mapHandler,/state\.routePath=\[\]/);
 assert.match(mapHandler,/loadImage\(\)/);
 assert.match(layerHandler,/state\.routePath=\[\]/);
 assert.doesNotMatch(layerHandler,/invalidateCalibration\(/, 'switching floors must preserve each floor\'s own calibration');
 assert.match(layerHandler,/refreshCalibrationStatus\(\)/, 'floor switch must refresh the selected floor calibration status');
 assert.match(layerHandler,/clearLivePlayerOnViewChange/, 'floor switch must clear live position from the previous image');
 assert.match(layerHandler,/loadImage\(\)/);
});


test('importing a custom basemap exits the selected floor and clears stale route state',()=>{
 const start=html.indexOf("$('mapFile').onchange=");
 const end=html.indexOf("async function refreshMapAssetStatus",start);
 const handler=html.slice(start,end);
 assert.match(handler,/targetState\.image=reader\.result/);
 assert.match(handler,/targetState\.layerId=''/);
 assert.match(handler,/targetState\.route=\[\];targetState\.routePath=\[\]/);
 assert.match(handler,/refreshLayerOptions\(\);loadImage\(\)/);
 assert.match(handler,/scheduleSync\(targetMap\)/);
});

test('route status separates dangerous edges from verified floor transitions',()=>{
 assert.match(html,/result\.warnings\.filter\(w=>w\.type==='danger'\)\.length/);
 assert.match(html,/result\.warnings\.filter\(w=>w\.type==='floor-transition'\)\.length/);
 assert.match(html,/已核实跨楼层连接/);
});

test('main route selection includes only verified points bound to available map and floor images',()=>{
 assert.match(html,/function verifiedRoutePoints\(mode=/);
 assert.match(html,/currentBaseCoordinateImageKey\(\)/);
 assert.match(html,/layerAssetStatus\.get\(layerId\)\?\.available!==true/);
 assert.match(html,/isVerifiedRoutePoint\(point,\{imageKey,layerId,mode\}\)===true/);
});
test('main route builder accepts confirmed exits and objectives across floor layers',()=>{
 assert.match(html,/const layerPoints=verifiedRoutePoints\(raidExitIdentity\(\)\.mode\)/);
 assert.match(html,/validateRaidExitContext\(context,\{\.\.\.identity,points:verifiedRoutePoints\(identity\.mode\)\}\)/);
 assert.match(html,/const ordered=targets\.slice\(\)\.sort\(\(a,b\)=>window\.NovaRoutePathBuilder\.defaultPriority\(b\)-window\.NovaRoutePathBuilder\.defaultPriority\(a\)\)\.concat\(endpoint\)/);
 assert.match(html,/路线需经过 .*?已核实跨楼层连接/);
});
test('fallback route never compares normalized coordinates from different floors',()=>{
 assert.match(html,/const sameLayer=ordered\.every\(point=>/);
 assert.match(html,/if\(!sameLayer\)\{state\.route=\[\];state\.routePath=\[\]/);
 assert.match(html,/const distance=origin\?window\.NovaRoutePlanner\.routeLength\(origin,ordered\):null/);
});

test('overview fallback images are not accepted as base-map coordinate identities',()=>{
 assert.match(html,/function currentBaseCoordinateImageKey\(\)/);
 assert.match(html,/item\.floor==='总览'\|\|item\.building==='全图总览'/);
 assert.match(html,/overview=layerManifest\.find\(item=>item\.map===mapName&&\(item\.floor==='总览'\|\|item\.building==='全图总览'\)/);
 assert.match(html,/key=overview\|\|loadedSource!==source\|\|currentSource!==source\?'':coordinateImageKeyForImage/);
});
test('route graph sync includes verified points across every available floor and the loaded base image',()=>{
 const start=html.indexOf("$('routeGraphSyncNodes').onclick=");
 const end=html.indexOf("$('routeGraphAddEdge').onclick=",start);
 const handler=html.slice(start,end);
 assert.match(handler,/onclick=async\(\)=>/);
 assert.match(handler,/await ensureBaseCoordinateImageKey\(state\.map\)/);
 assert.match(handler,/const points=verifiedRoutePoints\(mode\)/);
 assert.match(handler,/const baseKey=currentBaseCoordinateImageKey\(\)/);
 assert.match(handler,/imageKeys\[''\]=baseKey/);
});

test('route loading and cross-floor building await the independent base image identity',()=>{
 assert.match(html,/\$\('routeGraphLoad'\)\.onclick=async\(\)=>/);
 assert.match(html,/if\(activeLayer\(\)\)await ensureBaseCoordinateImageKey\(state\.map\);const graph=selectedRouteGraph\(\)/);
 assert.match(html,/\$\('layerRouteBuild'\)\.onclick=async\(\)=>\{[\s\S]*?await ensureBaseCoordinateImageKey\(state\.map\)/);
});
test('switching floors preserves a current verified cross-floor route path',()=>{
 const start=html.indexOf("$('layerSelect').onchange=");
 const end=html.indexOf("$('mapFile').onchange=",start);
 const handler=html.slice(start,end);
 assert.match(handler,/keepCrossFloorPath=!!selectedGraph&&routeGraphMatchesCurrentImages\(selectedGraph\)/);
 assert.match(handler,/if\(!keepCrossFloorPath\)\{state\.routePath=\[\];liveRoutePathSuppressed=true;current\(\)\.routePathSuppressed=true;\}/);
  assert.match(handler,/keepCrossFloorPath\?'楼层已切换；跨楼层路线目标和已核实导航路径已保留/);
 assert.doesNotMatch(handler,/routeForLayer\(state\.route/);
});
test('workspace validation accepts cross-floor routes only with a matching verified graph path',()=>{
 assert.doesNotMatch(html,/routeLayers\.size>1\)throw Error\('一条普通路线不能混合不同楼层/);
 assert.match(html,/const pathGraphs=\(m\.routeGraphs\|\|\[\]\)\.filter/);
 assert.match(html,/edge\.verified===true/);
 assert.match(html,/graph\.mode===m\.raidContext\.mode&&graph\.season===m\.raidContext\.season/);
 assert.match(html,/point\.verification!=='verified'/);
 assert.match(html,/point\.coordinateImageKey!==node\.coordinateImageKey/);
 assert.match(html,/跨楼层路线缺少匹配的已核实路网路径/);
 assert.match(html,/const routePathLayers=new Set\(\(m\.routePath\|\|\[\]\)/);
 assert.match(html,/requiresVerifiedGraph=routeLayers\.size>1\|\|routePathLayers\.size>1/);
 assert.match(html,/if\(requiresVerifiedGraph&&!m\.routePath\?\.length\)/);
});

test('floor transition editor supports verified base-map to physical-floor connectors',()=>{
 assert.match(html,/function transitionPoints\(mode=.*?\)\{return verifiedRoutePoints\(mode\)\}/);
 assert.match(html,/const fromLayer=from\?\.layerId==null\?'':from\.layerId,toLayer=to\?\.layerId==null\?'':to\.layerId/);
 assert.match(html,/const baseKey=currentBaseCoordinateImageKey\(\)/);
 assert.match(html,/imageKeys\[point\.layerId\|\|''\]=point\.coordinateImageKey/);
});
