import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(ROOT, 'maps', 'layers.manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.layers) || !manifest.layers.length) {
  throw new Error('Invalid layer manifest: expected schemaVersion 1 and a non-empty layers array');
}
const maps = new Set(['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站']);
const ids = new Set(), images = new Set();
function webpDimensions(buffer) {
  if (buffer.length < 30 || buffer.toString('ascii',0,4)!=='RIFF' || buffer.toString('ascii',8,12)!=='WEBP') {
    throw new Error('not a WebP RIFF file');
  }
  const riffSize=buffer.readUInt32LE(4);
  const riffEnd=riffSize+8;
  if(riffSize<4 || riffEnd!==buffer.length) throw new Error('WebP RIFF length does not match file length');
  let offset=12;
  while(offset<riffEnd) {
    if(offset+8>riffEnd) throw new Error('incomplete WebP chunk header');
    const kind=buffer.toString('ascii',offset,offset+4);
    const size=buffer.readUInt32LE(offset+4);
    const start=offset+8;
    const nextOffset=start+size+(size&1);
    if(nextOffset>riffEnd) throw new Error('truncated WebP chunk or missing padding '+kind);
    let dimensions=null;
    if(kind==='VP8X' && size>=10) dimensions={width:1+buffer.readUIntLE(start+4,3),height:1+buffer.readUIntLE(start+7,3)};
    if(kind==='VP8 ' && size>=10 && buffer[start+3]===0x9d && buffer[start+4]===0x01 && buffer[start+5]===0x2a) {
      dimensions={width:buffer.readUInt16LE(start+6)&0x3fff,height:buffer.readUInt16LE(start+8)&0x3fff};
    }
    if(kind==='VP8L' && size>=5 && buffer[start]===0x2f) {
      const b1=buffer[start+2],b2=buffer[start+3],b3=buffer[start+4];
      dimensions={width:1+buffer[start+1]+((b1&0x3f)<<8),height:1+((b1>>6)|(b2<<2)|((b3&0x0f)<<10))};
    }
    if(dimensions) {
      if(!Number.isInteger(dimensions.width)||dimensions.width<1||!Number.isInteger(dimensions.height)||dimensions.height<1) throw new Error('invalid WebP dimensions');
      return dimensions;
    }
    offset=nextOffset;
  }
  throw new Error('WebP dimensions not found');
}
let present=0,missing=0;
for(const layer of manifest.layers) {
  if(!layer || typeof layer.id!=='string' || !layer.id || ids.has(layer.id)) throw new Error('Missing or duplicate layer id');
  ids.add(layer.id);
  if(!maps.has(layer.map) || typeof layer.building!=='string' || typeof layer.floor!=='string') throw new Error(layer.id+': invalid map/building/floor metadata');
  if(typeof layer.image!=='string' || !layer.image.startsWith('/maps/layers/') || path.basename(layer.image)!==layer.image.slice('/maps/layers/'.length) || images.has(layer.image)) throw new Error(layer.id+': unsafe or duplicate image path');
  images.add(layer.image);
  if(!Number.isInteger(layer.width)||layer.width<1||!Number.isInteger(layer.height)||layer.height<1) throw new Error(layer.id+': invalid declared dimensions');
  if(!/^[a-f0-9]{64}$/.test(layer.sha256||'')) throw new Error(layer.id+': invalid SHA-256');
  if(layer.calibration!=='PENDING') throw new Error(layer.id+': calibration must remain PENDING until verified');
  const file=path.join(ROOT,'maps','layers',path.basename(layer.image));
  if(!fs.existsSync(file)) { missing++; console.warn('MISSING  '+layer.id+' ('+layer.map+' / '+layer.building+' / '+layer.floor+')'); continue; }
  const data=fs.readFileSync(file),actual=webpDimensions(data),hash=crypto.createHash('sha256').update(data).digest('hex');
  if(actual.width!==layer.width||actual.height!==layer.height) throw new Error(layer.id+': expected '+layer.width+'x'+layer.height+', got '+actual.width+'x'+actual.height);
  if(hash!==layer.sha256) throw new Error(layer.id+': SHA-256 mismatch; source image changed');
  present++; console.log('OK       '+layer.id+' '+actual.width+'x'+actual.height);
}
console.log('Layer audit: '+present+'/'+manifest.layers.length+' image files present; '+missing+' pending.');
if(missing) console.warn('Missing image binaries are not bundled yet. Do not treat these layers as calibrated.');
const strict = process.argv.includes('--strict');
if (missing && strict) {
  console.error('STRICT AUDIT FAILED: all registered floor-layer image binaries must be bundled.');
  process.exitCode = 1;
}
