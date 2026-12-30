import assert from 'node:assert/strict';
import { readZeroDamLedger, validateZeroDamLedger } from './zero-dam-ledger-validation.mjs';

const ledger = readZeroDamLedger();
const summary = validateZeroDamLedger(ledger);
assert.deepEqual(summary, {
  aggregates: 2,
  textOnlyLeads: 9,
  sources: 4,
  productionEnabled: false,
  coordinatesAdded: false
});

const plasmaLeads = ledger.textOnlyLeads.filter(item => item.category === 'ordinary_red_item_candidate');
assert.equal(plasmaLeads.length, 3, 'only the three above-ground S12 candidate leads are retained');
assert.ok(plasmaLeads.every(item => item.item === '等离子切割机' && item.spawnBehavior === 'random_candidate_not_guaranteed'));
assert.ok(!ledger.textOnlyLeads.some(item => /管道|地下|坝体内部/.test(item.locationText)), 'underground/dam-interior candidates must stay excluded');
const addedKeycardLeads = ledger.textOnlyLeads.filter(item => item.id.startsWith('ZD-KEYCARD-LEAD-') && item.spawnBehavior === 'random_candidate_not_guaranteed');
assert.equal(addedKeycardLeads.length, 3, 'three accessible-area keycard spawn leads are retained as random candidates');

const keycards = ledger.candidateAggregates.find(item => item.category === 'keycard_locked_containers');
assert.equal(keycards.claims.normal, 38);
assert.equal(keycards.claims.confidential, 35);
assert.equal(keycards.regionClaims.reduce((sum, item) => sum + item.displayedRegionCount, 0), 38,
  'regional aggregate must not be mistaken for the Confidential mode total');

const safes = ledger.candidateAggregates.find(item => item.category === 'safe_and_small_safe_candidates');
assert.equal(safes.claims.fixedKeycardSafeCandidates + safes.claims.randomSafeCandidates + safes.claims.smallSafeCandidates, 18);
assert.equal(safes.regionClaims.reduce((sum, item) => sum + item.candidateMarkerCount, 0), 18);

const withCoordinates = structuredClone(ledger);
withCoordinates.textOnlyLeads[0].x = 0.42;
assert.throws(() => validateZeroDamLedger(withCoordinates), /coordinate fields/);

const accidentallyPromoted = structuredClone(ledger);
accidentallyPromoted.promotionPolicy.productionEnabled = true;
assert.throws(() => validateZeroDamLedger(accidentallyPromoted), /research-only policy/);

const lostExclusion = structuredClone(ledger);
lostExclusion.promotionPolicy.excludeUndergroundPassageResearch = false;
assert.throws(() => validateZeroDamLedger(lostExclusion), /excluded/);

const missingSource = structuredClone(ledger);
missingSource.textOnlyLeads[0].sourceIds = ['missing-source'];
assert.throws(() => validateZeroDamLedger(missingSource), /source attribution/);

console.log('Zero Dam research ledger validation passed:', summary);
