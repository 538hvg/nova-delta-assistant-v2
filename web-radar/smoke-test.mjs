import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import { validateLayerManifest } from './layer-manifest-validation.mjs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
{
const trackerSandbox={};
vm.runInNewContext(await readFile(path.join(root,'auto-visit-tracker.js'),'utf8'),trackerSandbox);
const tracker=trackerSandbox.NovaAutoVisitTracker.createAutoVisitTracker({confirmations:3,minIntervalMs:100,maxGapMs:500,minDwellMs:200,radius:.02});
const target={id:'visit-target',type:'loot',autoVisitEligible:true,x:.5,y:.5,layerId:'',coordinateImageKey:'map-image'};
const frame=(capturedAt)=>({x:.5,y:.5,layerId:null,coordinateImageKey:'map-image',confidence:.95,source:'PC游戏画面',capturedAt});
assert.deepEqual(Array.from(tracker.observe(frame(1000),[target],[],1000)),[],'first fresh frame should only start dwell confirmation');
assert.deepEqual(Array.from(tracker.observe(frame(1000),[target],[],1200)),[],'replayed capture frame must not count as another confirmation');
assert.deepEqual(Array.from(tracker.observe(frame(900),[target],[],1300)),[],'out-of-order capture frame must not count as another confirmation');
assert.deepEqual(Array.from(tracker.observe(frame(1220),[target],[],1400)),[],'second distinct frame should continue the dwell candidate');
assert.deepEqual(Array.from(tracker.observe(frame(1440),[target],[],1620)),[],'two distinct frames are not enough to confirm a visit');
assert.deepEqual(Array.from(tracker.observe(frame(1660),[target],[],1840)),['visit-target'],'only three distinct fresh frames spanning the dwell window may confirm a visit');
tracker.reset();
assert.deepEqual(Array.from(tracker.observe(frame(2000),[target],[],2000)),[],'reset should allow a new capture sequence to start');
}

{
const retrySandbox={};
vm.runInNewContext(await readFile(path.join(root,'sync-retry.js'),'utf8'),retrySandbox);
const retry=retrySandbox.NovaSyncRetry;
assert.deepEqual([1,2,3,4,5].map(retry.delayForAttempt),[1000,2000,4000,8000,16000],'sync retries should use bounded exponential backoff');
assert.equal(retry.delayForAttempt(0),null,'retry attempt zero must be rejected');
assert.equal(retry.delayForAttempt(6),null,'retries beyond the configured maximum must stop');
assert.equal(retry.delayForAttempt(1.5),null,'fractional retry attempts must be rejected');
const draftSandbox={localStorage:{values:new Map(),setItem(key,value){this.values.set(key,value)},getItem(key){return this.values.get(key)??null},removeItem(key){this.values.delete(key)}}};
draftSandbox.globalThis=draftSandbox;
vm.runInNewContext(await readFile(path.join(root,'workspace-draft-store.js'),'utf8'),draftSandbox);
await draftSandbox.NovaWorkspaceDraftStore.save('room:12345678',{schemaVersion:1,map:'零号大坝',dirtyMapNames:['零号大坝']});
assert.equal((await draftSandbox.NovaWorkspaceDraftStore.load('room:12345678')).map,'零号大坝','offline workspace drafts should survive a page reload through the storage fallback');
await draftSandbox.NovaWorkspaceDraftStore.clear('room:12345678');
assert.equal(await draftSandbox.NovaWorkspaceDraftStore.load('room:12345678'),null,'successful sync should clear the saved local draft');
const html=await readFile(path.join(root,'index.html'),'utf8');
assert.match(html,/<select id="mapSelect">[\s\S]*?<option selected>零号大坝<\/option>/,'initial map selector must match the default workspace map');
assert.ok(html.includes('<script src="/sync-retry.js"></script>'),'browser workspace must load the retry policy helper');
assert.ok(html.includes('<script src="/workspace-draft-store.js"></script>'),'browser workspace must load durable local draft storage');
assert.ok(html.includes('queueLocalDraftSave()'),'local edits should be persisted before network sync');
assert.ok(html.includes('来源备注与发布日期'),'research lead cards must expose source caveats and publication dates for manual evidence review');
assert.ok(html.includes('同一规范化网址有重复登记，不算独立佐证'),'research lead source details must warn when repeated canonical URLs are not independent evidence');
assert.ok(html.includes('function researchCategoryLabel(value)'),'research lead category filter must use Chinese labels');
assert.ok(html.includes('function researchStageLabel(value)'),'research lead verification stages must use Chinese labels');
assert.ok(html.includes('待当前客户端核验'),'research lead stage labels must be understandable in the browser UI');
assert.ok(html.includes('独立性尚未判定，不能仅按来源条数累计'),'research lead source details must not imply independence when it has not been established');
const draftSaveStart=html.indexOf('function queueLocalDraftSave(){');
const draftSaveEnd=html.indexOf('\nfunction queueLocalDraftClear',draftSaveStart);
assert.ok(draftSaveStart>=0&&draftSaveEnd>draftSaveStart,'local draft save retry handler must remain isolated and testable');
const draftSaveHandler=html.slice(draftSaveStart,draftSaveEnd);
assert.match(draftSaveHandler,/draftSaveRetryTimer=setTimeout/,'failed local draft writes must schedule a retry');
assert.match(draftSaveHandler,/localEditVersion===snapshot\.editVersion&&dirtyMapNames\.size/,'draft retries must only write the same still-dirty edit version');
assert.match(draftSaveHandler,/draftSaveRetryAttempt<5/,'local draft retries must be bounded');
assert.ok(html.includes('restoreLocalDraft(v.state,{pin,generation})'),'initial sync should restore unsynced edits only for the captured pairing session');
const restoreStart=html.indexOf('async function restoreLocalDraft(');
const restoreEnd=html.indexOf('\nfunction ',restoreStart);
assert.ok(restoreStart>=0,'local draft restore handler must exist');
const restoreHandler=html.slice(restoreStart,restoreEnd>restoreStart?restoreEnd:restoreStart+12000);
assert.match(restoreHandler,/catch\(error\)\{draftRestoreBlocked=true;\$\('syncStatus'\)\.textContent=.*return true\}/,'local draft read failures must fail closed instead of allowing the remote snapshot to overwrite un-restored local edits');
assert.match(restoreHandler,/draftRestoreBlocked=true/,'uncertain local draft reads must keep later SSE and reconnect snapshots from overwriting the workspace');
assert.ok(html.includes('conflictBlocked||draftRestoreBlocked'),'remote state events must be ignored while local draft restoration is blocked');
assert.ok(html.includes('conflictBlocked:conflictBlocked||draftRestoreBlocked'),'reconnect snapshots must respect the local draft restore block');
assert.ok(html.includes("window.addEventListener('online'"),'network recovery must trigger a pending workspace sync');
assert.ok(html.includes('connectRetryTimer=setTimeout'),'failed initial state fetch should retry the first connection automatically');
assert.ok(html.includes("if(!eventSource){connectRetryAttempt=0;connect();return}"),'network recovery should restart pairing when the initial state fetch failed before SSE opened');
assert.ok(html.includes('delayForAttempt(++connectRetryAttempt)'),'initial connection retries must use the bounded exponential retry policy');
assert.ok(html.includes('baseRevision,state:syncState'),'workspace saves must carry the last observed server revision captured before the request');
assert.ok(html.includes("'server:'+location.origin+':'+pin"),'offline drafts must be isolated by pairing room');
assert.ok(html.includes('window.NovaRaidExitContext.isAllowedExit(raidResult,endpointId)'),'route building must reject endpoints outside the confirmed per-raid extraction allowlist');
assert.ok(html.includes('NovaRaidExitContext.resolveRaidOrigin({activePlayer,raidContext:current().raidContext,points:layerPoints,layerId:current().layerId||\'\'})'),'route origin must use the shared resolver for live position and this raid confirmed spawn');
assert.ok(html.includes('spawnSelect.value=window.NovaRaidExitContext.resolveSpawnSelection({context,identity,spawnPoints:spawns,previousSelection:oldSpawn})'),'spawn selector must clear saved selections when map, mode or season no longer matches');
assert.ok(html.includes('NovaRaidExitContext.resolveRaidOrigin({activePlayer,raidContext:current().raidContext,points:layerPoints,layerId:current().layerId||\'\'})'),'route origin must use the shared resolver for live position and this raid confirmed spawn');
assert.ok(html.includes("draft.pin!==session.pin"),'a draft from another pairing room must never be restored');
assert.ok(html.includes("problem.code==='BASE_REVISION_REQUIRED'"),'outdated clients must be told to refresh without clearing local drafts');
assert.ok(html.includes('shouldApplyReconnectedSnapshot(reconnectSession'),'SSE reconnect snapshots must be checked against the active room, generation, conflict state and revision');

assert.ok(html.includes("if(r.status===409)"),'revision conflicts must merge the latest server workspace before retrying');
assert.ok(html.includes('Math.max(syncRevision,v.revision)'),'SSE events must advance the client revision even when their workspace echo is skipped');
assert.ok(html.includes('dirtyMapNames.size)scheduleSyncRetry()'),'failed sync must retain dirty maps and schedule a retry');
assert.ok(html.includes("if(!window.NovaSyncRetry?.isCurrentSession(session,{pin,generation:connectGeneration})){retryRequested=false;"),'a stale request finishing after a room switch must clear its old retry request before scheduling the new room');
assert.ok(html.includes('conflictBlocked=false'),'workspace sync must track unresolved revision conflicts');
assert.ok(html.includes('if(!pin||syncInFlight||conflictBlocked||draftRestoreBlocked)return'),'automatic workspace writes must stop while a conflict is unresolved or local draft restoration is blocked');
assert.ok(html.includes("':conflict',conflictSnapshot)"),'409 conflicts must persist a separate snapshot containing both local and remote versions');
const conflictRecoverySource=await readFile(path.join(root,'sync-conflict-resolution.js'),'utf8');
assert.ok(conflictRecoverySource.includes('function buildRecoveryDraft(snapshot,draft,expected)')&&conflictRecoverySource.includes('validateSnapshot(snapshot,expected)'),'conflict recovery helper must validate the persisted two-sided snapshot');
assert.ok(conflictRecoverySource.includes('maps[name]=clone(snapshot.localMaps[name])')&&html.includes('buildRecoveryDraft(conflictDraft,draft'),'conflict recovery must restore the local side even if the ordinary draft write had not completed');
assert.ok(html.includes('if(conflictBlocked||draftRestoreBlocked)return'),'incoming remote workspace events must not mutate an unresolved conflict or overwrite a workspace while local draft restoration is blocked');
const reconnectGuardSource=await readFile(path.join(root,'sync-retry.js'),'utf8');
assert.ok(reconnectGuardSource.includes('options.conflictBlocked===true'),'reconnect snapshot helper must reject snapshots while a conflict is unresolved');
assert.ok(html.includes('id="syncConflictPanel"')&&html.includes('id="syncConflictChoices"'),'same-map conflicts must have a visible resolution panel');
assert.ok(html.includes('showSyncConflict(conflictSnapshot)')&&html.includes('NovaSyncConflictResolution.buildResolution'),'conflict UI must use the validated local/remote resolver');
assert.ok(html.includes('findConcurrentRecordConflicts?.(state,remote,dirtyMapNames)')&&html.includes('detectedConflicts:collisions'),'equal-time concurrent edits received over SSE must be backed up and routed to explicit conflict resolution');
assert.ok(html.includes('isConflictSessionCurrent()')&&html.includes('localEditVersion!==snapshot.editVersion'),'asynchronous conflict backup and resolution must be bound to the active room and unchanged local edit version');
assert.ok(html.includes('activeConflictSnapshot.editVersion=localEditVersion')&&html.includes('activeConflictSnapshot.localMaps[name]=JSON.parse(JSON.stringify(state.maps[name]))'),'new local edits made while conflict resolution is open must refresh and re-backup the two-sided conflict snapshot');
assert.ok(html.includes('activeConflictSnapshot=snapshot;showSyncConflict(snapshot)'),'SSE conflicts must be surfaced immediately while their durable backup is being written');
assert.ok(html.includes('id="resolveSyncConflict"')&&html.includes('id="keepSyncConflict"'),'conflict resolution and defer actions must both be available');
assert.ok(html.includes('select.required=true')&&html.includes('placeholder.disabled=true'),'each conflicted map must require an explicit local/remote choice before confirmation');
assert.ok(html.includes('function updateConflictResolveButton()')&&html.includes('select.addEventListener(\'change\',updateConflictResolveButton)')&&html.includes('selects.some(select=>!select.value)'),'conflict confirmation must stay disabled until every map has a choice');
assert.ok(html.includes('if(localEditVersion===version){const completedDraft=lastDraftSnapshot;dirtyMapNames.clear();queueLocalDraftClear(session,version,completedDraft)}'),'dirty maps and their exact durable draft snapshot must only clear after an unchanged successful sync');
assert.ok(html.includes('if(saveTimer||syncInFlight||dirtyMapNames.size){applyRemotePreservingLocalEdits(v.state,v.revision);return}'),'remote snapshots must preserve dirty local maps even while a failed save is waiting for retry');
assert.ok(html.includes('if(v.state){const restored=await restoreLocalDraft(v.state,{pin,generation});if(generation!==connectGeneration||pin!==sessionPin)return;if(!restored){if(dirtyMapNames.size){applyRemotePreservingLocalEdits(v.state,v.revision)}else{applyRemote(v.state)}}}else{const restored=await restoreLocalDraft(state,{pin,generation});if(generation!==connectGeneration||pin!==sessionPin)return;if(!restored)mergeBundledCatalog();}'),'initial connection must restore durable drafts only within the captured room and generation');
}
{
const mergeSandbox={};
vm.runInNewContext(await readFile(path.join(root,'workspace-merge.js'),'utf8'),mergeSandbox);
const merge=mergeSandbox.NovaWorkspaceMerge.mergeRemotePreservingLocalMaps;
const localWorkspace={map:'巴克什',maps:{
  '零号大坝':{points:[{id:'local-unsaved'}],route:[],player:null},
  '巴克什':{points:[{id:'active-local'}],route:['active-local'],player:null}
}};
const remoteWorkspace={map:'零号大坝',maps:{
  '零号大坝':{points:[{id:'remote-update'}],route:[],player:null},
  '巴克什':{points:[{id:'remote-stale'}],route:[],player:null},
  '长弓溪谷':{points:[{id:'remote-new-map'}],route:[],player:null}
}};
const merged=merge(localWorkspace,remoteWorkspace,new Set(['巴克什']));
assert.equal(merged.map,'巴克什','remote snapshots must not change the locally selected map during a pending edit');
assert.ok(merged.maps['巴克什'].points.some(point=>point.id==='active-local'),'the locally edited point must be retained');
 assert.ok(merged.maps['巴克什'].points.some(point=>point.id==='remote-stale'),'non-conflicting remote points on the dirty map must also be retained');
assert.equal(merged.maps['零号大坝'].points[0].id,'remote-update','unmodified maps must accept remote updates');
assert.equal(merged.maps['长弓溪谷'].points[0].id,'remote-new-map','remote additions on other maps must be retained');
assert.equal(remoteWorkspace.maps['巴克什'].points[0].id,'remote-stale','merge must not mutate the remote snapshot');
}

const serverFile = path.join(root, 'server.mjs');
const dataDir = await mkdtemp(path.join(os.tmpdir(), 'nova-radar-test-'));
const probe = createServer();
await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
const port = probe.address().port;
await new Promise((resolve, reject) => probe.close(err => err ? reject(err) : resolve()));
const pin = '12345678';
const base = `http://127.0.0.1:${port}`;
let child;

