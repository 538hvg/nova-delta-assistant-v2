import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');

test('point verification filter exposes all supported states, including verified',()=>{
  const start=html.indexOf('<select id="pointFilterStatus"');
  const end=html.indexOf('</select>',start);
  assert.ok(start>=0&&end>start,'point verification filter must exist');
  const select=html.slice(start,end);
  for(const [value,label] of [['all','全部核验状态'],['community','社区资料'],['unverified','待核验'],['verified','已实测']]){
    assert.ok(select.includes('<option value="'+value+'">'+label+'</option>'),'missing filter option: '+value);
  }
});

test('point list passes the selected verification filter to the shared filter function',()=>{
  assert.ok(html.includes("verification:$('pointFilterStatus')?.value||'all'"));
  assert.ok(html.includes("['pointSearch','pointFilterType','pointFilterCategory','pointFilterStatus'].forEach"));
});


test('point audit UI surfaces structured duplicate-coordinate review groups',()=>{
  assert.ok(html.includes('report.duplicateCoordinateGroups.length'));
  assert.ok(html.includes('重合坐标组：'));
  assert.ok(html.includes('group.records.map'));
});

test('point audit tooltip identifies mixed point types in exact-coordinate groups',()=>{
  assert.ok(html.includes('group.mixedTypes'));
  assert.ok(html.includes('group.typeCounts'));
  assert.ok(html.includes("item.type||'未知类型'"));
});

test('point data audit summary exposes HTTPS source evidence coverage',()=>{
  assert.ok(html.includes('sourceUrlRecordsValid'));
  assert.ok(html.includes('sourceUrlMissing'));
  assert.ok(html.includes('sourceUrlInvalid'));
  assert.ok(html.includes('来源证据：有效 HTTPS 来源点位'));
});
