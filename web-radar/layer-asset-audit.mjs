import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { imageDimensions, assertImageExtensionMatchesFormat } from './layer-image-format.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(ROOT, 'maps', 'layers.manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.layers) || manifest.layers.length < 24) {
  throw new Error(`Invalid layer manifest: expected schemaVersion 1 and at least 24 registered layers, found ${Array.isArray(manifest.layers) ? manifest.layers.length : 'non-array'}`);
}
const maps = new Set(['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站']);
const ids = new Set(), images = new Set();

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
  const data=fs.readFileSync(file),actual=imageDimensions(data,file),hash=crypto.createHash('sha256').update(data).digest('hex');
  try { assertImageExtensionMatchesFormat(file, actual.format); }
  catch (error) { throw new Error(layer.id+': '+error.message); }
  if(actual.width!==layer.width||actual.height!==layer.height) throw new Error(layer.id+': expected '+layer.width+'x'+layer.height+', got '+actual.width+'x'+actual.height);
  if(hash!==layer.sha256) throw new Error(layer.id+': SHA-256 mismatch; source image changed');
  present++; console.log('OK       '+layer.id+' '+actual.format+' '+actual.width+'x'+actual.height);
}
console.log('Layer audit: '+present+'/'+manifest.layers.length+' image files present; '+missing+' pending.');
if(missing) console.warn('Missing image binaries are not bundled yet. Do not treat these layers as calibrated.');
const strict = process.argv.includes('--strict');
if (missing && strict) {
  console.error('STRICT AUDIT FAILED: all registered floor-layer image binaries must be bundled.');
  process.exitCode = 1;
}