{
// Floor calibration is bound to the exact manifest image identity.
const floorStoreSandbox = {};
vm.runInNewContext(await readFile(path.join(root, 'calibration-store.js'), 'utf8'), floorStoreSandbox);
const floorCalibrationStore = floorStoreSandbox.NovaCalibrationStore;
const calibrationState = {};
const imageA = JSON.stringify({map:'零号大坝',id:'dam-1f',image:'/maps/layers/dam-1f.webp',width:1200,height:800,sha256:'abc'});
const imageB = JSON.stringify({map:'零号大坝',id:'dam-1f',image:'/maps/layers/dam-1f-v2.webp',width:1200,height:800,sha256:'def'});
let floorCalibration = floorCalibrationStore.getCalibrationSlot(calibrationState,'dam-1f',imageA);
floorCalibration.pairs=[{sx:.1,sy:.2,tx:.1,ty:.2},{sx:.8,sy:.2,tx:.8,ty:.2},{sx:.1,sy:.8,tx:.1,ty:.8},{sx:.8,sy:.8,tx:.8,ty:.8}];
floorCalibration.transform={a:1,b:0,c:0,d:0,e:1,f:0,rms:.001,pairs:4};
const otherFloor = floorCalibrationStore.getCalibrationSlot(calibrationState,'dam-2f',imageA);
otherFloor.pairs=[{sx:.3,sy:.4,tx:.3,ty:.4}];
assert.equal(floorCalibrationStore.getCalibrationSlot(calibrationState,'dam-1f',imageA).transform.rms,.001,'same floor image identity should retain its calibration');
const changedImage = floorCalibrationStore.getCalibrationSlot(calibrationState,'dam-1f',imageB);
assert.equal(changedImage.transform,null,'changing a floor image path or content identity must invalidate its old transform');
assert.equal(changedImage.pairs.length,0,'changing a floor image must clear old anchor pairs');
assert.equal(floorCalibrationStore.getCalibrationSlot(calibrationState,'dam-2f',imageA).pairs.length,1,'changing one floor must not affect another floor calibration');
const legacyFloor = {calibrationSets:{'dam-1f':{pairs:[{sx:1,sy:1,tx:.1,ty:.1}],transform:{rms:.01}}}};
assert.equal(floorCalibrationStore.getCalibrationSlot(legacyFloor,'dam-1f',imageA).transform,null,'legacy floor calibration without an image identity must fail closed');

}
{
const layerImageSandbox = {};
vm.runInNewContext(await readFile(path.join(root, 'layer-image-validation.js'), 'utf8'), layerImageSandbox);
const matches = layerImageSandbox.NovaLayerImageValidation.matches;
const layer = {width:1200,height:800};
assert.equal(matches(layer,1200,800),true,'matching decoded image dimensions should be accepted');
assert.equal(matches(layer,800,1200),false,'rotated or swapped image dimensions must be rejected');
assert.equal(matches(layer,1199,800),false,'width mismatch must be rejected');
assert.equal(matches(layer,1200,799),false,'height mismatch must be rejected');
assert.equal(matches(layer,0,800),false,'zero-sized image must be rejected');
assert.equal(matches(layer,NaN,800),false,'invalid decoded dimensions must be rejected');
assert.equal(matches(null,1200,800),false,'missing layer metadata must be rejected');
}
const visionSandbox = {};
vm.runInNewContext(await readFile(path.join(root, 'vision.js'), 'utf8'), visionSandbox);
const vision = visionSandbox.NovaMinimapVision;
assert.ok(vision && typeof vision.isFreshTelemetry === 'function', 'vision module should expose telemetry guards');

const arrowFixture = heading => {
  const width=240,height=240,data=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<width*height;i++){data[i*4]=35;data[i*4+1]=38;data[i*4+2]=42;data[i*4+3]=255;}
  const angle=heading*Math.PI/180,ux=Math.sin(angle),uy=-Math.cos(angle),px=-uy,py=ux,cx=120,cy=120,length=20,halfWidth=7;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const dx=x-cx,dy=y-cy,along=dx*ux+dy*uy,side=Math.abs(dx*px+dy*py);
    const t=(along+length/2)/length;
    if(t>=0&&t<=1&&side<=1+(1-t)*halfWidth){const i=(y*width+x)*4;data[i]=245;data[i+1]=246;data[i+2]=248;data[i+3]=255;}
  }
  return {width,height,data};
};
const upArrow=vision.detectPlayerArrow(arrowFixture(0));
assert.ok(upArrow&&upArrow.detected,'centered white upward arrow should be detected');
assert.ok(Math.min(Math.abs(upArrow.heading),Math.abs(upArrow.heading-360))<18,'upward arrow should resolve to north');
for(const [angle,label] of [[180,'south'],[270,'west']]){const sample=vision.detectPlayerArrow(arrowFixture(angle));assert.ok(sample&&sample.detected, label+' white arrow should be detected');const delta=Math.abs(((sample.heading-angle+540)%360)-180);assert.ok(delta<18,label+' arrow should retain its compass heading');}
const rightArrow=vision.detectPlayerArrow(arrowFixture(90));
assert.ok(rightArrow&&rightArrow.detected,'centered white rightward arrow should be detected');
assert.ok(Math.abs(rightArrow.heading-90)<18,'rightward arrow should resolve to east');
const rectangleFixture=(()=>{const width=240,height=240,data=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++){data[i*4]=35;data[i*4+1]=38;data[i*4+2]=42;data[i*4+3]=255;}for(let y=117;y<=123;y++)for(let x=111;x<=129;x++){const i=(y*width+x)*4;data[i]=245;data[i+1]=246;data[i+2]=248;data[i+3]=255;}return {width,height,data};})();
assert.equal(vision.detectPlayerArrow(rectangleFixture),null,'plain white rectangular text-like block must not be mistaken for a player arrow');
const arrowWithTextFixture=(()=>{const base=arrowFixture(90),data=new Uint8ClampedArray(base.data);for(let y=112;y<=116;y++)for(let x=141;x<=157;x++){const i=(y*base.width+x)*4;data[i]=245;data[i+1]=246;data[i+2]=248;data[i+3]=255;}return {width:base.width,height:base.height,data};})();
const arrowWithText=vision.detectPlayerArrow(arrowWithTextFixture);
assert.ok(arrowWithText&&arrowWithText.detected,'player arrow should remain detectable beside a separate white map-label stroke');
assert.ok(Math.abs(arrowWithText.heading-90)<18,'nearby white map-label stroke must not change the arrow heading');
const attachedBuildingLineFixture=(()=>{const base=arrowFixture(0),data=new Uint8ClampedArray(base.data);for(let y=128;y<=132;y++)for(let x=120;x<=158;x++){const i=(y*base.width+x)*4;data[i]=245;data[i+1]=246;data[i+2]=248;data[i+3]=255;}return {width:base.width,height:base.height,data};})();
const attachedBuildingLine=vision.detectPlayerArrow(attachedBuildingLineFixture);
assert.ok(!attachedBuildingLine||!attachedBuildingLine.detected,'arrow merged with a long building edge must not produce a trusted heading');
const occludedArrowFixture=(()=>{const base=arrowFixture(0),data=new Uint8ClampedArray(base.data);for(let y=110;y<=130;y++)for(let x=108;x<=132;x++){const i=(y*base.width+x)*4;data[i]=35;data[i+1]=38;data[i+2]=42;data[i+3]=255;}return {width:base.width,height:base.height,data};})();
const occludedArrow=vision.detectPlayerArrow(occludedArrowFixture);
assert.ok(!occludedArrow||!occludedArrow.detected,'heavily occluded arrow must fail closed instead of guessing a heading');



const markerFixture=(()=>{const width=240,height=240,data=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++){data[i*4]=35;data[i*4+1]=38;data[i*4+2]=42;data[i*4+3]=255;}const dot=(x,y,r,g,b)=>{const i=(y*width+x)*4;data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255};for(let y=108;y<=132;y++)for(let x=108;x<=132;x++)if((x-120)**2+(y-120)**2<=144)dot(x,y,154,230,125);for(let y=93;y<=101;y++)for(let x=129;x<=136;x++)if(x+y<235)dot(x,y,154,230,125);return {width,height,data};})();
const competingGreenFixture=(()=>{const width=240,height=240,data=new Uint8ClampedArray(markerFixture.data);for(let y=104;y<=136;y++)for(let x=136;x<=166;x++){const i=(y*width+x)*4;data[i]=154;data[i+1]=230;data[i+2]=125;data[i+3]=255;}return {width,height,data};})();
const competingGreenMarker=vision.detectGreenPlayerMarker(competingGreenFixture);
assert.ok(competingGreenMarker&&Math.abs(competingGreenMarker.x-.5)<.035&&Math.abs(competingGreenMarker.y-.5)<.035,'centered player badge should beat a larger nearby green distractor');
const widePreview=vision.fitPreviewDimensions(1600,900);
assert.equal(widePreview.width,320,'wide minimap crop should fit the maximum preview width');
assert.equal(widePreview.height,180,'wide minimap crop should preserve its aspect ratio');
const tallPreview=vision.fitPreviewDimensions(600,900);
assert.equal(tallPreview.width,160,'tall minimap crop should preserve its aspect ratio');
assert.equal(tallPreview.height,240,'tall minimap crop should fit the maximum preview height');
const smallPreview=vision.fitPreviewDimensions(160,120);
assert.equal(smallPreview.width,160,'small minimap crop should not be enlarged');
assert.equal(smallPreview.height,120,'small minimap crop should preserve its original height');
assert.equal(vision.fitPreviewDimensions(0,120),null,'invalid crop dimensions must be rejected');
assert.equal(vision.isReliableHeading({heading:90,headingConfidence:.51,confidence:.8}),false,'weak green pointer evidence must not be treated as a reliable heading');
assert.equal(vision.isReliableHeading({heading:90,headingConfidence:.7,confidence:.8}),true,'credible green pointer evidence should permit heading display');
assert.equal(vision.isReliableHeading({heading:90,confidence:.8}),true,'legacy white-arrow detections should use their overall confidence');
assert.equal(vision.isReliableHeading({heading:null,confidence:.9}),false,'missing heading must never pass reliability gate');
const greenMarker=vision.detectGreenPlayerMarker(markerFixture);
assert.ok(greenMarker&&greenMarker.detected,'green player badge should be detected');
assert.ok(Math.abs(greenMarker.x-.5)<.03&&Math.abs(greenMarker.y-.5)<.03,'green player badge coordinates should identify its center');
assert.ok(Number.isFinite(greenMarker.heading),'nearby green pointer should provide a heading');
const discOnlyFixture=(()=>{const width=240,height=240,data=new Uint8ClampedArray(markerFixture.data);for(let y=90;y<=105;y++)for(let x=126;x<=140;x++){const i=(y*width+x)*4;data[i]=35;data[i+1]=38;data[i+2]=42;data[i+3]=255;}return {width,height,data};})();
const discOnlyMarker=vision.detectGreenPlayerMarker(discOnlyFixture);
assert.ok(discOnlyMarker&&discOnlyMarker.detected,'green player badge remains detectable without a visible pointer');
assert.equal(discOnlyMarker.heading,null,'badge without a credible pointer must not invent a compass heading');
const roundDistractorFixture=(()=>{const width=240,height=240,data=new Uint8ClampedArray(discOnlyFixture.data);for(let y=105;y<=109;y++)for(let x=143;x<=147;x++){const i=(y*width+x)*4;data[i]=154;data[i+1]=230;data[i+2]=125;data[i+3]=255;}return {width,height,data};})();
const roundDistractorMarker=vision.detectGreenPlayerMarker(roundDistractorFixture);
assert.ok(roundDistractorMarker&&roundDistractorMarker.detected,'player badge should survive a nearby round green map icon');
assert.equal(roundDistractorMarker.heading,null,'a round green map icon must not be mistaken for a detached direction pointer');


const joinedMarkerFixture=(()=>{const width=240,height=240,data=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++){data[i*4]=35;data[i*4+1]=38;data[i*4+2]=42;data[i*4+3]=255;}const dot=(x,y)=>{const i=(y*width+x)*4;data[i]=154;data[i+1]=230;data[i+2]=125;data[i+3]=255};for(let y=108;y<=132;y++)for(let x=108;x<=132;x++)if((x-120)**2+(y-120)**2<=144)dot(x,y);for(let y=100;y<=111;y++)for(let x=128;x<=137;x++)if(x+y<240)dot(x,y);return {width,height,data};})();
const joinedMarker=vision.detectGreenPlayerMarker(joinedMarkerFixture);
assert.ok(joinedMarker&&joinedMarker.detected,'joined green player marker should be detected');
assert.ok(Math.abs(joinedMarker.x-.5)<.035&&Math.abs(joinedMarker.y-.5)<.035,'joined pointer should not pull the badge center away from its disc');
assert.ok(Number.isFinite(joinedMarker.heading),'joined pointer should provide a heading');
assert.ok(joinedMarker.heading>=20&&joinedMarker.heading<=100,'upper-right pointer should resolve to an upper-right heading');

const ambiguousGreenFixture=(()=>{const width=240,height=240,data=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++){data[i*4]=35;data[i*4+1]=38;data[i*4+2]=42;data[i*4+3]=255;}const paintDisc=(cx,cy)=>{for(let y=cy-5;y<=cy+5;y++)for(let x=cx-5;x<=cx+5;x++)if((x-cx)**2+(y-cy)**2<=25){const i=(y*width+x)*4;data[i]=154;data[i+1]=230;data[i+2]=125;data[i+3]=255;}};paintDisc(112,120);paintDisc(128,120);return {width,height,data};})();
assert.equal(vision.detectGreenPlayerMarker(ambiguousGreenFixture),null,'two equally plausible green badges equally close to the minimap center must be rejected as ambiguous');
assert.equal(vision.detectGreenPlayerMarker({width:240,height:240,data:new Uint8ClampedArray(240*240*4)}),null,'empty frame should not invent a player marker');
const now = 1_800_000_000_000;
const fresh = { source: 'PC游戏画面', sourceId: 'pc-a', capturedAt: now - 250, x: 0.4, y: 0.6 };
assert.equal(vision.isFreshTelemetry(fresh, null, now, 1800), true, 'recent telemetry should be accepted');
assert.equal(vision.isFreshTelemetry({ ...fresh, capturedAt: now - 1801 }, null, now, 1800), false, 'stale telemetry should be rejected');
assert.equal(vision.isFreshTelemetry({ ...fresh, capturedAt: now + 500 }, null, now, 1800), true, 'small device clock skew should be tolerated');
assert.equal(vision.isFreshTelemetry({ ...fresh, capturedAt: now + 1001 }, null, now, 1800), false, 'excessive future telemetry should be rejected');
assert.equal(vision.isFreshTelemetry({ ...fresh, capturedAt: now - 300 }, fresh, now, 1800), false, 'out-of-order telemetry should be rejected');
assert.equal(vision.shouldAcceptTelemetrySource({sourceId:'pc-b',capturedAt:now},fresh,now,1800),false,'a second PC must not take over while the current source is fresh');
assert.equal(vision.shouldAcceptTelemetrySource({sourceId:'pc-a',capturedAt:now},fresh,now,1800),true,'the active PC source may continue updating');
assert.equal(vision.shouldAcceptTelemetrySource({sourceId:'pc-b',capturedAt:now},{...fresh,capturedAt:now-1801},now,1800),true,'a second PC may take over after the active source expires');
assert.equal(vision.shouldAcceptTelemetrySource({sourceId:'',capturedAt:now},null,now,1800),false,'telemetry without a source identity must be rejected');

