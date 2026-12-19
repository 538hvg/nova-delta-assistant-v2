import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
const ui=await readFile(new URL('./loot-observation-ui.js',import.meta.url),'utf8');
test('PC page loads loot capture UI after the validated observation API',()=>{
  assert.match(html,/id="lootSamplePanel"/);
  assert.match(html,/id="lootSamplePreview"/);
  assert.match(html,/id="lootSampleCapture"/);
  assert.match(html,/id="lootSampleExport"/);
  assert.match(html,/id="lootCropX"/);
  assert.match(html,/id="lootCropY"/);
  assert.match(html,/id="lootCropW"/);
  assert.match(html,/id="lootCropH"/);
  assert.ok(html.indexOf('src="/loot-observation.js"')<html.indexOf('src="/loot-observation-ui.js"'));
});
test('loot UI uses local capture, human labels, and validated JSON export only',()=>{
  assert.match(ui,/api\.captureCrop\(video,rect/);
  assert.match(ui,/preview\.addEventListener\('pointerdown'/);
  assert.match(ui,/preview\.addEventListener\('pointermove'/);
  assert.match(ui,/function videoViewport\(\)/);
  assert.match(ui,/\(x-view\.x\)\/view\.w/);
  assert.match(ui,/api\.createObservation\(sample/);
  assert.match(ui,/api\.createDataset\(observations\)/);
  assert.match(ui,/labelNames=\{gold:'金色',red:'红色',other:'其他',uncertain:'无法确定'\}/);
  assert.match(ui,/new Blob\(\[JSON\.stringify\(dataset,null,2\)\]/);
  assert.doesNotMatch(ui,/fetch\s*\(|XMLHttpRequest|WebSocket/);
});
