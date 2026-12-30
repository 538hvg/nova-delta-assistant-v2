import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const coverage = JSON.parse(readFileSync(path.join(ROOT, 'data/resource-category-coverage.json'), 'utf8'));
const leads = JSON.parse(readFileSync(path.join(ROOT, 'data/point-research-leads.json'), 'utf8'));

assert.equal(coverage.schemaVersion, 1);
assert.equal(coverage.status, 'audit-checklist');
assert.equal(coverage.maps.length, 6, 'coverage checklist must include all six maps');
assert.equal(coverage.categories.length, 29, 'resource taxonomy should retain all 29 audit categories');
assert.equal(new Set(coverage.categories.map(item => item.id)).size, 29, 'category IDs must be unique');
assert.equal(new Set(coverage.maps.map(item => item.map)).size, 6, 'map names must be unique');
for (const map of coverage.maps) {
  assert.equal(map.categories.length, coverage.categories.length, map.map + ' must have every category');
  assert.equal(new Set(map.categories.map(item => item.categoryId)).size, coverage.categories.length,
    map.map + ' must not omit or duplicate a category');
  for (const row of map.categories) {
    assert.ok(coverage.categories.some(item => item.id === row.categoryId),
      map.map + ' references an unknown category: ' + row.categoryId);
    assert.ok(['not_started','researching','candidate_found','needs_current_verification','no_reliable_lead','not_audited','audited','not_present_verified'].includes(row.status),
      'invalid category audit status: ' + row.status);
    for (const sourceId of row.evidenceSources || []) {
      assert.ok(leads.sources.some(source => source.id === sourceId),
        map.map + ' references an unknown evidence source: ' + sourceId);
    }
  }
}
assert.equal(coverage.maps.reduce((sum, map) => sum + map.categories.length, 0), 174,
  'six maps × 29 categories should yield 174 audit rows');
assert.equal(coverage.exclusions.includes('协议箱及其奖励链'), true);
assert.equal(coverage.exclusions.includes('黄金鸟窝及其收集/奖励链'), true);
assert.ok(coverage.categories.some(item => item.id === 'bird_nest' && item.name.includes('普通鸟窝')),
  'ordinary bird nests must be tracked separately from excluded golden bird nest reward chains');
const tide = coverage.maps.find(map => map.map === '潮汐监狱');
assert.ok(tide.categories.some(row => row.categoryId === 'bird_nest' && row.status === 'candidate_found'),
  'ordinary Tide Prison bird nest containers should remain distinct from golden bird nest reward chains');
assert.ok(tide.categories.some(row => row.categoryId === 'key_rooms' && row.status === 'candidate_found'),
  'Tide Prison locked-room keycard inventory should be included as candidate evidence');

const baksh = coverage.maps.find(map => map.map === '巴克什');
assert.ok(baksh.categories.some(row => row.categoryId === 'key_rooms' && row.status === 'candidate_found'),
  'Brakkesh 2.0 keycard room inventory should be represented as candidate evidence');
assert.ok(baksh.categories.some(row => row.categoryId === 'safe' && row.status === 'candidate_found'),
  'Brakkesh safe marker inventory should be represented without claiming per-raid spawns');
assert.ok(baksh.categories.some(row => row.categoryId === 'map_exclusive_red' && row.status === 'no_reliable_lead'),
  'pre-S12 rangefinder locations must not be treated as current Brakkesh-exclusive red loot');
const spaceCity = coverage.maps.find(map => map.map === '航天基地');
assert.ok(spaceCity.categories.some(row => row.categoryId === 'key_rooms' && row.status === 'candidate_found'),
  'Space City gated container inventory should be represented by area, not assigned to individual cards');
assert.ok(spaceCity.categories.some(row => row.categoryId === 'valuable_container_loot' && row.status === 'candidate_found'),
  'Space City difficulty container counts should be represented as map markers, not guaranteed spawns');