assert.equal(vision.isCurrentTelemetryLoss({ sourceId: 'pc-a', capturedAt: now - 300 }, fresh), false, 'older loss event must not clear newer position');
assert.equal(vision.isCurrentTelemetryLoss({ sourceId: 'pc-b', capturedAt: now }, fresh), false, 'loss from another capture source must not clear position');
assert.equal(vision.isCurrentTelemetryLoss({ sourceId: 'pc-a', capturedAt: now }, fresh), true, 'matching current loss event should clear position');
assert.equal(vision.isCurrentTelemetryLoss({ sourceId: 'pc-a', map: '零号大坝', layerId: 'dam-1f', capturedAt: now }, fresh, '零号大坝', 'dam-1f'), true, 'matching map and floor loss should clear the live position');
assert.equal(vision.isCurrentTelemetryLoss({ sourceId: 'pc-a', map: '长弓溪谷', layerId: 'dam-1f', capturedAt: now }, fresh, '零号大坝', 'dam-1f'), false, 'loss from another map must not clear the current position');
assert.equal(vision.isCurrentTelemetryLoss({ sourceId: 'pc-a', map: '零号大坝', layerId: 'dam-2f', capturedAt: now }, fresh, '零号大坝', 'dam-1f'), false, 'loss from another floor must not clear the current position');
const filter = vision.createPositionFilter({ maxStep: 0.1, confirmRadius: 0.03, alpha: 0.5 });
assert.equal(filter.update({ x: 0.2, y: 0.2, timestamp: now }).accepted, true, 'first position should initialize filter');
assert.equal(filter.update({ x: 0.8, y: 0.8, timestamp: now + 100 }).accepted, false, 'single large position jump should be held');
const relocated = filter.update({ x: 0.81, y: 0.8, timestamp: now + 200 });
assert.equal(relocated.accepted, true, 'consistent second jump sample should confirm relocation');
assert.equal(relocated.confirmed, true, 'confirmed jump should be identified as a relocation');
assert.equal(relocated.x, 0.81, 'confirmed relocation should not retain a lagging offset from the previous position');
assert.equal(relocated.y, 0.8, 'confirmed relocation should use the confirmed observed y coordinate');
assert.equal(filter.update({ x: 0.3, y: 0.3, timestamp: now + 150 }), null, 'older position sample should be rejected');
assert.equal(filter.update({ x: 0.24, y: 0.22, timestamp: now + 300 }).accepted, false, 'a new isolated jump after relocation should be held');
assert.equal(filter.update({ x: 0.24, y: 0.22, timestamp: now + 400 }).accepted, true, 'a consistent newer-frame confirmation should be accepted without corrupting the filter');
assert.equal(filter.update({ x: 1.01, y: 0.5, timestamp: now + 500 }), null, 'out-of-map coordinates must be rejected');
const gapFilter = vision.createPositionFilter({ maxStep: 0.1, maxGapMs: 500 });
assert.equal(gapFilter.update({ x: 0.1, y: 0.1, timestamp: 1000 }).accepted, true, 'gap filter should initialize');
assert.equal(gapFilter.update({ x: 0.9, y: 0.9, timestamp: 1600 }).accepted, false, 'first sample after a long tracking gap must be held for confirmation');
assert.equal(gapFilter.update({ x: 0.91, y: 0.9, timestamp: 1700 }).accepted, true, 'a second nearby sample confirms reacquisition after a long tracking gap');
const smoothFilter = vision.createPositionFilter({ alpha: 0.5, maxStep: 0.3 });
smoothFilter.update({ x: 0.2, y: 0.4, timestamp: 2000 });
const smoothed = smoothFilter.update({ x: 0.3, y: 0.6, timestamp: 2100 });
assert.equal(smoothed.x, 0.25, 'ordinary movement should be smoothed on x');
assert.equal(smoothed.y, 0.5, 'ordinary movement should be smoothed on y');
const heading = vision.createHeadingFilter({ alpha: 0.5 });
heading.update(359);
assert.ok(Math.min(Math.abs(heading.update(1) - 360), Math.abs(heading.update(1))) < 2, 'heading filter should interpolate across north without flipping to south');
const staleWorkspace = { map: '零号大坝', maps: { '零号大坝': { player: { source: 'PC游戏画面', x: 0.4, y: 0.6 } }, '长弓溪谷': { player: { source: 'manual', x: 0.2, y: 0.3 } } } };
const stripped = vision.stripLiveTelemetryPlayers(staleWorkspace);
assert.equal(stripped.maps['零号大坝'].player, null, 'persisted PC telemetry marker must be stripped');
assert.equal(stripped.maps['长弓溪谷'].player.source, 'manual', 'manual player marker must be preserved');
// Rebased calibration must preserve world coordinates after background pan/zoom/rotation.
const baseTransform={a:.0012,b:-.0003,c:.12,d:.0002,e:.0011,f:.08,rms:.004};
const sourcePoint={x:137,y:91};
const motionFixture={dx:8,dy:-5,scale:1.12,rotation:.18,confidence:.92};
const cs=Math.cos(motionFixture.rotation),sn=Math.sin(motionFixture.rotation);
const movedPoint={x:motionFixture.scale*(cs*sourcePoint.x-sn*sourcePoint.y)+motionFixture.dx,y:motionFixture.scale*(sn*sourcePoint.x+cs*sourcePoint.y)+motionFixture.dy};
const rebased=vision.rebaseAffineTransform(baseTransform,motionFixture,{minConfidence:.5,maxMotion:20,maxRotation:.3});
assert.ok(rebased,'credible pan/zoom/rotation should rebase calibration');
const beforeWorld=vision.applyAffineTransform(baseTransform,sourcePoint);
const afterWorld=vision.applyAffineTransform(rebased,movedPoint);
assert.ok(Math.hypot(beforeWorld.x-afterWorld.x,beforeWorld.y-afterWorld.y)<1e-9,'rebased calibration must preserve the same world coordinate');
// Position and compass heading must use the same affine basis after simultaneous
// background pan, zoom and rotation. A clockwise screen rotation advances heading.
for(const oldHeading of [0,35,90,180,270,315]){
  const newHeading=(oldHeading+motionFixture.rotation*180/Math.PI+360)%360;
  const oldWorldHeading=vision.transformHeading(baseTransform,oldHeading);
  const newWorldHeading=vision.transformHeading(rebased,newHeading);
  assert.ok(Number.isFinite(oldWorldHeading)&&Number.isFinite(newWorldHeading),'both old and rebased headings should remain transformable');
  const headingError=Math.abs(((newWorldHeading-oldWorldHeading+540)%360)-180);
  assert.ok(headingError<1e-8,'rebased player heading must match the original world heading after map rotation and zoom');
}
const movedPlayer={x:motionFixture.scale*(cs*sourcePoint.x-sn*sourcePoint.y)+motionFixture.dx,y:motionFixture.scale*(sn*sourcePoint.x+cs*sourcePoint.y)+motionFixture.dy};
const rebasedPlayerWorld=vision.applyAffineTransform(rebased,movedPlayer);
assert.ok(Math.hypot(rebasedPlayerWorld.x-beforeWorld.x,rebasedPlayerWorld.y-beforeWorld.y)<1e-9,'rebased player position and heading fixture must share one consistent world transform');
assert.equal(vision.rebaseAffineTransform(baseTransform,{...motionFixture,confidence:.1}),null,'low-confidence motion must not rebase calibration');
assert.equal(vision.rebaseAffineTransform(baseTransform,{...motionFixture,scale:1.8}),null,'extreme zoom must not rebase calibration');
assert.equal(vision.rebaseAffineTransform(baseTransform,{...motionFixture,rotation:.8}),null,'extreme rotation must not rebase calibration');
// End-to-end geometry: estimate a real pan/zoom/rotation from landmarks, reject
// one bad match, then use that measured motion to preserve player position+heading.
const measuredFixture={dx:-6.5,dy:4.25,scale:1.075,rotation:-.14};
const mcs=Math.cos(measuredFixture.rotation),msn=Math.sin(measuredFixture.rotation);
const anchors=[{x:28,y:31},{x:132,y:26},{x:119,y:126},{x:35,y:118},{x:78,y:74}];
const landmarkPairs=anchors.map((p,i)=>({sx:p.x,sy:p.y,
  tx:measuredFixture.scale*(mcs*p.x-msn*p.y)+measuredFixture.dx,
  ty:measuredFixture.scale*(msn*p.x+mcs*p.y)+measuredFixture.dy}));
landmarkPairs.push({sx:58,sy:42,tx:145,ty:9}); // deliberate false correspondence
const estimatedMotion=vision.estimateSimilarityRansac(landmarkPairs,{threshold:.01});
assert.ok(estimatedMotion,'similarity RANSAC should recover motion with one false landmark');
assert.equal(estimatedMotion.inliers,5,'similarity RANSAC should reject the false landmark');
assert.ok(Math.abs(estimatedMotion.scale-measuredFixture.scale)<1e-8&&Math.abs(estimatedMotion.rotation-measuredFixture.rotation)<1e-8,'estimated zoom and rotation should match the known camera motion');
const tinyBaseline=[{sx:10,sy:10,tx:20,ty:20},{sx:12,sy:10,tx:22.4,ty:20}];
assert.equal(vision.estimateSimilarityRansac(tinyBaseline,{threshold:.01}),null,'near-coincident tracks should not define a trusted camera transform');
assert.equal(vision.estimateSimilarityRansac([{sx:10,sy:10,tx:20,ty:20},{sx:10,sy:10,tx:24,ty:20}],{threshold:.01}),null,'duplicate source landmarks should be rejected');
assert.ok(vision.estimateSimilarityRansac(tinyBaseline,{threshold:.01,minBaselineDistance:1}), 'an explicitly lowered baseline may accept a deliberately close but distinct track pair');

const measuredRebase=vision.rebaseAffineTransform(baseTransform,{...estimatedMotion,confidence:.95},{minConfidence:.5,maxMotion:20,maxRotation:.3});
assert.ok(measuredRebase,'measured credible motion should rebase calibration');
const measuredPoint={x:83,y:103};
const measuredNext={x:estimatedMotion.scale*(mcs*measuredPoint.x-msn*measuredPoint.y)+estimatedMotion.dx,
  y:estimatedMotion.scale*(msn*measuredPoint.x+mcs*measuredPoint.y)+estimatedMotion.dy};
const measuredWorld=vision.applyAffineTransform(baseTransform,measuredPoint);
const measuredNextWorld=vision.applyAffineTransform(measuredRebase,measuredNext);
assert.ok(Math.hypot(measuredWorld.x-measuredNextWorld.x,measuredWorld.y-measuredNextWorld.y)<1e-9,'estimated motion rebase must keep player position fixed in world space');
let driftTransform=baseTransform;
let driftPoint={x:83,y:103};
const driftWorld=vision.applyAffineTransform(driftTransform,driftPoint);
for(let frame=0;frame<120;frame++){
  const step={dx:.12,dy:-.08,scale:1.001,rotation:.001,confidence:.95};
  const cs=Math.cos(step.rotation),sn=Math.sin(step.rotation);
  driftPoint={x:step.scale*(cs*driftPoint.x-sn*driftPoint.y)+step.dx,
    y:step.scale*(sn*driftPoint.x+cs*driftPoint.y)+step.dy};
  driftTransform=vision.rebaseAffineTransform(driftTransform,step,{minConfidence:.5,maxMotion:20,maxRotation:.3});
  assert.ok(driftTransform,'small consecutive camera motions should keep calibration rebasable');
}
const driftWorldAfter=vision.applyAffineTransform(driftTransform,driftPoint);
assert.ok(Math.hypot(driftWorld.x-driftWorldAfter.x,driftWorld.y-driftWorldAfter.y)<1e-8,
  '120 consecutive translation/rotation/zoom rebases must not accumulate mathematical player-position drift');

for(const heading of [0,45,90,180,270,359]){
  const movedHeading=(heading+measuredFixture.rotation*180/Math.PI+360)%360;
  const worldBefore=vision.transformHeading(baseTransform,heading);
  const worldAfter=vision.transformHeading(measuredRebase,movedHeading);
  assert.ok(Math.abs(((worldAfter-worldBefore+540)%360)-180)<1e-8,'estimated motion rebase must preserve player compass heading');
}
// Synthetic deterministic minimap: static scenery pans while the center HUD stays fixed.
const trackingFixture=(()=>{const width=160,height=160,previous=new Uint8ClampedArray(width*height*4),current=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const v=(x*73+y*151+x*y*19+(x^y)*37)%256,i=(y*width+x)*4;previous[i]=previous[i+1]=previous[i+2]=v;previous[i+3]=255;current[i]=current[i+1]=current[i+2]=18;current[i+3]=255;}for(let y=0;y<height;y++)for(let x=0;x<width;x++){const nx=x+3,ny=y-2;if(nx>=0&&nx<width&&ny>=0&&ny<height){const s=(y*width+x)*4,d=(ny*width+nx)*4;current[d]=previous[s];current[d+1]=previous[s+1];current[d+2]=previous[s+2];}}return {previous:{width,height,data:previous},current:{width,height,data:current}};})();
const trackedMotion=vision.trackMinimapSimilarity(trackingFixture.previous,trackingFixture.current,{searchRadius:6,stride:8,maxCandidates:180,minConfidence:.2});
assert.ok(trackedMotion,'textured background pan should be trackable');
assert.ok(Math.abs(trackedMotion.dx-3)<1&&Math.abs(trackedMotion.dy+2)<1,'tracker should recover the known background pan direction and distance');
const occludedFrame=new Uint8ClampedArray(trackingFixture.current.data);
for(let y=0;y<82;y++)for(let x=0;x<82;x++){const i=(y*160+x)*4;occludedFrame[i]=occludedFrame[i+1]=occludedFrame[i+2]=245;}
const occludedMotion=vision.trackMinimapSimilarity(trackingFixture.previous,{width:160,height:160,data:occludedFrame},{searchRadius:6,stride:8,maxCandidates:180,minConfidence:.2});
assert.ok(occludedMotion,'tracking should survive a large localized HUD/occlusion region when the remaining background has coverage');
assert.ok(Math.abs(occludedMotion.dx-3)<1&&Math.abs(occludedMotion.dy+2)<1,'localized occlusion must not pull the estimated motion away from the true pan');

const edgePanFrame=new Uint8ClampedArray(160*160*4);
for(let y=0;y<160;y++)for(let x=0;x<160;x++){const i=(y*160+x)*4,v=(x*97+y*53+x*y*11+(x^y)*29)%256;edgePanFrame[i]=v;edgePanFrame[i+1]=(v*3+41)%256;edgePanFrame[i+2]=(v*7+13)%256;edgePanFrame[i+3]=255;}
for(let y=0;y<160;y++)for(let x=0;x<160;x++){const nx=x+6,ny=y-4;if(nx>=0&&nx<160&&ny>=0&&ny<160){const s=(y*160+x)*4,d=(ny*160+nx)*4;edgePanFrame[d]=trackingFixture.previous.data[s];edgePanFrame[d+1]=trackingFixture.previous.data[s+1];edgePanFrame[d+2]=trackingFixture.previous.data[s+2];edgePanFrame[d+3]=255;}}
const edgePanMotion=vision.trackMinimapSimilarity(trackingFixture.previous,{width:160,height:160,data:edgePanFrame},{searchRadius:9,stride:8,maxCandidates:180,minConfidence:.2});
assert.ok(edgePanMotion,'tracking should continue when old scenery leaves one edge and unrelated new scenery enters the opposite edges');
assert.ok(Math.abs(edgePanMotion.dx-6)<1&&Math.abs(edgePanMotion.dy+4)<1,'new edge content must not pull the estimate away from the true background pan');

const sparseEdgeFrame=new Uint8ClampedArray(160*160*4);
for(let y=0;y<160;y++)for(let x=0;x<160;x++){const i=(y*160+x)*4,v=(x*31+y*67+x*y*23+(x^y)*11)%256;sparseEdgeFrame[i]=v;sparseEdgeFrame[i+1]=(v*5+19)%256;sparseEdgeFrame[i+2]=(v*9+7)%256;sparseEdgeFrame[i+3]=255;}
for(let y=0;y<160;y++)for(let x=28;x<52;x++){const nx=x+4,ny=y-3;if(ny>=0&&ny<160){const s=(y*160+x)*4,d=(ny*160+nx)*4;sparseEdgeFrame[d]=trackingFixture.previous.data[s];sparseEdgeFrame[d+1]=trackingFixture.previous.data[s+1];sparseEdgeFrame[d+2]=trackingFixture.previous.data[s+2];sparseEdgeFrame[d+3]=255;}}
assert.equal(vision.trackMinimapSimilarity(trackingFixture.previous,{width:160,height:160,data:sparseEdgeFrame},{searchRadius:6,stride:8,maxCandidates:180,minConfidence:.2}),null,'tracker must reject a plausible pan when surviving scenery is confined to a narrow strip without enough spatial coverage');

