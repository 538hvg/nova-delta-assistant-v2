import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={};vm.runInNewContext(fs.readFileSync(new URL('./point-data-audit.js',import.meta.url),'utf8'),context);
const audit=context.NovaPointDataAudit.auditPointCatalog;
const catalog=JSON.parse(fs.readFileSync(new URL('./data/point-catalog.json',import.meta.url),'utf8'));
const layers=JSON.parse(fs.readFileSync(new URL('./maps/layers.manifest.json',import.meta.url),'utf8'));
test('real catalog audit reports six-map coverage without counting external references',()=>{
 const report=audit(catalog,layers);
 assert.equal(report.total,18);
 assert.equal(report.byMap['零号大坝'].total,18);
 assert.equal(report.byMap['零号大坝'].types.spawn,14);
 assert.equal(report.byMap['零号大坝'].types.extract,4);
 assert.deepEqual(Array.from(report.coverage.filter(x=>x.empty),x=>x.map),['长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站']);
 assert.ok(report.warnings.some(x=>x.includes('社区来源点位')));
 assert.match(report.disclaimer,/不证明点位真实存在/);
});
test('duplicate IDs and out-of-range coordinates are errors',()=>{
 const point={...catalog.records[0]};
 const report=audit({...catalog,records:[point,{...point,x:1.1}]},layers);
 assert.ok(report.errors.some(x=>x.includes('坐标超出')));
 assert.ok(report.errors.some(x=>x.includes('重复 ID')));
});
test('layer references must exist and belong to the same map',()=>{
 const point={...catalog.records[0],layerId:'not-a-real-layer'};
 const report=audit({...catalog,records:[point]},layers);
 assert.ok(report.errors.some(x=>x.includes('楼层 ID 不存在')));
 const foreign=layers.layers.find(x=>x.map!=='零号大坝');
 const report2=audit({...catalog,records:[{...catalog.records[0],layerId:foreign.id}]},layers);
 assert.ok(report2.errors.some(x=>x.includes('楼层 ID 与地图不匹配')));
});
test('verified points require image identity; community points remain warnings',()=>{
 const point={...catalog.records[0],verification:'verified'};
 const report=audit({...catalog,records:[point]},layers);
 assert.ok(report.errors.some(x=>x.includes('已实测点位缺少地图图片身份绑定')));
 assert.ok(report.warnings.some(x=>x.includes('坐标未绑定地图图片身份')));
});
test('exact duplicate coordinates are warned, not automatically removed',()=>{
 const a={...catalog.records[0]},b={...a,id:'another'};
 const report=audit({...catalog,records:[a,b]},layers);
 assert.ok(report.warnings.some(x=>x.includes('完全重合')));
 assert.equal(report.total,2);
});
test('unknown maps and malformed records are reported without crashing',()=>{
 const report=audit({...catalog,records:[null,{...catalog.records[0],map:'未知地图'}]},layers);
 assert.ok(report.errors.some(x=>x.includes('记录不是对象')));
 assert.ok(report.errors.some(x=>x.includes('未知地图')));
});
test('empty catalog returns coverage warnings for all six maps',()=>{
 const report=audit({...catalog,records:[]},layers);
 assert.equal(report.total,0);
 assert.equal(report.coverage.length,6);
 assert.equal(report.warningCount>=6,true);
});