for (const categoryId of ['locker','aviation_storage']) {
  const row = spaceCity.categories.find(item => item.categoryId === categoryId);
  assert.equal(row.status, 'candidate_found', 'Space City ' + categoryId + ' should be recorded as an evidenced container category');
  assert.ok(row.evidenceSources.includes('17173-space-base-dock-containers-2026-02-13'), 'Space City ' + categoryId + ' should cite the domestic dock guide');
  assert.match(row.note, /不等于逐点坐标/, 'Space City category evidence must not be mistaken for calibrated points');
}
for (const sourceId of ['18183-keycard-pack-guide-2026-06-01', 'dfcarry-longbow-2-0-map-revision-guide-2026-11-26', 'dfcarry-brakkesh-s12-2-0-map-revision-guide-2026-12']) {
  assert.ok(leads.sources.some(source => source.id === sourceId), 'map revision / keycard boundary source must be registered: ' + sourceId);
}
const keycardPackSource = leads.sources.find(source => source.id === '18183-keycard-pack-guide-2026-06-01');
assert.match(keycardPackSource.notes, /不是地图内普通钥匙或房卡刷新坐标/);
assert.match(leads.sources.find(source => source.id === 'dfcarry-longbow-2-0-map-revision-guide-2026-11-26').notes, /不能直接导航/);
assert.match(leads.sources.find(source => source.id === 'dfcarry-brakkesh-s12-2-0-map-revision-guide-2026-12').notes, /不作为当前国服坐标/);
const longbowAviation = coverage.maps.find(map => map.map === '长弓溪谷').categories.find(row => row.categoryId === 'aviation_storage');
assert.equal(longbowAviation.status, 'candidate_found', 'Longbow aviation-storage category should have sourced historical marker evidence');
assert.ok(longbowAviation.evidenceSources.includes('dgh-longbow-aviation-storage-s11-pre-2-0-2026-12-18'));
assert.match(longbowAviation.note, /2.0前历史基线/);
assert.match(longbowAviation.note, /不可直接用于导航/);
const brakkeshAviation = baksh.categories.find(row => row.categoryId === 'aviation_storage');
assert.equal(brakkeshAviation.status, 'candidate_found', 'Brakkesh aviation-storage category should have sourced map-marker evidence');
assert.ok(brakkeshAviation.evidenceSources.includes('dgh-brakkesh-aviation-storage-2026-07-21'));
assert.match(brakkeshAviation.note, /巴克什2.0改版后未逐点复核/);
assert.match(brakkeshAviation.note, /不可直接导航/);
for (const sourceId of ['dgh-longbow-aviation-storage-s11-pre-2-0-2026-12-18', 'dgh-brakkesh-aviation-storage-2026-07-21']) {
  assert.ok(leads.sources.some(source => source.id === sourceId), 'aviation-storage evidence source must be registered: ' + sourceId);
}
const spaceDockSource = leads.sources.find(source => source.id === '17173-space-base-dock-containers-2026-02-13');
assert.ok(spaceDockSource, 'domestic 17173 dock guide must be registered');
const spaceDockLeads = leads.supplementalCandidates.spaceBaseDock.items;
assert.equal(spaceDockLeads.length, 14, 'Space Base dock guide should yield 14 separately scoped supplemental location leads');
assert.ok(spaceDockLeads.every(lead => lead.coordinateStatus === 'not-mapped' && lead.verification === 'unverified'),
  'historical dock guide leads must remain unpositioned and unverified');
assert.ok(spaceDockLeads.some(lead => /哈德森击败后/.test(lead.name)), 'boss-gated office loot must remain conditional');
const az3 = coverage.maps.find(map => map.map === 'AZ3核电站');
assert.ok(az3.categories.some(row => row.categoryId === 'map_exclusive_red' && row.status === 'needs_current_verification'),
  'AZ3 specialty red candidates must not be treated as current-season verified');
assert.ok(az3.categories.some(row => row.categoryId === 'keycard_spawn' && row.status === 'candidate_found'),
  'AZ3 Key72 card candidates should be visible as found but unverified');
const az3OrdinaryKey = az3.categories.find(row => row.categoryId === 'ordinary_key_spawn');
assert.equal(az3OrdinaryKey.status, 'not_audited',
  'AZ3 match-key file bags must not be misclassified as ordinary key spawns');
