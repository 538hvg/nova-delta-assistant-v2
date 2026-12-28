import test from 'node:test';
import assert from 'node:assert/strict';
import './vision.js';
function image(w=160,h=120){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}}
function pixel(img,x,y){const i=(y*img.width+x)*4;img.data[i]=245;img.data[i+1]=245;img.data[i+2]=245;img.data[i+3]=255}
function triangle(img,dir='up'){
  const cx=80,cy=60;
  // Compact filled triangle, 13 px tall and 9 px wide, kept inside center ROI.
  for(let y=-7;y<=5;y++)for(let x=-5;x<=5;x++){
    const inside=dir==='up' ? y<=5&&y>=-7&&Math.abs(x)<=Math.floor((y+8)*.42)
      : dir==='down' ? y>=-5&&y<=7&&Math.abs(x)<=Math.floor((8-y)*.42)
      : dir==='right' ? x>=-5&&x<=7&&Math.abs(y)<=Math.floor((8-x)*.42)
      : x<=5&&x>=-7&&Math.abs(y)<=Math.floor((x+8)*.42);
    if(inside)pixel(img,cx+x,cy+y);
  }
}
test('rejects delayed telemetry samples captured before their source loss event',()=>{
  const api=globalThis.NovaMinimapVision;
  const lost={sourceId:'old-pc',capturedAt:2000};
  assert.equal(api.isTelemetryAfterSourceLoss({sourceId:'old-pc',capturedAt:1900},lost),false);
  assert.equal(api.isTelemetryAfterSourceLoss({sourceId:'old-pc',capturedAt:2000},lost),false,'a sample captured at the loss boundary is not a recovery sample');
  assert.equal(api.isTelemetryAfterSourceLoss({sourceId:'old-pc',capturedAt:2001},lost),true);
  assert.equal(api.isTelemetryAfterSourceLoss({sourceId:'new-pc',capturedAt:1900},lost),true,'a different source is not blocked by the old source loss');
});
test('persisted workspace snapshots strip transient PC telemetry but preserve manual player markers',()=>{
  const workspace={map:'零号大坝',maps:{
    '零号大坝':{points:[],route:[],routePath:[{x:.4,y:.5}],player:{x:.4,y:.5,source:'PC游戏画面',capturedAt:123}},
    '长弓溪谷':{points:[],route:[],routePath:[{x:.2,y:.3}],player:{x:.2,y:.3,source:'手动标记'}}
  }};
  const cleaned=globalThis.NovaMinimapVision.stripLiveTelemetryPlayers(workspace);
  assert.equal(cleaned.maps['零号大坝'].player,null);
  assert.deepEqual(cleaned.maps['长弓溪谷'].player,workspace.maps['长弓溪谷'].player);
  assert.deepEqual(cleaned.maps['零号大坝'].routePath,[]);
  assert.deepEqual(cleaned.maps['长弓溪谷'].routePath,[]);
  assert.equal(cleaned.maps['零号大坝'].routePathSuppressed,true,'stripping live PC position must suppress the stale route after reload');
  assert.equal(cleaned.maps['长弓溪谷'].routePathSuppressed,true,'stripping transient A-star geometry must not restore a target-order line');
  assert.equal(workspace.maps['零号大坝'].player.source,'PC游戏画面');
  assert.notEqual(cleaned,workspace);
});
test('detects a bright player-arrow candidate near minimap center',()=>{
  const img=image();triangle(img,'up');
  const result=globalThis.NovaMinimapVision.detectPlayerArrow(img);
  assert.ok(result);assert.ok(result.area>=5);assert.ok(result.confidence>0);
});
test('reports radar heading toward the arrow tip in all four screen directions',()=>{
  const api=globalThis.NovaMinimapVision;
  for(const [direction,expected] of [['up',0],['right',90],['down',180],['left',270]]){
    const img=image();triangle(img,direction);
    const result=api.detectPlayerArrow(img);
    assert.ok(result, direction+' arrow should be detected');
    const delta=Math.abs(((result.heading-expected+540)%360)-180);
    assert.ok(delta<28, direction+' heading '+result.heading+' should point to '+expected);
  }
});
test('returns null when no player marker is present',()=>{
  assert.equal(globalThis.NovaMinimapVision.detectPlayerArrow(image()),null);
});
test('does not mistake a broad centered square for a directional arrow',()=>{
  const img=image();for(let y=56;y<65;y++)for(let x=76;x<85;x++)pixel(img,x,y);
  assert.equal(globalThis.NovaMinimapVision.detectPlayerArrow(img),null);
});

test('fits affine transform from three non-collinear minimap landmarks',()=>{
  const pairs=[
    {sx:0,sy:0,tx:.2,ty:.1},
    {sx:1,sy:0,tx:.8,ty:.2},
    {sx:0,sy:1,tx:.1,ty:.9},
    {sx:1,sy:1,tx:.7,ty:1}
  ];
  const transform=globalThis.NovaMinimapVision.fitAffineTransform(pairs);
  assert.ok(transform);assert.ok(transform.rms<1e-9);
  const mapped=globalThis.NovaMinimapVision.applyAffineTransform(transform,{x:.5,y:.5});
  assert.ok(Math.abs(mapped.x-.45)<1e-9);assert.ok(Math.abs(mapped.y-.55)<1e-9);
});
test('rejects degenerate affine calibration anchors',()=>{
  const pairs=[{sx:0,sy:0,tx:0,ty:0},{sx:1,sy:1,tx:1,ty:0},{sx:2,sy:2,tx:2,ty:1}];
  assert.equal(globalThis.NovaMinimapVision.fitAffineTransform(pairs),null);
});
test('rejects invalid affine transform inputs',()=>{
  assert.equal(globalThis.NovaMinimapVision.applyAffineTransform(null,{x:0,y:0}),null);
});