const flatFixture=(()=>{const width=160,height=160,data=new Uint8ClampedArray(width*height*4);for(let i=0;i<width*height;i++){data[i*4]=data[i*4+1]=data[i*4+2]=72;data[i*4+3]=255;}return {width,height,data};})();
assert.equal(vision.trackMinimapSimilarity(flatFixture,flatFixture),null,'flat minimap frames must not fabricate background motion');
const repeatedFixture=(()=>{const width=160,height=160,previous=new Uint8ClampedArray(width*height*4),current=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const value=((Math.floor(x/4)+Math.floor(y/4))%2)?235:20,i=(y*width+x)*4;previous[i]=previous[i+1]=previous[i+2]=value;previous[i+3]=255;const nx=x+2,ny=y+1;if(nx<width&&ny<height){const d=(ny*width+nx)*4;current[d]=current[d+1]=current[d+2]=value;current[d+3]=255;}}return {previous:{width,height,data:previous},current:{width,height,data:current}};})();
assert.equal(vision.trackMinimapSimilarity(repeatedFixture.previous,repeatedFixture.current,{searchRadius:6,stride:8,maxCandidates:180,minConfidence:.2}),null,'ambiguous repeated texture must not be accepted as a unique motion track');
const motionGuard = vision.createMotionContinuityGuard({ maxFailures: 2, maxFailureMs: 500 });
assert.equal(motionGuard.update({ dx: 1, dy: 1, confidence: 0.9 }, now).accepted, true, 'credible motion should be accepted');
assert.equal(motionGuard.update(null, now + 10).invalidate, false, 'one tracking miss should not invalidate calibration');
assert.equal(motionGuard.update(null, now + 20).invalidate, true, 'repeated tracking misses should invalidate calibration');
const recoveryGuard=vision.createMotionContinuityGuard({maxFailures:3,maxFailureMs:500});
assert.equal(recoveryGuard.update({dx:2,dy:-1,confidence:.92},3000).accepted,true,'first credible frame should establish tracking continuity');
const transientMiss=recoveryGuard.update(null,3010);
assert.equal(transientMiss.accepted,false,'a missing frame must never be reported as a fresh position');
assert.equal(transientMiss.invalidate,false,'a single missing frame should preserve calibration for short recovery');
const recoveredFrame=recoveryGuard.update({dx:2.2,dy:-1.1,confidence:.88},3020);
assert.equal(recoveredFrame.accepted,true,'a credible frame after one miss should recover tracking');
assert.equal(recoveredFrame.failures,0,'successful recovery must clear the transient failure count');
assert.equal(recoveryGuard.update({dx:2,dy:-1,confidence:.2},3030).accepted,false,'low-confidence motion must not refresh the last trusted position');
assert.equal(recoveryGuard.update(null,3040).invalidate,false,'a fresh failure window should begin after recovery');
assert.equal(recoveryGuard.update(null,3050).invalidate,true,'low-confidence frames count toward the configured consecutive failure threshold');
assert.equal(recoveryGuard.update(null,3060).invalidate,false,'an invalidated tracking window must not emit duplicate invalidation events');
const rollbackGuard=vision.createMotionContinuityGuard({maxFailures:10,maxFailureMs:500});
assert.equal(rollbackGuard.update(null,1000).invalidate,false,'first miss should start monotonic failure timer');
assert.equal(rollbackGuard.update(null,1200).invalidate,false,'elapsed timer should remain below threshold');
assert.equal(rollbackGuard.update(null,900).invalidate,false,'backward clock movement must not produce negative elapsed time');
assert.equal(rollbackGuard.update(null,1500).invalidate,true,'clock rollback must not postpone invalidation after 500ms elapsed');
const invalidClockGuard=vision.createMotionContinuityGuard({maxFailures:10,maxFailureMs:500});
assert.equal(invalidClockGuard.update(null,2000).invalidate,false,'valid timestamp should start timer');
assert.equal(invalidClockGuard.update(null,Number.NaN).invalidate,false,'non-finite timestamp must not poison elapsed-time tracking');
assert.equal(invalidClockGuard.update(null,2499).invalidate,false,'invalid timestamp should not trigger premature invalidation');
assert.equal(invalidClockGuard.update(null,2500).invalidate,true,'timer should still invalidate at its elapsed-time threshold');
const catalogSandbox = {};
vm.runInNewContext(await readFile(path.join(root, 'map-coordinate-guard.js'), 'utf8'), catalogSandbox);
vm.runInNewContext(await readFile(path.join(root, 'point-catalog.js'), 'utf8'), catalogSandbox);
const pointCatalog = catalogSandbox.NovaPointCatalog;
assert.ok(pointCatalog && typeof pointCatalog.mergeCatalog === 'function', 'point catalog module should expose mergeCatalog');
const catalogFixture = {
  schemaVersion: 1,
  records: [{
    id: 'community-damiris-safe-001', map: '零号大坝', type: 'loot',
    name: '社区资料示例保险柜', x: 0.25, y: 0.75, mode: 'confidential',
    floor: '1F', subtype: '保险柜', condition: '示例记录，不代表真实点位',
    source: 'https://example.invalid/community-reference', verification: 'community'
  }]
};
const mergedCatalog = pointCatalog.mergeCatalog({ map: '零号大坝', maps: {} }, catalogFixture);
assert.equal(mergedCatalog.added, 1, 'valid catalog record should import');
assert.equal(mergedCatalog.workspace.maps['零号大坝'].points[0].verification, 'community', 'catalog provenance should be preserved');
const knownLayers=[{id:'longbow-radar-1f',map:'长弓溪谷',image:'/maps/layers/longbow-radar-1f.webp',width:1536,height:1024,sha256:'a'.repeat(64)}];
const floorCatalog={schemaVersion:1,records:[{...catalogFixture.records[0],id:'floor-scoped-point-001',map:'长弓溪谷',floor:'1F',layerId:'longbow-radar-1f',coordinateImageKey:catalogSandbox.NovaMapCoordinateGuard.getLayerImageKey(knownLayers[0]),source:'https://example.invalid/floor-reference'}]};
const floorMerged=pointCatalog.mergeCatalog({map:'长弓溪谷',maps:{}},floorCatalog,knownLayers);
assert.equal(floorMerged.workspace.maps['长弓溪谷'].points[0].layerId,'longbow-radar-1f','floor-scoped catalog point must retain its manifest layer ID');
assert.equal(pointCatalog.exportCatalog(floorMerged.workspace).records[0].layerId,'longbow-radar-1f','catalog export must preserve floor layer identity');
assert.throws(()=>pointCatalog.validateCatalog({schemaVersion:1,records:[{...floorCatalog.records[0],layerId:'x'.repeat(129)}]}),/layerId 字段无效/,'oversized layer IDs must be rejected');
assert.throws(()=>pointCatalog.validateCatalog(floorCatalog,[{...knownLayers[0],map:'零号大坝'}]),/楼层 ID 不存在或不属于所选地图/,'catalog import must reject a layer ID belonging to a different map');
assert.equal(pointCatalog.validateCatalog(floorCatalog,knownLayers).records.length,1,'catalog import should accept a layer ID registered to its map');

const duplicateCatalog = pointCatalog.mergeCatalog(mergedCatalog.workspace, catalogFixture);
assert.equal(duplicateCatalog.added, 0, 'duplicate catalog record should not be imported twice');
assert.equal(duplicateCatalog.duplicates, 1, 'duplicate catalog record should be reported');
const exportedCatalog = pointCatalog.exportCatalog(mergedCatalog.workspace);
assert.equal(exportedCatalog.records[0].id, catalogFixture.records[0].id, 'catalog export should preserve point identity');
assert.throws(() => pointCatalog.validateCatalog({ schemaVersion: 1, records: [{ ...catalogFixture.records[0], source: '' }] }), /必须填写来源/, 'catalog record without provenance should be rejected');
assert.throws(() => pointCatalog.validateCatalog({ schemaVersion: 1, records: [{ ...catalogFixture.records[0], x: 1.5 }] }), /坐标必须/, 'catalog coordinate outside normalized map bounds should be rejected');
assert.throws(() => pointCatalog.validateCatalog({ schemaVersion: 1, records: [catalogFixture.records[0], catalogFixture.records[0]] }), /重复 ID/, 'duplicate IDs within a catalog should be rejected');
const radarHtml = await readFile(path.join(root, 'index.html'), 'utf8');
assert.ok(radarHtml.includes('/point-catalog.js'), 'radar page should load point catalog module');
 assert.ok(radarHtml.includes('function autoVisitCandidatePoints(){')&&radarHtml.includes('pointMatchesMode(point,activeMode,state.map)===true'), 'automatic visit candidates must be isolated to the active raid mode as well as the current image and floor');
 assert.ok(radarHtml.includes('autoVisitTracker?.observe(state.player,autoVisitCandidatePoints(),current().visitedPointIds,Date.now())'), 'fresh accepted PC telemetry must drive automatic visit confirmation against current-image, current-floor, current-mode candidates');
 assert.ok(radarHtml.includes("state.route=state.route.filter((id,index)=>{const point=state.points.find(item=>item.id===id);return point?.type==='extract'||!autoVisited.includes(id)})"), 'automatic visit confirmation must remove completed objectives while preserving the final extraction stop');
 assert.ok(radarHtml.includes("autoVisitTracker?.reset();state.player=null;current().player=null;state.routePath=[]"), 'tracking loss must discard partial dwell confirmations before positioning resumes');
 assert.ok(radarHtml.includes("current().visitedPointIds=[];autoVisitTracker?.reset()"), 'starting a new raid session must clear prior raid visit marks and partial dwell confirmations');
 assert.ok(radarHtml.includes("current().raidSessionUpdatedAt=Date.now();current().visitedPointIds=[];autoVisitTracker?.reset()"), 'explicitly clearing the raid context must also reset visit marks and partial dwell confirmations');
assert.ok(radarHtml.includes('/route-progress.js')&&radarHtml.includes('id="routeProgress"'), 'radar page should load and display explicit route execution progress');
assert.ok(radarHtml.includes('deriveRouteProgress({points:state.points,routeIds:state.route,visitedIds:current().visitedPointIds||[],trackingState,hasPosition:!!playerOnCurrentImage()})'), 'route progress display must derive from current route, visited targets and live position state');
assert.ok(radarHtml.includes('window.NovaVoiceUI?.say?.(announcement,\'navigation\')')&&radarHtml.includes('lastRouteVoiceAnnouncementKey'), 'route execution state changes should announce next stops and extraction once, without speaking on every redraw');
assert.ok(radarHtml.includes('/workspace-merge.js'), 'radar page should load the local/remote workspace merge module');
assert.ok(radarHtml.includes('applyRemotePreservingLocalEdits(v.state,v.revision)'), 'remote snapshots during local edits must be merged rather than dropped');
assert.ok(radarHtml.includes('lastLiveReroutePosition=null;rerouteFromLivePlayer();'), 'marking a loot point visited should immediately request a fresh road-aware route from the live player position');
assert.ok(radarHtml.includes('wasVisited=visited.has(p.id)')&&radarHtml.includes('if(endpointIndex>=0)state.route.splice(endpointIndex,0,p.id)'), 'unmarking a visited loot point must restore it before the fixed extraction endpoint in the active route');
assert.ok(radarHtml.includes("if(!state.route.length){if($('routeText').textContent.startsWith('PC定位信号已丢失')||$('routeText').textContent.startsWith('PC定位已丢失'))$('routeText').textContent='PC定位已恢复；当前没有待执行路线。';return false;}"), 'fresh telemetry should clear the paused message when tracking recovers but no route is active');
assert.ok(radarHtml.includes("state.routePath=[];liveRoutePathSuppressed=true;current().routePathSuppressed=true;lastLiveReroutePosition=null;saveCurrent();scheduleSync();$('routeText').textContent='PC定位信号已丢失或过期"), 'telemetry expiry must persist suppression of stale route geometry and reset the reroute threshold');
assert.ok(radarHtml.includes("state.routePath=[];liveRoutePathSuppressed=true;current().routePathSuppressed=true;lastLiveReroutePosition=null;saveCurrent();scheduleSync();$('routeText').textContent='PC定位已丢失"), 'explicit telemetry loss must persist suppression of stale route geometry and reset the reroute threshold');
assert.ok(radarHtml.includes("function invalidateRouteForGraphIdentityChange(label){\n state.routePath=[];\n liveRoutePathSuppressed=true;current().routePathSuppressed=true;"), 'changing route graph identity must suppress stale A-star geometry before another live reroute');
assert.ok(radarHtml.includes("$('routeText').textContent='路网模式或赛季已切换；旧 A* 路径已清除，请加载对应路网并重新规划。'"), 'route instructions must not keep describing a cleared A-star path after graph context changes');
assert.ok(radarHtml.includes('previous=routeIds.map(id=>layerPoints.find(point=>point.id===id)||null)')&&radarHtml.includes("new Set(routeIds).size!==routeIds.length||previous.some(point=>!point)||previous.slice(0,-1).some(point=>point.type==='extract')"), 'live rerouting must stop instead of silently dropping duplicate or stale route objectives');
assert.ok(radarHtml.includes("availableExits(layerPoints,current().raidContext,identity)" )&&radarHtml.includes("isAllowedExit(raidResult,endpoint.id)"), 'live rerouting must revalidate the current raid extraction list before navigating');
assert.ok(radarHtml.includes('const clearLivePath=()=>{const wasSuppressed=current().routePathSuppressed===true;liveRoutePathSuppressed=true;current().routePathSuppressed=true;'), 'live reroute must persist suppression of stale A-star geometry when verification fails');
assert.ok(radarHtml.includes("clearLivePath();$('routeText').textContent=(wasPositionLost?'PC定位已恢复；':'实时位置已更新；')+'当前模式 / 赛季尚无可用路网，已隐藏旧导航线"), 'missing route graph must hide stale A-star geometry and accurately report position recovery');
assert.ok(radarHtml.includes("clearLivePath();$('routeText').textContent=(wasPositionLost?'PC定位已恢复；':'实时位置已更新；')+'附近 0.025 地图单位内没有同楼层"), 'missing nearby verified graph node must hide stale A-star geometry and accurately report position recovery');
assert.ok(radarHtml.includes("本局撤离清单已失效或路线终点不再属于本局确认撤离点；实时导航已暂停"), 'invalid raid extraction context must clear live route geometry and stop rerouting');