assert.match(az3OrdinaryKey.note, /不属于普通钥匙\/房卡刷新/,
  'AZ3 ordinary-key audit must distinguish the in-match key-file-bag mechanic');
assert.equal(leads.az3MatchKeyMechanic.candidateLocationCount, 24,
  'AZ3 match-key mechanic should preserve the sourced 24-location candidate set');
assert.equal(leads.az3MatchKeyMechanic.candidatePoints.length, 24,
  'AZ3 match-key mechanic should retain all 24 transcribed historical candidates');
assert.equal(leads.az3MatchKeyMechanic.candidatePoints.filter(point => point.coordinateStatus === 'not-mapped').length, 24,
  'historical AZ3 key locations must remain unpositioned until map calibration');
assert.ok(leads.az3MatchKeyMechanic.candidatePoints.some(point => point.area.includes('首领随机掉落')),
  'boss drop must remain a conditional loot lead, not a fixed map coordinate');
assert.equal(leads.az3MatchKeyMechanic.currentClientStatus, 'not-verified-for-CN-S12',
  'historical AZ3 key candidates must not be promoted to current-season verified points');
for (const sourceId of leads.az3MatchKeyMechanic.sourceIds) {
  assert.ok(leads.sources.some(source => source.id === sourceId),
    'AZ3 match-key mechanic must cite registered sources: ' + sourceId);
}
assert.ok(az3.categories.every(row => row.status !== 'audited' && row.status !== 'not_present_verified'),
  'no AZ3 category may be called fully verified without current-client evidence');
const az3LayerSource=leads.sources.find(source=>source.id==='dfloadout-az3-normal-layer-taxonomy-2026-12-18');
assert.ok(az3LayerSource,'AZ3 current interactive map taxonomy source must be registered');
assert.ok(az3LayerSource.url.includes('/az3'));
for(const categoryId of ['small_safe','weapon_crate','ammo_crate','tool_cabinet','large_toolbox','medical_supply_pile','medical_box','storage_container','drawer_cabinet','locker','backpack','suitcase','delivery_box','aviation_storage','outdoor_supply_box','hidden_cache','bird_nest']){
  const row=az3.categories.find(item=>item.categoryId===categoryId);
  assert.equal(row.status,'candidate_found','AZ3 '+categoryId+' should be marked as a sourced map-layer candidate');
  assert.ok(row.evidenceSources.includes(az3LayerSource.id),'AZ3 '+categoryId+' must cite the interactive map taxonomy');
  assert.match(row.note,/第三方图层标记数量/,'AZ3 '+categoryId+' must not imply per-raid spawn counts');
  assert.match(row.note,/不能据此生成自动导航/,'AZ3 '+categoryId+' must remain unpositioned until coordinate validation');
}
const zeroDam = coverage.maps.find(map => map.map === '零号大坝');
const zeroDamKeyRooms = zeroDam.categories.find(row => row.categoryId === 'key_rooms');
assert.match(zeroDamKeyRooms.note, /不整理零号大坝锁房内部容器或物资/);
assert.ok(zeroDam.categories.some(row => row.categoryId === 'map_exclusive_red' && row.status === 'no_reliable_lead'),
  'Zero Dam must not be mislabeled as having map-exclusive red loot without reliable evidence');
assert.ok(zeroDam.categories.some(row => row.categoryId === 'generic_red_outdoor' && row.status === 'candidate_found'),
  'Zero Dam S12 generic red outdoor candidates must remain separate from map-exclusive red loot');
assert.equal(coverage.existingDatasetSnapshot.leadCount, leads.leads.length,
  'snapshot lead count must match the current research-lead dataset');
assert.equal(coverage.existingDatasetSnapshot.sourceCount, leads.sources.length,
  'snapshot source count must match the current source registry');
assert.deepEqual(coverage.existingDatasetSnapshot.leadCategoryCounts, {
  card: leads.leads.filter(lead => lead.category === 'card').length,
  valuable: leads.leads.filter(lead => lead.category === 'valuable').length,
  container: leads.leads.filter(lead => lead.category === 'container').length
}, 'snapshot category counts must match the source dataset');
console.log('Six-map resource coverage checklist validated: 6 maps, 29 categories, 174 audit rows.');