test('editor loads and exposes the six-map point data audit',()=>{
 const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.ok(html.includes('<script src="/point-data-audit.js"></script>'));
 assert.ok(html.includes('id="pointDataAudit"'));
 assert.ok(html.includes('id="runPointDataAudit"'));
 assert.ok(html.includes('runPointDataAudit();'));
 assert.ok(html.includes("fetch('/data/point-research-leads.json')"));
 assert.ok(html.includes('auditResearchLeads(researchLeadDataset)'));
 assert.ok(html.includes('function renderResearchLeadReviewList()'));
 assert.ok(html.includes("source.url.startsWith('https://')"));
 assert.ok(html.includes("link.rel='noopener noreferrer'"));
 assert.ok(html.includes('S12来源时效'));
 assert.ok(html.includes('来源时效：旧赛季'));
 assert.ok(html.includes('freshnessByLead'));
 assert.ok(html.includes('resourceResearchCoverage'));
 assert.ok(html.includes('当前线索缺口'));
 assert.ok(html.includes('verificationByLead'));
 assert.ok(html.includes('tag.textContent=researchStageLabel(verification.stage)'));
 assert.ok(html.includes('function researchCategoryLabel(value)'));
 assert.ok(html.includes('function researchStageLabel(value)'));
 assert.ok(html.includes('id="researchSupplementalAudit"'));
 assert.ok(html.includes('function renderSupplementalResearchAudit()'));
 assert.ok(html.includes('longbowS12HighValueAreaAudit'));
 assert.ok(html.includes('brakkeshS12ContainerCoverageAudit'));
 assert.ok(html.includes('az3S12NormalContainerTaxonomyAudit'));
 assert.ok(html.includes('resourceResearchCoverage.gaps.map(gap=>gap.map+\'暂无\'+researchCategoryLabel(gap.category)+\'线索\')'));
 assert.ok(html.includes('实测步骤：'));
 assert.ok(html.includes('id="researchLeadCategoryFilter"'));
 assert.ok(html.includes('id="researchLeadStageFilter"'));
 assert.ok(html.includes('id="researchLeadSearch"'));
 assert.ok(html.includes('id="researchLeadFilterStatus"'));
 assert.ok(html.includes("const text=/^[\\u0000-\\u0020]*[=+\\-@]/.test(raw)"),'CSV export must neutralize spreadsheet formula prefixes');
 assert.ok(html.includes("$('researchLeadCategoryFilter').onchange=renderResearchLeadReviewList"));
 assert.ok(html.includes("$('researchLeadStageFilter').onchange=renderResearchLeadReviewList"));
 assert.ok(html.includes("$('researchLeadSearch').oninput=renderResearchLeadReviewList"));
 assert.ok(html.includes("const all=state.map==='全部地图'"));
 assert.ok(html.includes('没有符合筛选条件的研究线索。'));

});

const researchLeads=JSON.parse(fs.readFileSync(new URL('./data/point-research-leads.json',import.meta.url),'utf8'));

const resourceCoverage=JSON.parse(fs.readFileSync(new URL('./data/resource-category-coverage.json',import.meta.url),'utf8'));

