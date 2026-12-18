import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const sandbox = {};
vm.runInNewContext(await readFile(path.join(root, 'activity-window.js'), 'utf8'), sandbox);
const get = sandbox.NovaActivityWindow.getWindowState;
const base = { startsAt: '2026-12-18T00:00:00+08:00', endsAtExclusive: '2027-01-11T00:00:00+08:00' };
assert.equal(get(base, new Date('2026-12-17T23:59:59+08:00')).state, 'upcoming');
assert.equal(get(base, new Date('2026-12-18T00:00:00+08:00')).state, 'active');
assert.equal(get(base, new Date('2027-01-10T23:59:59+08:00')).state, 'active');
assert.equal(get(base, new Date('2027-01-11T00:00:00+08:00')).state, 'expired');
const sub = { startsAt: '2026-12-18', endsAt: '2027-01-03' };
assert.equal(get(sub, new Date('2026-12-18T00:00:00+08:00')).state, 'active');
assert.equal(get(sub, new Date('2027-01-03T23:59:59+08:00')).state, 'active');
assert.equal(get(sub, new Date('2027-01-04T00:00:00+08:00')).state, 'expired');
assert.equal(get({ startsAt: 'bad', endsAt: 'also-bad' }, Date.now()).state, 'unknown');
assert.equal(get({ startsAt: '2027-01-02', endsAt: '2027-01-01' }, Date.now()).state, 'unknown');

const activity = JSON.parse(await readFile(path.join(root, 'data/winter-2026-activity.json'), 'utf8'));
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const selectorStart = html.indexOf('<select id="mapSelect">');
const selectorEnd = html.indexOf('</select>', selectorStart);
assert.ok(selectorStart >= 0 && selectorEnd > selectorStart, 'radar map selector must exist');
const selector = html.slice(selectorStart, selectorEnd);
const mapOptions = selector.split('<option').slice(1).map(part => part.slice(part.indexOf('>') + 1, part.indexOf('</option>')).trim());
for (const map of activity.officialRules.mapCoverage.included) {
  assert.ok(mapOptions.includes(map), 'activity map name must match the radar selector: ' + map);
}
for (const entry of activity.mapResearch) {
  if (entry.map !== '全部地图') assert.ok(mapOptions.includes(entry.map), 'research map name must match the radar selector: ' + entry.map);
}
for (const event of activity.officialRules.additionalEvents) {
  for (const map of event.specialAirdropMaps || []) {
    assert.ok(mapOptions.includes(map), 'special event map name must match the radar selector: ' + map);
  }
}
assert.ok(activity.officialRules.mapCoverage.excluded.includes('潮汐监狱'), 'Tide Prison must remain excluded from winter tree activities');
console.log('Activity-window and map-name tests passed.');

for (const event of activity.officialRules.additionalEvents || []) {
  assert.equal(get(event, new Date(event.startsAt + 'T00:00:00+08:00')).state, 'active',
    event.name + ' must activate on its own start date');
  assert.equal(get(event, new Date(event.endsAt + 'T23:59:59+08:00')).state, 'active',
    event.name + ' must remain active through its own end date');
  assert.equal(get(event, new Date(new Date(event.endsAt + 'T00:00:00+08:00').getTime() + 86400000)).state, 'expired',
    event.name + ' must expire independently after its own end date');
  assert.ok(!(event.specialAirdropMaps || []).includes('潮汐监狱'),
    event.name + ' must not add Tide Prison to its special-airdrop map scope');
}
assert.ok(activity.officialRules.mapCoverage.excluded.includes('潮汐监狱'),
  'Tide Prison must remain excluded from the main winter tree activity');
