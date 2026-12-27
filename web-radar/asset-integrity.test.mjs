import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { inspectImageAsset } from './asset-integrity.js';

function jpeg(width, height) {
  return Buffer.from([
    0xff,0xd8, 0xff,0xc0, 0x00,0x0b, 0x08,
    (height >> 8) & 255, height & 255,
    (width >> 8) & 255, width & 255,
    0x03,0x01,0x11,0x00
  ]);
}
function png(width, height) {
  const data=Buffer.alloc(29);
  data.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
  data.writeUInt32BE(13,8); data.write('IHDR',12,'ascii');
  data.writeUInt32BE(width,16); data.writeUInt32BE(height,20);
  return data;
}
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const base=jpeg(4096,4096);
const ok=inspectImageAsset(base,'map.jpg',{width:4096,height:4096,sha256:hash(base)});
assert.deepEqual({width:ok.width,height:ok.height,format:ok.format,integrity:ok.integrity},
  {width:4096,height:4096,format:'JPEG',integrity:true});
assert.equal(ok.hashMatches,true);
assert.equal(ok.sizeMatches,true);
assert.equal(inspectImageAsset(base,'map.jpg',{width:2048,height:4096,sha256:hash(base)}).integrity,false);
assert.equal(inspectImageAsset(base,'map.jpg',{width:4096,height:4096,sha256:'0'.repeat(64)}).integrity,false);
assert.equal(inspectImageAsset(base,'map.jpg',{width:4096,height:4096}).integrity,false);
import { classifyImageAssetIntegrity } from './asset-integrity.js';
assert.equal(classifyImageAssetIntegrity(inspectImageAsset(base,'map.jpg',{width:2048,height:4096})), 'mismatch');
assert.equal(classifyImageAssetIntegrity(inspectImageAsset(base,'map.jpg',{width:4096,height:4096})), 'unverified');
assert.equal(classifyImageAssetIntegrity(inspectImageAsset(base,'map.jpg',{width:4096,height:4096,sha256:'0'.repeat(64)}),{sha256:'0'.repeat(64)}), 'mismatch');
assert.equal(classifyImageAssetIntegrity(ok,{sha256:hash(base)}), 'verified');
const floor=png(1200,900);
assert.equal(inspectImageAsset(floor,'floor.png',{width:1200,height:900,sha256:hash(floor)}).integrity,true);
assert.throws(()=>inspectImageAsset(floor,'floor.jpg',{width:1200,height:900,sha256:hash(floor)}),/extension is/);
assert.throws(()=>inspectImageAsset(Buffer.from('bad'),'map.jpg',{width:1,height:1,sha256:hash(Buffer.from('bad'))}),/JPEG SOI/);
assert.throws(()=>inspectImageAsset(Buffer.from('bad'),'floor.webp',{width:1,height:1,sha256:hash(Buffer.from('bad'))}),/unsupported image encoding/);
console.log('Asset integrity tests passed: JPEG/PNG dimensions, hashes, and extension checks.');