test('per-map research summary lead counts match the live categorized lead ledger',()=>{
 const count=(map,category)=>researchLeads.leads.filter(lead=>lead.map===map&&lead.category===category).length;
 assert.equal(researchLeads.researchSummary.az3.cardLeads,count('AZ3核电站','card'));
 assert.equal(researchLeads.researchSummary.otherMaps['零号大坝'].cardLeads,count('零号大坝','card'));
 assert.equal(researchLeads.researchSummary.otherMaps['零号大坝'].valuableLeads,count('零号大坝','valuable'));
 assert.equal(researchLeads.researchSummary.otherMaps['长弓溪谷'].cardLeads,count('长弓溪谷','card'));
 assert.match(researchLeads.researchSummary.otherMaps['长弓溪谷'].note,/10条线索/);
 assert.equal(researchLeads.researchSummary.otherMaps['巴克什'].valuableRedLeads,count('巴克什','valuable'));
 assert.equal(researchLeads.researchSummary.otherMaps['航天基地'].cardLeads,count('航天基地','card'));
 assert.equal(researchLeads.researchSummary.otherMaps['航天基地'].valuableLeads,count('航天基地','valuable'));
 assert.equal(researchLeads.researchSummary.otherMaps['潮汐监狱'].cardLeads,count('潮汐监狱','card'));
 assert.equal(researchLeads.researchSummary.otherMaps['潮汐监狱'].valuableLeads,count('潮汐监狱','valuable'));
});
test('current research snapshots stay synchronized with the source ledger and category totals',()=>{
 const actualCategoryCounts=researchLeads.leads.reduce((counts,lead)=>{
  counts[lead.category]=(counts[lead.category]||0)+1;
  return counts;
 },{});
 assert.equal(researchLeads.snapshot.sourceCount,researchLeads.sources.length);
 assert.equal(researchLeads.snapshot.leadCount,researchLeads.leads.length);
 assert.equal(researchLeads.snapshot.sourceCount,149);
 assert.equal(researchLeads.supplementalCandidates.longbowS12HighValueAreaAudit.areas.length,7);
 assert.equal(researchLeads.supplementalCandidates.longbowS12HighValueAreaAudit.searchChecklist.length,3);
 assert.match(researchLeads.supplementalCandidates.longbowS12HighValueAreaAudit.searchChecklist[1].containerEvidence,/大武器箱/);
 assert.equal(researchLeads.supplementalCandidates.brakkeshS12ContainerCoverageAudit.s12MapRevisionCaveat.verification,'current_CN_S12_in_game_recheck_required');
 const editorHtml=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.ok(editorHtml.includes('x.searchChecklist||[]'));
 assert.ok(editorHtml.includes('x.s12MapRevisionCaveat?.changes?.join'));
 assert.equal(researchLeads.supplementalCandidates.longbowS12HighValueAreaAudit.coordinateStatus,'not-mapped');
 assert.equal(researchLeads.supplementalCandidates.brakkeshS12ContainerCoverageAudit.historicalSnapshot.containerTypeCount,28);
 assert.equal(researchLeads.supplementalCandidates.brakkeshS12ContainerCoverageAudit.coordinateStatus,'not-mapped');
 assert.equal(researchLeads.supplementalCandidates.az3S12NormalContainerTaxonomyAudit.layerCount,60);
 assert.equal(researchLeads.supplementalCandidates.az3S12NormalContainerTaxonomyAudit.coordinateStatus,'not-mapped');
 assert.equal(researchLeads.supplementalCandidates.tidePrisonS12LayerAudit.layerCount,28);
 assert.equal(Object.keys(researchLeads.supplementalCandidates.tidePrisonS12LayerAudit.markerCounts).length,28);
 assert.equal(researchLeads.supplementalCandidates.tidePrisonS12LayerAudit.coordinateStatus,'not-mapped');
 assert.equal(researchLeads.supplementalCandidates.tidePrisonKeyRoomAudit.keyRoomLeadCount,13);
 assert.equal(researchLeads.supplementalCandidates.spaceBaseS12CardRefreshAudit.candidates.length,5);
 assert.equal(researchLeads.supplementalCandidates.spaceBaseS12CardRefreshAudit.candidates.find(item=>item.id==='space-card-blue-room-2f').confidence,'low');
 assert.equal(researchLeads.supplementalCandidates.spaceBaseKeycardTypeAudit.transitCards.length,3);
 assert.equal(researchLeads.supplementalCandidates.spaceBaseKeycardTypeAudit.lootRoomCards.length,9);
 const spaceContainers=researchLeads.supplementalCandidates.spaceBaseS12ContainerTaxonomyAudit;
 assert.equal(spaceContainers.containerCategoryCount,28);
 assert.deepEqual(spaceContainers.modeMarkerCounts,{confidential:239,supercritical:294});
 assert.deepEqual(spaceContainers.prerequisiteCounts.confidential,{direct:188,action:19,card:32});
 assert.deepEqual(spaceContainers.prerequisiteCounts.supercritical,{direct:231,action:19,card:44});
 assert.equal(spaceContainers.typeCounts.length,28);
 assert.equal(spaceContainers.typeCounts.find(item=>item.name==='保险柜').confidential,8);
 assert.equal(spaceContainers.typeCounts.find(item=>item.name==='保险柜').supercritical,8);
 assert.equal(spaceContainers.routingGuard.includes('不进入自动导航'),true);
 const safeAudit=researchLeads.supplementalCandidates.spaceBaseSafeMarkerAudit;
 assert.deepEqual(safeAudit.modeMarkerCounts,{confidential:12,supercritical:14});
 assert.deepEqual(safeAudit.safeCounts,{confidential:8,supercritical:8});
 assert.deepEqual(safeAudit.smallSafeCounts,{confidential:4,supercritical:6});
 assert.equal(safeAudit.routingGuard.includes('不进入自动导航'),true);
 assert.ok(researchLeads.sources.some(source=>source.id==='delta-game-hub-space-base-safes-2026'));
 const passwordRoom=researchLeads.supplementalCandidates.spaceBaseDailyPasswordRoomAudit;
 assert.equal(passwordRoom.status,'location_candidate_unverified_not_mapped');
 assert.equal(passwordRoom.floor,'2F');
 assert.equal(passwordRoom.currentPageCheck,'2026-12-27');
 assert.match(passwordRoom.dailyCodePolicy,/不写入常驻JSON/);
 assert.ok(!Object.hasOwn(passwordRoom,'password')&&!Object.hasOwn(passwordRoom,'code'));

 const az3Password=researchLeads.supplementalCandidates.az3DailyPasswordRoomAudit;
 assert.ok(az3Password,'AZ3 same-day daily password-room location cross-check must be recorded');
 assert.equal(az3Password.auditDate,'2026-12-27');
 assert.equal(az3Password.status,'location_candidate_unverified_not_mapped');
 assert.equal(az3Password.coordinateStatus,'not-mapped');
 assert.match(az3Password.area,/海水处理区/);
 assert.match(az3Password.positionDescription,/独栋玻璃房/);
 assert.match(az3Password.modeApplicability,/超临界兼容性未确认/);
 assert.match(az3Password.dailyCodePolicy,/绝不保存当天四位密码/);
 assert.ok(!Object.hasOwn(az3Password,'password')&&!Object.hasOwn(az3Password,'code'));
 assert.ok(!JSON.stringify(az3Password).includes('9051'),'daily code must not be committed to the research catalog');
 assert.ok(az3Password.sourceIds.includes('deltagamehub-daily-passwords-2026-12-27'));
 assert.ok(researchLeads.leads.find(lead=>lead.id==='az3-password-room').sourceIds.includes('deltagamehub-daily-passwords-2026-12-27'));
 assert.ok(researchLeads.sources.some(source=>source.id==='deltagamehub-daily-passwords-2026-12-27'));
 assert.ok(researchLeads.sources.some(source=>source.id==='ie123-daily-password-locations-2026-12-27'));
 const sameDayPasswordSource='ie123-daily-password-locations-2026-12-27';
 for(const id of ['longbow-password-room','baksh-password-room','tide-password-room','az3-password-room']){
  assert.ok(researchLeads.leads.find(lead=>lead.id===id)?.sourceIds.includes(sameDayPasswordSource),id+' should link the same-day location source');
 }
 for(const key of ['zeroDamPasswordRoomReference','spaceBaseDailyPasswordRoomAudit','az3DailyPasswordRoomAudit']){
  assert.ok(researchLeads.supplementalCandidates[key].sourceIds.includes(sameDayPasswordSource),key+' should link the same-day location source');
 }
 assert.match(researchLeads.supplementalCandidates.zeroDamPasswordRoomReference.locationRule,/不做地下通道测绘/);
 assert.match(researchLeads.supplementalCandidates.zeroDamPasswordRoomReference.routingGuard,/不得作为导航节点/);
 assert.equal(/(?<!\d)(?:9067|7114|6555|3564|6911|9051)(?!\d)/.test(JSON.stringify(researchLeads)),false,'daily codes must not be stored as standalone values in the static research catalog');
 assert.ok(researchLeads.leads.find(lead=>lead.id==='space-city-password-room').coordinateStatus==='not-mapped');

 assert.ok(researchLeads.supplementalCandidates.spaceBaseS12CardRefreshAudit.candidates.every(item=>researchLeads.leads.find(lead=>lead.id===item.id)?.coordinateStatus==='not-mapped'));
 assert.equal(researchLeads.sources.find(source=>source.id==='51wan-space-cards-2026-10').publishedAt,'2026-12-16');
 assert.equal(researchLeads.supplementalCandidates.tidePrisonKeyRoomAudit.cardSpawnLeadCount,6);
 assert.ok(researchLeads.supplementalCandidates.tidePrisonKeyRoomAudit.keyRoomLeads.every(item=>item.verification==='unverified'&&item.coordinateStatus==='not-mapped'));
 assert.ok(researchLeads.sources.some(source=>source.id==='ali213-tide-keyroom-use-2025-11-20'));
 assert.ok(researchLeads.sources.some(source=>source.id==='taptap-tide-keycards-2025-09-05'));
 assert.equal(researchLeads.supplementalCandidates.zeroDamS12CardRefreshReview.visibleCandidates.length,9);
 assert.equal(researchLeads.supplementalCandidates.zeroDamS12CardRefreshReview.coordinateStatus,'not-mapped');
 assert.ok(researchLeads.sources.some(source=>source.id==='taptap-zero-dam-outdoor-red-card-roundup-unknown-date'));
 const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.ok(html.includes('tidePrisonS12LayerAudit'));
 assert.ok(html.includes('tidePrisonKeyRoomAudit'));
 assert.ok(html.includes('spaceBaseS12CardRefreshAudit'));
 assert.ok(html.includes('spaceBaseKeycardTypeAudit'));
 assert.ok(html.includes('spaceBaseS12ContainerTaxonomyAudit'));
 assert.ok(html.includes('spaceBaseDailyPasswordRoomAudit'));
 assert.ok(html.includes('az3DailyPasswordRoomAudit'));
 assert.ok(html.includes('zeroDamPasswordRoomReference'));
 assert.ok(html.includes('零号大坝 · 每日密码房区域参考（不含入口路线）'));
 assert.ok(html.includes('AZ3 · 每日密码房位置候选'));
 assert.ok(html.includes('spaceBaseSafeMarkerAudit'));
 assert.ok(html.includes('s12SeasonalCollectibleContainerAudit'));
 assert.ok(html.includes('queenPieceAcquisitionConflictAudit'));
 assert.ok(html.includes('王后棋子获取机制冲突（未解决）'));
 assert.ok(html.includes('航天基地 · 保险柜与小保险箱模式标记'));
 assert.ok(html.includes('航天基地 · 28类容器历史基线'));
 assert.ok(html.includes('航天基地 · 每日密码房位置候选'));
 const dockAudit=researchLeads.supplementalCandidates.spaceBaseDock.routeAudit;
 assert.equal(dockAudit.sections.length,5);
 assert.ok(dockAudit.sections.some(section=>section.name==='码头二楼'&&section.items.some(item=>item.includes('电脑机箱'))));
 assert.ok(dockAudit.sections.some(section=>section.name==='哈德森办公室'&&section.accessCondition.includes('击败哈德森')));
 assert.ok(dockAudit.caveats.some(item=>item.includes('不进入自动导航')));
 assert.ok(dockAudit.sections.flatMap(section=>section.items).some(item=>item.includes('概率散落物')));
 assert.ok(dockAudit.sections.flatMap(section=>section.items).some(item=>item.includes('鸟窝')));
 assert.ok(html.includes('航天基地 · 码头五段物资路线历史核查'));


 assert.ok(html.includes('航天基地 · 通道卡与物资房卡分类'));
 assert.ok(html.includes('房卡刷新与门禁房复核'));
 assert.ok(html.includes('zeroDamS12CardRefreshReview'));
 assert.ok(html.includes("const selected=state.map==='全部地图'?['零号大坝','长弓溪谷','航天基地','巴克什','潮汐监狱','AZ3核电站']:[state.map];"));
 assert.equal(researchLeads.snapshot.leadCount,200);
 assert.deepEqual(actualCategoryCounts,{card:79,valuable:89,container:32});
 assert.equal(resourceCoverage.snapshot.sourceCount,researchLeads.sources.length);
 assert.equal(resourceCoverage.snapshot.leadCount,researchLeads.leads.length);
 assert.equal(resourceCoverage.existingDatasetSnapshot.sourceCount,researchLeads.sources.length);
 assert.equal(resourceCoverage.existingDatasetSnapshot.leadCount,researchLeads.leads.length);
 assert.deepEqual(resourceCoverage.existingDatasetSnapshot.leadCategoryCounts,actualCategoryCounts);
});
test('real six-map research leads retain source links and remain unpositioned',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 assert.equal(report.total,200);
 assert.equal(report.sourceCount,149);
 assert.deepEqual(Array.from(report.coverage,x=>x.leads),[30,10,14,18,78,50]);
 assert.equal(report.errors.length,0);
 assert.ok(report.duplicateUrls.length>0);
 assert.ok(report.warnings.some(x=>x.includes('不构成独立来源')));
 assert.equal(report.byMap['零号大坝'].total,30);
 assert.ok(researchLeads.leads.some(x=>x.id==='zero-card-admin-1f-unspecified-desk'&&x.coordinateStatus==='not-mapped'));
 const baseline=researchLeads.containerBaselineAudit;
 assert.equal(baseline.status,'reference-only-not-imported');
 assert.equal(baseline.maps['长弓溪谷'].containerTypes.length,28);
 assert.deepEqual(Object.values(baseline.maps['长弓溪谷'].branchCounts),[414,409,418,413]);
 assert.equal(Object.keys(baseline.maps['长弓溪谷'].typeCounts).length,28);
 assert.equal(baseline.maps['巴克什'].coordinateImportAllowed,false);
 assert.equal(baseline.maps['航天基地'].coordinateImportAllowed,false);
 assert.equal(baseline.maps['AZ3核电站'].coordinateImportAllowed,false);
 const sumsFor=map=>Object.values(map.typeCounts).reduce((sums,values)=>values.map((value,index)=>sums[index]+value),Array(map.typeCounts[Object.keys(map.typeCounts)[0]].length).fill(0));
 assert.deepEqual(sumsFor(baseline.maps['长弓溪谷']),Object.values(baseline.maps['长弓溪谷'].branchCounts));
 assert.deepEqual(sumsFor(baseline.maps['巴克什']),Object.values(baseline.maps['巴克什'].branchCounts));
 assert.deepEqual(sumsFor(baseline.maps['航天基地']),Object.values(baseline.maps['航天基地'].branchCounts));
 assert.equal(baseline.maps['巴克什'].containerTypes.length,28);
 assert.equal(baseline.maps['航天基地'].containerTypes.length,28);
});
test('research leads reject coordinate fields and invalid source references',()=>{
 const bad={...researchLeads,leads:[{...researchLeads.leads[0],x:0.4,sourceIds:['missing-source']}]};
 const report=context.NovaPointDataAudit.auditResearchLeads(bad);
 assert.ok(report.errors.some(x=>x.includes('禁止写入坐标字段')));
 assert.ok(report.errors.some(x=>x.includes('不存在的来源')));
});
test('research leads cannot be promoted to verified or mapped POIs',()=>{
 const bad={...researchLeads,leads:[{...researchLeads.leads[0],verification:'verified',coordinateStatus:'mapped'}]};
 const report=context.NovaPointDataAudit.auditResearchLeads(bad);
 assert.ok(report.errors.some(x=>x.includes('不得冒充已核验点位')));
 assert.ok(report.errors.some(x=>x.includes('不得标记为已定位坐标')));
});

