import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');

test('calibration anchors are visible on the active image with stable numbered handles', () => {
  assert.match(html, /const calibrationPairs=window\.NovaCalibrationStore&&currentCoordinateImageKey\(\)\?calibrationData\(\)\.calibrationPairs:\[\]/);
  assert.match(html, /ctx\.fillText\(String\(index\+1\),a\.x,a\.y\)/);
});

test('calibration target anchors can be dragged without invoking point placement or map panning', () => {
  assert.match(html, /draggingCalibrationAnchorIndex=best;draggingCalibrationPointerId=e\.pointerId/);
  assert.match(html, /canvas\.addEventListener\('pointermove',e=>\{if\(draggingCalibrationAnchorIndex===null\|\|e\.pointerId!==draggingCalibrationPointerId\)return/);
  assert.match(html, /pair\.tx=point\.x;pair\.ty=point\.y/);
  assert.match(html, /e\.stopImmediatePropagation\(\)/);
});

test('dragging refits the transform and persists only after the pointer is released', () => {
  assert.match(html, /estimateAffineRansac\(m\.calibrationPairs,\{threshold:\.018\}\)/);
  assert.match(html, /canvas\.addEventListener\('pointerup',e=>\{if\(draggingCalibrationAnchorIndex===null\|\|e\.pointerId!==draggingCalibrationPointerId\)return/);
  assert.match(html, /scheduleSync\(\);e\.preventDefault\(\);e\.stopImmediatePropagation\(\)\},true\)/);
});

test('calibration handles are bound to the selected image identity and map-local coordinate guard', () => {
  assert.match(html, /!mapCoordinatesReady\(\)\|\|!currentCoordinateImageKey\(\)/);
  assert.match(html, /calibrationCaptureViewKey\(\)/);
  assert.match(html, /getCalibrationSlot\(m,m\.layerId\|\|'',signature\)/);
});