test('tracks consistent minimap background translation across textured patches',()=>{
  const w=96,h=80,prev=image(w,h),next=image(w,h);
  // Deterministic textured background, shifted right 3 px and down 2 px.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=(x*37+y*61+x*y*13)%180+30,i=(y*w+x)*4;
    prev.data[i]=prev.data[i+1]=prev.data[i+2]=v;prev.data[i+3]=255;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const sx=x-3,sy=y-2;if(sx<0||sy<0)continue;
    const si=(sy*w+sx)*4,di=(y*w+x)*4;
    next.data[di]=prev.data[si];next.data[di+1]=prev.data[si+1];next.data[di+2]=prev.data[si+2];next.data[di+3]=255;
  }
  const motion=globalThis.NovaMinimapVision.trackMinimapMotion(prev,next,{searchRadius:6,stride:8});
  assert.ok(motion);assert.equal(motion.dx,3);assert.equal(motion.dy,2);assert.ok(motion.inliers>=4);
});
test('returns null for incompatible or textureless minimap frames',()=>{
  assert.equal(globalThis.NovaMinimapVision.trackMinimapMotion(image(40,40),image(41,40)),null);
  assert.equal(globalThis.NovaMinimapVision.trackMinimapMotion(image(40,40),image(40,40)),null);
});

test('rebases world calibration as minimap background moves while preserving world position',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:.002,b:0,c:.1,d:0,e:.003,f:.2,rms:0,pairs:4};
  const oldPixel={x:80,y:50},oldWorld=api.applyAffineTransform(transform,oldPixel);
  const motion={dx:4,dy:-3,confidence:.9};
  const rebased=api.rebaseAffineTransform(transform,motion);
  assert.ok(rebased);
  const newPixel={x:oldPixel.x+motion.dx,y:oldPixel.y+motion.dy};
  const newWorld=api.applyAffineTransform(rebased,newPixel);
  assert.ok(Math.abs(newWorld.x-oldWorld.x)<1e-12);
  assert.ok(Math.abs(newWorld.y-oldWorld.y)<1e-12);
});
test('rejects low-confidence or implausibly large frame motion for calibration rebasing',()=>{
  const api=globalThis.NovaMinimapVision,transform={a:.01,b:0,c:0,d:0,e:.01,f:0};
  assert.equal(api.rebaseAffineTransform(transform,{dx:2,dy:1,confidence:.1}),null);
  assert.equal(api.rebaseAffineTransform(transform,{dx:90,dy:0,confidence:.9}),null);
});

test('affine calibration rejects collapsed and near-singular map transforms',()=>{
  const api=globalThis.NovaMinimapVision;
  const collapsed=[
    {sx:0,sy:0,tx:0,ty:0},{sx:1,sy:0,tx:1,ty:0},
    {sx:0,sy:1,tx:2,ty:0},{sx:1,sy:1,tx:3,ty:0}
  ];
  assert.equal(api.fitAffineTransform(collapsed),null);
  const nearlyCollapsed=[
    {sx:0,sy:0,tx:0,ty:0},{sx:1,sy:0,tx:1,ty:0},
    {sx:0,sy:1,tx:2,ty:.000001},{sx:1,sy:1,tx:3,ty:.000001}
  ];
  assert.equal(api.fitAffineTransform(nearlyCollapsed),null);
});
test('robust affine calibration requires four independent anchor pairs',()=>{
  const three=[
    {sx:0,sy:0,tx:.1,ty:.1},{sx:100,sy:0,tx:.8,ty:.1},
    {sx:0,sy:100,tx:.1,ty:.8}
  ];
  assert.equal(globalThis.NovaMinimapVision.estimateAffineRansac(three),null);
  const four=[...three,{sx:100,sy:100,tx:.8,ty:.8}];
  const fit=globalThis.NovaMinimapVision.estimateAffineRansac(four);
  assert.ok(fit);assert.equal(fit.inliers,4);
});
test('robust affine calibration rejects a mis-clicked landmark',()=>{
  const pairs=[
    {sx:0,sy:0,tx:.1,ty:.2},{sx:1,sy:0,tx:.8,ty:.2},
    {sx:0,sy:1,tx:.1,ty:.9},{sx:1,sy:1,tx:.8,ty:.9},
    {sx:.5,sy:.4,tx:.98,ty:.03}
  ];
  const t=globalThis.NovaMinimapVision.estimateAffineRansac(pairs,{threshold:.01});
  assert.ok(t);assert.equal(t.inliers,4);assert.equal(t.outliers,1);
  const p=globalThis.NovaMinimapVision.applyAffineTransform(t,{x:.5,y:.5});
  assert.ok(Math.abs(p.x-.45)<1e-8);assert.ok(Math.abs(p.y-.55)<1e-8);
});
test('robust affine calibration rejects insufficient consensus',()=>{
  const pairs=[
    {sx:0,sy:0,tx:0,ty:0},{sx:1,sy:0,tx:1,ty:1},
    {sx:0,sy:1,tx:1,ty:0},{sx:1,sy:1,tx:0,ty:1},
    {sx:.2,sy:.7,tx:.34,ty:.12},{sx:.8,sy:.3,tx:.09,ty:.88}
  ];
  assert.equal(globalThis.NovaMinimapVision.estimateAffineRansac(pairs,{threshold:.0001}),null);
});

