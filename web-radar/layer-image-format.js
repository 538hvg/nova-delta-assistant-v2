import path from 'node:path';
import { webpDimensions } from './webp-container.js';

export function imageFormat(data, file = 'image') {
  if (!Buffer.isBuffer(data)) throw new TypeError(file + ': image data must be a Buffer');
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (data.length >= 29 && data.subarray(0, 8).equals(pngSignature) &&
      data.readUInt32BE(8) === 13 && data.toString('ascii', 12, 16) === 'IHDR') return 'PNG';
  if (data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'WebP';
  throw new Error(file + ': unsupported image encoding (expected PNG or WebP)');
}

export function imageDimensions(data, file = 'image') {
  const format = imageFormat(data, file);
  if (format === 'PNG') {
    const width = data.readUInt32BE(16), height = data.readUInt32BE(20);
    if (!width || !height) throw new Error(file + ': invalid PNG dimensions');
    return { width, height, format };
  }
  return { ...webpDimensions(data), format };
}

export function assertImageExtensionMatchesFormat(file, format) {
  const expected = format === 'PNG' ? '.png' : format === 'WebP' ? '.webp' : null;
  if (!expected) throw new Error(file + ': unsupported declared image format ' + format);
  const actual = path.extname(file).toLowerCase();
  if (actual !== expected) throw new Error(file + ': image bytes are ' + format + ' but file extension is ' + (actual || '(none)') + ' (expected ' + expected + ')');
  return true;
}