test('research lead audit exposes source, location, description, and version-conflict review clusters',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 assert.ok(report.duplicateUrls.length>0,'duplicate source URLs must not count as independent sources');
 assert.ok(report.repeatedAreaFloorGroups.length>0,'same-area/floor leads must be surfaced without merging records');
 assert.ok(report.repeatedDescriptionGroups.length>0,'repeated generic descriptions must be surfaced for manual review');
 assert.ok(report.conflictLeads.length>0,'source/version conflicts must remain visible');
 assert.ok(Object.keys(report.seasonReviewStatuses).length>0,'season review states must be summarized');
 assert.ok(Array.isArray(report.unresolvedLocationLeads),'incomplete location fields must be explicitly reported');
 const tideGeneric=report.repeatedDescriptionGroups.find(group=>
   group.leadIds.filter(id=>id.startsWith('tide-')).length===2);
 assert.ok(tideGeneric,'the two generic Tide Prison desk descriptions must remain a separate review cluster');
});

test('source identity audit canonicalizes URLs and never treats same-cluster reports as independent',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 assert.ok(report.canonicalUrlGroups.some(group=>group.sourceIds.includes('cn-official-patch-2026-11-26')&&group.sourceIds.includes('cn-official-patch-2026-12-03')));
 assert.ok(report.sourceDomainGroups.some(group=>group.domain==='steamcommunity.com'&&group.count>=3));
 const cluster=report.independenceClusters.find(group=>group.clusterId==='zero-dam-plasma-four-location-reports');
 assert.ok(cluster);
 assert.equal(cluster.sourceIds.length,5);
 assert.equal(cluster.declaredIndependence,'not_established');
 assert.ok(report.warnings.some(message=>message.includes('独立性尚未建立')));
});

