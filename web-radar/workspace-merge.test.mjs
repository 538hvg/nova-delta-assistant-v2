import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
require('./workspace-merge.js');
const {mergeRemotePreservingLocalMaps}=globalThis.NovaWorkspaceMerge;

test('preserves dirty local map while accepting unrelated remote map changes',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local'}]},'长弓溪谷':{points:[]}}};
  const remote={map:'长弓溪谷',revision:8,maps:{'零号大坝':{points:[{id:'remote'}]},'长弓溪谷':{points:[{id:'remote-longbow'}]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set(['零号大坝']));
  assert.equal(merged.maps['零号大坝'].points[0].id,'local');
  assert.equal(merged.maps['长弓溪谷'].points[0].id,'remote-longbow');
  assert.equal(merged.map,'零号大坝');
  assert.equal(merged.revision,8);
});

test('does not keep a stale local map selection when no local map is dirty',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[]}}};
  const remote={map:'航天基地',revision:9,maps:{'航天基地':{points:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,new Set());
  assert.equal(merged.map,'航天基地');
});

test('retains the local selection when the selected map itself is dirty',()=>{
  const local={map:'零号大坝',maps:{'零号大坝':{points:[{id:'local'}]}}};
  const remote={map:'航天基地',maps:{'航天基地':{points:[]}}};
  const merged=mergeRemotePreservingLocalMaps(local,remote,['零号大坝']);
  assert.equal(merged.map,'零号大坝');
});