test('rebases calibration for background rotation and scale',()=>{
  const api=globalThis.NovaMinimapVision;
  const t={a:.002,b:.0003,c:.1,d:-.0002,e:.003,f:.2};
  const old={x:63,y:47},world=api.applyAffineTransform(t,old);
  const motion={dx:4,dy:-3,scale:1.08,rotation:.12,confidence:.94};
  const next=api.rebaseAffineTransform(t,motion);
  assert.ok(next);
  const cs=motion.scale*Math.cos(motion.rotation),sn=motion.scale*Math.sin(motion.rotation);
  const current={x:cs*old.x-sn*old.y+motion.dx,y:sn*old.x+cs*old.y+motion.dy};
  const mapped=api.applyAffineTransform(next,current);
  assert.ok(Math.abs(mapped.x-world.x)<1e-10);
  assert.ok(Math.abs(mapped.y-world.y)<1e-10);
});
test('rebases calibration through negative rotation and zoom-out without world drift',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:.0018,b:-.0004,c:.17,d:.0003,e:.0022,f:.08};
  const oldPixel={x:31,y:74},oldWorld=api.applyAffineTransform(transform,oldPixel);
  const motion={dx:-3,dy:2,scale:.92,rotation:-.18,confidence:.91};
  const rebased=api.rebaseAffineTransform(transform,motion);
  assert.ok(rebased);
  const cs=motion.scale*Math.cos(motion.rotation),sn=motion.scale*Math.sin(motion.rotation);
  const current={x:cs*oldPixel.x-sn*oldPixel.y+motion.dx,y:sn*oldPixel.x+cs*oldPixel.y+motion.dy};
  const mapped=api.applyAffineTransform(rebased,current);
  assert.ok(Math.abs(mapped.x-oldWorld.x)<1e-10);
  assert.ok(Math.abs(mapped.y-oldWorld.y)<1e-10);
});
test('rejects excessive rotation or scale changes during calibration rebasing',()=>{
  const api=globalThis.NovaMinimapVision,t={a:1,b:0,c:0,d:0,e:1,f:0};
  assert.equal(api.rebaseAffineTransform(t,{dx:0,dy:0,scale:1,rotation:.8,confidence:.9}),null);
  assert.equal(api.rebaseAffineTransform(t,{dx:0,dy:0,scale:1.6,rotation:0,confidence:.9}),null);
});

test('fits frame similarity with translation, rotation and scale',()=>{
  const angle=.17,s=1.06,c=Math.cos(angle)*s,z=Math.sin(angle)*s,dx=5,dy=-4;
  const points=[[10,12],[70,15],[20,65],[78,72],[45,38]];
  const pairs=points.map(([x,y])=>({sx:x,sy:y,tx:c*x-z*y+dx,ty:z*x+c*y+dy}));
  const t=globalThis.NovaMinimapVision.fitSimilarityTransform(pairs);
  assert.ok(t);assert.ok(Math.abs(t.scale-s)<1e-10);assert.ok(Math.abs(t.rotation-angle)<1e-10);
  assert.ok(Math.abs(t.dx-dx)<1e-9);assert.ok(Math.abs(t.dy-dy)<1e-9);assert.ok(t.rms<1e-9);
});
test('similarity RANSAC removes a bad frame landmark track',()=>{
  const pairs=[[0,0],[60,0],[0,60],[60,60],[30,20]].map(([x,y])=>({sx:x,sy:y,tx:1.1*x+3,ty:1.1*y-2}));
  pairs.push({sx:28,sy:49,tx:110,ty:4});
  const t=globalThis.NovaMinimapVision.estimateSimilarityRansac(pairs,{threshold:.01});
  assert.ok(t);assert.equal(t.inliers,5);assert.equal(t.outliers,1);
});
test('rejects degenerate similarity tracks',()=>{
  assert.equal(globalThis.NovaMinimapVision.fitSimilarityTransform([{sx:1,sy:1,tx:2,ty:2},{sx:1,sy:1,tx:3,ty:3}]),null);
});

