(() => {
  'use strict';
  const MAPS = ['全部地图','零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站'];
  const $ = id => document.getElementById(id);
  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  let dataset = null;
  let coverage = null;
  let searchText = '';
  let category = 'all';
  let seasonFilter = 'all';

  // Spawn behavior is split into independent axes: candidate locations, per-match selection, and content availability.
  function spawnBehaviorLabel(lead) {
    const location = lead.candidateLocationPattern === 'fixed_candidates' ? '候选位置：固定候选集合' : '候选位置：未知';
    const selection = lead.perMatchSelection === 'random_subset' ? '每局选择：从候选集合随机抽取部分位置' :
      lead.perMatchSelection === 'not_established' ? '每局选择：来源未说明是否抽选子集' : '每局选择：未知';
    const availability = lead.contentAvailability === 'chance' ? '内容出现：概率刷新，不保证每局出现' : '内容出现：未知/未确认';
    return location + '；' + selection + '；' + availability;
  }

  // A season label is a source/review hint, never proof that a point is active.
  // Keep patch-recheck leads separate from both S12-era reports and clearly older sources.
  function seasonBucket(lead) {
    const status = String(lead.seasonReview?.status || '');
    // Any explicit recheck or verification warning takes precedence over an S12 label.
    if (/RECHECK|NOT_VERIFIED|UNVERIFIED|MODE_UNSPECIFIED|NOT_MAPPED|COLLISION_RECHECK/.test(status)) return 'recheck';
    if (/PRE_S12|S11_|OLD_OR_UNDATED/.test(status)) return 'historical';
    if (/CURRENT_S12|CN_S12_MULTI_SITE|GUIDE_AND_AGGREGATE_SUPPORTED_S12|CROSS_SOURCE_ROOM_CANDIDATE_S12/.test(status)) return 's12';
    return 'recheck';
  }

  // Heuristic issue tags help reviewers sort conflicts; they do not resolve them.
  function legacySpawnBehaviorLabel(lead) {
    switch (lead.spawnBehavior) {
      case 'fixed': return '旧版位置机制：固定位置候选（不代表每局必有物资/密码房可用）';
      case 'random': return '旧版位置机制：候选点随机抽取（不代表本点每局刷新）';
      case 'chance': return '旧版位置机制：概率刷新（不保证每局出现）';
      default: return '旧版位置机制：未知/未确认（不按固定刷新处理）';
    }
  }

  function locationPrecisionLabel(lead) {
    if (lead.locationPrecision === 'area_only') return '位置精度：仅区域级线索，未达到具体桌面/容器定位；需要图像或当前客户端证据';
    if (lead.locationPrecision === 'room_or_subarea') return '位置精度：房间/子区域级，仍未映射精确坐标';
    if (lead.locationPrecision === 'unresolved') return '位置精度：房间边界或具体位置未解决';
    return '';
  }

  function evidenceScopeLabel(lead) {
    if (lead.evidenceScope === 'room_level_candidate') {
      const freshness = lead.sourceFreshness === 'pre_s12_or_undated' ? '来源时效：S12前或未登记日期' : '来源时效：待核对';
      const status = lead.currentClientStatus === 'not_rechecked' ? '当前客户端：尚未复核' : '当前客户端：状态未知';
      const count = lead.countMeaning === 'unresolved_do_not_include_in_count'
        ? '数量口径：类型/房间未厘清，不纳入数量统计'
        : '数量口径：攻略估算，不代表单局固定刷新数量';
      return '证据范围：仅房间级候选；' + freshness + '；' + status + '；' + count;
    }
    if (lead.evidenceScope === 'pre_s12_map_candidate') {
      return '证据范围：S12前旧布局区域候选；巴克什2.0后未复核；不进入当前路线数据；候选区域列表不代表单局刷新数量';
    }
    if (lead.evidenceScope === 'area_only_candidate') {
      const freshness = lead.sourceFreshness === 'undated' ? '来源日期：未登记' : '来源日期：待核对';
      const status = lead.currentClientStatus === 'not_rechecked' ? '当前客户端：尚未复核' : '当前客户端：状态未知';
      const count = lead.countMeaning === 'candidate_area_list_not_verified_per_match_count'
        ? '数量口径：区域候选清单，不代表单局刷新数量' : '数量口径：未确认';
      return '证据范围：仅区域级候选，不能作为精确POI；' + freshness + '；' + status + '；' + count;
    }
    return '';
  }

  function sourceIndependenceLabel(lead) {
    if (lead.sourceIndependenceStatus === 'not_established') {
      return '来源独立性：未确认；相似攻略不能按独立实测来源累加';
    }
    return '';
  }

  function conflictKinds(lead) {
    const text = (lead.conflicts || []).join(' ');
    const kinds = [];
    if (/模式|超临界|普通AZ3|适用性|MODE_UNSPECIFIED/.test(text)) kinds.push('模式适用性');
    if (/楼层|1F|2F|一楼|二楼|三楼|桌面|位置|入口|通道|地标|参照物|方向/.test(text)) kinds.push('位置/楼层描述');
    if (/数量|个核心点|逐项|拆出|数量差|计数/.test(text)) kinds.push('数量统计');
    if (/刷新|概率|每局|固定|随机|密码值|每日/.test(text)) kinds.push('刷新机制');
    if (/容器|房卡|大红|密钥|物资类型|分类/.test(text)) kinds.push('物资/点位类型');
    if (/赛季|版本|改版|修复|当前布局|补丁|旧入口/.test(text)) kinds.push('版本时效');
    if (!kinds.length && (lead.conflicts || []).length) kinds.push('其他待核对');
    return kinds;
  }

  // Exact-text grouping exposes repeated root-issue wording without merging or resolving source records.
  function conflictRoots(leads) {
    const roots = new Map();
    for (const lead of leads) for (const raw of lead.conflicts || []) {
      const description = String(raw).trim().replace(/\s+/g, ' ');
      if (!description) continue;
      const root = roots.get(description) || { description, leads: [], maps: new Set() };
      root.leads.push(lead);
      root.maps.add(lead.map);
      roots.set(description, root);
    }
    return [...roots.values()].sort((a,b) => b.leads.length-a.leads.length || a.description.localeCompare(b.description,'zh-CN'));
  }

  // Exact normalized position-text matches are review candidates only; never merge POIs.
  function repeatedPositionDescriptions(leads) {
    const groups = new Map();
    for (const lead of leads) {
      const description = String(lead.positionDescription || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
      if (!description) continue;
      const key = lead.map + '|' + description;
      const group = groups.get(key) || { map: lead.map, description, leads: [] };
      group.leads.push(lead);
      groups.set(key, group);
    }
    return [...groups.values()].filter(group => group.leads.length > 1)
      .sort((a,b) => b.leads.length-a.leads.length || a.description.localeCompare(b.description,'zh-CN'));
  }

  // Same map + normalized area + floor is a review cluster, not proof of one POI.
  function sameAreaFloorClusters(leads) {
    const groups = new Map();
    for (const lead of leads) {
      const area = String(lead.area || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
      const floor = String(lead.floor || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
      if (!area || !floor) continue;
      const key = [lead.map, area, floor].join('|');
      const group = groups.get(key) || { map: lead.map, area: lead.area, floor: lead.floor, leads: [] };
      group.leads.push(lead);
      groups.set(key, group);
    }
    return [...groups.values()].filter(group => group.leads.length > 1)
      .sort((a,b) => b.leads.length-a.leads.length || a.area.localeCompare(b.area,'zh-CN'));
  }

  function locationReviewReason(lead) {
    const reasons = [];
    if (lead.evidenceScope === 'pre_s12_map_candidate') reasons.push('S12前旧布局候选，当前巴克什2.0布局尚未复核');
    if (lead.evidenceScope === 'area_only_candidate' || lead.locationPrecision === 'area_only') reasons.push('仅区域级证据，尚不足以落成精确POI');
    if (/待核实|待确认/.test(String(lead.floor || ''))) reasons.push('楼层/垂直位置仍待核实');
    if (/具体桌面待图示核实|当前需按游戏内地标核对|重新找门/.test(String(lead.positionDescription || ''))) reasons.push('原描述明确要求图示或当前客户端再次定位');
    if (lead.locationPrecision === 'unresolved') reasons.push('具体房间或子位置尚未解决');
    return [...new Set(reasons)];
  }

  function locationReviewItems(leads) {
    return leads.map(lead => ({ lead, reasons: locationReviewReason(lead) }))
      .filter(item => item.reasons.length > 0);
  }

  function datasetAudit(leads) {
    const sourceIds = new Set(dataset.sources.map(source => source.id));
    const leadIds = new Set();
    let duplicateLeadIds = 0, missingSourceRefs = 0, leadsWithoutSources = 0, blankDescriptions = 0;
    let missingSpawnDimensions = 0, invalidSpawnDimensions = 0, legacySpawnMismatches = 0;
    for (const lead of leads) {
      if (leadIds.has(lead.id)) duplicateLeadIds++;
      leadIds.add(lead.id);
      const refs = lead.sourceIds || [];
      if (!refs.length) leadsWithoutSources++;
      if (refs.some(id => !sourceIds.has(id))) missingSourceRefs++;
      if (!String(lead.positionDescription || '').trim()) blankDescriptions++;
      const locationOk = ['fixed_candidates','unknown'].includes(lead.candidateLocationPattern);
      const selectionOk = ['random_subset','not_established','unknown'].includes(lead.perMatchSelection);
      const availabilityOk = ['chance','unknown'].includes(lead.contentAvailability);
      if (lead.candidateLocationPattern == null || lead.perMatchSelection == null || lead.contentAvailability == null) missingSpawnDimensions++;
      else if (!locationOk || !selectionOk || !availabilityOk) invalidSpawnDimensions++;
      const expected = lead.spawnBehavior === 'fixed'
        ? ['fixed_candidates','not_established','unknown']
        : lead.spawnBehavior === 'random'
          ? ['fixed_candidates','random_subset','unknown']
          : lead.spawnBehavior === 'chance'
            ? ['fixed_candidates','not_established','chance']
            : null;
      // Legacy "unknown" may be refined from explicit source wording; only enforce mappings for known legacy values.
      if (expected && (lead.candidateLocationPattern !== expected[0] || lead.perMatchSelection !== expected[1] || lead.contentAvailability !== expected[2])) legacySpawnMismatches++;
    }
    return { duplicateLeadIds, missingSourceRefs, leadsWithoutSources, blankDescriptions, missingSpawnDimensions, invalidSpawnDimensions, legacySpawnMismatches };
  }


  // Source registry health is separate from lead-level evidence quality.
  // Shared URLs can represent aliases or distinct dated claims on a listing page.
  function sourceRegistryAudit() {
    const used = new Set(dataset.leads.flatMap(lead => lead.sourceIds || []));
    const byUrl = new Map();
    for (const source of dataset.sources) {
      const list = byUrl.get(source.url) || [];
      list.push(source);
      byUrl.set(source.url, list);
    }
    const duplicateAliasGroups = [...byUrl.values()].filter(group =>
      group.length > 1 && group.some(source => source.sourceIdentityStatus === 'duplicate_record_same_url'));
    const sharedListingGroups = [...byUrl.values()].filter(group =>
      group.length > 1 && group.some(source => source.sourceIdentityStatus === 'distinct_date_claim_same_listing_url'));
    return {
      unreferencedSources: dataset.sources.filter(source => !used.has(source.id)).length,
      duplicateAliasGroups: duplicateAliasGroups.length,
      sharedListingGroups: sharedListingGroups.length,
      undatedSources: dataset.sources.filter(source =>
        source.publicationDateStatus === 'not_registered' || !source.publishedAt || source.publishedAt === 'unknown').length
    };
  }

  // Source registry health is separate from lead-level evidence quality.
  // Shared URLs can represent aliases or distinct dated claims on a listing page.
  function sourceRegistryAudit() {
    const used = new Set(dataset.leads.flatMap(lead => lead.sourceIds || []));
    const byUrl = new Map();
    for (const source of dataset.sources) {
      const group = byUrl.get(source.url) || [];
      group.push(source);
      byUrl.set(source.url, group);
    }
    const groups = [...byUrl.values()];
    return {
      unreferencedSources: dataset.sources.filter(source => !used.has(source.id)).length,
      duplicateAliasGroups: groups.filter(group => group.length > 1 &&
        group.some(source => source.sourceIdentityStatus === 'duplicate_record_same_url')).length,
      sharedListingGroups: groups.filter(group => group.length > 1 &&
        group.some(source => source.sourceIdentityStatus === 'distinct_date_claim_same_listing_url')).length,
      undatedSources: dataset.sources.filter(source =>
        source.publicationDateStatus === 'not_registered' || !source.publishedAt || source.publishedAt === 'unknown').length
    };
  }

  function selectedMap() {
    const value = $('mapSelect')?.value;
    return MAPS.includes(value) ? value : '零号大坝';
  }
  function matchingLeads() {
    if (!dataset) return [];
    const query = searchText.trim().toLocaleLowerCase();
    const matches = dataset.leads.filter(lead => {
      if (selectedMap() !== '全部地图' && lead.map !== selectedMap()) return false;
      if (category !== 'all' && lead.category !== category) return false;
      if (seasonFilter !== 'all' && seasonBucket(lead) !== seasonFilter) return false;
      if (!query) return true;
      return [lead.name,lead.area,lead.floor,lead.positionDescription,lead.notes,lead.evidenceScope,lead.sourceFreshness,lead.currentClientStatus,lead.countMeaning,...(lead.reviewFlags||[]),...(lead.conflicts||[])]
        .filter(Boolean).join(' ').toLocaleLowerCase().includes(query);
    });
    // Zero Dam's current S12 high-value candidates are shown first; this is a review priority, not a claim of verified spawn points.
    if (selectedMap() === '零号大坝') {
      const categoryRank = { valuable: 0, card: 1, container: 2 };
      const seasonRank = lead => {
        const status = String(lead.seasonReview?.status || '');
        if (/CURRENT_S12|CN_S12/.test(status)) return 0;
        if (/PRE_S12|S11_|OLD_OR_UNDATED/.test(status)) return 2;
        return 1;
      };
      matches.sort((a, b) =>
        (categoryRank[a.category] ?? 9) - (categoryRank[b.category] ?? 9) ||
        seasonRank(a) - seasonRank(b) ||
        String(a.area || '').localeCompare(String(b.area || ''), 'zh-CN'));
    }
    return matches;
  }
  function appendSourceDetails(card, lead) {
    const sourceMap = new Map(dataset.sources.map(source => [source.id, source]));
    const section = make('div', null, 'research-lead-sources');
    section.style.cssText = 'margin-top:7px;padding-top:7px;border-top:1px solid #24384a;font-size:11px;color:#a9bdcc';
    const heading = make('strong', '来源明细（' + (lead.sourceIds || []).length + ' 条登记来源）');
    heading.style.display = 'block';
    heading.style.marginBottom = '4px';
    section.append(heading);
    for (const id of lead.sourceIds || []) {
      const source = sourceMap.get(id);
      const row = make('div', null);
      row.style.cssText = 'margin:4px 0;line-height:1.5;overflow-wrap:anywhere';
      if (!source) {
        row.textContent = '未解析来源：' + id;
      } else {
        const title = make('a', source.title || id);
        title.href = source.url;
        title.target = '_blank';
        title.rel = 'noopener noreferrer';
        title.style.color = '#75d8e7';
        row.append(title);
        const date = source.publishedAt ? ' · ' + source.publishedAt : ' · 发布时间未登记';
        row.append(make('span', date));
        if (source.notes) {
          const note = make('div', source.notes);
          note.style.cssText = 'color:#91a6b8;margin-left:8px';
          row.append(note);
        }
      }
      section.append(row);
    }
    if ((lead.sourceIds || []).length > 1) {
      section.append(make('div', '注意：多条来源可能互相转载，不等于多次独立实测。', 'research-lead-warning'));
    }
    card.append(section);
  }

  function fillPointForm(lead) {
    const sourceMap = new Map(dataset.sources.map(source => [source.id, source]));
    const sourceText = (lead.sourceIds || []).map(id => {
      const source = sourceMap.get(id);
      return source ? source.title + ' (' + source.url + ')' : id;
    }).join('；');
    const details = [
      lead.positionDescription,
      lead.suggestedLayerId ? '建议查看图层：' + lead.suggestedLayerId : '',
      lead.category === 'container' ? '点位分类提示：电子容器候选（带入表单时使用“其他/辅助”分类，不标作大红或房卡）。' : '',
      lead.notes ? '攻略备注：' + lead.notes : '',
      lead.seasonReview?.note ? '国服当前赛季复核：' + lead.seasonReview.note : '',
      lead.conflicts?.length ? '来源冲突/待核对：' + lead.conflicts.join('；') : '',
      '研究候选，尚未实测核验；此条没有地图坐标。'
    ].filter(Boolean).join(' ');
    $('pointName').value = lead.name;
    $('pointType').value = lead.type;
    $('pointCategory').value = lead.category === 'container' ? 'other' : lead.category;
    $('spawnBehavior').value = ['fixed','random','chance','unknown'].includes(lead.spawnBehavior) ? lead.spawnBehavior : 'unknown';
    $('pointFloor').value = lead.floor || '';
    $('pointSubtype').value = lead.area || '';
    $('pointCondition').value = details.slice(0, 240);
    $('pointSource').value = ('研究线索：' + sourceText).slice(0, 500);
    $('pointStatus').value = 'unverified';
    const notice = $('researchLeadNotice');
    notice.textContent = '已带入候选描述：' + lead.name + '。尚未添加坐标；请核对当前地图和楼层后，在底图上手动点选准确位置。未实测前保持“待核验”。';
    $('pointName').focus();
    $('pointName').scrollIntoView({behavior:'smooth',block:'center'});
  }
  function renderCoverage() {
    const panel = $('resourceCoveragePanel');
    if (!panel) return;
    panel.replaceChildren();
    panel.append(make('strong', '六图资源类别覆盖清单'));
    if (!coverage || !Array.isArray(coverage.maps) || !Array.isArray(coverage.categories)) {
      panel.append(make('div', '覆盖清单加载中或不可用；现有研究线索不代表类别已收齐。', 'small'));
      return;
    }
    const selected = selectedMap();
    const maps = coverage.maps.filter(entry => selected === '全部地图' || entry.map === selected);
    const rows = maps.flatMap(entry => entry.categories || []);
    const pending = rows.filter(row => !['audited','not_present_verified'].includes(row.status)).length;
    const candidateCount = rows.filter(row => row.status === 'candidate_found').length;
    const verifyCount = rows.filter(row => row.status === 'needs_current_verification').length;
    const researchingCount = rows.filter(row => row.status === 'researching').length;
    const noLeadCount = rows.filter(row => row.status === 'no_reliable_lead').length;
    const total = rows.length;
    panel.append(make('div', '当前范围：' + (selected === '全部地图' ? '六张地图' : selected) +
      ' · 待完成 ' + pending + ' / ' + total + ' 项；已有候选 ' + candidateCount +
      '，待当前赛季复核 ' + verifyCount + '，研究中 ' + researchingCount +
      '，暂无线索 ' + noLeadCount + '。未核查不代表该地图有或没有该类资源。', 'notice full'));
    panel.append(make('div', '类别清单来自公开互动地图的资源分类目录，仅作查漏索引；每个点仍需核对国服当前赛季、具体楼层/子位置和来源，不能直接当作已验证坐标。', 'small'));
    for (const entry of maps) {
      const details = make('details');
      details.style.cssText = 'margin:8px 0;padding:8px;border:1px solid #293d50;border-radius:7px';
      const mapRows = entry.categories || [];
      const summary = make('summary', entry.map + ' · 候选 ' +
        mapRows.filter(row => row.status === 'candidate_found').length + ' 类 · 待复核 ' +
        mapRows.filter(row => row.status === 'needs_current_verification').length + ' 类 · 已核实 ' +
        mapRows.filter(row => ['audited','not_present_verified'].includes(row.status)).length + ' 类');
      summary.style.cursor = 'pointer';
      details.append(summary);
      for (const row of entry.categories || []) {
        const category = (coverage.categories || []).find(item => item.id === row.categoryId);
        const statusLabels = {
          not_started: '未开始',
          researching: '研究中',
          candidate_found: '已发现候选，尚未确认点位',
          needs_current_verification: '待当前赛季复核',
          no_reliable_lead: '暂无可靠线索（不代表不存在）',
          not_audited: '尚未核查',
          audited: '已完成分类核查',
          not_present_verified: '已核实该图无此类资源'
        };
        const line = make('div', (category ? category.name : row.categoryId) + '：' +
          (statusLabels[row.status] || '状态待定义') +
          (row.note ? ' · ' + row.note : ''), 'small');
        line.style.cssText = 'padding:3px 0;border-top:1px solid #1d3040';
        details.append(line);
      }
      panel.append(details);
    }
  }

  function render() {
    const panel = $('researchLeadPanel');
    if (!panel || !dataset) return;
    const leads = matchingLeads();
    const summary = $('researchLeadSummary');
    const mapLeads = dataset.leads.filter(lead => selectedMap() === '全部地图' || lead.map === selectedMap());
    const s12Count = mapLeads.filter(lead => seasonBucket(lead) === 's12').length;
    const historicalCount = mapLeads.filter(lead => seasonBucket(lead) === 'historical').length;
    const recheckCount = mapLeads.filter(lead => seasonBucket(lead) === 'recheck').length;
    const conflictCount = mapLeads.filter(lead => lead.conflicts?.length > 0).length;
    const multiSourceCount = mapLeads.filter(lead => (lead.sourceIds?.length || 0) > 1).length;
    const modeUnconfirmedCount = mapLeads.filter(lead => (lead.reviewFlags || []).includes('mode_applicability_unconfirmed')).length;
    const undatedSourceCount = dataset.sources.filter(source => source.publicationDateStatus === 'not_registered').length;
    const spawnCounts = { fixedCandidates: 0, randomSubset: 0, chance: 0, unknown: 0 };
    for (const lead of mapLeads) {
      if (lead.candidateLocationPattern === 'fixed_candidates') spawnCounts.fixedCandidates++;
      else spawnCounts.unknown++;
      if (lead.perMatchSelection === 'random_subset') spawnCounts.randomSubset++;
      if (lead.contentAvailability === 'chance') spawnCounts.chance++;
    }
    const spawnSummary = '刷新机制拆分：固定候选位置 ' + spawnCounts.fixedCandidates +
      '、每局随机抽选子集 ' + spawnCounts.randomSubset + '、内容概率出现 ' + spawnCounts.chance +
      '、候选位置未知 ' + spawnCounts.unknown + '。这些是来源描述分类，不是实测刷新率。';
    const issueCounts = new Map();
    for (const lead of mapLeads) for (const kind of conflictKinds(lead)) issueCounts.set(kind, (issueCounts.get(kind) || 0) + 1);
    const issueSummary = [...issueCounts].map(([kind,count]) => kind + ' ' + count + '条线索').join('、') || '暂无已登记冲突';
    const roots = conflictRoots(mapLeads);
    const positionTextClusters = repeatedPositionDescriptions(mapLeads);
    const locationReviews = locationReviewItems(mapLeads);
    const sameAreaFloorGroups = sameAreaFloorClusters(mapLeads);
    const conflictEntryCount = mapLeads.reduce((sum, lead) => sum + (lead.conflicts || []).length, 0);
    const repeatedRoots = roots.filter(root => root.leads.length > 1).length;
    const audit = datasetAudit(mapLeads);
    const sourceAudit = sourceRegistryAudit();
    const auditSummary = '数据完整性：重复线索ID ' + audit.duplicateLeadIds +
      '、缺失来源引用 ' + audit.missingSourceRefs + '、无来源线索 ' + audit.leadsWithoutSources +
      '、空位置描述 ' + audit.blankDescriptions + '；刷新维度缺失 ' + audit.missingSpawnDimensions +
      '、枚举异常 ' + audit.invalidSpawnDimensions + '、旧字段映射不一致 ' + audit.legacySpawnMismatches +
      '。来源登记：未被点位直接引用 ' + sourceAudit.unreferencedSources + ' 条（可能是背景资料）；完全重复别名组 ' + sourceAudit.duplicateAliasGroups + ' 组；同一公告列表页的不同日期声明组 ' + sourceAudit.sharedListingGroups + ' 组；日期未登记 ' + sourceAudit.undatedSources + ' 条。未引用来源不自动视为错误。';
    const mapBreakdown = MAPS.filter(map => map !== '全部地图').map(map => {
      const count = dataset.leads.filter(lead => lead.map === map).length;
      return map + ' ' + count;
    }).join(' · ');
    summary.textContent = selectedMap() === '全部地图'
      ? '六图并行视图：当前筛选 ' + leads.length + ' / 共 ' + mapLeads.length +
        ' 条；S12时期来源 ' + s12Count + '、旧赛季/旧资料 ' + historicalCount +
        '、版本或实机待复核 ' + recheckCount + '；来源冲突 ' + conflictCount +
        '、多来源 ' + multiSourceCount + '；模式适用性未确认 ' + modeUnconfirmedCount + ' 条；来源日期未登记 ' + undatedSourceCount + ' 条（全库）；冲突描述 ' + conflictEntryCount + ' 条，按完全相同文本归并为 ' + roots.length + ' 类（重复类 ' + repeatedRoots + '）。冲突类型（启发式）：' + issueSummary + '。分布：' + mapBreakdown +
        '。' + spawnSummary + '。' + auditSummary + '全部仍未映射坐标、未实测确认。'
      : selectedMap() + '：当前筛选 ' + leads.length + ' 条 / 本图共 ' + mapLeads.length +
        ' 条；S12时期来源 ' + s12Count + ' 条、旧赛季/旧资料 ' + historicalCount + ' 条、版本或实机待复核 ' +
        recheckCount + ' 条；有来源冲突 ' + conflictCount + ' 条、多来源 ' + multiSourceCount + ' 条；模式适用性未确认 ' + modeUnconfirmedCount + ' 条；来源日期未登记 ' + undatedSourceCount + ' 条（全库）；冲突描述 ' + conflictEntryCount + ' 条，按完全相同文本归并为 ' + roots.length + ' 类（重复类 ' + repeatedRoots + '）。冲突类型（启发式）：' + issueSummary + '。' + spawnSummary + '。' + auditSummary + '全部仍未映射坐标、未实测确认。';
    renderCoverage();
    const list = $('researchLeadList');
    list.replaceChildren();
    if (selectedMap() === '零号大坝') {
      const zeroDamLeads = dataset.leads.filter(lead => lead.map === '零号大坝');
      const valuable = zeroDamLeads.filter(lead => lead.category === 'valuable');
      const neutron = valuable.filter(lead => /中子探测器/.test(lead.name)).length;
      const plasma = valuable.filter(lead => /等离子切割机/.test(lead.name)).length;
      const cards = zeroDamLeads.filter(lead => lead.category === 'card' && !/每日密码房/.test(lead.name)).length;
      const password = zeroDamLeads.filter(lead => lead.category === 'card' && /每日密码房/.test(lead.name)).length;
      const electronics = zeroDamLeads.filter(lead => lead.category === 'container').length;
      const summaryCard = make('section', null, 'research-zero-dam-summary');
      summaryCard.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #8a6b35;border-radius:8px;background:#211d15';
      summaryCard.append(make('strong', '零号大坝 · 当前研究重点'));
      summaryCard.append(make('div', '高价值候选 ' + valuable.length + ' 条：中子探测器 ' + neutron + ' 处、等离子切割机 ' + plasma + ' 处；房卡候选 ' + cards + ' 条；每日密码房入口线索 ' + password + ' 条；行政楼电子容器房间候选 ' + electronics + ' 条。', 'research-lead-description'));
      summaryCard.append(make('div', '当前没有可靠证据证明零号大坝存在地图专属大红；以上大红均按普通/通用概率候选处理。全部是文字线索，不是已校准坐标；不会自动加入导航。锁卡房只记录位置、门禁和接近路线，不登记房内物资。', 'research-lead-warning'));
      list.append(summaryCard);
    }
    const rootPanel = make('section', null, 'research-conflict-roots');
    rootPanel.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #385064;border-radius:8px;background:#101d29';
    const rootTitle = make('strong', '冲突根因聚类（完全相同文本）');
    rootTitle.style.display = 'block';
    rootPanel.append(rootTitle);
    rootPanel.append(make('div', '只按冲突原文完全一致归组，不代表已确认是同一事实；不同表述可能仍指向同一问题。原始线索和冲突不会被删除。', 'small'));
    for (const root of roots) {
      const item = make('div', null, 'research-conflict-root');
      item.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid #293d50';
      item.append(make('div', '影响 ' + root.leads.length + ' 条线索 · ' + [...root.maps].join('、'), 'research-lead-tag'));
      item.append(make('div', root.description, 'research-lead-description'));
      const names = root.leads.map(lead => lead.name + ' [' + lead.id + ']').join('；');
      item.append(make('div', names, 'small'));
      rootPanel.append(item);
    }
    list.append(rootPanel);
    const positionPanel = make('section', null, 'research-position-text-clusters');
    positionPanel.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #385064;border-radius:8px;background:#101d29';
    positionPanel.append(make('strong', '相同位置描述候选（仅文本匹配）'));
    positionPanel.append(make('div', '同一地图内位置描述文字完全一致时列在一起，供人工核对；不同区域、楼层或子位置仍分别保留，绝不自动合并。', 'small'));
    if (!positionTextClusters.length) positionPanel.append(make('div', '当前筛选没有相同描述候选组。', 'small'));
    for (const group of positionTextClusters) {
      const item = make('div', null, 'research-conflict-root');
      item.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid #293d50';
      item.append(make('div', group.map + ' · ' + group.leads.length + ' 条线索', 'research-lead-tag'));
      item.append(make('div', group.description, 'research-lead-description'));
      item.append(make('div', group.leads.map(lead => lead.name + ' [' + lead.id + '] · ' + [lead.area,lead.floor].filter(Boolean).join(' / ')).join('；'), 'small'));
      positionPanel.append(item);
    }
    list.append(positionPanel);
    const locationPanel = make('section', null, 'research-location-review');
    locationPanel.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #385064;border-radius:8px;background:#101d29';
    locationPanel.append(make('strong', '定位精度 / 当前布局复核优先项（不自动改点位）'));
    locationPanel.append(make('div', '按来源已明确标出的区域级证据、楼层待核实和旧布局/图示复核要求筛选。它们仍是研究线索，不是已确认坐标。', 'small'));
    if (!locationReviews.length) locationPanel.append(make('div', '当前筛选没有命中已登记的定位复核标记。', 'small'));
    for (const review of locationReviews) {
      const lead = review.lead;
      const item = make('div', null, 'research-conflict-root');
      item.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid #293d50';
      item.append(make('div', lead.map + ' · ' + lead.name + ' [' + lead.id + ']', 'research-lead-tag'));
      item.append(make('div', [lead.area,lead.floor].filter(Boolean).join(' / ') + ' · ' + lead.positionDescription, 'research-lead-description'));
      item.append(make('div', review.reasons.join('；'), 'research-lead-warning'));
      locationPanel.append(item);
    }
    list.append(locationPanel);
    const areaFloorPanel = make('section', null, 'research-area-floor-clusters');
    areaFloorPanel.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #385064;border-radius:8px;background:#101d29';
    areaFloorPanel.append(make('strong', '同区域 / 同楼层交叉核验候选'));
    areaFloorPanel.append(make('div', '按地图、区域名和楼层文字归组。相同区域与楼层不代表同一个刷新点，也不代表不同类别可以合并；每条线索及其来源保持独立。', 'small'));
    if (!sameAreaFloorGroups.length) areaFloorPanel.append(make('div', '当前筛选没有同区域同楼层候选组。', 'small'));
    for (const group of sameAreaFloorGroups) {
      const item = make('div', null, 'research-conflict-root');
      item.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid #293d50';
      item.append(make('div', group.map + ' · ' + group.area + ' · ' + group.floor + ' · ' + group.leads.length + ' 条', 'research-lead-tag'));
      const sourceById = new Map((dataset.sources || []).map(source => [source.id, source]));
      const sourceUrls = new Set();
      let unresolvedSourceRefs = 0;
      for (const lead of group.leads) {
        for (const sourceId of lead.sourceIds || []) {
          const source = sourceById.get(sourceId);
          if (!source || !source.url) unresolvedSourceRefs++;
          else sourceUrls.add(source.url);
        }
        item.append(make('div', lead.name + ' [' + lead.id + ']', 'research-lead-description'));
        item.append(make('div', lead.positionDescription + ' · 来源：' + (lead.sourceIds || []).join('、'), 'small'));
      }
      const evidenceNote = sourceUrls.size <= 1
        ? '证据独立性提醒：本组线索目前只对应 ' + sourceUrls.size + ' 个可识别来源网址，不能互相算作独立佐证。'
        : '证据独立性提醒：本组对应 ' + sourceUrls.size + ' 个不同来源网址；不同网址仍不自动代表独立实测。';
      item.append(make('div', evidenceNote + (unresolvedSourceRefs ? ' 另有 ' + unresolvedSourceRefs + ' 条来源引用无法解析。' : ''), 'research-lead-warning'));
      areaFloorPanel.append(item);
    }
    list.append(areaFloorPanel);
    if (!leads.length) {
      list.append(make('div','没有匹配的文字线索。','small'));
      return;
    }
    for (const lead of leads) {
      const card = make('div',null,'research-lead-card');
      const top = make('div',null,'research-lead-top');
      if (selectedMap() === '全部地图') top.append(make('span',lead.map,'research-lead-tag'));
      top.append(make('strong',lead.name));
      const categoryLabel = lead.category === 'valuable' ? '大红候选' : lead.category === 'container' ? '电子容器候选' : '房卡候选';
      top.append(make('span',categoryLabel,'research-lead-tag'));
      card.append(top);
      card.append(make('div',[lead.area,lead.floor].filter(Boolean).join(' · '),'small'));
      card.append(make('p',lead.positionDescription,'research-lead-description'));
      card.append(make('div', spawnBehaviorLabel(lead), 'research-lead-warning'));
      const precisionLabel = locationPrecisionLabel(lead);
      if (precisionLabel) card.append(make('div', precisionLabel, 'research-lead-warning'));
      const evidenceLabel = evidenceScopeLabel(lead);
      if (evidenceLabel) card.append(make('div', evidenceLabel, 'research-lead-warning'));
      const independenceLabel = sourceIndependenceLabel(lead);
      if (independenceLabel) card.append(make('div', independenceLabel, 'research-lead-warning'));
      const reviewBucket = seasonBucket(lead);
      const reviewLabel = reviewBucket === 's12' ? '资料状态：S12时期来源线索（仍待实测）' :
        reviewBucket === 'historical' ? '资料状态：旧赛季/旧资料（不应直接用于当前路线）' :
        '资料状态：版本或实机待复核（暂不能视为当前有效）';
      card.append(make('div', reviewLabel, 'research-lead-warning'));
      if (lead.modeApplicability) card.append(make('div','模式适用性：'+lead.modeApplicability,'research-lead-warning'));
      if (lead.seasonReview?.note) card.append(make('div','赛季复核：'+lead.seasonReview.note,'research-lead-warning'));
      if (lead.conflicts?.length) {
        const kinds = conflictKinds(lead);
        card.append(make('div','待核对类型（自动归类，不代表已解决）：' + kinds.join('、'),'research-lead-warning'));
        card.append(make('div','存在来源冲突：'+lead.conflicts.join('；'),'research-lead-warning'));
      }
      appendSourceDetails(card, lead);
      const button = make('button','带入点位表单','research-lead-use');
      button.type = 'button';
      button.addEventListener('click',() => fillPointForm(lead));
      card.append(button);
      list.append(card);
    }
  }
  function mount() {
    const aside = document.querySelector('.left');
    if (!aside || $('researchLeadPanel')) return;
    const panel = make('section',null,'panel full');
    panel.id = 'researchLeadPanel';
    const heading = make('h3','资料候选点 / RESEARCH LEADS');
    panel.append(heading);
    panel.append(make('div','只提供文字线索，不代表已确认刷新坐标。选择候选只会填写点位表单，不会自动在地图上落点。','notice full'));
    const search = make('input');
    search.id = 'researchLeadSearch';
    search.type = 'search';
    search.placeholder = '搜索名称、区域、楼层或位置描述';
    search.addEventListener('input',() => {searchText=search.value;render()});
    panel.append(search);
    const filter = make('select');
    filter.id = 'researchLeadCategory';
    for (const [value,label] of [['all','全部候选'],['valuable','大红候选'],['card','房卡候选'],['container','电子容器候选']]) {
      const option = make('option',label); option.value=value; filter.append(option);
    }
    filter.addEventListener('change',() => {category=filter.value;render()});
    panel.append(filter);
    const season = make('select');
    season.id = 'researchLeadSeasonFilter';
    for (const [value,label] of [['all','全部审核状态'],['s12','S12时期来源线索（仍待实测）'],['historical','旧赛季/旧资料'],['recheck','版本或实机待复核']]) {
      const option = make('option',label); option.value=value; season.append(option);
    }
    season.addEventListener('change',() => {seasonFilter=season.value;render()});
    panel.append(season);
    const summary = make('div','正在加载研究线索…','small');
    summary.id = 'researchLeadSummary';
    panel.append(summary);
    const notice = make('div','选择一条候选后，将描述带入左侧点位表单。','notice full');
    notice.id = 'researchLeadNotice';
    panel.append(notice);
    const coveragePanel = make('section', null, 'research-resource-coverage');
    coveragePanel.id = 'resourceCoveragePanel';
    coveragePanel.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #385064;border-radius:8px;background:#101d29';
    panel.append(coveragePanel);
    const list = make('div');
    list.id = 'researchLeadList';
    panel.append(list);
    aside.append(panel);
    $('mapSelect')?.addEventListener('change',render);
  }
  async function init() {
    mount();
    try {
      const response = await fetch('/data/point-research-leads.json');
      if (!response.ok) throw new Error('HTTP ' + response.status);
      dataset = await response.json();
      if (!Array.isArray(dataset.leads) || !Array.isArray(dataset.sources)) throw new Error('资料格式无效');
      try {
        const coverageResponse = await fetch('/data/resource-category-coverage.json');
        if (!coverageResponse.ok) throw new Error('HTTP ' + coverageResponse.status);
        coverage = await coverageResponse.json();
      } catch (coverageError) {
        coverage = null;
      }
      render();
    } catch (error) {
      const summary = $('researchLeadSummary');
      if (summary) summary.textContent = '研究线索加载失败：' + error.message;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