assert.ok(radarHtml.includes("state.route=[];state.routePath=[];lastLiveReroutePosition=null;saveCurrent();draw();list();"), 'confirming a new raid extraction list must clear the previous raid route and navigation geometry');
assert.ok(radarHtml.includes("本局撤离记录已清除，旧路线和导航线也已清除"), 'clearing raid extraction context must immediately clear stale route objectives and A-star geometry');
assert.ok(radarHtml.includes('const telemetryLosses=new Map()'), 'browser must remember source loss fences for delayed telemetry');
assert.ok(radarHtml.includes('isTelemetryAfterSourceLoss(v,telemetryLosses.get(v.sourceId))'), 'browser must reject delayed samples from a source already marked lost');
assert.ok(radarHtml.includes('telemetryLosses.set(v.sourceId,{sourceId:v.sourceId,capturedAt:v.capturedAt})'), 'browser must record each source loss timestamp before accepting later samples');
assert.ok(radarHtml.includes('const lossAt=Date.now();if(captureSourceId){telemetryLosses.set(captureSourceId,{sourceId:captureSourceId,capturedAt:lossAt'), 'local tracking resets must immediately fence delayed frames from the retired capture source');
assert.ok(radarHtml.includes('let captureSourceId=sourceId'), 'PC capture must track a session-specific telemetry source identity');
assert.ok(radarHtml.includes("track.addEventListener('ended',()=>{if(generation===captureGeneration&&captureStream===selectedStream)stopCapture()},{once:true})"), 'a delayed ended event from an old capture must not stop a newer capture session');
assert.ok(radarHtml.includes("resetTrackingState();captureSourceId=crypto.randomUUID?.()||String(Math.random())"), 'starting a new PC capture must retire the previous source before creating a fresh identity');
assert.ok(radarHtml.includes('sourceId:sentView.sourceId,capturedAt:filtered.timestamp')&&radarHtml.includes('const sentView={generation:trackingGeneration,map:state.map,layerId:current().layerId||\'\',coordinateImageKey:currentCoordinateImageKey(),sourceId:captureSourceId}'), 'position samples must use one immutable active capture-session and map-view identity snapshot');
assert.match(radarHtml,/function stopCapture\(\)\{[\s\S]*?resetTrackingState\(\);captureSourceId=null;[\s\S]*?state\.routePath=\[\];liveRoutePathSuppressed=true;current\(\)\.routePathSuppressed=true;[\s\S]*?saveCurrent\(\);[\s\S]*?scheduleSync\(\);/, 'stopping or ending PC capture must retire its source, clear the old route, and persist stale-navigation suppression before relying on network telemetry');
assert.ok(radarHtml.includes('dirtyMapNames.clear()'), 'successful synchronization should clear the dirty-map set only when no newer edits exist');
assert.ok(radarHtml.includes('/calibration-store.js'), 'radar page should load map/floor calibration store');
assert.ok(radarHtml.includes('/layer-image-validation.js'), 'radar page should load floor image dimension validator');
assert.match(radarHtml,/NovaLayerImageValidation\.matches\((?:layer|validationLayer),im\.naturalWidth,im\.naturalHeight\)/, 'floor images must pass exact declared-dimension validation before use');
assert.ok(radarHtml.includes("layerImageLoadState!=='ready'"), 'floor calibration status must remain unavailable until the image passes validation');
assert.ok(radarHtml.includes('floorImageReady&&motionAccepted'), 'floor telemetry must be blocked until its image passes validation');
assert.ok(radarHtml.includes('NovaCalibrationStore.getCalibrationSlot(m,m.layerId||\'\',signature)'), 'calibration should be scoped to current floor');
assert.ok(radarHtml.includes("$('mapSelect').onchange="), 'map switch should refresh the visible calibration status through the active map-change handler');
const mapSwitchStart=radarHtml.indexOf("$('mapSelect').onchange=");
const layerSwitchStart=radarHtml.indexOf("$('layerSelect').onchange=",mapSwitchStart);
assert.ok(mapSwitchStart>=0&&layerSwitchStart>mapSwitchStart,'map and layer switch handlers should exist in a stable order');
const mapSwitchHandler=radarHtml.slice(mapSwitchStart,layerSwitchStart);
assert.ok(mapSwitchHandler.includes("saveCurrent();state.map=$('mapSelect').value;syncCurrent()"),'map switch must save the outgoing map before restoring the incoming map state');
assert.ok(mapSwitchHandler.includes('refreshLayerOptions()')&&!mapSwitchHandler.includes('routeForLayer(state.route'),'map switch must restore the destination map without truncating cross-floor route targets');
assert.ok(mapSwitchHandler.includes('clearLivePlayerOnViewChange(state.player)'),'map switch must clear stale live PC telemetry without deleting manual markers');
 assert.ok(mapSwitchHandler.includes('autoVisitTracker?.reset()'),'map switch must reset pending automatic visit confirmations');
assert.ok(mapSwitchHandler.includes('state.routePath=[];liveRoutePathSuppressed=true;current().routePathSuppressed=true;autoVisitTracker?.reset();lastLiveReroutePosition=null;'), 'map switch must persist suppression of stale navigation geometry and reset visit confirmations and the live reroute movement threshold');
assert.ok(mapSwitchHandler.includes('saveCurrent();')&&mapSwitchHandler.includes('scheduleSync()'),'map switch must persist the destination map state');
const layerSwitchEnd=radarHtml.indexOf("$('mapFile').onchange=",layerSwitchStart);
const layerSwitchHandler=radarHtml.slice(layerSwitchStart,layerSwitchEnd);
assert.ok(layerSwitchHandler.includes("current().layerId=$('layerSelect').value||''"),'layer switch must persist the selected layer in the current map');
assert.ok(layerSwitchHandler.includes('state.routePath=[]'), 'switching floors must clear the previous floor A-star path before saving the new floor state');
assert.ok(layerSwitchHandler.includes("if(!keepCrossFloorPath){state.routePath=[];liveRoutePathSuppressed=true;current().routePathSuppressed=true;}")&&layerSwitchHandler.includes('autoVisitTracker?.reset();lastLiveReroutePosition=null;'),'floor switch must preserve a valid cross-floor path, persist suppression when its graph is invalid, and reset live position tracking');
assert.ok(layerSwitchHandler.includes('keepCrossFloorPath=!!selectedGraph&&routeGraphMatchesCurrentImages(selectedGraph)')&&!layerSwitchHandler.includes('routeForLayer(state.route'),'layer switch must retain route targets across verified floor layers');
assert.ok(layerSwitchHandler.includes('clearLivePlayerOnViewChange(state.player)')&&layerSwitchHandler.includes('refreshCalibrationStatus()')&&!layerSwitchHandler.includes('invalidateCalibration('),'layer switch must clear live telemetry while preserving the selected floor calibration');
 assert.ok(layerSwitchHandler.includes('autoVisitTracker?.reset()'),'layer switch must reset pending automatic visit confirmations');
const mapImageImportStart=radarHtml.indexOf("$('mapFile').onchange=");
const mapImageImportEnd=radarHtml.indexOf('async function refreshMapAssetStatus',mapImageImportStart);
const mapImageImportHandler=radarHtml.slice(mapImageImportStart,mapImageImportEnd);
assert.ok(mapImageImportHandler.includes('pointHistory.reset(pointHistorySnapshot())'),'replacing a base map image must reset undo history so old-image coordinates cannot be restored');
assert.ok(radarHtml.includes('remoteApplying=true;try{state=v;')&&radarHtml.includes('refreshCalibrationStatus();loadImage();list();mergeBundledCatalog()}catch(error){state=previousState;')&&radarHtml.includes('finally{remoteApplying=false}'), 'remote workspace load should refresh calibration, roll back failed application and always release the remote-apply guard');
assert.ok(radarHtml.includes('resetRemoteTracking=resetTrackingState;'), 'remote map/floor changes must reset the PC capture tracking baseline');
assert.ok(radarHtml.includes('previewLoopGeneration'), 'capture preview loop should have a per-session generation guard');
assert.ok(radarHtml.includes('loopGeneration!==previewLoopGeneration'), 'stale capture preview callbacks must stop after a new capture session starts');
assert.ok(radarHtml.includes('previewLoopGeneration++;previewFramePending=false'), 'stopping capture must invalidate queued preview callbacks');
assert.ok(radarHtml.includes('assertCaptureSession(generation,track)'), 'capture startup must revalidate its session after asynchronous media operations');
assert.ok(radarHtml.includes("generation!==captureGeneration||!captureStream||captureStream.getVideoTracks()[0]!==track||track.readyState!=='live'"), 'stale or ended capture sessions must not continue startup');
assert.ok(radarHtml.includes('if(generation!==captureGeneration)return;previewLoopGeneration++'), 'cancelled startup errors must not overwrite the stopped capture state');
assert.ok(radarHtml.includes('localEditVersion=0,lastDraftSnapshot=null,syncInFlight=false'), 'workspace sync should track pending local edits, the exact saved draft snapshot and in-flight saves');
assert.ok(radarHtml.includes('if(saveTimer||syncInFlight||dirtyMapNames.size)'), 'remote workspace snapshots must not overwrite unsaved local edits, including edits awaiting retry after a failed save');
assert.ok(radarHtml.includes('if(localEditVersion!==version)'), 'edits made during an in-flight save must trigger a follow-up save');
assert.ok(radarHtml.includes('id="roundReset"'), 'same-map new rounds should have an explicit tracking reset control');
assert.ok(radarHtml.includes("['stairs','elevator','ladder','passage','other'].includes(t.kind)"), 'workspace import must reject unsupported transition kinds');
assert.ok(radarHtml.includes('跨楼层路线必须附带已核实路网路径'), 'workspace import must require a verified graph path for saved cross-floor routes');
assert.ok(radarHtml.includes('跨楼层连接的两端必须是当前地图中不同的全图 / 实体楼层点位'), 'workspace import must validate base-map and physical-floor transition endpoints');
assert.ok(radarHtml.includes('新对局追踪状态已重置'), 'round reset should preserve calibration and report its new tracking state');
assert.ok(radarHtml.includes('resetTrackingState();state.player=null;current().player=null;current().raidContext=null;current().raidSessionId=null;current().raidSessionKey=null;current().raidSessionUpdatedAt=Date.now();current().visitedPointIds=[];state.route=[];state.routePath=[];'), 'round reset must clear stale player coordinates as well as the previous raid context, visited objectives and route');
const mapAssets = {
  '零号大坝': '/maps/zero-dam.jpg',
  '长弓溪谷': '/maps/longbow-valley.jpg',
  '巴克什': '/maps/bakhsh.jpg',
  '航天基地': '/maps/space-city.jpg',
  '潮汐监狱': '/maps/tide-prison.jpg',
  'AZ3核电站': '/maps/az3-nuclear-plant.jpg'
};
const mapAssetRegistry = radarHtml.match(/const MAP_ASSETS=(\{[^;]+\});/);
assert.ok(mapAssetRegistry, 'radar should define a bundled basemap registry');
const registeredAssets = vm.runInNewContext('(' + mapAssetRegistry[1] + ')');
const mapManifest = JSON.parse(await readFile(path.join(root, 'maps/manifest.json'), 'utf8'));
assert.deepEqual(Object.keys(registeredAssets).sort(), Object.keys(mapAssets).sort(), 'all six supported maps should have a bundled basemap entry');
assert.deepEqual(Object.keys(mapManifest.maps).sort(), Object.keys(mapAssets).sort(), 'basemap manifest should describe all six supported maps');
for (const [mapName, assetPath] of Object.entries(mapAssets)) {
  assert.equal(registeredAssets[mapName], assetPath, mapName + ' should resolve to its canonical basemap asset');
  assert.equal(mapManifest.maps[mapName].image, assetPath, mapName + ' UI path should match the basemap manifest');
  assert.ok(Number.isSafeInteger(mapManifest.maps[mapName].width) && mapManifest.maps[mapName].width > 0, mapName + ' should declare a valid image width');
  assert.ok(Number.isSafeInteger(mapManifest.maps[mapName].height) && mapManifest.maps[mapName].height > 0, mapName + ' should declare a valid image height');
}

const layerManifest = JSON.parse(await readFile(path.join(root, 'maps/layers.manifest.json'), 'utf8'));
const supportedMaps = new Set(Object.keys(mapManifest.maps));
assert.equal(validateLayerManifest(layerManifest, supportedMaps), layerManifest, 'valid floor manifest should pass server validation');
for (const [label, mutate] of [
  ['duplicate layer ID', value => { value.layers[1].id = value.layers[0].id; }],
  ['unsafe image path', value => { value.layers[0].image = '/maps/layers/../secret.webp'; }],
  ['duplicate image path', value => { value.layers[1].image = value.layers[0].image; }],
  ['zero image width', value => { value.layers[0].width = 0; }],
  ['fractional image height', value => { value.layers[0].height = 12.5; }],
  ['malformed SHA-256', value => { value.layers[0].sha256 = 'abc'; }],
  ['unsupported map', value => { value.layers[0].map = 'unknown'; }],
  ['missing floor label', value => { value.layers[0].floor = ''; }],
  ['unscoped point policy', value => { value.policy.pointCoordinatesMustBeLayerScoped = false; }],
  ['unverified transition policy', value => { value.policy.neverConnectPointsAcrossLayersWithoutVerifiedVerticalTransition = false; }],
  ['non-pending global calibration policy', value => { value.policy.calibration = 'VERIFIED'; }],
  ['empty layer registry', value => { value.layers = []; }]
]) {
  const invalid = structuredClone(layerManifest);
  mutate(invalid);
  assert.throws(() => validateLayerManifest(invalid, supportedMaps), /Invalid floor layer manifest/, label + ' must fail server manifest validation');
}
const workspaceValidatorMatch=radarHtml.match(/function validateWorkspace\(v\)\{[\s\S]*?return v\}/);
assert.ok(workspaceValidatorMatch,'browser should expose a workspace import validator');
const validateWorkspace=vm.runInNewContext('('+workspaceValidatorMatch[0]+')',{layerManifest:layerManifest.layers,window:{NovaRouteProgress:{pruneCompletedRouteIds:(points,route)=>route},NovaRaidExitHistory:{validateHistory:()=>true},NovaRouteGraphStore:null,NovaMapCoordinateGuard:null}});
const importFixture={map:'长弓溪谷',maps:{'长弓溪谷':{points:[
  {id:'import-floor-a',name:'1F楼梯口',type:'landmark',x:.2,y:.2,layerId:'longbow-radar-1f'},
  {id:'import-floor-b',name:'2F楼梯口',type:'landmark',x:.8,y:.8,layerId:'longbow-radar-2f'}
],route:[],transitions:[{id:'import-stairs',from:'import-floor-a',to:'import-floor-b',kind:'stairs',cost:5,verified:true}]}}};
assert.equal(validateWorkspace(importFixture),importFixture,'browser workspace import should accept a valid verified floor transition');
const baseFloorImport=structuredClone(importFixture);baseFloorImport.maps['长弓溪谷'].points[0].layerId=null;
assert.equal(validateWorkspace(baseFloorImport),baseFloorImport,'browser workspace import should accept a verified transition from the base map into a physical floor');
const wrongMapPointImport=JSON.parse(JSON.stringify(importFixture));wrongMapPointImport.maps['长弓溪谷'].points[0].layerId='dam-admin-1f';
assert.throws(()=>validateWorkspace(wrongMapPointImport),/点位数据无效/,'browser import must reject a point whose floor belongs to another map');
const wrongMapSelectionImport=JSON.parse(JSON.stringify(importFixture));wrongMapSelectionImport.maps['长弓溪谷'].layerId='dam-admin-1f';
assert.throws(()=>validateWorkspace(wrongMapSelectionImport),/当前楼层 ID 不存在/,'browser import must reject a selected floor belonging to another map');
const wrongMapPlayerImport=JSON.parse(JSON.stringify(importFixture));wrongMapPlayerImport.maps['长弓溪谷'].player={x:.4,y:.5,layerId:'dam-admin-1f'};
assert.throws(()=>validateWorkspace(wrongMapPlayerImport),/当前位置坐标或所属楼层无效/,'browser import must reject a player marker whose floor belongs to another map');
const validPlayerImport=JSON.parse(JSON.stringify(importFixture));validPlayerImport.maps['长弓溪谷'].layerId='longbow-radar-1f';validPlayerImport.maps['长弓溪谷'].player={x:.4,y:.5,layerId:'longbow-radar-1f'};
assert.equal(validateWorkspace(validPlayerImport),validPlayerImport,'browser import should accept a player marker on the selected map floor');

const duplicatePointImport=JSON.parse(JSON.stringify(importFixture));duplicatePointImport.maps['长弓溪谷'].points[1].id='import-floor-a';
assert.throws(()=>validateWorkspace(duplicatePointImport),/点位数据无效/,'browser import must reject duplicate point IDs');
const danglingRouteImport=JSON.parse(JSON.stringify(importFixture));danglingRouteImport.maps['长弓溪谷'].route=['missing-point'];
assert.throws(()=>validateWorkspace(danglingRouteImport),/路线包含不存在的点位 ID/,'browser import must reject routes referencing missing points');
const badImportKind=JSON.parse(JSON.stringify(importFixture));badImportKind.maps['长弓溪谷'].transitions[0].kind='teleporter';
assert.throws(()=>validateWorkspace(badImportKind),/跨楼层连接字段无效/,'browser import must reject unsupported transition kinds');
const badImportEndpoint=JSON.parse(JSON.stringify(importFixture));badImportEndpoint.maps['长弓溪谷'].transitions[0].to='missing-point';
assert.throws(()=>validateWorkspace(badImportEndpoint),/跨楼层连接的两端/,'browser import must reject missing transition endpoints');
const badImportFloor=JSON.parse(JSON.stringify(importFixture));badImportFloor.maps['长弓溪谷'].points[1].layerId='longbow-radar-1f';
assert.throws(()=>validateWorkspace(badImportFloor),/跨楼层连接的两端/,'browser import must reject same-floor transitions');
const duplicateImportTransition=JSON.parse(JSON.stringify(importFixture));duplicateImportTransition.maps['长弓溪谷'].transitions.push({...duplicateImportTransition.maps['长弓溪谷'].transitions[0],from:'import-floor-b',to:'import-floor-a'});
assert.throws(()=>validateWorkspace(duplicateImportTransition),/ID 重复/,'browser import must reject duplicate transition IDs');

assert.equal(layerManifest.schemaVersion, 1, 'floor manifest should use schema version 1');
assert.equal(layerManifest.coordinateSystem, 'normalized-image-uv', 'floor manifest should declare its coordinate system');
assert.ok(Array.isArray(layerManifest.layers) && layerManifest.layers.length > 0, 'floor manifest should contain registered layers');
const layerIds = new Set();
const layerImages = new Set();
for (const layer of layerManifest.layers) {
  assert.ok(layer && typeof layer.id === 'string' && layer.id.trim(), 'every floor layer needs an ID');
  assert.ok(!layerIds.has(layer.id), 'floor layer IDs must be unique: ' + layer.id);
  layerIds.add(layer.id);
  assert.ok(Object.hasOwn(mapManifest.maps, layer.map), 'floor layer must reference one of the six supported maps: ' + layer.id);
  assert.ok(typeof layer.building === 'string' && layer.building && typeof layer.floor === 'string' && layer.floor, 'floor layer needs building and floor labels: ' + layer.id);
  assert.ok(Number.isSafeInteger(layer.width) && layer.width > 0 && Number.isSafeInteger(layer.height) && layer.height > 0, 'floor image dimensions must be positive integers: ' + layer.id);
  assert.ok(typeof layer.image === 'string' && layer.image.startsWith('/maps/layers/') && /\.(?:png|webp)$/.test(layer.image), 'floor image must use a safe local PNG or WebP path: ' + layer.id);
  assert.ok(!layerImages.has(layer.image), 'floor image paths must be unique: ' + layer.image);
  layerImages.add(layer.image);
  const diskPath = path.join(root, layer.image.substring(1));
  let exists = true;
  try { await stat(diskPath); } catch (error) { if (error.code === 'ENOENT') exists = false; else throw error; }
  assert.equal(['bundled','bundled-in-package'].includes(layer.assetStatus), exists, 'floor asset status must match actual file presence: ' + layer.id);
  assert.ok(['PENDING', 'CALIBRATED'].includes(layer.calibration), 'floor calibration status must be explicit: ' + layer.id);
}
assert.equal(layerManifest.layers.length, 24, 'all 24 supplied floor layers should be registered');
assert.equal(layerManifest.layers.filter(layer => layer.map === 'AZ3核电站').length, 7, 'AZ3 should register seven supplied floor layers');
assert.equal(layerManifest.layers.filter(layer => layer.map === '巴克什').length, 3, 'Baksh should register three supplied floor layers');
assert.equal(layerManifest.layers.filter(layer => layer.map === '潮汐监狱').length, 4, 'Tide Prison should register four supplied floor layers');
assert.equal(layerManifest.layers.filter(layer => layer.map === '零号大坝').length, 3, 'Zero Dam should register three supplied floor layers');
assert.equal(layerManifest.layers.filter(layer => layer.map === '长弓溪谷').length, 7, 'Longbow currently registers seven supplied floor layers');
assert.equal(layerManifest.layers.filter(layer => layer.map === '航天基地').length, 0, 'Space City currently has no supplied floor-layer images; do not invent floor variants');
assert.equal(new Set(layerManifest.layers.map(layer => layer.sha256)).size, 24, 'all packaged floor layers should have independently recorded source hashes');
assert.ok(layerManifest.layers.every(layer => layer.assetStatus === 'available-in-integration-package-not-committed'), 'registry must distinguish package availability from repository deployment');
assert.equal(layerManifest.policy.pointCoordinatesMustBeLayerScoped, true, 'floor points must remain layer scoped');
assert.equal(layerManifest.policy.neverConnectPointsAcrossLayersWithoutVerifiedVerticalTransition, true, 'cross-floor paths must require verified transitions');
const bundledCatalog = pointCatalog.validateCatalog(JSON.parse(await readFile(path.join(root, 'data/point-catalog.json'), 'utf8')));
assert.equal(bundledCatalog.records.length, 18, 'bundled Zero Dam community catalog should contain 18 sourced points');
assert.equal(bundledCatalog.records.filter(point => point.type === 'spawn').length, 14, 'bundled Zero Dam catalog should contain 14 spawn points');
assert.equal(bundledCatalog.records.filter(point => point.type === 'extract').length, 4, 'bundled Zero Dam catalog should contain 4 extraction points');
const bundledWorkspace = pointCatalog.mergeCatalog({ map: '零号大坝', maps: {} }, bundledCatalog);
assert.equal(bundledWorkspace.added, 18, 'all bundled community points should merge into a fresh workspace');
assert.equal(bundledWorkspace.workspace.maps['零号大坝'].points[0].verification, 'community', 'bundled coordinates must remain labeled as community data');
assert.equal(pointCatalog.mergeCatalog(bundledWorkspace.workspace, bundledCatalog).added, 0, 'bundled points should be idempotent when loaded again');
const calibrationSandbox = {};
vm.runInNewContext(await readFile(path.join(root, 'calibration-store.js'), 'utf8'), calibrationSandbox);
const calibrationStore = calibrationSandbox.NovaCalibrationStore;
assert.ok(calibrationStore && typeof calibrationStore.getCalibrationSlot === 'function', 'calibration store should expose layer-scoped slots');
const calibrationState = { calibrationPairs: [{ sx: 1, sy: 2, tx: .1, ty: .2 }], calibration: { rms: .01 } };
const baseCalibration = calibrationStore.getCalibrationSlot(calibrationState, '', 'sha:base-map');
assert.equal(baseCalibration.pairs.length, 0, 'legacy calibration without image identity must not migrate');
const floorOneCalibration = calibrationStore.getCalibrationSlot(calibrationState, 'building-1f', 'sha:floor-1');
floorOneCalibration.pairs.push({ sx: .3, sy: .4, tx: .3, ty: .4 }, { sx: .8, sy: .2, tx: .8, ty: .2 }, { sx: .2, sy: .8, tx: .2, ty: .8 }, { sx: .7, sy: .7, tx: .7, ty: .7 });
floorOneCalibration.transform = { a: 1, b: 0, c: 0, d: 0, e: 1, f: 0, rms: .02, pairs: 4 };
const floorTwoCalibration = calibrationStore.getCalibrationSlot(calibrationState, 'building-2f', 'sha:floor-2');
assert.equal(floorTwoCalibration.pairs.length, 0, 'a new floor must start with its own empty calibration');
assert.equal(calibrationStore.getCalibrationSlot(calibrationState, 'building-1f', 'sha:floor-1').transform.rms, .02, 'switching back should restore that floor calibration');
assert.equal(calibrationStore.getCalibrationSlot(calibrationState, '', 'sha:base-map').transform, null, 'base-map calibration must not inherit legacy transform');
const signatureA = JSON.stringify({ image: 'layers/floor-a.webp', width: 1200, height: 800, sha256: 'a'.repeat(64) });
const signatureB = JSON.stringify({ image: 'layers/floor-a.webp', width: 1200, height: 800, sha256: 'b'.repeat(64) });
const signedSlot = calibrationStore.getCalibrationSlot(calibrationState, 'signed-floor', signatureA);
signedSlot.pairs.push({ sx: .4, sy: .5, tx: .4, ty: .5 }, { sx: .8, sy: .2, tx: .8, ty: .2 }, { sx: .2, sy: .8, tx: .2, ty: .8 }, { sx: .7, sy: .7, tx: .7, ty: .7 });
signedSlot.transform = { a: 1, b: 0, c: 0, d: 0, e: 1, f: 0, rms: .005, pairs: 4 };
assert.equal(calibrationStore.getCalibrationSlot(calibrationState, 'signed-floor', signatureA).transform.rms, .005, 'same floor image signature should restore its calibration');
const changedImageSlot = calibrationStore.getCalibrationSlot(calibrationState, 'signed-floor', signatureB);
assert.equal(changedImageSlot.transform, null, 'changed floor image checksum must invalidate the old transform');
assert.equal(changedImageSlot.pairs.length, 0, 'changed floor image checksum must invalidate old anchor pairs');
const mapTwoState = { calibrationSets: Object.create(null) };
const otherMapSlot = calibrationStore.getCalibrationSlot(mapTwoState, 'building-1f', signatureA);
assert.equal(otherMapSlot.transform, null, 'the same floor ID in another map must not inherit calibration');
const hostileCalibrationState = { calibrationSets: JSON.parse('{"__proto__":{"pairs":[{"sx":1}]}}') };
const hostileSlot = calibrationStore.getCalibrationSlot(hostileCalibrationState, '__proto__', 'sha:hostile-floor');
assert.equal(hostileSlot.pairs.length, 0, 'prototype-like floor IDs without a valid image identity must start uncalibrated');
assert.equal(Object.getPrototypeOf(hostileCalibrationState.calibrationSets), null, 'calibration slot dictionaries must have a null prototype to prevent prototype pollution');
const plannerSandbox = {};
vm.runInNewContext(await readFile(path.join(root, 'route-planner.js'), 'utf8'), plannerSandbox);
const planner = plannerSandbox.NovaRoutePlanner;
assert.ok(planner && typeof planner.buildRoute === 'function', 'route planner module should expose buildRoute');
const routeOrigin = { id: 'origin', x: 0, y: 0 };
const routePoints = [
  { id: 'a', x: 0.1, y: 0.8 },
  { id: 'b', x: 0.8, y: 0.9 },
  { id: 'c', x: 0.9, y: 0.1 },
  { id: 'd', x: 0.2, y: 0.1 }
];
const planned = Array.from(planner.buildRoute(routePoints, routeOrigin));
assert.equal(planned.length, routePoints.length, 'route should include every target exactly once');
assert.equal(new Set(planned.map(point => point.id)).size, routePoints.length, 'route should not duplicate targets');
const routeDistance = planner.routeLength(routeOrigin, planned);
assert.ok(Number.isFinite(routeDistance) && routeDistance > 0, 'route distance should be finite and positive');

assert.equal(planner.buildRoute([], routeOrigin).length, 0, 'empty target list should produce an empty route');
const routeFloorPoints = [{id:'floor-a',layerId:'building-1f'},{id:'floor-b',layerId:'building-1f'},{id:'floor-c',layerId:'building-2f'}];
assert.deepEqual(Array.from(planner.routeForLayer(['floor-a','floor-b'],routeFloorPoints,'building-1f')),['floor-a','floor-b'],'route should remain visible when every target belongs to the active floor');
assert.deepEqual(Array.from(planner.routeForLayer(['floor-a','floor-c'],routeFloorPoints,'building-1f')),[],'route spanning multiple floors must be cleared rather than drawn as a straight line');
assert.deepEqual(Array.from(planner.routeForLayer(['missing'],routeFloorPoints,'building-1f')),[],'route with missing point IDs must be cleared');

const layerNodes = [
  { id: 'dam-ground', layerId: 'zero-dam-ground', x: .2, y: .3 },
  { id: 'dam-ground-nearby', layerId: 'zero-dam-ground', x: .25, y: .35 },
  { id: 'building-1f', layerId: 'building-1f', x: .5, y: .5 },
  { id: 'building-2f', layerId: 'building-2f', x: .5, y: .5 },
  { id: 'roof', layerId: 'building-roof', x: .8, y: .2 }
];
const layerTransitions = [
  { id: 'door-a', from: 'dam-ground', to: 'building-1f', cost: 12, verified: true },
  { id: 'stairs-a', from: 'building-1f', to: 'building-2f', cost: 8, verified: true },
  { id: 'stairs-b', from: 'building-2f', to: 'roof', cost: 9, verified: true },
  { id: 'unverified-shortcut', from: 'dam-ground', to: 'roof', cost: 1, verified: false }
];
const layerPath = planner.buildLayerPath(layerNodes, layerTransitions, 'dam-ground', 'roof');
assert.ok(layerPath, 'verified cross-floor transitions should produce a path');
assert.deepEqual(Array.from(layerPath.nodes, node => node.id), ['dam-ground', 'building-1f', 'building-2f', 'roof'], 'cross-floor path should follow explicit verified transitions');
assert.equal(layerPath.totalCost, 29, 'cross-floor path should sum transition costs');
assert.equal(planner.buildLayerPath(layerNodes, [], 'dam-ground', 'roof'), null, 'planner must not invent a connection between floors');
assert.equal(planner.buildLayerPath(layerNodes,[{from:'dam-ground',to:'dam-ground-nearby',cost:2,verified:true}],'dam-ground','dam-ground-nearby'),null,'planner must reject a same-layer transition');
assert.equal(planner.buildLayerPath(layerNodes,[{from:'dam-ground',to:'building-1f',cost:'2',verified:true}],'dam-ground','building-1f'),null,'planner must reject string costs rather than coerce them');

assert.equal(planner.buildLayerPath(layerNodes, [{ from: 'dam-ground', to: 'missing-floor', cost: 1, verified: true }], 'dam-ground', 'missing-floor'), null, 'unknown nodes must not fabricate a path');
assert.equal(planner.buildLayerPath(layerNodes,[{id:'over-limit',from:'dam-ground',to:'building-1f',cost:100001,verified:true}],'dam-ground','building-1f'),null,'planner must reject transition costs above the server limit');
assert.equal(planner.buildLayerPath(layerNodes,[{id:'negative',from:'dam-ground',to:'building-1f',cost:-1,verified:true}],'dam-ground','building-1f'),null,'planner must reject negative transition costs');
assert.equal(planner.buildLayerPath(layerNodes,[{id:'infinite',from:'dam-ground',to:'building-1f',cost:Infinity,verified:true}],'dam-ground','building-1f'),null,'planner must reject non-finite transition costs');
assert.equal(planner.buildLayerPath(layerNodes,[{id:'maximum',from:'dam-ground',to:'building-1f',cost:100000,verified:true}],'dam-ground','building-1f').totalCost,100000,'planner should accept the server maximum transition cost');


const noOriginRoute = Array.from(planner.buildRoute(routePoints, null));
assert.equal(noOriginRoute.length, routePoints.length, 'route without an origin should still include every target');
async function start() {
  child = spawn(process.execPath, [serverFile], {
    cwd: root,
    env: { ...process.env, PORT: String(port), NOVA_RADAR_PIN: pin, NOVA_RADAR_DATA_DIR: dataDir },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => { stderr += chunk; });
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error(`Radar server exited: ${stderr}`);
    try {
      const response = await fetch(base + '/api/info');
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  child.kill('SIGKILL');
  throw new Error(`Radar server did not start: ${stderr}`);
}
async function stop() {
  if (!child || child.exitCode !== null) return;
  child.kill('SIGTERM');
  await Promise.race([
    new Promise(resolve => child.once('exit', resolve)),
    new Promise(resolve => setTimeout(resolve, 2000))
  ]);
}

try {
  await start();
  const entryPageResponse = await fetch(base + '/');
  assert.equal(entryPageResponse.status,200,'web radar entry page should load');
  assert.equal(entryPageResponse.headers.get('cache-control'),'no-store','entry HTML must not be cached across sync protocol upgrades');
  const assetStatusResponse = await fetch(base + '/api/map-assets');
  assert.equal(assetStatusResponse.status, 200, 'map asset status endpoint should be available');
  const assetStatus = await assetStatusResponse.json();
  assert.equal(assetStatus.total, 6, 'asset status should enumerate all six supported maps');
  assert.equal(assetStatus.maps.length, 6, 'asset status should return one record per map');
  assert.equal(new Set(assetStatus.maps.map(item => item.name)).size, 6, 'asset status map names should be unique');
  assert.ok(assetStatus.maps.every(item => item.path.startsWith('/maps/') && typeof item.available === 'boolean' && Number.isSafeInteger(item.bytes)), 'asset status should expose safe paths and availability metadata');
  for (const item of assetStatus.maps) assert.equal(item.path, mapManifest.maps[item.name].image, item.name + ' server status path should match the manifest');
  const layerAssetResponse = await fetch(base + '/api/layer-assets');
  assert.equal(layerAssetResponse.status, 200, 'floor-layer asset status endpoint should be available');
  const layerAssetStatus = await layerAssetResponse.json();
  assert.equal(layerAssetStatus.total, layerManifest.layers.length, 'floor asset status should enumerate every registered layer');
  assert.equal(layerAssetStatus.layers.length, layerManifest.layers.length, 'floor asset status should return one record per registered layer');
  assert.equal(new Set(layerAssetStatus.layers.map(item => item.id)).size, layerManifest.layers.length, 'floor asset status IDs should be unique');
  assert.ok(layerAssetStatus.layers.every(item =>
    typeof item.integrity === 'string' &&
    (item.available === true ? item.integrity === 'verified' && /^[a-f0-9]{64}$/.test(item.sha256) :
      item.integrity !== 'verified' && item.sha256 == null)
  ), 'floor assets must only be marked available after a valid SHA-256 integrity check');
  assert.equal(layerAssetStatus.available, layerAssetStatus.layers.filter(item => item.available).length,
    'floor asset available count must match integrity-verified layer records');
  assert.ok(layerAssetStatus.layers.every(item => item.path.startsWith('/maps/layers/') && typeof item.available === 'boolean' && Number.isSafeInteger(item.bytes) && Number.isInteger(item.width) && Number.isInteger(item.height)), 'floor asset status should expose safe paths, availability, sizes, and dimensions');
  for (const item of layerAssetStatus.layers) {
    const declared = layerManifest.layers.find(layer => layer.id === item.id);
    assert.equal(item.path, declared.image, item.id + ' status path should match the floor manifest');
    assert.equal(item.width, declared.width, item.id + ' status width should match the floor manifest');
    assert.equal(item.height, declared.height, item.id + ' status height should match the floor manifest');
  }
  const info = await (await fetch(base + '/api/info')).json();
  const mimeProbePath = path.join(root, 'maps', '.mime-probe.jpg');
  await writeFile(mimeProbePath, Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  try {
    const mimeProbe = await fetch(base + '/maps/.mime-probe.jpg');
    assert.equal(mimeProbe.status, 200, 'server should serve bundled map image assets');
    assert.equal((mimeProbe.headers.get('content-type') || '').split(';')[0].toLowerCase(), 'image/jpeg', 'JPEG basemaps should be served with an image/jpeg content type');
  } finally {
    await rm(mimeProbePath, { force: true });
  }
  assert.equal(info.pin, pin, 'server should expose configured pairing PIN');

  if (info.addresses?.length) {
    const lanInfoResponse = await fetch(info.addresses[0] + '/api/info');
    if (lanInfoResponse.ok) {
      const lanInfo = await lanInfoResponse.json();
      assert.equal(Object.hasOwn(lanInfo, 'pin'), false, 'LAN clients must not be able to read the pairing PIN');
      assert.ok(Array.isArray(lanInfo.addresses), 'LAN clients should still receive connection addresses');
    }
  }

  const denied = await fetch(base + '/api/state?pin=00000000');
  const invalidLayerWorkspace = { map:'零号大坝', maps:{ '零号大坝':{ image:null, points:[{id:'bad-layer',name:'bad',type:'loot',x:.2,y:.3,layerId:'not-in-manifest'}], route:[], player:null } } };
  const invalidLayerSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'test-client',baseRevision:0,state:invalidLayerWorkspace})
  });
  assert.equal(invalidLayerSave.status,400,'server must reject unknown floor layer IDs');
  const wrongMapLayerWorkspace = { map:'零号大坝', maps:{ '零号大坝':{ image:null, points:[{id:'wrong-map-layer',name:'bad',type:'loot',x:.2,y:.3,layerId:'longbow-radar-1f'}], route:[], player:null } } };
  const wrongMapLayerSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'test-client',baseRevision:0,state:wrongMapLayerWorkspace})
  });
  assert.equal(wrongMapLayerSave.status,400,'server must reject a floor layer belonging to another map');

  const wrongMapCurrentFloorWorkspace = { map:'零号大坝', maps:{ '零号大坝':{ image:null, layerId:'longbow-radar-1f', points:[], route:[], player:null } } };
  const wrongMapCurrentFloorSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'wrong-current-floor-test',baseRevision:0,state:wrongMapCurrentFloorWorkspace})
  });
  assert.equal(wrongMapCurrentFloorSave.status,400,'server must reject a current floor belonging to another map');

  const wrongMapPlayerFloorWorkspace = { map:'零号大坝', maps:{ '零号大坝':{ image:null, points:[], route:[], player:{x:.4,y:.5,layerId:'longbow-radar-1f'} } } };
  const wrongMapPlayerFloorSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'wrong-player-floor-test',baseRevision:0,state:wrongMapPlayerFloorWorkspace})
  });
  assert.equal(wrongMapPlayerFloorSave.status,400,'server must reject a player marker floor belonging to another map');

  const validPlayerFloorWorkspace = { map:'长弓溪谷', maps:{ '长弓溪谷':{ image:null, layerId:'longbow-radar-1f', points:[], route:[], player:{x:.4,y:.5,layerId:'longbow-radar-1f'} } } };
  const validPlayerFloorSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'valid-player-floor-test',baseRevision:0,state:validPlayerFloorWorkspace})
  });
  assert.equal(validPlayerFloorSave.status,200,'server should accept current floor and player marker when both belong to the map');

  assert.equal(denied.status, 403, 'invalid PIN must be rejected');

  const validTransitionState={map:'长弓溪谷',maps:{'长弓溪谷':{image:null,points:[
    {id:'transition-a',name:'雷达站楼梯口1F',type:'landmark',x:.2,y:.2,layerId:'longbow-radar-1f'},
    {id:'transition-b',name:'雷达站楼梯口2F',type:'landmark',x:.8,y:.8,layerId:'longbow-radar-2f'}
  ],route:[],transitions:[{id:'stairs-test',from:'transition-a',to:'transition-b',kind:'stairs',cost:5,verified:true}],player:null}}};
  const validTransitionSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'transition-test',baseRevision:1,state:validTransitionState})});
  assert.equal(validTransitionSave.status,200,'server should persist a verified transition between registered floors');
  const transitionLoaded=await (await fetch(base+'/api/state?pin='+pin)).json();
  assert.deepEqual(transitionLoaded.state.maps['长弓溪谷'].transitions,validTransitionState.maps['长弓溪谷'].transitions,'verified floor transitions should survive workspace GET round-trip');
  const invalidTransitionKindState=JSON.parse(JSON.stringify(validTransitionState));
  invalidTransitionKindState.maps['长弓溪谷'].transitions[0].kind='teleporter';
  const invalidTransitionKindSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'invalid-transition-kind-test',baseRevision:2,state:invalidTransitionKindState})});
  assert.equal(invalidTransitionKindSave.status,400,'server must reject unsupported floor transition kinds');
  const duplicateTransitionIdState=JSON.parse(JSON.stringify(validTransitionState));
  duplicateTransitionIdState.maps['长弓溪谷'].transitions.push({...duplicateTransitionIdState.maps['长弓溪谷'].transitions[0],from:'transition-b',to:'transition-a'});
  const duplicateTransitionIdSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'duplicate-transition-id-test',baseRevision:2,state:duplicateTransitionIdState})});
  assert.equal(duplicateTransitionIdSave.status,400,'server must reject duplicate transition IDs');
  const duplicatePointIdState=JSON.parse(JSON.stringify(validTransitionState));
  duplicatePointIdState.maps['长弓溪谷'].points.push({...duplicatePointIdState.maps['长弓溪谷'].points[0]});
  const duplicatePointIdSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'duplicate-point-id-test',baseRevision:2,state:duplicatePointIdState})});
  assert.equal(duplicatePointIdSave.status,400,'server must reject duplicate point IDs');
  const danglingRouteState=JSON.parse(JSON.stringify(validTransitionState));
  danglingRouteState.maps['长弓溪谷'].route=['missing-point'];
  const danglingRouteSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'dangling-route-test',baseRevision:2,state:danglingRouteState})});
  assert.equal(danglingRouteSave.status,400,'server must reject routes referencing missing points');
  const mixedFloorRouteState=JSON.parse(JSON.stringify(validTransitionState));
  mixedFloorRouteState.maps['长弓溪谷'].route=['transition-a','transition-b'];
  const mixedFloorRouteSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'mixed-floor-route-test',baseRevision:2,state:mixedFloorRouteState})});
  assert.equal(mixedFloorRouteSave.status,400,'server must reject saved cross-floor routes without a verified A-star path');
  const invalidLayerTransitionState=JSON.parse(JSON.stringify(validTransitionState));
  invalidLayerTransitionState.maps['长弓溪谷'].points[0].layerId='not-registered-layer';
  const invalidLayerTransitionSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'invalid-layer-transition-test',baseRevision:2,state:invalidLayerTransitionState})});
  assert.equal(invalidLayerTransitionSave.status,400,'server must reject transitions referencing unregistered floor layers');
  const sameFloorState=JSON.parse(JSON.stringify(validTransitionState));
  sameFloorState.maps['长弓溪谷'].points[1].layerId='longbow-radar-1f';
  const sameFloorSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'same-floor-test',baseRevision:2,state:sameFloorState})});
  assert.equal(sameFloorSave.status,400,'server must reject transitions whose endpoints are on the same floor');
  const missingTransitionState=JSON.parse(JSON.stringify(validTransitionState));
  missingTransitionState.maps['长弓溪谷'].transitions[0].to='missing-point';
  const missingTransitionSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'missing-transition-test',baseRevision:2,state:missingTransitionState})});
  assert.equal(missingTransitionSave.status,400,'server must reject transitions referencing missing points');


  const payload = {
    sourceId: 'smoke-test-device',
    baseRevision: 2,
    state: { map: '零号大坝', maps: { '零号大坝': { image: null, points: [], route: [], player: null } } }
  };
  const saved = await fetch(base + '/api/state?pin=' + pin, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  assert.equal(saved.status, 200, 'valid workspace should save');
  assert.equal((await saved.json()).revision, 3, 'workspace revision should include the valid floor/player ownership fixture save');

  const missingRevisionSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'old-client-without-revision',state:payload.state})
  });
  assert.equal(missingRevisionSave.status,400,'server must require a base revision from every workspace writer');
  assert.equal((await missingRevisionSave.json()).code,'BASE_REVISION_REQUIRED','missing revision should tell outdated clients to refresh');

  const invalidRevisionSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'invalid-revision-client',baseRevision:-1,state:payload.state})
  });
  assert.equal(invalidRevisionSave.status,400,'server must reject negative revision tokens');

  const loaded = await (await fetch(base + '/api/state?pin=' + pin)).json();
  assert.equal(loaded.sourceId, payload.sourceId, 'saved workspace should be readable');
  assert.equal(loaded.state.map, '零号大坝');

  const badJson = await fetch(base + '/api/state?pin=' + pin, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{'
  });
  assert.equal(badJson.status, 400, 'malformed JSON should return 400');

  const invalidPoint = await fetch(base + '/api/state?pin=' + pin, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      sourceId: 'invalid-coordinate-test',
      baseRevision: 3,
      state: { map: '零号大坝', maps: { '零号大坝': {
        image: null, route: [], player: null,
        points: [{ id: 'bad-point', name: 'Bad point', type: 'loot', x: 1.5, y: 0.5 }]
      } } }
    })
  });
  assert.equal(invalidPoint.status, 400, 'out-of-range map coordinates must be rejected');

  const metadataPoint = {
    id: 'metadata-point', name: '行政楼保险柜', type: 'loot', x: 0.42, y: 0.61,
    mode: 'confidential', floor: '2F', subtype: '保险柜',
    condition: '需先进入行政楼', source: 'community map reference', verification: 'community'
  };
  const metadataSave = await fetch(base + '/api/state?pin=' + pin, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      sourceId: 'point-metadata-test',
      baseRevision: 3,
      state: { map: '零号大坝', maps: { '零号大坝': {
        image: null, route: [], player: null, points: [metadataPoint]
      } } }
    })
  });
  assert.equal(metadataSave.status, 200, 'structured point metadata should be accepted');
  const metadataLoaded = await (await fetch(base + '/api/state?pin=' + pin)).json();
  assert.equal(metadataLoaded.state.maps['零号大坝'].points[0].floor, '2F', 'point floor metadata should persist');
  assert.equal(metadataLoaded.state.maps['零号大坝'].points[0].mode, 'confidential', 'point difficulty metadata should persist');
  const concurrentPayload = suffix => ({
    sourceId: 'concurrent-save-' + suffix,
    state: { map: '零号大坝', maps: { '零号大坝': {
      image: null, route: [], player: null,
      points: [{ id: 'concurrent-' + suffix, name: '并发保存 ' + suffix, type: 'loot', x: 0.3, y: 0.4 }]
    } } }
  });
  const concurrentSaves = await Promise.all(['a','b'].map(async suffix => {
    const response = await fetch(base + '/api/state?pin=' + pin, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({...concurrentPayload(suffix),baseRevision:4})
    });
    return {status:response.status,body:await response.json()};
  }));
  assert.deepEqual(concurrentSaves.map(item=>item.status).sort(), [200,409], 'only one concurrent client with the same base revision may save');
  assert.equal(concurrentSaves.find(item=>item.status===200).body.revision,5,'the winning concurrent save must advance the revision exactly once');
  const concurrentLatest = await (await fetch(base + '/api/state?pin=' + pin)).json();
  assert.equal(concurrentLatest.revision, 5, 'latest workspace should expose the single winning concurrent revision');
  const staleRevisionSave = await fetch(base + '/api/state?pin=' + pin, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sourceId:'stale-client',baseRevision:4,state:{map:'零号大坝',maps:{'零号大坝':{image:null,points:[{id:'stale-overwrite',name:'过期快照',type:'loot',x:.1,y:.1}],route:[],player:null}}}})
  });
  assert.equal(staleRevisionSave.status,409,'server must reject a stale whole-workspace snapshot');
  const staleConflict = await staleRevisionSave.json();
  assert.equal(staleConflict.latest.revision,5,'revision conflict must return the current server snapshot');
  assert.ok(staleConflict.latest.state.maps['零号大坝'].points.some(point=>point.id==='concurrent-a'||point.id==='concurrent-b'),'stale save must not overwrite the newer concurrent workspace');



  const invalidMetadata = await fetch(base + '/api/state?pin=' + pin, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      sourceId: 'invalid-point-metadata-test',
      baseRevision: 5,
      state: { map: '零号大坝', maps: { '零号大坝': {
        image: null, route: [], player: null,
        points: [{ ...metadataPoint, id: 'invalid-mode', mode: 'nightmare' }]
      } } }
    })
  });
  assert.equal(invalidMetadata.status, 400, 'unsupported point difficulty metadata must be rejected');

  const controller = new AbortController();
  const stream = await fetch(base + '/events?pin=' + pin, { signal: controller.signal });
  assert.equal(stream.status, 200, 'authorized SSE connection should open');
  const reader = stream.body.getReader();
  let eventText = '';
  for (let i = 0; i < 5 && !/\"id\":\"concurrent-[ab]\"/.test(eventText); i++) {
    const part = await reader.read();
    if (part.done) break;
    eventText += new TextDecoder().decode(part.value);
  }
  const telemetryBaseTime = Date.now();
  const postTelemetry = payload => fetch(base + '/api/telemetry?pin=' + pin, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload)
  });
  const futureTelemetryResponse = await postTelemetry({
    sourceId: 'pc-future-clock', map: '零号大坝', coordinateImageKey: 'test-image-v1', x: 0.2, y: 0.3,
    confidence: 0.9, capturedAt: telemetryBaseTime + 60_000
  });
  assert.equal(futureTelemetryResponse.status, 400, 'impossible future telemetry timestamps should be rejected');
  const staleTelemetryResponse = await postTelemetry({
    sourceId: 'pc-stale-clock', map: '零号大坝', coordinateImageKey: 'test-image-v1', x: 0.2, y: 0.3,
    confidence: 0.9, capturedAt: telemetryBaseTime - 1801
  });
  assert.equal(staleTelemetryResponse.status, 400, 'stale telemetry must be rejected by the server before broadcast');
  const missingTimestampResponse = await postTelemetry({
    sourceId: 'pc-missing-clock', map: '零号大坝', coordinateImageKey: 'test-image-v1', x: 0.2, y: 0.3, confidence: 0.9
  });
  assert.equal(missingTimestampResponse.status, 400, 'telemetry without a capture timestamp must be rejected');
  const invalidLayerTelemetryResponse = await postTelemetry({
    sourceId: 'pc-invalid-layer', map: '零号大坝', coordinateImageKey: 'test-image-v1', layerId: 'not-a-real-floor', x: 0.2, y: 0.3,
    confidence: 0.9, capturedAt: telemetryBaseTime
  });
  assert.equal(invalidLayerTelemetryResponse.status, 400, 'telemetry for an unregistered floor layer must be rejected');
  const telemetryResponse = await postTelemetry({
    sourceId: 'pc-game-capture', map: '零号大坝', coordinateImageKey: 'test-image-v1', x: 0.42, y: 0.63,
    confidence: 0.91, heading: 180, capturedAt: telemetryBaseTime
  });
  assert.equal(telemetryResponse.status, 200, 'valid PC game telemetry should be accepted');
  const missingImageIdentityResponse = await postTelemetry({
    sourceId: 'pc-no-image-identity', map: '零号大坝', x: 0.42, y: 0.63,
    confidence: 0.91, capturedAt: telemetryBaseTime
  });
  assert.equal(missingImageIdentityResponse.status, 400, 'position telemetry without a source image identity must be rejected');
  const floorTelemetryResponse = await postTelemetry({
    sourceId: 'pc-floor-game-capture', map: '长弓溪谷', coordinateImageKey: 'test-image-v1', layerId: 'longbow-radar-1f', x: 0.42, y: 0.63,
    confidence: 0.91, capturedAt: telemetryBaseTime
  });
  assert.equal(floorTelemetryResponse.status, 200, 'valid registered floor telemetry should be accepted');
  for (let i = 0; i < 5 && !eventText.includes('"type":"telemetry"'); i++) {
    const part = await reader.read();
    if (part.done) break;
    eventText += new TextDecoder().decode(part.value);
  }
  const lostResponse = await postTelemetry({
    type: 'telemetry_lost', sourceId: 'pc-game-capture', map: '零号大坝',
    capturedAt: telemetryBaseTime + 10
  });
  assert.equal(lostResponse.status, 200, 'lost tracking event should be accepted');
  const delayedFrameResponse = await postTelemetry({
    sourceId: 'pc-game-capture', map: '零号大坝', coordinateImageKey: 'test-image-v1', x: 0.1, y: 0.1,
    confidence: 0.99, capturedAt: telemetryBaseTime + 5
  });
  assert.equal(delayedFrameResponse.status, 200, 'delayed telemetry should be safely acknowledged');
  assert.equal((await delayedFrameResponse.json()).ignored, true, 'older frame arriving after a loss event must be ignored');
  const recoveredResponse = await postTelemetry({
    sourceId: 'pc-game-capture', map: '零号大坝', coordinateImageKey: 'test-image-v1', x: 0.45, y: 0.64,
    confidence: 0.93, capturedAt: telemetryBaseTime + 20
  });
  assert.equal(recoveredResponse.status, 200, 'newer recovery telemetry should be accepted after a loss event');
  const delayedLossResponse = await postTelemetry({
    type: 'telemetry_lost', sourceId: 'pc-game-capture', map: '零号大坝',
    capturedAt: telemetryBaseTime + 15
  });
  assert.equal((await delayedLossResponse.json()).ignored, true, 'older loss event must not clear a recovered position');
  // The endpoint deliberately caps telemetry at 12 requests per second per client IP.
  // Let the preceding validation burst leave that window before testing source handover.
  await new Promise(resolve => setTimeout(resolve, 1100));
  const endedCaptureResponse = await postTelemetry({
    type: 'telemetry_lost', sourceId: 'pc-old-capture', map: '零号大坝', capturedAt: Date.now()
  });
  assert.equal(endedCaptureResponse.status, 200, 'the previous capture session loss should be retained independently');
  const replayFreshResponse = await postTelemetry({
    sourceId: 'pc-new-capture', map: '零号大坝', coordinateImageKey: 'test-image-v1', x: 0.47, y: 0.64,
    confidence: 0.93, capturedAt: Date.now()
  });
  assert.equal(replayFreshResponse.status, 200, 'fresh position from the replacement capture should be accepted immediately before reconnect replay');
  const replayController = new AbortController();
  const replayStream = await fetch(base + '/events?pin=' + pin, { signal: replayController.signal });
  assert.equal(replayStream.status, 200, 'reconnected SSE client should open');
  const replayReader = replayStream.body.getReader();
  let replayText = '';
  for (let i = 0; i < 8 && !replayText.includes('"x":0.47'); i++) {
    const part = await replayReader.read();
    if (part.done) break;
    replayText += new TextDecoder().decode(part.value);
  }
  assert.ok(replayText.includes('"type":"telemetry"') && replayText.includes('"sourceId":"pc-new-capture"') && replayText.includes('"x":0.47') && replayText.includes('"coordinateImageKey":"test-image-v1"'), 'reconnected SSE client should receive the latest fresh player position with its source image identity');
  assert.ok(replayText.includes('"type":"telemetry_lost"') && replayText.includes('"sourceId":"pc-old-capture"'), 'reconnected SSE client should also receive the ended previous capture source without confusing it with the new source');
  replayController.abort();


  for (let i = 0; i < 5 && !eventText.includes('"type":"telemetry_lost"'); i++) {
    const part = await reader.read();
    if (part.done) break;
    eventText += new TextDecoder().decode(part.value);
  }
  controller.abort();
  assert.ok(/\"id\":\"concurrent-[ab]\"/.test(eventText), 'new SSE connection must receive the latest concurrent workspace snapshot');
  assert.ok(eventText.includes('"type":"telemetry"') && eventText.includes('"sourceId":"pc-game-capture"'), 'PC position telemetry should reach connected phone radar');
  assert.ok(eventText.includes('"type":"telemetry_lost"'), 'lost tracking state should reach connected phone radar');
  assert.ok(eventText.includes('data: ') && eventText.includes('\n\n'), 'SSE snapshot must use valid event framing');
  assert.ok(/id: telemetry-\d+\ndata: \{"type":"telemetry"/.test(eventText), 'PC telemetry must use valid SSE event framing');

  await stop();
  await start();
  const restored = await (await fetch(base + '/api/state?pin=' + pin)).json();
  assert.equal(restored.revision, 5, 'workspace revision should survive server restart after compare-and-swap saves');
  assert.equal(restored.state.map, '零号大坝', 'workspace should survive server restart');
  const restartedController = new AbortController();
  const restartedStream = await fetch(base + '/events?pin=' + pin, { signal: restartedController.signal });
  assert.equal(restartedStream.status, 200, 'SSE should reopen after server restart');
  const restartedReader = restartedStream.body.getReader();
  const restartedFirst = await restartedReader.read();
  const restartedText = new TextDecoder().decode(restartedFirst.value || new Uint8Array());
  assert.ok(!restartedText.includes('"type":"telemetry"') && !restartedText.includes('"type":"telemetry_lost"'), 'live telemetry must not be replayed after server restart because its in-memory freshness/order state was lost');
  restartedController.abort();

  const routeGraph = {
    schemaVersion:1, coordinateSystem:'normalized-image-uv', map:'零号大坝', mode:'normal', season:'S12',
    coordinateImageKeys:{'':'zero-dam-normal-s12-image-sha256'},
    nodes:[
      {id:'graph-a',x:.1,y:.1,layerId:'',coordinateImageKey:'zero-dam-normal-s12-image-sha256',source:'smoke-test'},
      {id:'graph-b',x:.5,y:.1,layerId:'',coordinateImageKey:'zero-dam-normal-s12-image-sha256',source:'smoke-test'}
    ],
    edges:[{id:'graph-edge-ab',from:'graph-a',to:'graph-b',kind:'walk',verified:true,cost:.4}],
    updatedAt:Date.now()
  };
  const graphWorkspace={map:'零号大坝',maps:{'零号大坝':{image:null,points:[],route:[],player:null,routeGraphs:[routeGraph]}}};
  const graphSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'route-graph-smoke-test',baseRevision:5,state:graphWorkspace})});
  assert.equal(graphSave.status,200,'server should accept a valid map/mode/season-isolated route graph');
  const graphLoaded=await (await fetch(base+'/api/state?pin='+pin)).json();
  assert.deepEqual(graphLoaded.state.maps['零号大坝'].routeGraphs[0],routeGraph,'route graph should survive synchronized workspace persistence');
  const pendingGraphWorkspace=JSON.parse(JSON.stringify(graphWorkspace));
  pendingGraphWorkspace.maps['零号大坝'].routeGraphs[0].nodes=pendingGraphWorkspace.maps['零号大坝'].routeGraphs[0].nodes.filter(node=>node.id!=='graph-b');
  pendingGraphWorkspace.maps['零号大坝'].routeGraphs[0].edges=[];
  pendingGraphWorkspace.maps['零号大坝'].routeGraphs[0].edgeTombstones=[{id:'graph-edge-ab',deletedAt:Date.now()}];
  pendingGraphWorkspace.maps['零号大坝'].pendingRouteGraphEdges=[{map:'零号大坝',mode:'normal',season:'S12',edge:{id:'graph-edge-ab',from:'graph-a',to:'graph-b',kind:'walk',verified:true,cost:.4}}];
  const pendingGraphSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'pending-route-graph-edge-test',baseRevision:6,state:pendingGraphWorkspace})});
  assert.equal(pendingGraphSave.status,200,'server should accept a deferred route graph edge while one endpoint is in the recycle bin');
  const pendingGraphLoaded=await (await fetch(base+'/api/state?pin='+pin)).json();
  assert.deepEqual(pendingGraphLoaded.state.maps['零号大坝'].pendingRouteGraphEdges,pendingGraphWorkspace.maps['零号大坝'].pendingRouteGraphEdges,'deferred route graph edges should survive synchronization');
  const invalidPendingGraphWorkspace=JSON.parse(JSON.stringify(pendingGraphWorkspace));
  invalidPendingGraphWorkspace.maps['零号大坝'].pendingRouteGraphEdges[0].mode='confidential';
  const invalidPendingGraphSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'invalid-pending-route-graph-edge-test',baseRevision:7,state:invalidPendingGraphWorkspace})});
  assert.equal(invalidPendingGraphSave.status,400,'server must reject deferred route graph edges without a matching graph identity');
  const malformedPendingGraphWorkspace=JSON.parse(JSON.stringify(pendingGraphWorkspace));
  malformedPendingGraphWorkspace.maps['零号大坝'].pendingRouteGraphEdges=[null];
  const malformedPendingGraphSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'malformed-pending-route-graph-edge-test',baseRevision:8,state:malformedPendingGraphWorkspace})});
  assert.equal(malformedPendingGraphSave.status,400,'server must reject null deferred route graph records without crashing');
  const staleGraphWorkspace=JSON.parse(JSON.stringify(graphWorkspace));
  staleGraphWorkspace.maps['零号大坝'].routeGraphs[0].nodes[0].coordinateImageKey='stale-image-identity';
  const staleGraphSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'stale-route-graph-test',baseRevision:6,state:staleGraphWorkspace})});
  assert.equal(staleGraphSave.status,400,'server must reject route graph nodes bound to a different image identity');
  const unverifiedTransitionWorkspace=JSON.parse(JSON.stringify(graphWorkspace));
  unverifiedTransitionWorkspace.maps['零号大坝'].routeGraphs[0].coordinateImageKeys['zero-dam-1f']='zero-dam-1f-image';
  unverifiedTransitionWorkspace.maps['零号大坝'].routeGraphs[0].nodes.push({id:'graph-upper',x:.2,y:.2,layerId:'zero-dam-1f',coordinateImageKey:'zero-dam-1f-image',source:'smoke-test'});
  unverifiedTransitionWorkspace.maps['零号大坝'].routeGraphs[0].edges.push({id:'unverified-stairs',from:'graph-a',to:'graph-upper',kind:'transition',verified:false,cost:2});
  const unverifiedTransitionSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'unverified-route-transition-test',baseRevision:6,state:unverifiedTransitionWorkspace})});
  assert.equal(unverifiedTransitionSave.status,400,'server must reject unverified cross-floor transitions from the automatic route graph');

  const supercriticalImageKey='az3-supercritical-s12-image';
  const supercriticalGraph={
    schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'AZ3核电站',mode:'supercritical',season:'S12',
    coordinateImageKeys:{'':supercriticalImageKey},
    nodes:[{id:'sc-node',x:.25,y:.25,layerId:'',coordinateImageKey:supercriticalImageKey,source:'smoke-test'}],
    edges:[],updatedAt:Date.now()
  };
  const supercriticalWorkspace={map:'AZ3核电站',maps:{'AZ3核电站':{
    image:null,route:[],player:null,
    points:[{id:'sc-loot',name:'超临界候选点',type:'loot',x:.25,y:.25,mode:'supercritical',coordinateImageKey:supercriticalImageKey,source:'smoke-test',verification:'verified'}],
    routeGraphs:[supercriticalGraph]
  }}};
  const supercriticalSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'az3-supercritical-smoke-test',baseRevision:7,state:supercriticalWorkspace})});
  assert.equal(supercriticalSave.status,200,'server should accept AZ3 Supercritical points and route graphs');
  const wrongMapSupercritical=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'wrong-map-supercritical-smoke-test',baseRevision:8,state:{map:'零号大坝',maps:{'零号大坝':{image:null,route:[],player:null,points:[{id:'wrong-sc-point',name:'错误地图超临界点',type:'loot',x:.2,y:.2,mode:'supercritical',source:'smoke-test'}]}}}})});
  assert.equal(wrongMapSupercritical.status,400,'server must reject Supercritical points outside AZ3');

  const baseImageKey='longbow-base-image-sha256',floorImageKey='longbow-radar-1f-image-sha256';
  const crossFloorPoints=[
    {id:'outside-entry',name:'全图建筑入口',type:'landmark',x:.25,y:.3,layerId:null,coordinateImageKey:baseImageKey,verification:'verified'},
    {id:'inside-entry',name:'雷达站一层入口',type:'landmark',x:.4,y:.5,layerId:'longbow-radar-1f',coordinateImageKey:floorImageKey,verification:'verified'}
  ];
  const crossFloorGraph={
    schemaVersion:1,coordinateSystem:'normalized-image-uv',map:'长弓溪谷',mode:'normal',season:'S12',
    coordinateImageKeys:{'':baseImageKey,'longbow-radar-1f':floorImageKey},
    nodes:[
      {id:'outside-entry',x:.25,y:.3,layerId:'',coordinateImageKey:baseImageKey,source:'verified-smoke'},
      {id:'inside-entry',x:.4,y:.5,layerId:'longbow-radar-1f',coordinateImageKey:floorImageKey,source:'verified-smoke'}
    ],
    edges:[{id:'base-to-floor',from:'outside-entry',to:'inside-entry',kind:'transition',verified:true,cost:1.5,source:'verified-smoke'}]
  };
  const crossFloorWorkspace={map:'长弓溪谷',maps:{'长弓溪谷':{
    image:null,points:crossFloorPoints,route:['outside-entry','inside-entry'],routePath:['outside-entry','inside-entry'],player:null,
    transitions:[{id:'base-to-floor',from:'outside-entry',to:'inside-entry',kind:'passage',cost:1.5,verified:true}],
    routeGraphs:[crossFloorGraph]
  }}};
  const crossFloorSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'verified-cross-floor-route-test',baseRevision:8,state:crossFloorWorkspace})});
  assert.equal(crossFloorSave.status,200,'server should accept a cross-floor route backed by matching verified points and graph edges');
  const crossFloorLoaded=await (await fetch(base+'/api/state?pin='+pin)).json();
  assert.deepEqual(crossFloorLoaded.state.maps['长弓溪谷'].routePath,['outside-entry','inside-entry'],'verified cross-floor path should survive synchronization');
  const missingGraphWorkspace=JSON.parse(JSON.stringify(crossFloorWorkspace));
  missingGraphWorkspace.maps['长弓溪谷'].route=['inside-entry'];
  missingGraphWorkspace.maps['长弓溪谷'].routeGraphs=[];
  const missingGraphSave=await fetch(base+'/api/state?pin='+pin,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sourceId:'missing-cross-floor-graph-test',baseRevision:9,state:missingGraphWorkspace})});
  assert.equal(missingGraphSave.status,400,'server must reject a cross-floor path without its verified graph even when route targets share one floor');


  console.log('NOVA Web Radar smoke tests passed: route planner, route graph persistence, pairing, coordinate validation, POST/GET, SSE snapshot, lost telemetry, persistence.');

} finally {
  await stop();
  await rm(dataDir, { recursive: true, force: true });
}

