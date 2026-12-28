import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');

test('calibration UI consistently communicates and enforces the four-anchor minimum', () => {
  assert.match(html, /至少需要 4 组分散的对应地标才能启用校准/);
  assert.match(html, /误差诊断：添加至少 4 组锚点后显示各点残差/);
  assert.match(html, /if\(!transform\|\|pairs\.length<4\)/);
  assert.match(html, /calibrationPairs\.length+'\/4（启用门槛）/);
  assert.match(html, /if\(m\.calibrationPairs\.length<4\)/);
});
