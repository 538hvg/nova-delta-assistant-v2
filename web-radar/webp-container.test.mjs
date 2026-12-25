import assert from 'node:assert/strict';
import { webpDimensions } from './webp-container.js';
function makeWebp(payload,pad=true) {
  const h=Buffer.alloc(8); h.write('VP8L',0,'ascii'); h.writeUInt32LE(payload.length,4);
  const body=Buffer.concat([h,payload,(payload.length&1)&&pad?Buffer.from([0]):Buffer.alloc(0)]);
  const head=Buffer.alloc(12); head.write('RIFF',0,'ascii'); head.write('WEBP',8,'ascii'); head.writeUInt32LE(4+body.length,4);
  return Buffer.concat([head,body]);
}
function vp8l(w,h) {
  const p=Buffer.alloc(5); p[0]=0x2f; w--; h--;
  p[1]=w&255; p[2]=((w>>8)&63)|((h&3)<<6); p[3]=(h>>2)&255; p[4]=(h>>10)&15; return p;
}
assert.deepEqual(webpDimensions(makeWebp(vp8l(640,480))),{width:640,height:480});
const truncated=makeWebp(vp8l(1,1)); truncated.writeUInt32LE(0xffffffff,16);
assert.throws(()=>webpDimensions(truncated),/truncated WebP chunk/);
assert.throws(()=>webpDimensions(makeWebp(vp8l(1,1)).subarray(0,-1)),/RIFF length/);
assert.throws(()=>webpDimensions(makeWebp(vp8l(1,1),false)),/truncated WebP chunk or missing padding/);
console.log('WebP RIFF parser tests passed.');
