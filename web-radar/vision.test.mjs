import test from 'node:test';
import assert from 'node:assert/strict';
import '../vision.js';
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
