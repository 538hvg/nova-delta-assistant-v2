import path from 'node:path';
import { webpDimensions } from './webp-container.js';

export function imageFormat(data, file = 'image') {
  if (!Buffer.isBuffer(data)) throw new TypeError(file + ': image data must be a Buffer');
  if (data.length >= 24 && data[0] === 0x89 && data.toString('ascii', 1, 4) === 'PNG') return 'PNG';
  if (data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'WebP';
  throw new Error(file + ': unsupported image encoding (expected PNG or WebP)');
}

export function imageDimensions(data, file = 'image') {
  const format = imageFormat(data, file);
  if (format === 'PNG') return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), format };
  return { ...webpDimensions(data), format };
}

export function assertImageExtensionMatchesFormat(file, format) {
  const expected = format === 'PNG' ? '.png' : format === 'WebP' ? '.webp' : null;
  if (!expected) throw new Error(file + ': unsupported declared image format ' + format);
  const actual = path.extname(file).toLowerCase();
  if (actual !== expected) throw new Error(file + ': image bytes are ' + format + ' but file extension is ' + (actual || '(none)') + ' (expected ' + expected + ')');
  return true;
}