test('tracks textured minimap landmarks through translation, rotation and scale',()=>{
  const api=globalThis.NovaMinimapVision,w=120,h=112,prev=image(w,h),next=image(w,h);
  let seed=73;for(let y=0;y<h;y++)for(let x=0;x<w;x++){seed=(seed*1664525+1013904223)>>>0;const v=(seed>>>24);const i=(y*w+x)*4;prev.data[i]=prev.data[i+1]=prev.data[i+2]=v;prev.data[i+3]=255}
  const scale=1.035,angle=.055,cs=scale*Math.cos(angle),sn=scale*Math.sin(angle),cx=(w-1)/2,cy=(h-1)/2,dx=2,dy=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const qx=x-cx-dx,qy=y-cy-dy,sx=Math.round((cs*qx+sn*qy)/(scale*scale)+cx),sy=Math.round((-sn*qx+cs*qy)/(scale*scale)+cy);
    if(sx<0||sy<0||sx>=w||sy>=h)continue;const si=(sy*w+sx)*4,di=(y*w+x)*4;
    next.data[di]=prev.data[si];next.data[di+1]=prev.data[si+1];next.data[di+2]=prev.data[si+2];next.data[di+3]=255;
  }
  const motion=api.trackMinimapSimilarity(prev,next,{searchRadius:10,stride:12,minMatches:5,maxPatchError:38,ransacThreshold:3,minConfidence:.2});
  assert.ok(motion);assert.ok(Math.abs(motion.scale-scale)<.08);assert.ok(Math.abs(motion.rotation-angle)<.08);
  assert.ok(motion.inliers>=5);assert.ok(motion.confidence>=.2);
});
test('similarity tracker requires spatially distributed, two-dimensional support',()=>{
  const api=globalThis.NovaMinimapVision;
  const spread=[[12,12],[105,12],[12,98],[105,98],[58,54]].map(([sx,sy])=>({sx,sy}));
  assert.equal(api.hasSpatialCoverage(spread,120,112),true);
  const cluster=[[50,50],[54,51],[52,55],[57,53],[55,57],[51,56]].map(([sx,sy])=>({sx,sy}));
  assert.equal(api.hasSpatialCoverage(cluster,120,112),false);
  const line=[[10,10],[30,30],[50,50],[70,70],[90,90]].map(([sx,sy])=>({sx,sy}));
  assert.equal(api.hasSpatialCoverage(line,120,112),false);
});
test('similarity tracker rejects textureless frames',()=>{
  const api=globalThis.NovaMinimapVision;
  assert.equal(api.trackMinimapSimilarity(image(96,96),image(96,96)),null);
});


test('phone telemetry rejects stale, future, and out-of-order position packets',()=>{
  const api=globalThis.NovaMinimapVision;
  const current={capturedAt:5000,sourceId:'pc-a'};
  assert.equal(api.isFreshTelemetry({capturedAt:5100},current,5200,1800),true);
  assert.equal(api.isFreshTelemetry({capturedAt:4900},current,5200,1800),false);
  assert.equal(api.isFreshTelemetry({capturedAt:3300},null,5200,1800),false);
  assert.equal(api.isFreshTelemetry({capturedAt:5300},null,5200,1800),true,'small device clock skew should not reject a fresh frame');
  assert.equal(api.isFreshTelemetry({capturedAt:6201},null,5200,1800),false,'timestamps over one second in the future must be rejected');
  assert.equal(api.isFreshTelemetry({capturedAt:5100},null,5200,1800),true);
  assert.equal(api.isFreshTelemetry({capturedAt:3400},null,5200,1800),true);
  assert.equal(api.isFreshTelemetry({capturedAt:3399},null,5200,1800),false);
  assert.equal(api.isFreshTelemetry({sourceId:'legacy'},null,5200,1800),false);
});
test('phone telemetry requires an exact match with the PC source map image identity',()=>{
  const api=globalThis.NovaMinimapVision;
  const imageKey='map:zero-dam:sha256:abc';
  assert.equal(api.isTelemetryImageCompatible({coordinateImageKey:imageKey},imageKey),true);
  assert.equal(api.isTelemetryImageCompatible({coordinateImageKey:'map:zero-dam:sha256:old'},imageKey),false);
  assert.equal(api.isTelemetryImageCompatible({coordinateImageKey:''},imageKey),false);
  assert.equal(api.isTelemetryImageCompatible({},imageKey),false);
  assert.equal(api.isTelemetryImageCompatible({coordinateImageKey:imageKey},''),false);
});
test('telemetry is accepted only for the exact active map, floor, and coordinate image',()=>{
  const api=globalThis.NovaMinimapVision;
  const packet={map:'零号大坝',layerId:'admin-1f',coordinateImageKey:'image:zero:1'};
  assert.equal(api.isTelemetryForCurrentView(packet,'零号大坝','admin-1f','image:zero:1'),true);
  assert.equal(api.isTelemetryForCurrentView(packet,'长弓溪谷','admin-1f','image:zero:1'),false,'another map must be rejected');
  assert.equal(api.isTelemetryForCurrentView(packet,'零号大坝','admin-2f','image:zero:1'),false,'another floor must be rejected');
  assert.equal(api.isTelemetryForCurrentView(packet,'零号大坝','admin-1f','image:zero:2'),false,'another coordinate image must be rejected');
  assert.equal(api.isTelemetryForCurrentView({...packet,layerId:null},'零号大坝','','image:zero:1'),true,'base-map layer identity is normalized');
});

