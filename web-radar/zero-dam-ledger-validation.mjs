import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const FORBIDDEN_COORDINATE_KEYS = new Set(['x','y','coords','coordinates','normalizedX','normalizedY','mapX','mapY']);

function walk(value, visit, trail = '$') {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, visit, trail + '[' + index + ']'));
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    visit(key, child, trail);
    walk(child, visit, trail + '.' + key);
  }
}

export function validateZeroDamLedger(data) {
  const fail = message => { throw new Error('Invalid Zero Dam research ledger: ' + message); };
  if (!data || data.schemaVersion !== 1 || data.map !== '零号大坝' ||
      data.server !== 'CN' || data.seasonBaseline !== 'S12' ||
      data.recordType !== 'RESEARCH_ONLY_NOT_PRODUCTION_POI' ||
      !data.promotionPolicy || data.promotionPolicy.productionEnabled !== false ||
      data.promotionPolicy.coordinatesAdded !== false ||
      data.promotionPolicy.routeEdgesAdded !== false ||
      data.promotionPolicy.requiresCurrentClientVisualCheck !== true ||
      data.promotionPolicy.requiresExactLayerImageCalibration !== true) {
    fail('top-level research-only policy or map/season identity is invalid');
  }
  const sourceIds = new Set();
  for (const source of data.sources || []) {
    if (!source || typeof source.id !== 'string' || !source.id.trim() || sourceIds.has(source.id) ||
        typeof source.url !== 'string' || !/^https:\/\//.test(source.url) ||
        !['A','B','C','D','UNRATED'].includes(source.grade)) fail('invalid or duplicate source registry entry');
    sourceIds.add(source.id);
  }
  const aggregateIds = new Set();
  for (const aggregate of data.candidateAggregates || []) {
    if (!aggregate || typeof aggregate.id !== 'string' || aggregateIds.has(aggregate.id) ||
        !aggregate.claims || !Array.isArray(aggregate.regionClaims) ||
        aggregate.evidenceStatus !== 'COMMUNITY_AGGREGATE_UNVERIFIED' ||
        !Array.isArray(aggregate.sourceIds) || !aggregate.sourceIds.length ||
        aggregate.sourceIds.some(id => !sourceIds.has(id))) fail('invalid aggregate evidence or source attribution');
    aggregateIds.add(aggregate.id);
    if (aggregate.category === 'keycard_locked_containers') {
      const sum = aggregate.regionClaims.reduce((total, item) => total + Number(item.displayedRegionCount || 0), 0);
      if (sum !== 38 || aggregate.claims.normal !== 38 || aggregate.claims.confidential !== 35) {
        fail('keycard aggregate must preserve Normal 38, Confidential 35, and displayed regional sum 38 as separate claims');
      }
    } else if (aggregate.category === 'safe_and_small_safe_candidates') {
      const sum = aggregate.regionClaims.reduce((total, item) => total + Number(item.candidateMarkerCount || 0), 0);
      const claimSum = Number(aggregate.claims.fixedKeycardSafeCandidates || 0) +
        Number(aggregate.claims.randomSafeCandidates || 0) + Number(aggregate.claims.smallSafeCandidates || 0);
      if (sum !== 18 || claimSum !== 18 || aggregate.claims.totalDisplayedMarkers !== 18) {
        fail('safe candidate categories and displayed regional markers must reconcile to 18');
      }
    }
  }
  const textLeadIds = new Set();
  for (const lead of data.textOnlyLeads || []) {
    if (!lead || typeof lead.id !== 'string' || textLeadIds.has(lead.id) ||
        typeof lead.locationText !== 'string' || !lead.locationText.trim() ||
        lead.evidenceStatus !== 'COMMUNITY_TEXT_LEAD' ||
        !Array.isArray(lead.sourceIds) || !lead.sourceIds.length ||
        lead.sourceIds.some(id => !sourceIds.has(id))) fail('invalid text-only lead or missing source attribution');
    textLeadIds.add(lead.id);
  }
  const forbidden = [];
  walk(data, (key, _value, trail) => {
    if (FORBIDDEN_COORDINATE_KEYS.has(key)) forbidden.push(trail + '.' + key);
  });
  if (forbidden.length) fail('research ledger must not contain production coordinate fields: ' + forbidden.join(', '));
  const excluded = new Set((data.excludedOrDeferred || []).map(item => item.topic));
  if (!excluded.has('地下通道、地下入口及其内部点位') ||
      !excluded.has('每日密码数字') ||
      data.promotionPolicy.excludeUndergroundPassageResearch !== true ||
      data.promotionPolicy.excludeDailyNumericPasswords !== true) {
    fail('explicitly excluded underground and dynamic password research must remain excluded');
  }
  return {
    aggregates: aggregateIds.size,
    textOnlyLeads: textLeadIds.size,
    sources: sourceIds.size,
    productionEnabled: false,
    coordinatesAdded: false
  };
}

export function readZeroDamLedger() {
  return JSON.parse(readFileSync(path.join(ROOT, 'research', 'zero-dam-s12-research-ledger-2026-12-18.json'), 'utf8'));
}
