import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('point bulk-edit module is loaded before the application script',()=>{
 assert.match(html,/<script src="\/point-bulk-edit\.js"><\/script>/);
 assert.match(html,/id="bulkPointMode"/);
 assert.match(html,/id="bulkPointSpawn"/);
 assert.match(html,/id="bulkPointFloor"/);
});
test('bulk editor exposes safe metadata fields and reports matched versus changed counts',()=>{
 const handler=html.slice(html.indexOf("$('applyBulkPointEdit')?.addEventListener"),html.indexOf("$('bulkPointDelete')?.addEventListener"));
 assert.match(handler,/NovaPointBulkEdit\.applyBulkPatch\(current\(\)\.points,\[\.\.\.selectedPointIds\],patch\)/);
 assert.match(handler,/patch\.category=category/);
 assert.match(handler,/patch\.verification=status/);
 const bulkStatusSelect=html.match(/<select id="bulkPointStatus"[\s\S]*?<\/select>/)?.[0]||'';
 assert.ok(bulkStatusSelect,'bulk verification selector must exist');
 assert.doesNotMatch(bulkStatusSelect,/<option value="verified">已实测核验<\/option>/,'bulk status selector must not offer an unsafe verified promotion');
 assert.match(handler,/patch\.mode=mode/);
 assert.match(handler,/patch\.spawnBehavior=spawnBehavior/);
 assert.match(handler,/patch\.floor=floor/);
 assert.match(handler,/result\.changedIds\.includes\(point\.id\)/);
 assert.match(handler,/result\.missingIds\.length/);
 assert.ok(handler.indexOf('current().points=result.points')<handler.indexOf('syncCurrent()'), 'refresh state.points alias immediately after replacing the map point array');
});

test('switching maps clears the previous map bulk selection before rendering the new map',()=>{
 const start=html.indexOf("$('mapSelect').onchange=");
 const end=html.indexOf("$('layerSelect').onchange=",start);
 const handler=html.slice(start,end);
 const clear=handler.indexOf('selectedPointIds.clear()');
 const refresh=handler.indexOf('refreshBulkPointControls()');
 const render=handler.indexOf('list()');
 assert.ok(clear>=0&&refresh>clear&&render>refresh,'clear old-map selection and refresh bulk controls before rendering the destination map');
});
