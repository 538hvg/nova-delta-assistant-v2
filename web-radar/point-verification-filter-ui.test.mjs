import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');

test('point verification filter exposes all supported states, including verified',()=>{
  const match=html.match(/<select id="pointFilterStatus"[\\s\\S]*?<\\/select>/);
  assert.ok(match,'point verification filter must exist');
  const select=match[0];
  for(const [value,label] of [['all','全部核验状态'],['community','社区资料'],['unverified','待核验'],['verified','已实测']]){
    assert.match(select,new RegExp('<option value="'+value+'">'+label+'</option>'));
  }
});

test('point list passes the selected verification filter to the shared filter function',()=>{
  assert.match(html,/function pointListFilters\\(\\)\\{return\\{[^}]*verification:\$\\('pointFilterStatus'\\)\\?\.value\\|\\|'all'/);
  assert.match(html,/\['pointSearch','pointFilterType','pointFilterCategory','pointFilterStatus'\]\.forEach/);
});
