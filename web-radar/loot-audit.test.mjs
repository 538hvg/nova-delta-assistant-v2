import test from 'node:test';
import assert from 'node:assert/strict';
import './loot-observation.js';
import './loot-audit.js';
const api=globalThis.NovaLootObservation,audit=globalThis.NovaLootAudit.auditDataset;
function item(id,label,image='data:image/webp;base64,AAAA',width=256,height=160){
 return api.createObservation({image,width,height},{id,label,map:'Zero Dam',mode:'normal',season:'S12',capturedAt:100});
}
test('audit reports label counts, context distribution, and sparse categories',()=>{
 const data=api.createDataset([item('a','gold'),item('b','gold'),item('c','gold'),item('d','gold'),item('e','gold'),item('f','red')]);
 const report=audit(data);
 assert.equal(report.total,6);assert.deepEqual(report.counts,{gold:5,red:1,other:0,uncertain:0});
 assert.equal(report.maps['Zero Dam'],6);assert.equal(report.modes.normal,6);
 assert.ok(report.warnings.some(x=>x.includes('类别数量明显不均衡')));
 assert.ok(report.warnings.some(x=>x.includes('标签类别不完整')&&x.includes('other')));
});
test('audit flags exact duplicate screenshots and low-resolution crops without deleting',()=>{
 const data=api.createDataset([item('a','gold'),item('b','red'),item('c','other','data:image/webp;base64,BBBB',80,60)]);
 const report=audit(data);
 assert.deepEqual(report.duplicateIds,[{id:'b',duplicateOf:'a'}]);
 assert.deepEqual(report.smallImages,[{id:'c',width:80,height:60}]);
 assert.equal(data.observations.length,3);
});

test('Laplacian variance distinguishes a flat patch from an edge-rich patch',()=>{
 const width=9,height=9,make=(pattern)=>{const data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const v=pattern(x,y);const i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}return {width,height,data};};
 const flat=globalThis.NovaLootAudit.measureLaplacianVariance(make(()=>128));
 const checker=globalThis.NovaLootAudit.measureLaplacianVariance(make((x,y)=>(x+y)%2?255:0));
 assert.equal(flat,0);assert.ok(checker>flat);
});

test('audit refuses malformed datasets and clearly disclaims classifier accuracy',()=>{
 assert.throws(()=>audit({schema:'wrong',observations:[]}),/样本集校验失败/);
 const report=audit(api.createDataset([]));
 assert.match(report.disclaimer,/不判断标签真伪/);
 assert.ok(report.warnings.length);
});
