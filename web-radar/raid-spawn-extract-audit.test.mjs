import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const audit=JSON.parse(readFileSync(path.join(ROOT,'data/raid-spawn-extract-audit.json'),'utf8'));
assert.equal(audit.schemaVersion,1);
assert.equal(audit.status,'research-audit-not-positioned');
assert.equal(audit.maps.length,6);
assert.equal(new Set(audit.maps.map(x=>x.map)).size,6);
assert.ok(audit.coordinatePolicy.includes('本局游戏内撤离面板始终为最终依据'));
assert.ok(audit.rules.some(x=>x.includes('撤离面板')));
const expectedModes={
  "零号大坝":["normal","confidential","classified"],
  "长弓溪谷":["normal","confidential","classified"],
  "巴克什":["normal","confidential","classified"],
  "航天基地":["normal","confidential","classified"],
  "潮汐监狱":["normal","confidential","classified"],
  "AZ3核电站":["normal","confidential","supercritical"]
};
for(const map of audit.maps){
  assert.deepEqual(Object.keys(map.spawnAudit).sort(),expectedModes[map.map].slice().sort(),map.map+' spawn modes must be explicit');
  assert.deepEqual(Object.keys(map.exitAudit).sort(),expectedModes[map.map].slice().sort(),map.map+' exit modes must be explicit');
  assert.ok(map.spawnAudit&&map.exitAudit,map.map+' must separate spawn and exit audits');
  for(const mode of Object.keys(map.spawnAudit)){
    assert.ok(map.spawnAudit[mode].status&&map.spawnAudit[mode].description,map.map+' '+mode+' spawn audit needs explicit status');
  }
  for(const mode of Object.keys(map.exitAudit)){
    assert.ok(map.exitAudit[mode].status&&map.exitAudit[mode].description,map.map+' '+mode+' exit audit needs explicit status');
  }
  assert.ok(!JSON.stringify(map).includes('"x"')&&!JSON.stringify(map).includes('"y"'),'audit must not contain coordinates');
}
const zero=audit.maps.find(x=>x.map==='零号大坝');
assert.equal(zero.spawnAudit.normal.candidateCount,14);
assert.match(zero.exitAudit.normal.description,/西区出生.*东区隧道.*东区出生.*西区公路/);
assert.ok(Array.isArray(zero.sourceLeads)&&zero.sourceLeads.length>=2);
assert.ok(zero.sourceLeads.every(x=>['not-verified-for-current-S12','not-verified-in-game-for-current-S12','not-verified-in-game-for-current-CN-S12'].includes(x.verification)));
const zeroNormalExitLead=zero.sourceLeads.find(x=>x.id==='bw-zero-dam-normal-exit-conditions-crosscheck-2026-12-18');
assert.ok(zeroNormalExitLead,'Zero Dam normal exit condition cross-check must be recorded');
assert.equal(zeroNormalExitLead.mode,'normal');
assert.equal(zeroNormalExitLead.verification,'not-verified-in-game-for-current-CN-S12');
assert.ok(zeroNormalExitLead.usePolicy.includes('本局撤离面板'));
assert.ok(zero.sourceLeads.every(x=>x.usePolicy.includes('本局撤离面板')));

