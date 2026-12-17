(() => {
  'use strict';
  const root = document.querySelector('aside.right');
  if (!root || document.getElementById('winterActivityPanel')) return;
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.id = 'winterActivityPanel';
  panel.innerHTML = '<h3>暖冬节情报 / WINTER EVENT</h3><div class="small" id="winterActivityStatus">正在读取活动资料…</div><label for="winterActivityMap">查看地图</label><select id="winterActivityMap"><option value="全部地图">全部地图</option><option>零号大坝</option><option>长弓溪谷</option><option>空间城</option><option>巴克什</option><option>潮汐监狱</option><option>AZ3核电站</option></select><div id="winterActivityContent"></div>';
  root.insertBefore(panel, root.firstChild);
  const status = panel.querySelector('#winterActivityStatus');
  const content = panel.querySelector('#winterActivityContent');
  const mapSelect = panel.querySelector('#winterActivityMap');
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
  let dataset = null;
  function render() {
    if (!dataset) return;
    const map = mapSelect.value;
    const rules = dataset.officialRules || {};
    const treeMaps = rules.mapCoverage?.included || [];
    const specialMaps = rules.additionalEvents?.[0]?.specialAirdropMaps || [];
    content.replaceChildren();
    const eligible = map === '全部地图' ? treeMaps : treeMaps.includes(map) ? [map] : [];
    content.append(card('平安果树 / 暖冬平安果',
      eligible.length
        ? (map === '全部地图' ? '活动地图：' + eligible.join('、') : map + '：本图参与。') + '树下交互可获得对应品质暖冬物资与代币；特殊兵种概率掉落平安果。'
        : map + '：不在本轮平安果树活动范围内。', eligible.length ? '官方规则' : '不参与'));
    const eventMaps = map === '全部地图' ? specialMaps : specialMaps.includes(map) ? [map] : [];
    const event1 = rules.additionalEvents?.[0];
    const event2 = rules.additionalEvents?.[1];
    if (eventMaps.length) {
      content.append(card('Merry Lootmas · 12/18—1/3',
        (map === '全部地图' ? '特殊礼包空投地图：' + eventMaps.join('、') + '。' : map + '：属于特殊礼包空投地图。') +
        (map === '零号大坝' || map === '全部地图'
          ? '零号大坝树下多人互动表演可触发塔吉特殊空投；礼物盒支持队友交换。'
          : '本图只标记为特殊礼包空投适用地图；不推断树的位置或触发方式。'), '限时活动'));
      content.append(card("Taj's Supplies · 12/18—1/3",
        (map === '全部地图' ? '特殊礼包空投地图：' + eventMaps.join('、') + '。' : map + '：属于特殊礼包空投地图。') +
        '打破气球可加快空投下降；奖励可能包含塔吉礼物、礼盒、研究代币和战术物资。', '限时活动'));
    } else {
      content.append(card('Merry Lootmas / Taj\'s Supplies',
        map + '：本轮特殊暖冬礼包空投地图清单未包含此图。', '不在范围'));
    }
    const research = (dataset.mapResearch || []).find(x => x.map === map);
    if (map !== '全部地图' && research) {
      const label = research.status === 'excluded-by-official-event-scope' ? '活动排除' :
        research.status.includes('not-georeferenced') || research.status.includes('pending') || research.status.includes('yet') ? '点位待核' : '资料状态';
      content.append(card('本图点位核验状态', research.notes || research.status, label));
      if (research.guideLeads?.length) {
        const leads = el('div', null, 'research-lead-card');
        leads.append(el('strong', '攻略候选地标（未实测，不是地图坐标）'));
        const list = el('ol', null, 'research-lead-description');
        research.guideLeads.forEach(item => list.append(el('li', item.label + ' · ' + item.confidence)));
        leads.append(list);
        content.append(leads);
      }
    } else {
      content.append(card('点位可信度',
        '活动地图范围已记录；树点与空投坐标仍须当前底图配准及实战确认，不会把攻略文字地标伪装成精确坐标。', '坐标待核'));
    }
    content.append(el('div',
      '活动结束后只隐藏活动图层，不删除常驻资源点。结束日期目前来自社区转述，仍待游戏内活动页或官方公告复核。',
      'notice'));
  }
  fetch('/data/winter-2026-activity.json', {cache:'no-store'})
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(data => {
      dataset = data;
      status.textContent = '活动资料已加载 · 规则与地图范围已显示 · 坐标未核实';
      mapSelect.addEventListener('change', render);
      render();
    })
    .catch(err => { status.textContent = '活动资料暂不可用：' + err.message; });
})();