import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const index=JSON.parse(fs.readFileSync(path.join(here,'../data/six-map-recommendation-index.json'),'utf8'));
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(here,'../six-map-recommendations.js'),'utf8'),context);
const api=context.window.NovaSixMapRecommendations;

test('validates all six maps and all 200 research-only leads',()=>{
 assert.equal(api.validate(index),index);
 const summary=api.summary(index,'全部地图');
 assert.equal(summary.mapCount,6);
 assert.equal(summary.leadCount,200);
 assert.deepEqual({...summary.countsByCategory},{card:79,valuable:89,container:32});
});

test('returns correct per-map counts without inventing coordinates',()=>{
 for(const map of index.maps){
  const summary=api.summary(index,map.map);
  assert.equal(summary.mapCount,1);
  assert.equal(summary.leadCount,map.leads.length);
  assert.ok(map.leads.every(lead=>lead.coordinateStatus==='not-mapped'&&lead.verification==='unverified'));
 }
});

test('sorts room keys before valuable loot and containers',()=>{
 const input=[{category:'container',id:'c'},{category:'valuable',id:'v'},{category:'card',id:'k'}];
 assert.equal(JSON.stringify(api.sortLeads(input).map(item=>item.id)),JSON.stringify(['k','v','c']));
 assert.equal(JSON.stringify(input.map(item=>item.id)),JSON.stringify(['c','v','k']));
});

test('rejects any record that claims to be mapped or verified',()=>{
 const altered=JSON.parse(JSON.stringify(index));
 altered.maps[0].leads[0].coordinateStatus='mapped';
 assert.throws(()=>api.validate(altered),/研究状态异常/);
 const alteredVerification=JSON.parse(JSON.stringify(index));
 alteredVerification.maps[0].leads[0].verification='verified';
 assert.throws(()=>api.validate(alteredVerification),/研究状态异常/);
});