test('view changes clear stale PC live markers but preserve manual markers',()=>{
  const api=globalThis.NovaMinimapVision;
  assert.equal(api.clearLivePlayerOnViewChange({source:'PC游戏画面',sourceId:'pc-a',capturedAt:9000}),null);
  const manual={x:.4,y:.6,layerId:'floor-a'};
  assert.equal(api.clearLivePlayerOnViewChange(manual),manual,'manual player marker remains available after changing views');
  assert.equal(api.clearLivePlayerOnViewChange(null),null);
});
test('phone radar keeps one active PC telemetry source until it expires',()=>{
  const api=globalThis.NovaMinimapVision;
  const current={source:'PC游戏画面',sourceId:'pc-a',capturedAt:5000};
  assert.equal(api.shouldAcceptTelemetrySource({sourceId:'pc-a'},current,5200,1800),true,'same source may continue updating');
  assert.equal(api.shouldAcceptTelemetrySource({sourceId:'pc-b'},current,5200,1800),false,'a second live PC must not steal the marker');
  assert.equal(api.shouldAcceptTelemetrySource({sourceId:'pc-b'},current,6801,1800),true,'a replacement source may take over after expiry');
  assert.equal(api.shouldAcceptTelemetrySource({sourceId:'pc-b'},{x:.5,y:.5},5200,1800),true,'PC telemetry may replace a manually placed marker');
  assert.equal(api.shouldAcceptTelemetrySource({},current,5200,1800),false,'packets without a source identity must be rejected');
});
test('stale telemetry-lost events cannot erase a newer phone position',()=>{
  const api=globalThis.NovaMinimapVision;
  const current={sourceId:'pc-a',capturedAt:8000};
  assert.equal(api.isCurrentTelemetryLoss({sourceId:'pc-a',capturedAt:7900},current),false);
  assert.equal(api.isCurrentTelemetryLoss({sourceId:'pc-b',capturedAt:8100},current),false);
  assert.equal(api.isCurrentTelemetryLoss({sourceId:'pc-a',capturedAt:8000},current),true);
  assert.equal(api.isCurrentTelemetryLoss({sourceId:'pc-a',capturedAt:8100},current),true);
  assert.equal(api.isCurrentTelemetryLoss({sourceId:'pc-a',capturedAt:8100,map:'长弓溪谷'},current,'零号大坝',''),false,'a loss from another map must not clear the current marker');
  assert.equal(api.isCurrentTelemetryLoss({sourceId:'pc-a',capturedAt:8100,map:'零号大坝',layerId:'B1'},current,'零号大坝','1F'),false,'a loss from another floor must not clear the current marker');
});

test('position filter can require two consistent samples before the first live fix',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({requireInitialConfirmation:true,confirmRadius:.04,maxGapMs:1000});
  const first=filter.update({x:.4,y:.6,timestamp:1000});
  assert.equal(first.accepted,false);
  assert.equal(first.reason,'initial-pending');
  assert.equal(filter.update({x:.9,y:.1,timestamp:1180}).accepted,false,'a conflicting first candidate must not be promoted');
  const confirmed=filter.update({x:.91,y:.1,timestamp:1360});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
  assert.equal(confirmed.x,.91);
});

test('position filter smooths normal movement and rejects a one-frame jump',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.04,alpha:.5});
  const first=filter.update({x:.5,y:.5,timestamp:1000});
  assert.equal(first.accepted,true);
  const normal=filter.update({x:.54,y:.52,timestamp:1180});
  assert.equal(normal.accepted,true);
  assert.ok(normal.x>.5&&normal.x<.54);
  const jump=filter.update({x:.9,y:.9,timestamp:1360});
  assert.equal(jump.accepted,false);
  assert.ok(Math.hypot(jump.x-normal.x,jump.y-normal.y)<1e-9);
});
test('position filter rejects out-of-order samples without resetting its accepted position',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,alpha:.5});
  const first=filter.update({x:.3,y:.3,timestamp:2000});
  assert.equal(first.accepted,true);
  assert.equal(filter.update({x:.9,y:.9,timestamp:1900}),null);
  const next=filter.update({x:.34,y:.32,timestamp:2180});
  assert.equal(next.accepted,true);
  assert.ok(next.x>.3&&next.x<.34);
});

test('position filter never confirms a jump with duplicate or stale frame timestamps',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.05,alpha:.5});
  const first=filter.update({x:.2,y:.2,timestamp:1000});
  assert.equal(first.accepted,true);
  const pending=filter.update({x:.8,y:.8,timestamp:1180});
  assert.equal(pending.accepted,false);
  assert.equal(filter.update({x:.81,y:.8,timestamp:1180}),null,'duplicate frame timestamps must be rejected');
  assert.equal(filter.update({x:.81,y:.8,timestamp:1100}),null,'stale frame timestamps must be rejected');
  const confirmed=filter.update({x:.81,y:.8,timestamp:1360});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
});

test('position filter requires a newer frame to confirm reacquisition after a gap',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.05,maxGapMs:1000});
  filter.update({x:.2,y:.2,timestamp:1000});
  const pending=filter.update({x:.8,y:.8,timestamp:2200});
  assert.equal(pending.reason,'reacquire-pending');
  assert.equal(filter.update({x:.81,y:.8,timestamp:2200}),null);
  const confirmed=filter.update({x:.81,y:.8,timestamp:2380});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
});

