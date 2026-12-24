import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={};vm.runInNewContext(fs.readFileSync(new URL('./point-data-audit.js',import.meta.url),'utf8'),context);
const audit=context.NovaPointDataAudit.auditPointCatalog;
const catalog=JSON.parse(fs.readFileSync(new URL('./data/point-catalog.json',import.meta.url),'utf8'));
const layers=JSON.parse(fs.readFileSync(new URL('./maps/layers.manifest.json',import.meta.url),'utf8'));
test('real catalog audit reports six-map coverage without counting external references',()=>{
 const report=audit(catalog,layers);
 assert.equal(report.total,18);
 assert.equal(report.byMap['零号大坝'].total,18);
 assert.equal(report.byMap['零号大坝'].types.spawn,14);
 assert.equal(report.byMap['零号大坝'].types.extract,4);
 assert.deepEqual(Array.from(report.coverage.filter(x=>x.empty),x=>x.map),['长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站']);
 assert.ok(report.warnings.some(x=>x.includes('社区来源点位')));
 assert.match(report.disclaimer,/不证明点位真实存在/);
});
test('duplicate IDs and out-of-range coordinates are errors',()=>{
 const point={...catalog.records[0]};
 const report=audit({...catalog,records:[point,{...point,x:1.1}]},layers);
 assert.ok(report.errors.some(x=>x.includes('坐标超出')));
 assert.ok(report.errors.some(x=>x.includes('重复 ID')));
});
test('layer references must exist and belong to the same map',()=>{
 const point={...catalog.records[0],layerId:'not-a-real-layer'};
 const report=audit({...catalog,records:[point]},layers);
 assert.ok(report.errors.some(x=>x.includes('楼层 ID 不存在')));
 const foreign=layers.layers.find(x=>x.map!=='零号大坝');
 const report2=audit({...catalog,records:[{...catalog.records[0],layerId:foreign.id}]},layers);
 assert.ok(report2.errors.some(x=>x.includes('楼层 ID 与地图不匹配')));
});
test('verified points require image identity; community points remain warnings',()=>{
 const point={...catalog.records[0],verification:'verified'};
 const report=audit({...catalog,records:[point]},layers);
 assert.ok(report.errors.some(x=>x.includes('已实测点位缺少地图图片身份绑定')));
 assert.ok(report.warnings.some(x=>x.includes('坐标未绑定地图图片身份')));
});
test('exact duplicate coordinates are warned, not automatically removed',()=>{
 const a={...catalog.records[0]},b={...a,id:'another'};
 const report=audit({...catalog,records:[a,b]},layers);
 assert.ok(report.warnings.some(x=>x.includes('完全重合')));
 assert.equal(report.total,2);
});
test('unknown maps and malformed records are reported without crashing',()=>{
 const report=audit({...catalog,records:[null,{...catalog.records[0],map:'未知地图'}]},layers);
 assert.ok(report.errors.some(x=>x.includes('记录不是对象')));
 assert.ok(report.errors.some(x=>x.includes('未知地图')));
});
test('empty catalog returns coverage warnings for all six maps',()=>{
 const report=audit({...catalog,records:[]},layers);
 assert.equal(report.total,0);
 assert.equal(report.coverage.length,6);
 assert.equal(report.warningCount>=6,true);
});

test('editor loads and exposes the six-map point data audit',()=>{
 const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.ok(html.includes('<script src="/point-data-audit.js"></script>'));
 assert.ok(html.includes('id="pointDataAudit"'));
 assert.ok(html.includes('id="runPointDataAudit"'));
 assert.ok(html.includes('runPointDataAudit();'));
 assert.ok(html.includes("fetch('/data/point-research-leads.json')"));
 assert.ok(html.includes('auditResearchLeads(researchLeadDataset)'));
 assert.ok(html.includes('function renderResearchLeadReviewList()'));
 assert.ok(html.includes("source.url.startsWith('https://')"));
 assert.ok(html.includes("link.rel='noopener noreferrer'"));
});

const researchLeads=JSON.parse(fs.readFileSync(new URL('./data/point-research-leads.json',import.meta.url),'utf8'));
test('real six-map research leads retain source links and remain unpositioned',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 assert.equal(report.total,200);
 assert.equal(report.sourceCount,133);
 assert.deepEqual(Array.from(report.coverage,x=>x.leads),[30,10,14,18,78,50]);
 assert.equal(report.errors.length,0);
 assert.ok(report.duplicateUrls.length>0);
 assert.ok(report.warnings.some(x=>x.includes('不构成独立来源')));
 assert.equal(report.byMap['零号大坝'].total,30);
 assert.ok(researchLeads.leads.some(x=>x.id==='zero-card-admin-1f-unspecified-desk'&&x.coordinateStatus==='not-mapped'));
});
test('research leads reject coordinate fields and invalid source references',()=>{
 const bad={...researchLeads,leads:[{...researchLeads.leads[0],x:0.4,sourceIds:['missing-source']}]};
 const report=context.NovaPointDataAudit.auditResearchLeads(bad);
 assert.ok(report.errors.some(x=>x.includes('禁止写入坐标字段')));
 assert.ok(report.errors.some(x=>x.includes('不存在的来源')));
});
test('research leads cannot be promoted to verified or mapped POIs',()=>{
 const bad={...researchLeads,leads:[{...researchLeads.leads[0],verification:'verified',coordinateStatus:'mapped'}]};
 const report=context.NovaPointDataAudit.auditResearchLeads(bad);
 assert.ok(report.errors.some(x=>x.includes('不得冒充已核验点位')));
 assert.ok(report.errors.some(x=>x.includes('不得标记为已定位坐标')));
});

test('research lead audit exposes source, location, description, and version-conflict review clusters',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 assert.ok(report.duplicateUrls.length>0,'duplicate source URLs must not count as independent sources');
 assert.ok(report.repeatedAreaFloorGroups.length>0,'same-area/floor leads must be surfaced without merging records');
 assert.ok(report.repeatedDescriptionGroups.length>0,'repeated generic descriptions must be surfaced for manual review');
 assert.ok(report.conflictLeads.length>0,'source/version conflicts must remain visible');
 assert.ok(Object.keys(report.seasonReviewStatuses).length>0,'season review states must be summarized');
 assert.ok(Array.isArray(report.unresolvedLocationLeads),'incomplete location fields must be explicitly reported');
 const tideGeneric=report.repeatedDescriptionGroups.find(group=>
   group.leadIds.filter(id=>id.startsWith('tide-')).length===2);
 assert.ok(tideGeneric,'the two generic Tide Prison desk descriptions must remain a separate review cluster');
});

test('source identity audit canonicalizes URLs and never treats same-cluster reports as independent',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 assert.ok(report.canonicalUrlGroups.some(group=>group.sourceIds.includes('cn-official-patch-2026-11-26')&&group.sourceIds.includes('cn-official-patch-2026-12-03')));
 assert.ok(report.sourceDomainGroups.some(group=>group.domain==='steamcommunity.com'&&group.count>=3));
 const cluster=report.independenceClusters.find(group=>group.clusterId==='zero-dam-plasma-four-location-reports');
 assert.ok(cluster);
 assert.equal(cluster.sourceIds.length,5);
 assert.equal(cluster.declaredIndependence,'not_established');
 assert.ok(report.warnings.some(message=>message.includes('独立性尚未建立')));
});
