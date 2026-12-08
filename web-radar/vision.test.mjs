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
      : dir==='right' ? x>=-5&&x<=7&&Math.abs(y)<=Math.floor((x+6)*.42)
      : x<=5&&x>=-7&&Math.abs(y)<=Math.floor((x+8)*.42);
    if(inside)pixel(img,cx+x,cy+y);
  }
}
test('detects a bright player-arrow candidate near minimap center',()=>{
  const img=image();triangle(img,'up');
  const result=globalThis.NovaMinimapVision.detectPlayerArrow(img);
  assert.ok(result);assert.ok(result.area>=5);assert.ok(result.confidence>0);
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
