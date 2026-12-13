import assert from 'node:assert/strict';
import { readResearchLeads, validateResearchLeads, EXPECTED_LEAD_COUNTS } from './research-leads-validation.mjs';

const data = readResearchLeads();
const summary = validateResearchLeads(data);
assert.equal(summary.total, 104, 'the research registry should preserve all 104 collected leads');
assert.deepEqual(summary.counts, EXPECTED_LEAD_COUNTS, 'all six maps should retain their expected lead counts');
assert.ok(summary.sources >= 15, 'lead sources should remain explicitly registered');
assert.ok(data.leads.every(lead => lead.verification === 'unverified' && lead.coordinateStatus === 'not-mapped'),
  'research leads must not be presented as verified coordinates');
assert.ok(data.leads.some(lead => lead.conflicts.length > 0), 'known source conflicts must remain visible');
assert.equal(data.currentSeason?.season, 'S12 微光', 'research leads must declare the CN S12 season basis');
assert.ok(data.leads.every(lead => lead.seasonReview?.note && lead.seasonReview?.status),
  'every lead must carry an explicit current-season review state');
assert.ok(data.leads.some(lead => lead.map === '巴克什' && lead.seasonReview.status === 'PRE_S12_ONLY_RECHECK_CURRENT_LAYOUT'),
  'pre-S12 Brakkesh leads must remain blocked pending current-layout recheck');
const legacyAlias = data.sources.find(source => source.id === 'vgo-az3-card-223085-2026-06-30');
assert.ok(legacyAlias?.notes?.includes('unresolved alias'), 'unresolved legacy source attribution must remain explicit');

const invalidMap = structuredClone(data);
invalidMap.leads[0].map = '零号大坝';
assert.throws(() => validateResearchLeads(invalidMap), /map ownership/, 'a lead must not be assigned to a different map');
const fakeCoordinate = structuredClone(data);
fakeCoordinate.leads[0].x = 0.42;
assert.throws(() => validateResearchLeads(fakeCoordinate), /must not masquerade/, 'text leads must not acquire guessed coordinates');
const missingSource = structuredClone(data);
missingSource.leads[0].sourceIds = ['missing-source'];
assert.throws(() => validateResearchLeads(missingSource), /source attribution/, 'every lead must reference a registered source');
console.log('Research lead validation passed: ' + summary.total + ' unverified leads across ' + Object.keys(summary.counts).length + ' maps.');
