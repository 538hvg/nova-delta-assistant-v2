(() => {
  'use strict';
  const root = document.querySelector('aside.right');
  if (!root) return;
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.id = 'winterActivityPanel';
  panel.innerHTML = '<h3>暖冬节情报 / WINTER EVENT</h3><div class="small" id="winterActivityStatus">正在读取活动资料…</div><div id="winterActivityContent"></div>';
  root.insertBefore(panel, root.firstChild);
  const status = panel.querySelector('#winterActivityStatus');
  const content = panel.querySelector('#winterActivityContent');
  const el = (tag, value, cls) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.textContent = value == null ? '' : String(value);
    return n;
  };
  function card(title, body, tag) {
    const box = el('div', null, 'research-lead-card');
    const top = el('div', null, 'research-lead-top');
    top.append(el('strong', title), el('span', tag, 'research-lead-tag'));
    box.append(top, el('div', body, 'research-lead-description'));
    return box;
  }
  fetch('/data/winter-2026-activity.json', {cache:'no-store'})
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(data => {
      const rules = data.officialRules || {};
      const end = data.eventWindow?.endsAtExclusive || '待确认';
      status.textContent = '活动资料已加载 · 起始 ' + (data.eventWindow?.startsAt || '未知') + ' · 结束时间记录：' + end;
      content.append(card('平安果树 / 暖冬平安果',
        '除潮汐监狱外的烽火地带地图参与。特殊兵种概率掉落平安果；树下交互可获得暖冬物资与代币。', '官方规则'));
      content.append(card('Merry Lootmas · 12/18—1/3',
        '零号大坝树下多人表演可触发塔吉特殊空投。特殊暖冬礼包空投地图：' +
        ((rules.additionalEvents?.[0]?.specialAirdropMaps) || []).join('、') +
        '。这些是地图范围，不是固定刷新坐标。', '限时活动'));
      content.append(card("Taj's Supplies · 12/18—1/3",
        '暖冬礼包空投可打气球加快下降；可能获得塔吉礼物、礼盒、研究代币和战术物资。地图范围：' +
        ((rules.additionalEvents?.[1]?.specialAirdropMaps) || []).join('、') + '。', '限时活动'));
      content.append(card('点位可信度',
        '活动地图范围已记录；具体树点与空投坐标尚未完成当前底图配准和实战确认，因此不会伪造地图标记。', '坐标待核'));
      const note = el('div', '活动结束后只隐藏活动图层，不删除常驻资源点。结束日期如仅来自社区转述，会保留待官方复核标记。', 'notice');
      content.append(note);
    })
    .catch(err => { status.textContent = '活动资料暂不可用：' + err.message; });
})();