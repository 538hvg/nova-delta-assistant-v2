import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={};
vm.runInNewContext(fs.readFileSync(new URL('./resource-coverage.js',import.meta.url),'utf8'),context);
const api=context.NovaResourceCoverage;
const coverage=JSON.parse(fs.readFileSync(new URL('./data/resource-category-coverage.json',import.meta.url),'utf8'));
const catalog=JSON.parse(fs.readFileSync(new URL('./data/point-catalog.json',import.meta.url),'utf8'));
test('summarizes Zero Dam audit rows separately from positioned coordinates',()=>{
 const result=api.summarizeResourceCoverage(coverage,catalog,{maps:{'零号大坝':{points:[{id:'a',coordinateStatus:'image-local',coordinateImageKey:'img'},{id:'b',coordinateStatus:'legacy-unbound'}]}}},'零号大坝');
 assert.equal(result.categoryTotal,29);
 assert.equal(result.catalogRecordCount,18);
 assert.equal(result.catalogVerification.community,18);
 assert.equal(result.localPointCount,2);
 assert.equal(result.imageBoundLocalPointCount,1);
 assert.equal(result.unboundLocalPointCount,1);
 assert.ok(result.statusCounts.candidate_found>0);
});
test('all six maps return a complete 29-category audit summary',()=>{
 for(const map of api.MAPS){const result=api.summarizeResourceCoverage(coverage,catalog,{maps:{}},map);assert.equal(result.categoryTotal,29,map);assert.equal(result.rows.length,29,map)}
});
test('rejects unknown maps and malformed audit states',()=>{
 assert.throws(()=>api.summarizeResourceCoverage(coverage,catalog,{maps:{}},'不存在'),/未知地图/);
 const bad=structuredClone(coverage);bad.maps[0].categories[0].status='mystery';
 assert.throws(()=>api.summarizeResourceCoverage(bad,catalog,{maps:{}},'零号大坝'),/状态无效/);
});
test('does not mistake reference counts for NOVA imported coordinates',()=>{
 const result=api.summarizeResourceCoverage(coverage,catalog,{maps:{}},'航天基地');
 assert.equal(result.catalogRecordCount,0);
 assert.equal(result.localPointCount,0);
});
console.log('Resource coverage summary validated for six maps.');