const longbow=audit.maps.find(x=>x.map==='长弓溪谷');
assert.match(longbow.spawnAudit.normal.status,/historical-only/);
const longbowNormalLead=longbow.sourceLeads?.find(x=>x.id==='longbow-2-0-normal-exit-refresh-2026-12');
assert.ok(longbowNormalLead,'Longbow 2.0 normal extraction version-safety lead must be recorded');
assert.equal(longbowNormalLead.mode,'normal');
assert.equal(longbowNormalLead.verification,'not-verified-in-game-for-current-CN-S12');
assert.ok(longbowNormalLead.usePolicy.includes('本局游戏内撤离面板'));
assert.ok(longbowNormalLead.usePolicy.includes('不得启动导航'));
const bak=audit.maps.find(x=>x.map==='巴克什');
const bakNormalLead=bak.sourceLeads?.find(x=>x.id==='brakkesh-s12-2-0-exit-mode-caution-2026-12');
assert.ok(bakNormalLead,'Baksh S12 2.0 extraction mode-safety lead must be recorded');
assert.equal(bakNormalLead.mode,'normal');
assert.equal(bakNormalLead.verification,'not-verified-in-game-for-current-CN-S12');
assert.ok(bakNormalLead.usePolicy.includes('不得将机密/绝密撤离条件套入普通模式'));
assert.ok(bakNormalLead.usePolicy.includes('本局游戏内撤离面板'));
const space=audit.maps.find(x=>x.map==='航天基地');
assert.match(space.spawnAudit.normal.status,/conflicting-counts/);
assert.match(space.exitAudit.normal.status,/not-audited-mode-specific/);
const spaceSpawnLead=space.sourceLeads?.find(x=>x.id==='space-base-s12-normal-spawn-count-conflict-2026-12');
assert.ok(spaceSpawnLead,'Space Base normal spawn count conflict must be recorded');
assert.equal(spaceSpawnLead.mode,'normal');
assert.equal(spaceSpawnLead.verification,'not-verified-in-game-for-current-CN-S12');
assert.ok(spaceSpawnLead.usePolicy.includes('不得生成普通模式出生点编号'));
const spaceExitLead=space.sourceLeads?.find(x=>x.id==='space-base-s12-exit-mode-isolation-2026-12');
assert.ok(spaceExitLead,'Space Base extraction mode isolation must be recorded');
assert.ok(spaceExitLead.usePolicy.includes('不得把直升机双闸'));
assert.ok(spaceExitLead.usePolicy.includes('本局游戏内撤离面板'));
const tide=audit.maps.find(x=>x.map==='潮汐监狱');
assert.match(tide.spawnAudit.normal.status,/conflicting-counts/);
assert.match(tide.spawnAudit.normal.status,/mode-and-scope-unresolved/);
assert.ok(tide.spawnAudit.normal.description.includes('地表出生候选与牢区/越狱相关统计分开'));
assert.ok(Array.isArray(tide.sourceLeads)&&tide.sourceLeads.length>=2);
const tideHistoricalLead=tide.sourceLeads.find(x=>x.id==='tide-prison-14-spawn-historical-scope-lead-2026-12');
assert.ok(tideHistoricalLead,'Tide Prison historical 14-spawn count lead must be recorded');
assert.equal(tideHistoricalLead.verification,'not-verified-in-game-for-current-CN-S12');
assert.ok(tideHistoricalLead.usePolicy.includes('不得直接生成当前普通模式出生点编号'));
const tideClassifiedLead=tide.sourceLeads.find(x=>x.id==='tide-prison-9-spawn-classified-map-lead-2026-12');
assert.ok(tideClassifiedLead,'Tide Prison 9-spawn classified map lead must be recorded');
assert.equal(tideClassifiedLead.mode,'classified');
assert.equal(tideClassifiedLead.verification,'not-verified-in-game-for-current-CN-S12');
assert.ok(tideClassifiedLead.usePolicy.includes('不得将9点目录套用普通模式'));
assert.ok(tide.exitAudit.normal.description.includes('当前国服普通模式'));
const az3=audit.maps.find(x=>x.map==='AZ3核电站');
assert.equal(az3.spawnAudit.supercritical.status,'not-audited-mode-specific');
assert.match(az3.exitAudit.supercritical.status,/dynamic-radiation/);
const az3NormalLead=az3.sourceLeads?.find(x=>x.id==='az3-normal-opposite-side-exit-lead-2026-12');
assert.ok(az3NormalLead,'AZ3 normal opposite-side exit lead must be recorded');
assert.equal(az3NormalLead.mode,'normal');
assert.equal(az3NormalLead.verification,'not-verified-in-game-for-current-CN-S12');
assert.ok(az3NormalLead.usePolicy.includes('本局游戏内撤离面板'));
assert.ok(az3NormalLead.usePolicy.includes('机密与超临界不得套用'));
console.log('Six-map spawn/extraction audit validated: 6 maps, mode-separated, no coordinates.');
