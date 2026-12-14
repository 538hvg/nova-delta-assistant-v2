import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const EXPECTED_LEAD_COUNTS = Object.freeze({
  'AZ3核电站': 50,
  '零号大坝': 26,
  '长弓溪谷': 10,
  '巴克什': 14,
  '航天基地': 18,
  '潮汐监狱': 42
});
const PREFIX_MAP = Object.freeze({
  az3: 'AZ3核电站',
  zero: '零号大坝',
  longbow: '长弓溪谷',
  baksh: '巴克什',
  space: '航天基地',
  tide: '潮汐监狱'
});
const FORBIDDEN_COORDINATE_KEYS = new Set(['x','y','coords','coordinates','normalizedX','normalizedY','mapX','mapY']);

export function validateResearchLeads(data) {
  const fail = message => { throw new Error('Invalid research leads: ' + message); };
  if (!data || typeof data !== 'object' || data.schemaVersion !== 1 ||
      !Array.isArray(data.maps) || !Array.isArray(data.leads) || !Array.isArray(data.sources) ||
      typeof data.coordinatePolicy !== 'string' || !data.coordinatePolicy.trim() ||
      !data.currentSeason || data.currentSeason.region !== 'CN' ||
      data.currentSeason.season !== 'S12 微光' || data.currentSeason.effectiveDate !== '2026-11-05') {
    fail('invalid top-level schema');
  }
  const allowedMaps = new Set(data.maps);
  const sourceIds = new Set();
  for (const source of data.sources) {
    if (!source || typeof source.id !== 'string' || !source.id.trim() || sourceIds.has(source.id) ||
        typeof source.url !== 'string' || !/^https:\/\//.test(source.url)) fail('invalid or duplicate source registry entry');
    sourceIds.add(source.id);
  }
  const ids = new Set(), counts = new Map();
  for (const lead of data.leads) {
    if (!lead || typeof lead !== 'object' || typeof lead.id !== 'string' || !lead.id.trim() || ids.has(lead.id)) fail('invalid or duplicate lead ID');
    const prefix = lead.id.split('-')[0], expectedMap = PREFIX_MAP[prefix];
    if (!expectedMap || !allowedMaps.has(expectedMap) || lead.map !== expectedMap) fail('map ownership does not match lead ID prefix: ' + lead.id);
    if (!['card','valuable','container'].includes(lead.category) || !['key','loot'].includes(lead.type)) fail('unsupported lead category/type: ' + lead.id);
    if (typeof lead.name !== 'string' || !lead.name.trim() || typeof lead.area !== 'string' ||
        typeof lead.positionDescription !== 'string' || !lead.positionDescription.trim()) fail('missing descriptive location details: ' + lead.id);
    if (!['unverified','community','verified'].includes(lead.verification) ||
        lead.verification !== 'unverified' || lead.coordinateStatus !== 'not-mapped') fail('research lead must remain unverified and not mapped: ' + lead.id);
    if (!Array.isArray(lead.sourceIds) || !lead.sourceIds.length ||
        lead.sourceIds.some(id => !sourceIds.has(id))) fail('missing source attribution: ' + lead.id);
    if (!Array.isArray(lead.conflicts)) fail('conflicts must be an explicit array: ' + lead.id);
    if (!lead.seasonReview || typeof lead.seasonReview.status !== 'string' ||
        typeof lead.seasonReview.note !== 'string' || !lead.seasonReview.note.trim()) fail('missing explicit current-season review state: ' + lead.id);
    if (Object.keys(lead).some(key => FORBIDDEN_COORDINATE_KEYS.has(key))) fail('research lead must not masquerade as a positioned map point: ' + lead.id);
    ids.add(lead.id);
    counts.set(lead.map, (counts.get(lead.map) || 0) + 1);
  }
  for (const [map, expected] of Object.entries(EXPECTED_LEAD_COUNTS)) {
    if (!allowedMaps.has(map) || counts.get(map) !== expected) fail(map + ' expected ' + expected + ' leads, found ' + (counts.get(map) || 0));
  }
  if (data.leads.length !== Object.values(EXPECTED_LEAD_COUNTS).reduce((sum, count) => sum + count, 0)) fail('unexpected total lead count');
  return { total: data.leads.length, counts: Object.fromEntries(counts), sources: sourceIds.size };
}

export function readResearchLeads() {
  return JSON.parse(readFileSync(path.join(ROOT, 'data', 'point-research-leads.json'), 'utf8'));
}
