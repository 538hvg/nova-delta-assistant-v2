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
const az3 = coverage.maps.find(map => map.map === 'AZ3核电站');
assert.ok(az3.categories.some(row => row.categoryId === 'map_exclusive_red' && row.status === 'needs_current_verification'),
  'AZ3 specialty red candidates must not be treated as current-season verified');
assert.ok(az3.categories.some(row => row.categoryId === 'keycard_spawn' && row.status === 'candidate_found'),
  'AZ3 Key72 card candidates should be visible as found but unverified');
assert.ok(az3.categories.every(row => row.status !== 'audited' && row.status !== 'not_present_verified'),
  'no AZ3 category may be called fully verified without current-client evidence');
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