test('position filter discards a pending reacquisition candidate after invalid telemetry',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.05,maxGapMs:1000});
  assert.equal(filter.update({x:.2,y:.2,timestamp:1000}).accepted,true);
  const pending=filter.update({x:.8,y:.8,timestamp:2200});
  assert.equal(pending.reason,'reacquire-pending');
  assert.equal(filter.update({x:1.2,y:.8,timestamp:2300}),null,'out-of-range telemetry must be rejected');
  const firstFresh=filter.update({x:.81,y:.8,timestamp:2380});
  assert.equal(firstFresh.accepted,false,'a sample after invalid telemetry must not confirm the pre-error candidate');
  assert.equal(firstFresh.reason,'reacquire-pending');
  const confirmed=filter.update({x:.82,y:.8,timestamp:2560});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
  assert.equal(confirmed.x,.82);
});

test('position filter confirms a sustained relocation and resets after signal loss',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.05,alpha:.5});
  filter.update({x:.2,y:.2,timestamp:1000});
  assert.equal(filter.update({x:.7,y:.7,timestamp:1180}).accepted,false);
  const confirmed=filter.update({x:.71,y:.7,timestamp:1360});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
  assert.equal(confirmed.x,.71,'confirmed relocation should snap to the latest stable sample');
  assert.equal(confirmed.y,.7,'confirmed relocation should not lag behind the latest stable sample');
  filter.reset();
  const fresh=filter.update({x:.95,y:.95,timestamp:1540});
  assert.equal(fresh.accepted,true);
});



test('position filter requires two consistent samples to reacquire after a tracking gap',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.05,alpha:.5,maxGapMs:1000});
  const first=filter.update({x:.2,y:.2,timestamp:1000});
  assert.equal(first.accepted,true);
  const stale=filter.update({x:.8,y:.8,timestamp:2200});
  assert.equal(stale.accepted,false);
  assert.equal(stale.reason,'reacquire-pending');
  const confirmed=filter.update({x:.81,y:.8,timestamp:2380});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
  assert.equal(confirmed.x,.81);
});

test('rejects thin line and sparse bright speckles in the center ROI',()=>{
  const api=globalThis.NovaMinimapVision;
  const line=image();for(let y=53;y<=67;y++)pixel(line,80,y);
  assert.equal(api.detectPlayerArrow(line),null);
  const speckles=image();for(const [x,y] of [[77,56],[80,57],[83,59],[78,63],[82,65],[80,68]])pixel(speckles,x,y);
  assert.equal(api.detectPlayerArrow(speckles),null);
});
test('rejects large bright text-like block away from the player marker',()=>{
  const img=image();
  for(let y=50;y<70;y++)for(let x=91;x<108;x++)pixel(img,x,y);
  assert.equal(globalThis.NovaMinimapVision.detectPlayerArrow(img),null);
});
test('keeps a compact triangular marker candidate',()=>{
  const img=image();triangle(img,'up');
  const result=globalThis.NovaMinimapVision.detectPlayerArrow(img);
  assert.ok(result);assert.ok(result.area>=5);assert.ok(result.confidence>0);
});

test('transforms compass headings through the map affine basis without a 90-degree offset',()=>{
  const api=globalThis.NovaMinimapVision;
  const identity={a:1,b:0,d:0,e:1};
  for(const [heading,expected] of [[0,0],[90,90],[180,180],[270,270]]){
    const actual=api.transformHeading(identity,heading);
    assert.ok(Math.abs(((actual-expected+540)%360)-180)<1e-8);
  }
});
test('transforms compass headings through a rotated map calibration',()=>{
  const api=globalThis.NovaMinimapVision;
  const angle=Math.PI/2,rotated={a:Math.cos(angle),b:-Math.sin(angle),d:Math.sin(angle),e:Math.cos(angle)};
  assert.ok(Math.abs(api.transformHeading(rotated,0)-90)<1e-8);
  assert.ok(Math.abs(api.transformHeading(rotated,90)-180)<1e-8);
});
test('transforms compass headings through non-uniform affine scale and shear',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:1.7,b:.35,d:-.2,e:.8};
  for(const heading of [0,37,90,181,270]){
    const angle=heading*Math.PI/180,vx=Math.sin(angle),vy=-Math.cos(angle);
    const x=transform.a*vx+transform.b*vy,y=transform.d*vx+transform.e*vy;
    const expected=(Math.atan2(x,-y)*180/Math.PI+360)%360;
    const actual=api.transformHeading(transform,heading);
    assert.ok(Math.abs(((actual-expected+540)%360)-180)<1e-8,'heading '+heading+' must follow the full affine basis');
  }
});
test('heading filter smooths across the zero-degree boundary',()=>{
  const filter=globalThis.NovaMinimapVision.createHeadingFilter({alpha:.5});
  assert.equal(filter.update(359),359);
  const wrapped=filter.update(1);
  assert.ok(wrapped<1||wrapped>359);
  const turned=filter.update(91);
  assert.ok(turned>0&&turned<wrapped+91);
  filter.reset();
  assert.equal(filter.update(180),180);
});