const pointEditorHtml=await readFile(path.join(root,'index.html'),'utf8');
assert.ok(pointEditorHtml.includes('current().pendingPointTransitions=(current().pendingPointTransitions||[]).filter(edge=>edge.from!==p.id&&edge.to!==p.id)'),'single point deletion must move incident pending transitions into the point tombstone instead of leaving dangling edges');
assert.ok(pointEditorHtml.includes("recordPointHistory(wasVisited?'取消已访问标记':'标记已访问')"),'manual visit toggles must be recorded so undo/redo restores visited targets and route state');
assert.ok(pointEditorHtml.includes('if(pointHistory)pointHistory.reset(pointHistorySnapshot())'),'point editor must seed undo history from the loaded workspace before the first edit');
assert.ok(pointEditorHtml.includes('current().pendingPointTransitions=(current().pendingPointTransitions||[]).filter(edge=>!ids.has(edge.from)&&!ids.has(edge.to))'),'bulk point deletion must remove incident pending transitions after preserving them in tombstones');
assert.match(pointEditorHtml,/function pointHistorySnapshot\(\)\{[\s\S]*?routeGraphs:JSON\.parse\(JSON\.stringify\(m\.routeGraphs\|\|\[\]\)\)/,'undo snapshots must include route graph nodes, edges and tombstones');
assert.ok(pointEditorHtml.includes('m.routeGraphs=JSON.parse(JSON.stringify(snapshot.routeGraphs))'),'undo and redo must restore route graph state together with point coordinates');
assert.ok(pointEditorHtml.includes("recordPointHistory('逐个重新定位点位')"),'each individually relocated point must create its own undo snapshot');
assert.ok(pointEditorHtml.includes('m.pendingRouteGraphEdges=JSON.parse(JSON.stringify(snapshot.pendingRouteGraphEdges||[]))'),'undo and redo must restore deferred route graph edges');
assert.ok(pointEditorHtml.includes('m.pendingPointTransitions=JSON.parse(JSON.stringify(snapshot.pendingPointTransitions||[]))'),'undo and redo must restore deferred floor transitions');
assert.ok(pointEditorHtml.includes('routePathSuppressed:m.routePathSuppressed===true'),'undo snapshots must preserve whether the route overlay was suppressed');
assert.ok(pointEditorHtml.includes('liveRoutePathSuppressed=m.routePathSuppressed'),'undo and redo must restore the live route overlay visibility flag');
