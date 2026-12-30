import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(ROOT, 'maps', 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const entries = Object.entries(manifest.maps || {});
if (entries.length !== 6) throw new Error(`Expected six map entries, found ${entries.length}`);

function jpegDimensions(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error('not a JPEG file (missing SOI marker)');
  }
  const sof = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) { offset++; continue; }
    while (offset < buffer.length && buffer[offset] === 0xff) offset++;
    const marker = buffer[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > buffer.length) break;
    const length = buffer.readUInt16BE(offset);
    if (length < 2 || offset + length > buffer.length) break;
    if (sof.has(marker)) {
      if (length < 7) throw new Error('invalid JPEG frame header');
      return { width: buffer.readUInt16BE(offset + 5), height: buffer.readUInt16BE(offset + 3) };
    }
    offset += length;
  }
  throw new Error('JPEG frame dimensions not found');
}

let present = 0;
const missing = [];
const unhashed = [];
for (const [name, entry] of entries) {
  if (typeof entry.image !== 'string' || !entry.image.startsWith('/maps/') ||
      path.basename(entry.image) !== entry.image.slice('/maps/'.length)) {
    throw new Error(name + ': unsafe or invalid manifest image path');
  }
  const extension = path.extname(entry.image).toLowerCase();
  if (!['.jpg', '.jpeg'].includes(extension)) {
    throw new Error(`${name}: basemap path must use a JPEG extension`);
  }
  const file = path.join(ROOT, 'maps', path.basename(entry.image));
  if (!fs.existsSync(file)) {
    missing.push(name);
    console.warn(`MISSING  ${name}: ${entry.image}`);
    continue;
  }
  const data = fs.readFileSync(file);
  const actual = jpegDimensions(data);
  if (actual.width !== entry.width || actual.height !== entry.height) {
    throw new Error(`${name}: manifest says ${entry.width}x${entry.height}, file is ${actual.width}x${actual.height}`);
  }
  if (typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256)) {
    unhashed.push(name);
    console.warn(`NO HASH  ${name}: manifest has no valid SHA-256; image identity is not pinned`);
  } else {
    const digest = crypto.createHash('sha256').update(data).digest('hex');
    if (digest !== entry.sha256) throw new Error(`${name}: SHA-256 mismatch; image identity changed`);
  }
  present++;
  console.log(`OK       ${name}: ${actual.width}x${actual.height}`);
}
console.log(`Map asset audit: ${present}/${entries.length} basemaps present; ${missing.length} missing; ${unhashed.length} without pinned SHA-256.`);
if (missing.length || unhashed.length) {
  console.warn('Use the original authorized basemap images and pin each exact file SHA-256 in manifest.json.');
  if (process.argv.includes('--strict')) {
    console.error('STRICT AUDIT FAILED: all six full-map JPEGs must be present, dimension-matched, and SHA-256-pinned before release.');
    process.exitCode = 1;
  }
}
