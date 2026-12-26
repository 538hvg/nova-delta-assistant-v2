export function webpDimensions(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 20 || buffer.toString('ascii',0,4)!=='RIFF' || buffer.toString('ascii',8,12)!=='WEBP') throw new Error('not a WebP RIFF file');
  const riffSize=buffer.readUInt32LE(4), riffEnd=riffSize+8;
  if(riffSize<4 || riffEnd!==buffer.length) throw new Error('WebP RIFF length does not match file length');
  let offset=12;
  while(offset<riffEnd) {
    if(offset+8>riffEnd) throw new Error('incomplete WebP chunk header');
    const kind=buffer.toString('ascii',offset,offset+4), size=buffer.readUInt32LE(offset+4), start=offset+8;
    const nextOffset=start+size+(size&1);
    if(nextOffset>riffEnd) throw new Error('truncated WebP chunk or missing padding '+kind);
    let dimensions=null;
    if(kind==='VP8X' && size>=10) dimensions={width:1+buffer.readUIntLE(start+4,3),height:1+buffer.readUIntLE(start+7,3)};
    if(kind==='VP8 ' && size>=10 && buffer[start+3]===0x9d && buffer[start+4]===0x01 && buffer[start+5]===0x2a) dimensions={width:buffer.readUInt16LE(start+6)&0x3fff,height:buffer.readUInt16LE(start+8)&0x3fff};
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
