import assert from 'node:assert/strict';
import { readResearchLeads, validateResearchLeads, EXPECTED_LEAD_COUNTS } from './research-leads-validation.mjs';

const data = readResearchLeads();
const summary = validateResearchLeads(data);

const sameAreaFloorGroups = new Map();
for (const lead of data.leads) {
  const area = String(lead.area || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const floor = String(lead.floor || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  if (!area || !floor) continue;
  const key = [lead.map, area, floor].join('|');
  const group = sameAreaFloorGroups.get(key) || [];
  group.push(lead);
  sameAreaFloorGroups.set(key, group);
}
const repeatedAreaFloorGroups = [...sameAreaFloorGroups.values()].filter(group => group.length > 1);
assert.equal(repeatedAreaFloorGroups.length, 14,
  'same-area same-floor candidates should be surfaced without merging their lead records');
assert.ok([...sameAreaFloorGroups.keys()].some(key => key.includes('老科学院|1f/大厅')),
  'whitespace normalization must preserve the expected normalized area/floor key');
assert.ok(repeatedAreaFloorGroups.some(group =>
  group.some(lead => lead.id === 'az3-keyloose-academy-hall-left') &&
  group.some(lead => lead.id === 'az3-keyloose-academy-hall-right')),
  'the two distinct academy hall sides must remain separate review entries');
assert.ok(repeatedAreaFloorGroups.some(group =>
  group.some(lead => lead.id === 'zero-electronic-west-control-servers') &&
  group.some(lead => lead.id === 'zero-electronic-west-control-computer')),
  'servers and computer terminals in the same room must remain distinct container types');
const areaOnlyLeads = data.leads.filter(lead =>
  lead.evidenceScope === 'area_only_candidate' || lead.locationPrecision === 'area_only');
const unresolvedFloorLeads = data.leads.filter(lead => /待核实|待确认/.test(lead.floor || ''));
const preS12LayoutLeads = data.leads.filter(lead => lead.evidenceScope === 'pre_s12_map_candidate');
const explicitLocationRecheckLeads = data.leads.filter(lead =>
  /具体桌面待图示核实|当前需按游戏内地标核对|重新找门/.test(lead.positionDescription || ''));
assert.equal(areaOnlyLeads.length, 6, 'area-only Tide Prison evidence must remain in the location review queue');
assert.equal(unresolvedFloorLeads.length, 3, 'unresolved floor descriptions must remain explicitly reviewable');
assert.equal(preS12LayoutLeads.length, 13, 'pre-S12 Baksh candidates must remain excluded from current-layout assumptions');
assert.equal(explicitLocationRecheckLeads.length, 3, 'leads that request image or in-client landmark checks must remain reviewable');
const repeatedTideDescription = data.leads.filter(lead =>
  lead.map === '潮汐监狱' && lead.positionDescription === '桌面区域，房卡候选。');
assert.equal(repeatedTideDescription.length, 2,
  'identical generic descriptions in Tide Prison must be surfaced as a text-match review cluster');
assert.notEqual(repeatedTideDescription[0].area, repeatedTideDescription[1].area,
  'matching text must not collapse distinct areas into one point');
assert.notEqual(repeatedTideDescription[0].floor, repeatedTideDescription[1].floor,
  'matching text must preserve distinct floor/sub-area descriptions');
const sourceUse = new Set(data.leads.flatMap(lead => lead.sourceIds || []));
const urlGroups = new Map();
for (const source of data.sources) {
  const group = urlGroups.get(source.url) || [];
  group.push(source);
  urlGroups.set(source.url, group);
}
const duplicateAliasGroups = [...urlGroups.values()].filter(group =>
  group.length > 1 && group.some(source => source.sourceIdentityStatus === 'duplicate_record_same_url'));
const sharedListingGroups = [...urlGroups.values()].filter(group =>
  group.length > 1 && group.some(source => source.sourceIdentityStatus === 'distinct_date_claim_same_listing_url'));
assert.equal(duplicateAliasGroups.length, 1, 'the repeated VGO article URL must be represented as one duplicate alias group');
assert.equal(sharedListingGroups.length, 1, 'the three dated official patch claims sharing an announcement listing URL must remain a separate group');
assert.ok(data.sources.filter(source => !sourceUse.has(source.id)).length > 0,
  'unreferenced background sources must remain registered rather than being deleted');
assert.ok(data.sources.filter(source => source.publicationDateStatus === 'not_registered').every(source =>
  source.publishedAt === 'unknown' && ['undated','legacy_fusion_season_dataset'].includes(source.sourceFreshness)),
  'sources with unregistered publication dates must remain visibly undated while preserving any known legacy dataset vintage');
assert.equal(summary.total, 200, 'the active research registry should preserve all in-scope candidates, including seven Zero Dam electronic-room leads, four disputed Sohu plasma candidates, and nine S12-period Tide Prison red-loot candidates, while excluding the retired underground password-room lead');
assert.deepEqual(summary.counts, EXPECTED_LEAD_COUNTS, 'all six maps should retain their expected lead counts');
assert.ok(summary.sources >= 15, 'lead sources should remain explicitly registered');
assert.ok(data.leads.every(lead => typeof lead.modeApplicability === 'string' && lead.modeApplicability.trim()),
  'every lead must explicitly state whether its game-mode applicability is known');
const modeUnconfirmed = data.leads.filter(lead => lead.reviewFlags?.includes('mode_applicability_unconfirmed'));
assert.equal(modeUnconfirmed.length, 176, 'all active leads with unconfirmed mode applicability must remain explicitly unconfirmed after excluding the underground password-room lead');
assert.ok(modeUnconfirmed.every(lead => lead.modeApplicability.includes('不默认归入')),
  'unspecified modes must not silently default to standard or limited modes');
assert.ok(data.sources.filter(source => source.publicationDateStatus === 'not_registered').every(source =>
  source.publishedAt === 'unknown' && ['undated','legacy_fusion_season_dataset'].includes(source.sourceFreshness)),
  'sources without a registered publication date must remain explicitly undated while retaining known legacy dataset vintage');

assert.ok(data.leads.every(lead => lead.verification === 'unverified' && lead.coordinateStatus === 'not-mapped'),
  'research leads must not be presented as verified coordinates');
assert.ok(data.leads.some(lead => lead.conflicts.length > 0), 'known source conflicts must remain visible');
assert.equal(data.currentSeason?.season, 'S12 微光', 'research leads must declare the CN S12 season basis');

const peakMatch = data.s12LootRules?.modeSpecificRules?.['peak-match'];
assert.equal(peakMatch?.status, 'LIMITED_MODE_EXCLUDED_FROM_STANDARD_LOOT_DB',
  'limited peak-match loot rules must remain isolated from standard Operations');
assert.deepEqual(peakMatch?.effectiveWindow, {
  start: '2026-12-11', end: '2027-01-11', dailyHours: '12:00-02:00 next day', timezone: 'Asia/Shanghai'
}, 'peak-match rules must retain their official time window and timezone');
assert.ok(peakMatch?.sourceIds?.length && peakMatch.sourceIds.every(id =>
  data.sources.some(source => source.id === id)),
  'limited-mode rules must retain registered official sources');
assert.ok(peakMatch?.officialChanges?.some(note => note.includes('巅峰赛专属收集品')),
  'limited-mode exclusive collectibles must be explicitly isolated');

assert.equal(peakMatch?.lootCarryOut, 'DISABLED',
  'peak-match loot must not be treated as extractable Operations loot');
assert.equal(peakMatch?.loadoutReturn, 'RETURNED_AFTER_MATCH',
  'peak-match loadout return rules must remain mode-specific');
assert.equal(peakMatch?.entryRequirement?.operationsLevel, 60,
  'peak-match entry level must remain an explicit mode requirement');
assert.ok(peakMatch?.sourceIds?.includes('cn-official-peak-match-mode-details-2026-12-11'),
  'peak-match no-carryout rule must retain its official source');

const queenPiece = data.s12LootRules?.['queen-chess-piece'];
assert.equal(queenPiece?.regularOperationsAvailability,
  'OFFICIALLY_ADDED_TO_OPERATIONS; SPAWN_CHANNELS_UNVERIFIED',
  'Queen Piece must not be mislabeled as peak-match exclusive; its exact spawn channels remain unverified');
assert.ok(queenPiece?.sourceIds?.includes('cn-official-patch-2026-12-10'),
  'Queen Piece standard Operations availability must cite the 12/10 official patch');

assert.ok(data.leads.every(lead => lead.seasonReview?.note && lead.seasonReview?.status),
  'every lead must carry an explicit current-season review state');
assert.ok(data.leads.some(lead => lead.map === '巴克什' && lead.seasonReview.status === 'PRE_S12_ONLY_RECHECK_CURRENT_LAYOUT'),
  'pre-S12 Brakkesh leads must remain blocked pending current-layout recheck');
const activePasswordRoomLeads = data.leads.filter(lead => lead.id.endsWith('-password-room'));
assert.equal(activePasswordRoomLeads.length, 5,
  'only the five non-Zero-Dam password-room references may remain active after the Zero Dam scope exclusion');
assert.ok(activePasswordRoomLeads.every(lead =>
  lead.coordinateStatus === 'not-mapped' && lead.verification === 'unverified' && !('x' in lead) && !('y' in lead)),
  'remaining password-room references must stay text-only and unverified');
assert.ok(data.excludedResearch?.some(lead => lead.id === 'zero-password-room' &&
  lead.retainedAs === 'historical provenance only; not an active research lead'),
  'Zero Dam underground/password-room research must remain excluded from active leads while retaining audit provenance');
assert.ok(data.passwordRoomPolicy?.rule?.includes('never be stored as permanent'),
  'daily passwords must not be treated as permanent POI data');
const tideFreeSafes = data.leads.filter(lead => lead.id.startsWith('tide-free-safe-'));
assert.equal(tideFreeSafes.length, 4, 'four Tide Prison free-safe locations must remain distinct from the broader 15-marker safe layer');
assert.ok(tideFreeSafes.every(lead => lead.countMeaning.includes('not_additive_to_15_safe_markers') && lead.coordinateStatus === 'not-mapped'),
  'free-safe subset must not be double-counted or assigned guessed coordinates');
const tideAviationCases = data.leads.filter(lead => lead.id.startsWith('tide-aviation-case-'));
assert.equal(tideAviationCases.length, 6, 'six historical Tide Prison aviation-case locations must remain separately reviewable');
assert.ok(tideAviationCases.every(lead => lead.seasonReview.status === 'PRE_S12_HISTORICAL_CANDIDATE_RECHECK_S12' &&
  lead.coordinateStatus === 'not-mapped'), 'historical aviation-case leads must remain unmapped and blocked pending S12 review');
const tideKeyRooms = data.leads.filter(lead => lead.id.startsWith('tide-keyroom-'));
assert.equal(tideKeyRooms.length, 13, 'thirteen Tide Prison keycard-use room candidates must remain separately reviewable');
assert.ok(tideKeyRooms.every(lead => lead.reviewFlags.includes('key_use_location_not_key_item_spawn') &&
  lead.coordinateStatus === 'not-mapped'), 'Tide Prison key-use doors must not be confused with key item spawns');
const tideRegionInventories = data.leads.filter(lead => lead.id.startsWith('tide-region-'));
assert.equal(tideRegionInventories.length, 11, 'eleven Tide Prison regional inventory summaries should remain separately reviewable');
assert.ok(tideRegionInventories.every(lead =>
  lead.aggregationLevel === 'region_inventory_summary' &&
  lead.markerCountStatus === 'not_counted_to_avoid_double_counting' &&
  lead.coordinateStatus === 'not-mapped' && lead.verification === 'unverified' &&
  lead.inventorySummary?.length && lead.reviewFlags.includes('historical_source_undated') &&
  lead.reviewFlags.includes('region_inventory_summary_not_individual_poi')),
  'regional inventory summaries must retain item details without being misrepresented as individual POIs or current spawns');
const tideTypewriters = data.leads.filter(lead => lead.id.startsWith('tide-typewriter-'));
assert.equal(tideTypewriters.length, 8, 'eight Remington typewriter candidate positions must remain separate');
assert.ok(tideTypewriters.every(lead => lead.category === 'valuable' &&
  lead.sourceIds.includes('51wan-tide-typewriter-2026-09-26') &&
  lead.seasonReview.status === 'S12_GUIDE_CANDIDATE_RECHECK_CLIENT' &&
  lead.coordinateStatus === 'not-mapped' && lead.verification === 'unverified'),
  'Remington typewriter candidates must remain S12-guide-sourced, unverified, and unmapped');
const tideLargeSafeSummary = data.leads.find(lead => lead.id === 'tide-safe-distribution-summary');
assert.ok(tideLargeSafeSummary?.aggregationLevel === 'region_inventory_summary' &&
  tideLargeSafeSummary.markerCountStatus === 'not_counted_to_avoid_double_counting' &&
  tideLargeSafeSummary.coordinateStatus === 'not-mapped' &&
  tideLargeSafeSummary.inventorySummary?.length,
  'large-safe regional distribution must remain a summary, not ten mapped POIs');
const tideUnderwaterZones = data.leads.filter(lead => lead.id.startsWith('tide-underwater-clam-'));
assert.equal(tideUnderwaterZones.length, 3, 'Tide Prison underwater clam map illustrations must be preserved as three distinct zone groups');
assert.ok(tideUnderwaterZones.every(lead => lead.aggregationLevel === 'zone_cluster_not_individual_poi' &&
  lead.coordinateStatus === 'not-mapped' && lead.verification === 'unverified' &&
  lead.visualReference?.imageUrl && lead.reviewFlags.includes('individual_markers_not_digitized')),
  'underwater map zones must not be misrepresented as individually digitized POIs');
const tideS12Red = data.leads.filter(lead => lead.id.startsWith('tide-red-s12-'));
assert.equal(tideS12Red.length, 9, 'nine S12-period Tide Prison Sea Tears candidates must remain individually reviewable');
assert.ok(tideS12Red.every(lead => lead.sourceIds.includes('51wan-tide-sea-tears-2026-12-04') &&
  lead.seasonReview.status === 'S12_GUIDE_CANDIDATE_RECHECK_CLIENT' &&
  lead.coordinateStatus === 'not-mapped' && lead.verification === 'unverified' &&
  lead.reviewFlags.includes('mode_applicability_unconfirmed')),
  'S12 Tide Prison red-loot candidates must remain sourced, unmapped, and explicitly unverified');
const tideHistoricalRed = data.leads.filter(lead => lead.id.startsWith('tide-red-sea-tear-'));
assert.equal(tideHistoricalRed.length, 10, 'ten historical Sea Tears candidate locations must remain individually reviewable');
assert.ok(tideHistoricalRed.every(lead => lead.seasonReview.status === 'PRE_S12_HISTORICAL_CANDIDATE_RECHECK_S12' &&
  lead.coordinateStatus === 'not-mapped' && lead.verification === 'unverified'),
  'historical Tide Prison red-loot locations must remain unmapped and blocked pending S12 review');
assert.ok(!data.leads.some(lead => lead.id === 'zero-password-room'),
  'excluded underground password-room research must not appear in active lead cards');
assert.ok(data.excludedResearch?.some(item => item.id === 'zero-password-room' &&
  item.reason.includes('明确排除地下通道研究')),
  'excluded underground research provenance must remain auditable without being active');
const electronicCandidates = data.leads.filter(lead => lead.map === '零号大坝' && lead.category === 'container');
assert.equal(electronicCandidates.length, 7, 'seven Zero Dam electronic-room research leads should be retained');
assert.ok(electronicCandidates.every(lead =>
  lead.map === '零号大坝' && lead.type === 'loot' && lead.verification === 'unverified' &&
  lead.coordinateStatus === 'not-mapped' && !('x' in lead) && !('y' in lead) &&
  lead.sourceIds.length >= 2 && lead.suggestedLayerId),
  'electronic-room candidates must retain sources and remain text-only/unmapped');
assert.equal(data.electronicContainerPolicy?.candidateCount, 7,
  'electronic-container candidate policy must match the lead count');
const neutronLeads = data.leads.filter(lead => lead.id.includes('neutron-'));
assert.equal(neutronLeads.length, 7, 'seven S12 neutron-detector open-spawn candidates should be retained');
assert.ok(neutronLeads.every(lead =>
  lead.category === 'valuable' && lead.type === 'loot' && lead.spawnBehavior === 'chance' &&
  lead.verification === 'unverified' && lead.coordinateStatus === 'not-mapped' &&
  lead.sourceIds.includes('dailiantong-s12-neutron-open-spawns-2026-11-18')),
  'S12 neutron-detector candidates must remain unmapped, chance-based, unverified and sourced');
assert.ok(neutronLeads.filter(lead => lead.map === 'AZ3核电站').every(lead =>
  lead.seasonReview?.status?.includes('SUPERCRITICAL_NOT_INHERITED')),
  'AZ3 neutron candidates must not be silently inherited into Supercritical');
const plasmaLeads = data.leads.filter(lead => lead.id.startsWith('zero-plasma-') || lead.id.startsWith('az3-plasma-'));
assert.equal(plasmaLeads.length, 11, 'eleven S12 plasma-cutter text candidates should be retained, including four disputed single-source Zero Dam additions');
assert.ok(plasmaLeads.every(lead =>
  lead.category === 'valuable' && lead.spawnBehavior === 'chance' &&
  lead.verification === 'unverified' && lead.coordinateStatus === 'not-mapped' &&
  lead.seasonReview?.status?.includes('REPOST_INDEPENDENCE_UNKNOWN') === (lead.map === '零号大坝')),
  'plasma-cutter leads must stay unmapped, chance-based, with their repost uncertainty labelled');
assert.ok(plasmaLeads.filter(lead => lead.map === 'AZ3核电站').every(lead =>
  lead.seasonReview?.status?.includes('SUPERCRITICAL_NOT_INHERITED')),
  'AZ3 plasma-cutter candidates must not be inherited into Supercritical');
assert.equal(data.s12LootRules?.['plasma-cutter']?.candidateCount, 11,
  'plasma-cutter lead summary must match the candidate count');
assert.ok(!data.s12LootRules?.['neutron-detector']?.lowPriorityContainerNotes?.includes('鸟窝'),
  'excluded bird-nest collection mechanics must not re-enter the loot research list');
assert.equal(data.lootEligibility?.excludedOrLowPriority?.find(x => x.item === '外接数据卡')?.reportedQuality, 'purple',
  'external data card early red leak must be corrected by the reported purple in-game quality');
const sohuPlasmaSource = data.sources.find(source => source.id === 'sohu-plasma-zero-dam-eight-2026-11-19');
assert.ok(sohuPlasmaSource && sohuPlasmaSource.url === 'https://www.sohu.com/a/1103731344_122505975',
  'the Sohu eight-location plasma guide must remain registered as a single-source conflict reference');
const disputedPlasmaIds = [
  'zero-plasma-riverbank-cement-pipe-plank',
  'zero-plasma-cement-computer-room-desk',
  'zero-plasma-admin-construction-small-room',
  'zero-plasma-admin-construction-plank'
];
const disputedPlasma = data.leads.filter(lead => disputedPlasmaIds.includes(lead.id));
assert.equal(disputedPlasma.length, 4, 'the four additional Sohu-only plasma descriptions must remain separate research leads');
assert.ok(disputedPlasma.every(lead => lead.map === '零号大坝' && lead.category === 'valuable' &&
  lead.type === 'loot' && lead.verification === 'unverified' && lead.coordinateStatus === 'not-mapped' &&
  lead.sourceIds.length === 1 && lead.sourceIds[0] === sohuPlasmaSource.id &&
  lead.reviewFlags.includes('mode_applicability_unconfirmed') &&
  lead.reviewFlags.includes('location_boundary_unconfirmed')),
  'Sohu-only plasma candidates must remain single-source, mode-unconfirmed, unverified and unmapped');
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


const zeroElectronic = data.leads.filter(lead =>
  lead.map === '零号大坝' && lead.category === 'container');
assert.equal(zeroElectronic.length, 7,
  'the seven Zero Dam administrative-building electronic-container candidates must remain individually reviewable');
assert.ok(zeroElectronic.every(lead =>
  lead.type === 'loot' &&
  lead.verification === 'unverified' &&
  lead.coordinateStatus === 'not-mapped' &&
  lead.evidenceScope === 'room_level_candidate' &&
  lead.currentClientStatus === 'not_rechecked' &&
  lead.spawnBehavior === 'unknown' &&
  lead.reviewFlags?.includes('room_candidate_only') &&
  lead.reviewFlags?.includes('current_client_recheck_required') &&
  lead.reviewFlags?.includes('mode_applicability_unconfirmed') &&
  lead.sourceIds.length >= 2),
  'electronic-container leads must remain sourced, text-only, unverified room candidates until current-client checks');
assert.ok(zeroElectronic.every(lead =>
  !('x' in lead) && !('y' in lead) && !('coordinates' in lead)),
  'electronic-container research leads must never acquire guessed map coordinates');
const controlRoomElectronic = zeroElectronic.filter(lead =>
  lead.area === '行政楼 · 西楼调控房');
assert.deepEqual(controlRoomElectronic.map(lead => lead.id).sort(), [
  'zero-electronic-west-control-computer',
  'zero-electronic-west-control-servers'
], 'the control-room server and computer candidates must remain two distinct container records');
assert.ok(zeroElectronic.some(lead =>
  lead.id === 'zero-electronic-west-lever-room-unresolved' &&
  lead.conflicts.length >= 2 &&
  lead.countMeaning === 'unresolved_do_not_include_in_count'),
  'the lever-room ambiguity must stay excluded from numeric container totals');
assert.ok(zeroElectronic.some(lead =>
  lead.id === 'zero-electronic-east-archive-room-unresolved' &&
  lead.conflicts.some(note => note.includes('分开识别'))),
  'the archive room and outer room must remain separate unresolved checks');

console.log('Research lead validation passed: ' + summary.total + ' unverified leads across ' + Object.keys(summary.counts).length + ' maps.');