test('source freshness audit separates pre-S12, S12, undated, and malformed publication dates',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 const freshness=report.sourceFreshnessAudit;
 assert.equal(freshness.cutoff,'2026-11-05');
 assert.equal(freshness.season,'S12 微光');
 assert.equal(freshness.total,researchLeads.sources.length);
 assert.equal(Object.values(freshness.counts).reduce((sum,value)=>sum+value,0),freshness.total);
 assert.ok(freshness.counts.preSeason>0,'pre-S12 references must remain identifiable');
 assert.ok(freshness.counts.undated>0,'undated references must not be silently treated as current');
 assert.equal(freshness.counts.invalidDate,0,'the live registry should not contain malformed publication dates');
 assert.equal(freshness.byMap['零号大坝'].leads,30);
 assert.ok(freshness.leadSourceFreshness.every(item=>item.requiresCurrentReview),
   'fresh source dates alone must not override each lead\'s explicit review status');
});
test('publication date boundary is inclusive for S12 and mixed-age sources remain review-blocked',()=>{
 const copy=structuredClone(researchLeads);
 const [oldSource,currentSource,afterSource,unknownSource]=copy.sources;
 oldSource.publishedAt='2026-11-04';
 currentSource.publishedAt='2026-11-05';
 afterSource.publishedAt='2026-11-06';
 unknownSource.publishedAt='unknown';
 unknownSource.publicationDateStatus='not_registered';
 copy.leads[0].sourceIds=[oldSource.id,currentSource.id,afterSource.id,unknownSource.id];
 const report=context.NovaPointDataAudit.auditResearchLeads(copy);
 const freshness=report.sourceFreshnessAudit;
 assert.equal(freshness.sources.find(x=>x.sourceId===oldSource.id).status,'preSeason');
 assert.equal(freshness.sources.find(x=>x.sourceId===currentSource.id).status,'currentSeason');
 assert.equal(freshness.sources.find(x=>x.sourceId===afterSource.id).status,'currentSeason');
 assert.equal(freshness.sources.find(x=>x.sourceId===unknownSource.id).status,'undated');
 const lead=freshness.leadSourceFreshness.find(x=>x.leadId===copy.leads[0].id);
 assert.equal(lead.hasMixedSeasonSources,true);
 assert.equal(lead.requiresCurrentReview,true);
 assert.equal(lead.counts.preSeason,1);
 assert.equal(lead.counts.currentSeason,2);
 assert.equal(lead.counts.undated,1);
});
test('missing publication dates are undated, while impossible calendar dates are invalid',()=>{
 const copy=structuredClone(researchLeads);
 copy.sources[0].publishedAt=null;
 copy.sources[1].publishedAt='2026-02-30';
 const report=context.NovaPointDataAudit.auditResearchLeads(copy);
 const sources=report.sourceFreshnessAudit.sources;
 assert.equal(sources.find(x=>x.sourceId===copy.sources[0].id).status,'undated');
 assert.equal(sources.find(x=>x.sourceId===copy.sources[1].id).status,'invalidDate');
});

