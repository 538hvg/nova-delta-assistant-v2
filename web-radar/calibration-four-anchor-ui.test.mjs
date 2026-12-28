import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');

test('calibration UI consistently enforces the four-anchor fitting minimum', () => {
  assert.match(html, /至少需要 4 组分散的对应地标才能启用校准/);
  assert.match(html, /if\(!transform\|\|pairs\.length<4\)/);
  assert.match(html, /if\(m\.calibrationPairs\.length<4\)/);
  assert.match(html, /拟合锚点/);
});

test('independent validation anchors have separate controls and persistence',()=>{
  assert.match(html,/id="calibrationValidationStart"/);
  assert.match(html,/id="calibrationValidationReset"/);
  assert.match(html,/get validationPairs\(\)\{return slot\.validationPairs\}/);
  assert.match(html,/calibrationMode='validation'/);
  assert.match(html,/m\.validationPairs\.push/);
  assert.match(html,/validationPairs\.length>=20/,'validation UI must cap holdout anchors at twenty');
  assert.match(html,/m\.calibrationPairs\.splice\(index,1\);m\.validationPairs=\[\];m\.calibration=null/,'deleting a fit anchor must invalidate holdout validation');
  assert.match(html,/m\.calibrationPairs\.pop\(\);m\.validationPairs=\[\];m\.calibration=null/,'undoing a fit anchor must invalidate holdout validation');
  assert.match(html,/m\.calibrationPairs\[editIndex\]=\{\.\.\.pendingMiniAnchor,tx:target\.x,ty:target\.y\};m\.validationPairs=\[\]/,'editing a fit anchor must invalidate holdout validation');
  assert.match(html,/dragCalibration\.validationPairs=\[\];dragCalibration\.calibration=null/,'dragging a fit anchor must invalidate holdout validation');
  assert.match(html,/m\.calibrationPairs\.push\(\{\.\.\.pendingMiniAnchor,tx:target\.x,ty:target\.y\}\);m\.validationPairs=\[\]/,'adding a fit anchor must invalidate holdout validation');

  assert.match(html,/addingValidation/);
});

test('live telemetry is gated on passing independent holdout validation',()=>{
  assert.match(html,/function calibrationValidationReport\(\)/);
  assert.match(html,/validateAffineHoldout\(m\.calibration,m\.validationPairs/);
  assert.match(html,/calibrationValidationReport\(\)\.valid&&floorImageReady/);
  assert.match(html,/独立验证点：/);
  assert.match(html,/定位已锁定/);
});