test('motion continuity guard tolerates a brief tracking miss and recovers',()=>{
  const guard=globalThis.NovaMinimapVision.createMotionContinuityGuard({maxFailures:3,maxFailureMs:900});
  assert.equal(guard.update({dx:2,dy:1,confidence:.8},1000).accepted,true);
  assert.equal(guard.update(null,1180).invalidate,false);
  assert.equal(guard.update({dx:3,dy:1,confidence:.75},1360).accepted,true);
  assert.equal(guard.update(null,1540).invalidate,false);
});
test('motion continuity guard invalidates calibration after sustained tracking loss',()=>{
  const guard=globalThis.NovaMinimapVision.createMotionContinuityGuard({maxFailures:3,maxFailureMs:900});
  guard.update({dx:1,dy:1,confidence:.8},1000);
  assert.equal(guard.update(null,1180).invalidate,false);
  assert.equal(guard.update(null,1360).invalidate,false);
  const lost=guard.update(null,1540);
  assert.equal(lost.invalidate,true);
  assert.equal(guard.update(null,1720).invalidate,false);
  assert.equal(guard.update({dx:1,dy:0,confidence:.9},1900).accepted,true);
});
test('motion continuity guard invalidates after elapsed loss time even below failure count',()=>{
  const guard=globalThis.NovaMinimapVision.createMotionContinuityGuard({maxFailures:8,maxFailureMs:900});
  assert.equal(guard.update({dx:1,dy:0,confidence:.9},1000).accepted,true);
  assert.equal(guard.update(null,1200).invalidate,false);
  assert.equal(guard.update(null,1650).invalidate,false);
  assert.equal(guard.update(null,2101).invalidate,true);
  assert.equal(guard.update(null,2050).invalidate,false);
  assert.equal(guard.update({dx:0,dy:1,confidence:.9},2200).accepted,true);
});

test('motion continuity guard rejects low confidence and implausible transforms',()=>{
  const guard=globalThis.NovaMinimapVision.createMotionContinuityGuard();
  assert.equal(guard.update({dx:1,dy:1,confidence:.2},1000).accepted,false);
  assert.equal(guard.update({dx:30,dy:0,confidence:.9},1180).accepted,false);
  assert.equal(guard.update({dx:1,dy:0,scale:1.8,confidence:.9},1360).accepted,false);
  assert.equal(guard.update({dx:1,dy:0,confidence:.9,rms:3.2},1540).accepted,false,'high-residual similarity fits must not rebase calibration');
  assert.equal(guard.update({dx:1,dy:0,confidence:.9,rms:1.2},1720).accepted,true,'low-residual similarity fits remain eligible');
});



test('holdout calibration validation checks independent distributed landmarks',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:1/320,b:0,c:0,d:0,e:1/180,f:0};
  const holdout=[[16,12,.05,.0666667],[304,12,.95,.0666667],[16,168,.05,.9333333],[304,168,.95,.9333333]]
    .map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  const report=api.validateAffineHoldout(transform,holdout,{sourceWidth:320,sourceHeight:180});
  assert.equal(report.valid,true);
  assert.equal(report.reason,'ok');
  assert.equal(report.count,4);
  assert.ok(report.p95<.001);
});
test('holdout validation never permits fewer than four points, even if caller requests three',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:1/320,b:0,c:0,d:0,e:1/180,f:0};
  const points=[[16,12,.05,.0667],[304,12,.95,.0667],[16,168,.05,.9333]]
    .map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  const report=api.validateAffineHoldout(transform,points,{sourceWidth:320,sourceHeight:180,minPoints:3});
  assert.equal(report.valid,false);
  assert.equal(report.reason,'insufficient-validation-points');
  assert.equal(report.required,4);
});

test('holdout validation rejects a calibration that fits training anchors but misses an independent point',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:1/320,b:0,c:0,d:0,e:1/180,f:0};
  const holdout=[[16,12,.05,.0667],[304,12,.95,.0667],[16,168,.05,.9333],[304,168,.72,.30]]
    .map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  const report=api.validateAffineHoldout(transform,holdout,{sourceWidth:320,sourceHeight:180});
  assert.equal(report.valid,false);
  assert.equal(report.reason,'holdout-error-exceeded');
  assert.ok(report.maximum>.04);
});
test('holdout validation fails closed for too few points, narrow coverage, and out-of-bounds points',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:1/320,b:0,c:0,d:0,e:1/180,f:0};
  const corners=[[16,12,.05,.0667],[304,12,.95,.0667],[16,168,.05,.9333],[304,168,.95,.9333]]
    .map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  assert.equal(api.validateAffineHoldout(transform,corners.slice(0,3),{sourceWidth:320,sourceHeight:180}).reason,'insufficient-validation-points');
  const narrow=[[140,80,.4,.4],[160,82,.5,.4],[150,100,.45,.5],[170,102,.55,.5]];
  assert.equal(api.validateAffineHoldout(transform,narrow.map(([sx,sy,tx,ty])=>({sx,sy,tx,ty})),{sourceWidth:320,sourceHeight:180}).reason,'insufficient-spatial-coverage');
  const outside=corners.slice();outside[0]={...outside[0],sx:-1};
  assert.equal(api.validateAffineHoldout(transform,outside,{sourceWidth:320,sourceHeight:180}).reason,'point-out-of-bounds');
});