test('six-map resource research coverage reports category gaps without promoting leads to POIs',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 const coverage=report.resourceResearchCoverage;
 assert.equal(JSON.stringify(coverage.categories),JSON.stringify(['valuable','container','card']));
 assert.equal(coverage.maps['零号大坝'].total,30);
 assert.equal(JSON.stringify(coverage.maps['零号大坝'].byCategory),JSON.stringify({valuable:12,container:7,card:11,uncategorized:0}));
 assert.equal(JSON.stringify(coverage.maps['长弓溪谷'].byCategory),JSON.stringify({valuable:0,container:0,card:10,uncategorized:0}));
 assert.equal(JSON.stringify(coverage.maps['巴克什'].byCategory),JSON.stringify({valuable:13,container:0,card:1,uncategorized:0}));
 assert.equal(JSON.stringify(coverage.maps['航天基地'].byCategory),JSON.stringify({valuable:10,container:0,card:8,uncategorized:0}));
 assert.equal(JSON.stringify(coverage.maps['潮汐监狱'].byCategory),JSON.stringify({valuable:33,container:25,card:20,uncategorized:0}));
 assert.equal(JSON.stringify(coverage.maps['AZ3核电站'].byCategory),JSON.stringify({valuable:21,container:0,card:29,uncategorized:0}));
 assert.ok(coverage.gaps.some(gap=>gap.map==='长弓溪谷'&&gap.category==='valuable'));
 assert.ok(coverage.gaps.some(gap=>gap.map==='AZ3核电站'&&gap.category==='container'));
 assert.ok(coverage.maps['AZ3核电站'].unmapped===50);
 assert.match(coverage.disclaimer,/不是正式资源点数量/);
});

