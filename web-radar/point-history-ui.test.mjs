import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('point editor loads history module and exposes undo redo controls',()=>{
 assert.match(html,/<script src="\/point-history\.js"><\/script>/);
 assert.match(html,/id="pointUndo"/);
 assert.match(html,/id="pointRedo"/);
 assert.match(html,/查看最近编辑记录/);
 assert.match(html,/pointHistoryLog/);
 assert.match(html,/recordPointHistory\('移动点位'\)/);
 assert.match(html,/pointHistory\.record\(/);
 assert.match(html,/pointHistory\?\.undo\(/);
 assert.match(html,/pointHistory\?\.redo\(/);
});
test('deleted points retain recoverable relationship metadata',()=>{
 assert.match(html,/<script src="\/point-trash\.js"><\/script>/);
 assert.equal((html.match(/NovaPointTrash\?\.capturePointRelations/g)||[]).length,2,'single and bulk deletion must both capture relation metadata');
 assert.match(html,/NovaPointTrash\?\.restorePointRelations/);
 assert.match(html,/NovaPointTrash\?\.purgePointRelations/);
 assert.match(html,/pendingPointTransitions/);
});
test('recycle bin offers safe restore and confirmed permanent deletion',()=>{
 assert.match(html,/textContent='恢复'/);
 assert.match(html,/textContent='永久删除'/);
 assert.match(html,/此操作无法撤销/);
 assert.match(html,/refreshTransitionEditor\(\)/);
});
test('bulk delete confirms before moving points into recycle bin',()=>{
 assert.match(html,/确定将 '\+targets\.length\+' 个点位移入回收站/);
 assert.match(html,/selectedPointIds\.delete\(point\.id\)/);
});

test('switching maps saves outgoing data and resets undo history to the new map baseline',()=>{
 const handler=html.slice(html.indexOf("$('mapSelect').onchange="),html.indexOf("$('layerSelect').onchange="));
 assert.ok(handler.indexOf('saveCurrent()')<handler.indexOf('state.map=$('), 'save current map before switching');
 assert.match(handler,/pointHistoryMap=pointHistoryScopeKey\(\);pointHistory\.reset\(pointHistorySnapshot\(\)\)/);
 assert.match(html,/function applyPointHistorySnapshot\(snapshot\)\{if\(!snapshot\|\|snapshot\.map!==state\.map\|\|\(snapshot\.layerId\|\|''\)!==\(current\(\)\.layerId\|\|''\)\)return false/);
});

test('permanent purge applies cleaned tombstones as well as pending edges',()=>{
 const handler=html.slice(html.indexOf("purge.onclick=()=>"),html.indexOf("row.append(meta,restore,purge)"));
 assert.match(handler,/purgePointRelations\(current\(\),item\.point\.id\)/);
 assert.match(handler,/current\(\)\.pointTombstones=purged\.pointTombstones/);
 assert.match(handler,/current\(\)\.pendingPointTransitions=purged\.pendingPointTransitions/);
 assert.match(handler,/current\(\)\.pendingRouteGraphEdges=purged\.pendingRouteGraphEdges/,'permanent purge must persist the cleaned deferred route graph edges');
});

test('dragging a point records the post-drag snapshot so undo restores its prior position',()=>{
 const handler=html.slice(html.indexOf("canvas.addEventListener('pointerup'"),html.indexOf("canvas.addEventListener('wheel'"));
 assert.match(handler,/if\(drag\?\.moved\)\{recordPointHistory\('移动点位'\);scheduleSync\(\)\}/);
 assert.doesNotMatch(handler,/pointHistory\.record\(drag\.historyBefore\)/);
});

test('point selection does not clone the full map snapshot before a drag actually happens',()=>{
 const handler=html.slice(html.indexOf("canvas.addEventListener('pointerdown'"),html.indexOf("canvas.addEventListener('pointermove'"));
 assert.match(handler,/drag=\{id:p\.id,startX:e\.clientX,startY:e\.clientY,moved:false\}/);
 assert.doesNotMatch(handler,/pointHistorySnapshot\(\)/);
});

test('remote replacement resets stale undo history only when the active map is clean',()=>{
 const handler=html.slice(html.indexOf('function applyRemote(v){'),html.indexOf("$('pairBtn').onclick="));
 assert.match(handler,/if\(pointHistory&&!dirtyMapNames\.has\(state\.map\)\)\{pointHistoryMap=pointHistoryScopeKey\(\);pointHistory\.reset\(pointHistorySnapshot\(\)\);refreshPointHistoryControls\(\)\}/);
});


test('resolving a sync conflict resets undo history to the selected workspace baseline',()=>{
 const handler=html.slice(html.indexOf("$('resolveSyncConflict').onclick="),html.indexOf("async function restoreLocalDraft"));
 const choose=handler.indexOf('dirtyMapNames.clear()');
 const reset=handler.indexOf('pointHistory.reset(pointHistorySnapshot())');
 const persist=handler.indexOf('saveCurrent()');
 assert.ok(choose>=0&&reset>choose&&persist>reset,'reset history after selected local/remote maps are applied and before saving');
 assert.match(handler,/pointHistoryMap=pointHistoryScopeKey\(\);pointHistory\.reset\(pointHistorySnapshot\(\)\);refreshPointHistoryControls\(\)/);
});


test('restoring local drafts resets undo history after restored maps are applied',()=>{
 const start=html.indexOf('async function restoreLocalDraft');
 const end=html.indexOf('function scheduleSync()',start);
 const handler=html.slice(start,end);
 const apply=handler.indexOf('applyRemote(validated)');
 const dirty=handler.indexOf('for(const name of names)dirtyMapNames.add(name)');
 const reset=handler.indexOf('pointHistory.reset(pointHistorySnapshot())');
 assert.ok(apply>=0&&dirty>apply&&reset>dirty,'reset history after restored local maps and dirty flags are applied');
 assert.match(handler,/pointHistoryMap=pointHistoryScopeKey\(\);pointHistory\.reset\(pointHistorySnapshot\(\)\);refreshPointHistoryControls\(\)/);
});

test('importing a workspace resets undo history even when the previous map was dirty',()=>{
 const handler=html.slice(html.indexOf("$('dataFile').onchange="),html.indexOf("$('runPointDataAudit').onclick="));
 assert.match(handler,/state=v;state\.map=state\.map\|\|'零号大坝';dirtyMapNames\.clear\(\);for\(const name of Object\.keys\(state\.maps\|\|\{\}\)\)dirtyMapNames\.add\(name\);if\(pointHistory\)\{pointHistoryMap=pointHistoryScopeKey\(\);pointHistory\.reset\(pointHistorySnapshot\(\)\);refreshPointHistoryControls\(\)\}/);
 assert.doesNotMatch(handler,/dirtyMapNames\.has\(state\.map\)/);
});

test('workspace import marks every imported map dirty for realtime conflict preservation',()=>{
 const handler=html.slice(html.indexOf("$('dataFile').onchange="),html.indexOf("$('runPointDataAudit').onclick="));
 const clear=handler.indexOf('dirtyMapNames.clear()');
 const mark=handler.indexOf('for(const name of Object.keys(state.maps||{}))dirtyMapNames.add(name)');
 const history=handler.indexOf('pointHistory.reset(pointHistorySnapshot())');
 const sync=handler.indexOf('scheduleSync()');
 assert.ok(clear>=0&&mark>clear&&history>mark&&sync>history,'replace stale dirty flags with all imported maps before scheduling sync');
});

test('edits made during an in-flight sync remain dirty and trigger a follow-up save',()=>{
 const start=html.indexOf('function scheduleSync(');
 const end=html.indexOf("window.addEventListener('online'",start);
 const sync=html.slice(start,end);
 assert.match(sync,/function scheduleSync\(mapName=state\.map\)\{if\(remoteApplying\)return;dirtyMapNames\.add\(mapName\);localEditVersion\+\+;queueLocalDraftSave\(\)/);
 assert.match(sync,/if\(localEditVersion===version\)\{const completedDraft=lastDraftSnapshot;dirtyMapNames\.clear\(\);queueLocalDraftClear\(session,version,completedDraft\)\}/);
 assert.match(sync,/else if\(localEditVersion!==version\)\{clearTimeout\(retryTimer\);retryTimer=null;clearTimeout\(saveTimer\);saveTimer=setTimeout\(pushState,0\)\}/);
});

test('workspace import validates deferred route graph edge records',()=>{
 assert.match(html,/if\(m\.pendingRouteGraphEdges!==undefined\)\{if\(!Array\.isArray\(m\.pendingRouteGraphEdges\)\|\|m\.pendingRouteGraphEdges\.length>60000\)/);
 assert.match(html,/待恢复路网连接记录包含无效或重复数据/);
 assert.match(html,/!item\|\|typeof item!=='object'\|\|Array\.isArray\(item\)/);
 assert.match(html,/candidate\.map===name&&candidate\.mode===item\?\.mode&&candidate\.season===item\?\.season/);
});

test('recycle restore restores compatible route graph nodes and defers edges until both endpoints return',()=>{
 assert.match(html,/current\(\)\.routeGraphs=restored\.routeGraphs;current\(\)\.pendingRouteGraphEdges=restored\.pendingRouteGraphEdges/);
 assert.match(html,/pendingRouteGraphEdges:JSON\.parse\(JSON\.stringify\(m\.pendingRouteGraphEdges\|\|\[\]\)\)/);
 assert.match(html,/m\.pendingRouteGraphEdges=JSON\.parse\(JSON\.stringify\(snapshot\.pendingRouteGraphEdges\|\|\[\]\)\)/);
});

test('deleting points invalidates route graph nodes and incident edges while history snapshots preserve graph undo',()=>{
 assert.match(html,/function removeDeletedPointsFromRouteGraphs\(ids\)/);
 assert.match(html,/if\(!graph\|\|!Array\.isArray\(graph\.nodes\)\|\|!Array\.isArray\(graph\.edges\)\)continue/);\n assert.match(html,/graph\.nodes=graph\.nodes\.filter\(node=>node&&!removed\.has\(node\.id\)\)/);
 assert.match(html,/graph\.edges=graph\.edges\.filter\(edge=>edge&&!removed\.has\(edge\.from\)&&!removed\.has\(edge\.to\)\)/);
 assert.match(html,/const pending=Array\.isArray\(current\(\)\.pendingRouteGraphEdges\)\?current\(\)\.pendingRouteGraphEdges:\[\]/);\n assert.match(html,/current\(\)\.pendingRouteGraphEdges=pending\.filter\(item=>!removed\.has\(item\?\.edge\?\.from\)&&!removed\.has\(item\?\.edge\?\.to\)\)/);
 assert.match(html,/routeGraphs:JSON\.parse\(JSON\.stringify\(m\.routeGraphs\|\|\[\]\)\)/);
 assert.match(html,/if\(Array\.isArray\(snapshot\.routeGraphs\)\)m\.routeGraphs=JSON\.parse\(JSON\.stringify\(snapshot\.routeGraphs\)\)/);
 const single=html.slice(html.indexOf("row.querySelector('.deletePoint').onclick="),html.indexOf("row.onclick=e=>",html.indexOf("row.querySelector('.deletePoint').onclick=")));
 assert.match(single,/removeDeletedPointsFromRouteGraphs\(\[p\.id\]\)/);
 const bulk=html.slice(html.indexOf("$('bulkPointDelete')?.addEventListener('click'"),html.indexOf("function renderPointTrash()",html.indexOf("$('bulkPointDelete')?.addEventListener('click'")));
 assert.match(bulk,/removeDeletedPointsFromRouteGraphs\(ids\)/);
});


test('route graph loading rejects nodes bound to stale or unavailable map images',()=>{
 assert.match(html,/function routeGraphMatchesCurrentImages\(graph\)/);
 assert.match(html,/graph\.coordinateImageKeys\[layerId\]===key&&node\.coordinateImageKey===key/);
 assert.match(html,/layerAssetStatus\.get\(layerId\)\?\.available!==true/);
 assert.match(html,/if\(!routeGraphMatchesCurrentImages\(graph\)\)throw Error\(/);
});


test('coordinate image cache identity includes layer, source and dimensions',()=>{
 const start=html.indexOf('function coordinateImageKeyForImage(');
 const end=html.indexOf('function currentCoordinateImageKey()',start);
 const fn=html.slice(start,end);
 assert.match(fn,/isImageCoordinateCacheEntryCurrent\(cached,\{map:mapName,layerId,layerIdentity,source:loadedSource,width,height\}\)/);
 assert.match(fn,/imageCoordinateKeyCache\.set\(img,\{map:mapName,layerId,layerIdentity,source:loadedSource,width,height,key\}\)/);
});


test('pointer cancellation commits moved coordinates and schedules persistence',()=>{
 const handler=html.slice(html.indexOf("canvas.addEventListener('pointercancel'"),html.indexOf("canvas.addEventListener('wheel'"));
 assert.match(handler,/if\(drag\?\.moved\)\{recordPointHistory\('移动点位（指针中断）'\);scheduleSync\(\)\}/);
 assert.match(handler,/drag=null/);
});


test('unchanged point property edits do not create history or trigger persistence work',()=>{
 const start=html.indexOf("row.querySelector('.editPoint').onclick=");
 const end=html.indexOf("row.querySelector('.deletePoint').onclick=",start);
 const handler=html.slice(start,end);
 assert.match(handler,/if\(before!==JSON\.stringify\(p\)\)\{p\.updatedAt=Date\.now\(\);recordPointHistory\('修改点位属性'\);saveCurrent\(\);list\(\);updateCatalogCoverage\(\);draw\(\);scheduleSync\(\)\}/);
});


test('asynchronous map image imports remain bound to the map selected when reading began',()=>{
 assert.match(html,/const targetMap=state\.map,targetState=current\(\),reader=new FileReader\(\),generation=\(mapImageImportGenerations\.get\(targetMap\)\|\|0\)\+1/);
 assert.match(html,/mapImageImportGenerations\.set\(targetMap,generation\)/);
 assert.match(html,/if\(mapImageImportGenerations\.get\(targetMap\)!==generation\)return/);
 assert.match(html,/targetState\.image=reader\.result/);
 assert.match(html,/if\(state\.map!==targetMap\)\{scheduleSync\(targetMap\);return\}resetRemoteTracking\(\);syncCurrent\(\);if\(pointHistory\)\{pointHistoryMap=pointHistoryScopeKey\(\);pointHistory\.reset\(pointHistorySnapshot\(\)\);refreshPointHistoryControls\(\)\}refreshLayerOptions\(\);loadImage\(\);list\(\);draw\(\);refreshCalibrationStatus\(\);scheduleSync\(targetMap\)/);
 assert.match(html,/function scheduleSync\(mapName=state\.map\)\{if\(remoteApplying\)return;dirtyMapNames\.add\(mapName\)/);
});

test('remote apply always releases its mutation guard if a UI refresh throws',()=>{
 const start=html.indexOf('function applyRemote(v)');
 const end=html.indexOf("\n$('pairBtn').onclick",start);
 assert.ok(start>=0&&end>start);
 const handler=html.slice(start,end);
 assert.match(handler,/remoteApplying=true;try\{/);
 assert.match(handler,/finally\{remoteApplying=false\}/);
 assert.match(handler,/catch\(error\)\{state=previousState;/,'failed remote application must restore the previous workspace object');
 assert.match(handler,/refreshCalibrationStatus\(\);loadImage\(\);list\(\)\}catch\{\}throw error/,'failed remote application must best-effort restore the visible map before propagating the error');
 assert.doesNotMatch(handler,/remoteApplying=false;mergeBundledCatalog\(\)\}/);
});


test('bulk relocation assigns one map click to exactly one queued point and records one undo step',()=>{
 const start=html.indexOf("canvas.addEventListener('pointerdown'");
 const end=html.indexOf("canvas.addEventListener('pointermove'",start);
 const handler=html.slice(start,end);
 assert.match(handler,/const id=bulkRelocationQueue\.shift\(\),target=state\.points\.find\(point=>point\.id===id\)/);
 assert.match(handler,/target\.x=next\.x;target\.y=next\.y/);
 assert.match(handler,/window\.NovaRouteGraphStore\.relocatePoint\(current\(\),id,target,Date\.now\(\)\)/);
 assert.match(handler,/recordPointHistory\('逐个重新定位点位'\)/);
 assert.ok(handler.indexOf('relocatePoint(current(),id,target')<handler.indexOf("recordPointHistory('逐个重新定位点位')"),'record history after the point and graph relation are updated');
 assert.match(handler,/if\(!bulkRelocationQueue\.length\)\{bulkRelocationActive=false/);
});
test('bulk relocation fails closed without coordinate identity or route graph safety module',()=>{
 const start=html.indexOf('function startBulkRelocation()');
 const end=html.indexOf("$('bulkPointRelocate')?.addEventListener",start);
 const handler=html.slice(start,end);
 assert.match(handler,/if\(!mapCoordinatesReady\(\)\|\|!currentCoordinateImageKey\(\)\)/);
 assert.match(handler,/typeof window\.NovaRouteGraphStore\?\.relocatePoint!=='function'/);
 assert.match(handler,/return\}const targets=current\(\)\.points\.filter/);
});
test('map, floor, and image changes cancel the remaining relocation queue',()=>{
 assert.match(html,/cancelBulkRelocation\('地图已切换；剩余点位未修改'\)/);
 assert.match(html,/cancelBulkRelocation\('楼层已切换；剩余点位未修改'\)/);
 assert.match(html,/cancelBulkRelocation\('地图图片已更换；剩余点位未修改'\)/);
});


test('route graph point deletion fails safely on malformed graph containers',()=>{
 const start=html.indexOf('function removeDeletedPointsFromRouteGraphs(ids)');
 const end=html.indexOf('function pointHistoryScopeKey()',start);
 const helper=html.slice(start,end);
 assert.match(helper,/Array\.isArray\(current\(\)\.routeGraphs\)\?current\(\)\.routeGraphs:\[\]/);
 assert.match(helper,/if\(!graph\|\|!Array\.isArray\(graph\.nodes\)\|\|!Array\.isArray\(graph\.edges\)\)continue/);
 assert.match(helper,/Array\.isArray\(current\(\)\.pendingRouteGraphEdges\)\?current\(\)\.pendingRouteGraphEdges:\[\]/);
});