test('calibration requires distributed anchors across both minimap and world map',()=>{
  const api=globalThis.NovaMinimapVision;
  const spread=[[20,15,.08,.12],[290,18,.88,.16],[24,160,.12,.88],[285,155,.86,.84]].map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  assert.equal(api.hasCalibrationCoverage(spread,320,180),true);
  const cluster=[[250,130,.78,.72],[270,132,.82,.74],[258,148,.80,.78],[280,150,.84,.80]].map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  assert.equal(api.hasCalibrationCoverage(cluster,320,180),false);
  const line=[[20,20,.1,.1],[100,65,.35,.35],[190,110,.65,.65],[285,160,.9,.9]].map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  assert.equal(api.hasCalibrationCoverage(line,320,180),false);
  const targetCluster=[[20,15,.50,.50],[290,18,.52,.50],[24,160,.50,.52],[285,155,.52,.52]].map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  assert.equal(api.hasCalibrationCoverage(targetCluster,320,180),false);
  const outsideSource=[[ -2,15,.08,.12],[290,18,.88,.16],[24,160,.12,.88],[285,155,.86,.84]].map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  assert.equal(api.hasCalibrationCoverage(outsideSource,320,180),false,'anchors outside the minimap capture must be rejected');
  const outsideTarget=[[20,15,-.02,.12],[290,18,.88,.16],[24,160,.12,.88],[285,155,.86,.84]].map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  assert.equal(api.hasCalibrationCoverage(outsideTarget,320,180),false,'anchors outside normalized map bounds must be rejected');
});

function greenDisc(img,cx,cy,radius=7){
  for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
    if(x*x+y*y>radius*radius)continue;
    const i=((cy+y)*img.width+(cx+x))*4;
    img.data[i]=30;img.data[i+1]=220;img.data[i+2]=55;img.data[i+3]=255;
  }
}
test('green player badge detector finds one compact centered marker without inventing heading',()=>{
  const api=globalThis.NovaMinimapVision,img=image();
  greenDisc(img,80,60);
  const result=api.detectGreenPlayerMarker(img);
  assert.ok(result);
  assert.equal(result.detected,true);
  assert.ok(Math.abs(result.x-.5)<.02);
  assert.ok(Math.abs(result.y-.5)<.02);
  assert.equal(result.heading,null,'a compass heading is not fabricated without a pointer');
  assert.equal(api.isReliableHeading(result),false);
});
test('green player badge detector fails closed on two equally plausible centered candidates',()=>{
  const api=globalThis.NovaMinimapVision,img=image();
  greenDisc(img,75,60);greenDisc(img,85,60);
  assert.equal(api.detectGreenPlayerMarker(img),null);
});
test('green player badge detector rejects non-green and oversized HUD blocks',()=>{
  const api=globalThis.NovaMinimapVision,plain=image(),block=image();
  for(let y=53;y<=67;y++)for(let x=73;x<=87;x++){
    const i=(y*plain.width+x)*4;plain.data[i]=245;plain.data[i+1]=245;plain.data[i+2]=245;plain.data[i+3]=255;
  }
  for(let y=45;y<75;y++)for(let x=65;x<95;x++){
    const i=(y*block.width+x)*4;block.data[i]=20;block.data[i+1]=230;block.data[i+2]=40;block.data[i+3]=255;
  }
  assert.equal(api.detectGreenPlayerMarker(plain),null);
  assert.equal(api.detectGreenPlayerMarker(block),null);
});

test('position filter does not confirm a relocation across an invalid telemetry frame',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.05,alpha:.5});
  const first=filter.update({x:.2,y:.2,timestamp:1000});
  assert.equal(first.accepted,true);
  const pending=filter.update({x:.8,y:.8,timestamp:1180});
  assert.equal(pending.accepted,false);
  assert.equal(filter.update({x:1.2,y:.8,timestamp:1270}),null,'out-of-range telemetry must be rejected');
  const afterInvalid=filter.update({x:.81,y:.8,timestamp:1360});
  assert.equal(afterInvalid.accepted,false,'the first valid frame after corruption must only start a new candidate');
  assert.equal(afterInvalid.reason,'jump-pending');
  const confirmed=filter.update({x:.82,y:.8,timestamp:1540});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
});
test('position filter restarts a pending relocation after a long confirmation gap',()=>{
  const filter=globalThis.NovaMinimapVision.createPositionFilter({maxStep:.12,confirmRadius:.05,alpha:.5,maxGapMs:500});
  filter.update({x:.2,y:.2,timestamp:1000});
  assert.equal(filter.update({x:.8,y:.8,timestamp:1180}).accepted,false);
  const afterGap=filter.update({x:.81,y:.8,timestamp:1800});
  assert.equal(afterGap.accepted,false);
  assert.equal(afterGap.reason,'reacquire-pending','a gap beyond maxGapMs must restart position reacquisition');
  const confirmed=filter.update({x:.82,y:.8,timestamp:1980});
  assert.equal(confirmed.accepted,true);
  assert.equal(confirmed.confirmed,true);
});

test('holdout validation rejects more than twenty points before coverage analysis',()=>{
  const api=globalThis.NovaMinimapVision;
  const transform={a:1/320,b:0,c:0,d:0,e:1/180,f:0};
  const corners=[[16,12,.05,.0667],[304,12,.95,.0667],[16,168,.05,.9333],[304,168,.95,.9333]]
    .map(([sx,sy,tx,ty])=>({sx,sy,tx,ty}));
  const report=api.validateAffineHoldout(transform,[...corners,...corners,...corners,...corners,...corners,...corners],{sourceWidth:320,sourceHeight:180});
  assert.equal(report.valid,false);
  assert.equal(report.reason,'too-many-validation-points');
  assert.equal(report.count,24);
  assert.equal(report.maximum,20);
});