test('field verification queue keeps source trails and never assigns coordinates',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 const queue=report.fieldVerificationQueue;
 assert.equal(queue.length,researchLeads.leads.length);
 assert.equal(Object.values(report.verificationQueueCounts).reduce((sum,value)=>sum+value,0),queue.length);
 const item=queue.find(entry=>entry.leadId==='zero-card-visitor-2f');
 assert.ok(item);
 assert.equal(item.map,'零号大坝');
 assert.equal(item.coordinateStatus,'not-mapped');
 assert.deepEqual(item.sourceIds,researchLeads.leads.find(lead=>lead.id===item.leadId).sourceIds);
 assert.ok(item.verificationSteps.length>=5);
 assert.ok(!Object.hasOwn(item,'x')&&!Object.hasOwn(item,'y'));
 assert.ok(queue.every(entry=>entry.stage==='resolve_conflict_first'||entry.stage==='complete_location_details'||entry.stage==='candidate_for_current_client_check'||entry.stage==='refresh_historical_sources'));
});


test('point catalog audit exposes structured exact-coordinate duplicate groups',()=>{
 const copy=structuredClone(catalog);
 const original=copy.records[0];
 copy.records.push({...original,id:original.id+'-duplicate',name:original.name+'（重复候选）'});
 const report=audit(copy,layers);
 assert.equal(report.errorCount,0);
 assert.equal(report.duplicateCoordinateGroups.length,1);
 const group=report.duplicateCoordinateGroups[0];
 assert.equal(group.map,original.map);
 assert.equal(group.layerId||null,original.layerId||null);
 assert.equal(group.mode||'all',original.mode||'all');
 assert.equal(group.records.length,2);
 assert.ok(group.records.some(item=>item.id===original.id));
 assert.ok(group.records.some(item=>item.id===original.id+'-duplicate'));
});

