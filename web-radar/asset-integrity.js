import crypto from 'node:crypto';
import path from 'node:path';
import { imageDimensions, assertImageExtensionMatchesFormat } from './layer-image-format.js';

function jpegDimensions(data, file) {
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) {
    throw new Error(file + ': invalid JPEG SOI marker');
  }
  const sof = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  let offset = 2;
  while (offset + 4 <= data.length) {
    if (data[offset] !== 0xff) { offset++; continue; }
    while (offset < data.length && data[offset] === 0xff) offset++;
    const marker = data[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > data.length) break;
    const length = data.readUInt16BE(offset);
    if (length < 2 || offset + length > data.length) break;
    if (sof.has(marker)) {
      if (length < 7) throw new Error(file + ': invalid JPEG frame header');
      const width = data.readUInt16BE(offset + 5);
      const height = data.readUInt16BE(offset + 3);
      if (!width || !height) throw new Error(file + ': invalid JPEG dimensions');
      return { width, height, format:'JPEG' };
    }
    offset += length;
  }
  throw new Error(file + ': JPEG dimensions not found');
}

export function inspectImageAsset(data, filename, expected = {}) {
  if (!Buffer.isBuffer(data)) throw new TypeError(filename + ': image data must be a Buffer');
  const extension = path.extname(filename).toLowerCase();
  let dimensions;
  const isJpeg = data.length >= 2 && data[0] === 0xff && data[1] === 0xd8;
  if (isJpeg) {
    dimensions = jpegDimensions(data, filename);
    if (extension !== '.jpg' && extension !== '.jpeg') {
      throw new Error(filename + ': image bytes are JPEG but file extension is ' + (extension || '(none)') + ' (expected .jpg or .jpeg)');
    }
  } else {
    const looksLikePng = data.length >= 8 && data[0] === 0x89 && data.toString('ascii', 1, 4) === 'PNG';
    const looksLikeWebp = data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
    if ((extension === '.jpg' || extension === '.jpeg') && !looksLikePng && !looksLikeWebp) {
      dimensions = jpegDimensions(data, filename);
    } else {
      dimensions = imageDimensions(data, filename);
      assertImageExtensionMatchesFormat(filename, dimensions.format);
    }
  }
  const sizeMatches = Number.isSafeInteger(expected.width) && Number.isSafeInteger(expected.height) &&
    dimensions.width === expected.width && dimensions.height === expected.height;
  const digest = crypto.createHash('sha256').update(data).digest('hex');
  const hashMatches = typeof expected.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(expected.sha256) &&
    digest === expected.sha256.toLowerCase();
  return {
    width: dimensions.width,
    height: dimensions.height,
    format: dimensions.format,
    sha256: digest,
    sizeMatches,
    hashMatches,
    integrity: sizeMatches && hashMatches
  };
}

export function classifyImageAssetIntegrity(inspected, expected = {}) {
  if (!inspected || inspected.sizeMatches !== true) return 'mismatch';
  const hashPinned = typeof expected.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(expected.sha256);
  if (!hashPinned) return 'unverified';
  return inspected.hashMatches === true ? 'verified' : 'mismatch';
}
