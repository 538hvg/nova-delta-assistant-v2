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