test('exact-coordinate groups expose type composition without merging unlike points',()=>{
 const first={...catalog.records[0],id:'same-location-loot',type:'loot'};
 const second={...first,id:'same-location-key',type:'key'};
 const report=audit({...catalog,records:[first,second]},layers);
 assert.equal(report.duplicateCoordinateGroups.length,1);
 const group=report.duplicateCoordinateGroups[0];
 assert.deepEqual(JSON.parse(JSON.stringify(group.typeCounts)),{loot:1,key:1});
 assert.equal(group.mixedTypes,true);
 assert.deepEqual(Array.from(group.records,item=>item.type),['loot','key']);
 assert.equal(report.total,2,'overlapping records must remain intact');
});

test('point sources require usable HTTPS links and verified points require linked evidence',()=>{
 const base={...catalog.records[0]};
 const missing=audit({...catalog,records:[{...base,source:'community note without link'}]},layers);
 assert.ok(missing.warnings.some(item=>item.includes('未附 HTTPS 原始链接')));
 const malformed=audit({...catalog,records:[{...base,source:'https://[broken'}]},layers);
 assert.ok(malformed.errors.some(item=>item.includes('来源链接格式无效')));
 const verified=audit({...catalog,records:[{...base,verification:'verified',source:'direct in-game confirmation'}]},layers);
 assert.ok(verified.errors.some(item=>item.includes('已实测点位必须关联格式有效的 HTTPS 证据来源')));
 const valid=audit({...catalog,records:[{...base,source:'https://example.com/guide'}]},layers);
 assert.equal(valid.errors.length,0);
 assert.equal(valid.byMap['零号大坝'].sourceDomains['example.com'],1);
});

test('current point catalog reports linked source evidence separately from verified status',()=>{
 const report=audit(catalog,layers);
 assert.equal(report.byMap['零号大坝'].sourceUrlRecordsValid,18);
 assert.equal(report.byMap['零号大坝'].sourceUrlMissing,0);
 assert.equal(report.byMap['零号大坝'].sourceUrlInvalid,0);
 assert.equal(report.byMap['零号大坝'].verification.community,18);
 assert.equal(report.byMap['零号大坝'].verification.verified||0,0);
});


test('research leads stay isolated from coordinate catalog and route planning',()=>{
 const report=context.NovaPointDataAudit.auditResearchLeads(researchLeads);
 assert.equal(researchLeads.status,'research-only');
 assert.ok(researchLeads.leads.every(lead=>lead.verification==='unverified'&&lead.coordinateStatus==='not-mapped'));
 assert.ok(report.fieldVerificationQueue.every(item=>item.coordinateStatus==='not-mapped'));
 const forbiddenCoordinateKeys=new Set(['x','y','coords','coordinates','normalizedX','normalizedY','mapX','mapY']);
 const scan=(value,path='queue')=>{
  if(!value||typeof value!=='object')return;
  for(const [key,child] of Object.entries(value)){
   assert.ok(!forbiddenCoordinateKeys.has(key),path+'.'+key+' must never be generated from a research lead');
   scan(child,path+'.'+key);
  }
 };
 scan(report.fieldVerificationQueue);
 const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.ok(html.includes('mergeCatalog(state,bundledPointCatalog,layerManifest)'),'only the formal point catalog may be imported into the workspace');
 assert.ok(!html.includes('mergeCatalog(state,researchLeadDataset'),'research leads must never be imported as map coordinates');
 const planner=fs.readFileSync(new URL('./route-planner.js',import.meta.url),'utf8');
 assert.ok(!planner.includes('researchLeadDataset'),'route planning must not consume research-only records');
 assert.ok(!planner.includes('point-research-leads.json'),'route planning must not load research-only records');
});
