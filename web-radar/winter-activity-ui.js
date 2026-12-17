(() => {
  'use strict';
  const root = document.querySelector('aside.right');
  if (!root || document.getElementById('winterActivityPanel')) return;
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.id = 'winterActivityPanel';
  panel.innerHTML = '<h3>暖冬节情报 / WINTER EVENT</h3><div class="small" id="winterActivityStatus">正在读取活动资料…</div><label for="winterActivityMap">查看地图</label><select id="winterActivityMap"><option value="全部地图">全部地图</option><option>零号大坝</option><option>长弓溪谷</option><option>航天基地</option><option>巴克什</option><option>潮汐监狱</option><option>AZ3核电站</option></select><div id="winterActivityContent"></div>';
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
    const coverage = rules.mapCoverage || {};
    const treeMaps = coverage.included || [];
    const mainWindow = window.NovaActivityWindow.getWindowState(dataset.eventWindow, new Date());
    content.replaceChildren();

    if (mainWindow.state !== 'active') {
      const message = mainWindow.state === 'upcoming' ? '活动尚未开始，活动图层暂不启用。' :
        mainWindow.state === 'expired' ? '活动期限已结束，活动图层已自动隐藏；常驻点位不受影响。' :
        '活动日期资料不完整，暂不启用活动图层。';
      content.append(card('阿萨拉暖冬节 / 活动状态', message, mainWindow.state === 'expired' ? '已归档' : '未生效'));
      status.textContent = mainWindow.state === 'expired' ? '活动已到期 · 活动图层自动隐藏' :
        mainWindow.state === 'upcoming' ? '活动未开始 · 暂不显示活动点' : '活动时间待核 · 安全隐藏活动图层';
      return;
    }

    const eligible = map === '全部地图' ? treeMaps : treeMaps.includes(map) ? [map] : [];
    content.append(card('平安果树 / 暖冬平安果',
      eligible.length
        ? (map === '全部地图' ? '活动地图：' + eligible.join('、') : map + '：本图参与。') + '树下交互可获得对应品质暖冬物资与代币；特殊兵种概率掉落平安果。'
        : map + '：不在本轮平安果树活动范围内。', eligible.length ? '活动生效' : '不参与'));

    (rules.upcoming || []).forEach(item => {
      if (map !== '全部地图' && item.map && item.map !== map) return;
      const startsAt = Date.parse(item.startsAt + 'T00:00:00+08:00');
      const reached = Number.isFinite(startsAt) && Date.now() >= startsAt;
      content.append(card(item.event + ' · ' + item.startsAt,
        (item.map ? item.map + '：' : '') + (reached
          ? '已到预告日期，尚未取得游戏内实况确认，不自动视为已开放。'
          : '官方预告的后续活动；开始前不加入当前地图活动层。'),
        reached ? '待实况确认' : '即将开启'));
    });

    const additional = rules.additionalEvents || [];
    let shownSpecial = 0;
    additional.forEach(event => {
      const state = window.NovaActivityWindow.getWindowState(event, new Date());
      const eventMaps = event.specialAirdropMaps || [];
      const applies = map === '全部地图' || eventMaps.includes(map);
      if (state.state === 'expired') return;
      if (state.state === 'upcoming') {
        content.append(card(event.name + ' / 即将开启',
          event.startsAt + ' 开始；活动未开始，不加入当前地图活动层。', '未开始'));
        return;
      }
      if (state.state !== 'active') {
        content.append(card(event.name + ' / 时间待核',
          '日期字段不完整，暂不启用此活动图层。', '待核实'));
        return;
      }
      if (!applies) return;
      shownSpecial++;
      const mapLabel = map === '全部地图' ? '适用地图：' + eventMaps.join('、') + '。' : map + '：本图适用。';
      const details = event.name === 'Merry Lootmas'
        ? (map === '全部地图' || map === '零号大坝'
          ? '零号大坝树下多人互动表演可触发塔吉特殊空投；礼物盒支持队友交换。'
          : '本图只确认属于特殊礼包空投适用地图；不推断树的位置或触发方式。')
        : event.details;
      content.append(card(event.name + ' · ' + event.startsAt + '—' + event.endsAt,
        mapLabel + details, '限时活动'));
    });
    if (!shownSpecial) {
      content.append(card('暖冬特殊礼包空投',
        '当前地图没有正在生效且已确认适用的特殊礼包空投活动。', '无当前活动'));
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
    const endEvidence = dataset.eventWindow?.endDateEvidence || 'unknown';
    content.append(el('div',
      '活动结束后自动隐藏活动图层，不删除常驻资源点。暖冬节结束日期证据等级：' + endEvidence + '；活动子项目分别按各自起止日期自动生效/过期。',
      'notice'));
    status.textContent = '活动资料已加载 · 按 Asia/Shanghai 日期自动生效/过期 · 坐标未核实';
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