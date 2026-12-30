(function(root){
'use strict';
const MAP_NAMES=['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站'];
const TYPES=['loot','key','extract','spawn','landmark'];
const MODES=['all','normal','confidential','classified','supercritical'];
const VERIFICATIONS=['unverified','community','verified'];
function auditPointCatalog(catalog,layersManifest){
 if(!catalog||catalog.schemaVersion!==1||!Array.isArray(catalog.records))throw new Error('点位目录格式无效');
 const layers=Array.isArray(layersManifest)?layersManifest:(layersManifest&&Array.isArray(layersManifest.layers)?layersManifest.layers:[]);
 const errors=[],warnings=[],byMap={},ids=new Set(),coords=new Map(),knownLayers=new Map(layers.filter(x=>x&&typeof x.id==='string').map(x=>[x.id,x]));
 for(const name of MAP_NAMES)byMap[name]={total:0,types:{},modes:{},verification:{},sourceMissing:0,sourceUrlMissing:0,sourceUrlRecordsValid:0,sourceUrlInvalid:0,layerUnbound:0};
 for(let i=0;i<catalog.records.length;i++){
  const p=catalog.records[i],n='第 '+(i+1)+' 条';
  if(!p||typeof p!=='object'){errors.push(n+'：记录不是对象');continue;}
  if(!MAP_NAMES.includes(p.map)){errors.push(n+'：未知地图');continue;}
  const stats=byMap[p.map];stats.total++;
  if(typeof p.id!=='string'||!p.id.trim())errors.push(n+'：缺少有效 ID');
  else {const key=p.map+'|'+p.id;if(ids.has(key))errors.push(n+'：重复 ID '+p.id);ids.add(key);}
  if(typeof p.name!=='string'||!p.name.trim())errors.push(n+'：缺少名称');
  if(!TYPES.includes(p.type))errors.push(n+'：点位类型无效');else stats.types[p.type]=(stats.types[p.type]||0)+1;
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)errors.push(n+'：坐标超出 0–1 归一化范围');
  if(!MODES.includes(p.mode||'all'))errors.push(n+'：模式字段无效');
  else stats.modes[p.mode||'all']=(stats.modes[p.mode||'all']||0)+1;
  if(!VERIFICATIONS.includes(p.verification||'unverified'))errors.push(n+'：核验状态无效');
  else stats.verification[p.verification||'unverified']=(stats.verification[p.verification||'unverified']||0)+1;
  const sourceText=typeof p.source==='string'?p.source.trim():'';
  if(!sourceText){stats.sourceMissing++;warnings.push(n+'：缺少来源说明');}
  const sourceUrls=[...sourceText.matchAll(/https:\/\/[^\s|]+/gi)].map(match=>match[0].replace(/[),.;]+$/,''));
  if(sourceText&&!sourceUrls.length){stats.sourceUrlMissing=(stats.sourceUrlMissing||0)+1;warnings.push(n+'：来源说明未附 HTTPS 原始链接');}
  let validSourceUrlCount=0;
  for(const sourceUrl of sourceUrls){
   const hostMatch=sourceUrl.match(/^https:\/\/([a-z0-9.-]+)(?::[0-9]+)?(?:[/?#]|$)/i);
   if(!hostMatch||hostMatch[1].startsWith('.')||hostMatch[1].endsWith('.')||hostMatch[1].includes('..')){errors.push(n+'：来源链接格式无效：'+sourceUrl);stats.sourceUrlInvalid++;continue;}
   validSourceUrlCount++;
   const domain=hostMatch[1].toLowerCase().replace(/^www\./,'');
   stats.sourceDomains=stats.sourceDomains||{};
   stats.sourceDomains[domain]=(stats.sourceDomains[domain]||0)+1;
  }
  if(validSourceUrlCount)stats.sourceUrlRecordsValid++;
  if(sourceUrls.length&&!validSourceUrlCount)warnings.push(n+'：没有可用的 HTTPS 来源链接');
  if(p.verification==='verified'&&!validSourceUrlCount)errors.push(n+'：已实测点位必须关联格式有效的 HTTPS 证据来源');
  if(p.verification==='verified'&&(!p.coordinateImageKey||typeof p.coordinateImageKey!=='string'))errors.push(n+'：已实测点位缺少地图图片身份绑定');
  if(p.coordinateImageKey!=null&&(typeof p.coordinateImageKey!=='string'||!p.coordinateImageKey.trim()))errors.push(n+'：地图图片身份字段无效');
  if(p.layerId){
   const layer=knownLayers.get(p.layerId);
   if(!layer)errors.push(n+'：楼层 ID 不存在：'+p.layerId);
   else if(layer.map!==p.map)errors.push(n+'：楼层 ID 与地图不匹配：'+p.layerId);
   else if(p.floor&&layer.floor&&p.floor!==layer.floor)warnings.push(n+'：楼层文字与楼层 ID 不一致');
  }else if(layers.some(layer=>layer&&layer.map===p.map)&&p.type!=='spawn'&&p.type!=='extract'){
   stats.layerUnbound++;warnings.push(n+'：有分层底图但点位未绑定 layerId');
  }
  if(p.mode==='supercritical'&&p.map!=='AZ3核电站')errors.push(n+'：超临界模式仅适用于 AZ3 核电站');
  if(Number.isFinite(p.x)&&Number.isFinite(p.y)){
   const key=[p.map,p.layerId||'',p.mode||'all',p.x,p.y].join('|');
   if(coords.has(key)){
    const group=coords.get(key);
    group.records.push({index:i+1,id:p.id||null,name:p.name||null,type:p.type||null});
    if(p.type)group.typeCounts[p.type]=(group.typeCounts[p.type]||0)+1;
    group.mixedTypes=Object.keys(group.typeCounts).length>1;
    warnings.push(n+'：坐标与 '+group.records[0].index+' 条记录完全重合，请人工确认是否重复');
   }else coords.set(key,{map:p.map,layerId:p.layerId||null,mode:p.mode||'all',x:p.x,y:p.y,typeCounts:p.type?{[p.type]:1}:{},mixedTypes:false,records:[{index:i+1,id:p.id||null,name:p.name||null,type:p.type||null}]});
  }
  if(p.verification==='community')warnings.push(n+'：社区来源点位，不能当作实测点位');
  if(!p.coordinateImageKey)warnings.push(n+'：坐标未绑定地图图片身份，不能作为已校准坐标');
 }
 const coverage=MAP_NAMES.map(name=>({map:name,points:byMap[name].total,types:Object.keys(byMap[name].types),empty:byMap[name].total===0}));
 for(const item of coverage)if(item.empty)warnings.push(item.map+'：NOVA 尚无已导入点位；外部 POI 统计不计入 NOVA 覆盖量');
 const declared=new Set((catalog.maps||[]).map(m=>m&&m.name).filter(Boolean));
 for(const name of MAP_NAMES)if(!declared.has(name))warnings.push(name+'：缺少地图目录元数据');
 const duplicateCoordinateGroups=[...coords.values()].filter(group=>group.records.length>1);
 return {ok:errors.length===0,errorCount:errors.length,warningCount:warnings.length,errors,warnings,byMap,coverage,duplicateCoordinateGroups,total:catalog.records.length,layerCount:layers.length,disclaimer:'本审计只检查目录结构、坐标范围、重复项、模式/楼层关联和资料覆盖；不证明点位真实存在、坐标准确或资源点已收集完整。'};
}

function normalizeQueueText(value){return String(value||'').trim();}
function auditResearchLeads(dataset){
 if(!dataset||dataset.schemaVersion!==1||dataset.status!=='research-only'||!Array.isArray(dataset.sources)||!Array.isArray(dataset.leads))throw new Error('研究线索目录格式无效或未标记为 research-only');
 const errors=[],warnings=[],byMap={},sourceIds=new Set(),ids=new Set(),urlSources=new Map();
 for(const name of MAP_NAMES)byMap[name]={total:0,categories:{},sourceLinks:0,reviewFlags:0,conflicts:0};
 for(const source of dataset.sources){
  if(!source||typeof source.id!=='string'||!source.id.trim()||sourceIds.has(source.id)){errors.push('来源登记存在空 ID 或重复 ID');continue;}
  sourceIds.add(source.id);
  if(typeof source.url!=='string'||!source.url.startsWith('https://'))errors.push('来源 '+source.id+' 缺少有效 HTTPS URL');
  else{if(!urlSources.has(source.url))urlSources.set(source.url,[]);urlSources.get(source.url).push(source.id);}
 }
 const forbiddenKeys=new Set(['x','y','coords','coordinates','normalizedX','normalizedY','mapX','mapY']);
 function scanCoordinates(value,path){
  if(!value||typeof value!=='object')return;
  for(const [key,child] of Object.entries(value)){
   if(forbiddenKeys.has(key))errors.push(path+'.'+key+'：研究线索中禁止写入坐标字段');
   scanCoordinates(child,path+'.'+key);
  }
 }
 scanCoordinates(dataset,'researchLeads');
 for(let i=0;i<dataset.leads.length;i++){
  const lead=dataset.leads[i],label='线索 '+(i+1);
  if(!lead||typeof lead!=='object'){errors.push(label+'：记录不是对象');continue;}
  if(typeof lead.id!=='string'||!lead.id.trim()||ids.has(lead.id))errors.push(label+'：缺少有效 ID 或 ID 重复');else ids.add(lead.id);
  if(!MAP_NAMES.includes(lead.map)){errors.push(label+'：地图无效');continue;}
  const stats=byMap[lead.map];stats.total++;
  if(typeof lead.name!=='string'||!lead.name.trim())errors.push(label+'：缺少名称');
  if(!Array.isArray(lead.sourceIds)||!lead.sourceIds.length)errors.push(label+'：缺少来源关联');
  else for(const sourceId of lead.sourceIds){if(!sourceIds.has(sourceId))errors.push(label+'：引用了不存在的来源 '+sourceId);else stats.sourceLinks++;}
  if(lead.verification!=='unverified')errors.push(label+'：研究线索不得冒充已核验点位');
  if(lead.coordinateStatus!=='not-mapped')errors.push(label+'：研究线索不得标记为已定位坐标');
  if(typeof lead.category!=='string'||!lead.category.trim())errors.push(label+'：缺少类别');
  else stats.categories[lead.category]=(stats.categories[lead.category]||0)+1;
  if(Array.isArray(lead.reviewFlags)&&lead.reviewFlags.length)stats.reviewFlags++;
  if(Array.isArray(lead.conflicts)&&lead.conflicts.length)stats.conflicts++;
 }
 const coverage=MAP_NAMES.map(map=>({map,leads:byMap[map].total,empty:byMap[map].total===0}));
 for(const item of coverage)if(item.empty)warnings.push(item.map+'：没有研究线索');
 const duplicateUrls=[...urlSources.entries()].filter(([,refs])=>refs.length>1).map(([url,refs])=>({url,sourceIds:refs}));
 for(const item of duplicateUrls)warnings.push('同一 URL 登记了多个来源 ID（不构成独立来源）：'+item.sourceIds.join('、'));
 const parseSourceUrl=value=>{const match=String(value||'').match(/^https:\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?(?:#.*)?$/i);if(!match)return null;const host=match[1].toLowerCase().replace(/^www\./,'');const path=(match[2]||'/').replace(/\/{2,}/g,'/').replace(/\/$/,'')||'/';return {host,path,canonical:'https://'+host+path};};
 const canonicalUrlMap=new Map(),domainMap=new Map(),clusterMap=new Map();
 for(const source of dataset.sources){const parsed=parseSourceUrl(source.url);if(!parsed)continue;
  if(!canonicalUrlMap.has(parsed.canonical))canonicalUrlMap.set(parsed.canonical,[]);canonicalUrlMap.get(parsed.canonical).push(source.id);
  if(!domainMap.has(parsed.host))domainMap.set(parsed.host,[]);domainMap.get(parsed.host).push(source.id);
  if(source.sourceClusterId){if(!clusterMap.has(source.sourceClusterId))clusterMap.set(source.sourceClusterId,[]);clusterMap.get(source.sourceClusterId).push(source.id);}
 }
 const canonicalUrlGroups=[...canonicalUrlMap.entries()].filter(([,ids])=>ids.length>1).map(([url,sourceIds])=>({url,sourceIds}));
 const sourceDomainGroups=[...domainMap.entries()].map(([domain,sourceIds])=>({domain,count:sourceIds.length,sourceIds})).sort((a,b)=>b.count-a.count);
 const independenceClusters=[...clusterMap.entries()].map(([clusterId,sourceIds])=>({clusterId,sourceIds,declaredIndependence:dataset.sources.find(source=>source.sourceClusterId===clusterId)?.independenceStatus||'not_declared'}));
 for(const group of canonicalUrlGroups)if(!duplicateUrls.some(item=>item.sourceIds.length===group.sourceIds.length&&item.sourceIds.every(id=>group.sourceIds.includes(id))))warnings.push('规范化 URL 后发现重复来源登记：'+group.sourceIds.join('、'));
 for(const group of independenceClusters)if(group.sourceIds.length>1&&group.declaredIndependence!=='independent')warnings.push('来源簇 '+group.clusterId+' 包含 '+group.sourceIds.length+' 条资料，但独立性尚未建立；不得按独立来源数量累计。');
 const seasonCutoff=dataset.currentSeason&&dataset.currentSeason.effectiveDate||'2026-11-05';
 const parsePublicationDate=value=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const time=Date.parse(value+'T00:00:00Z');
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==value)return null;
  return value;
 };
 const sourceFreshnessById=new Map(),sourceFreshnessCounts={preSeason:0,currentSeason:0,undated:0,invalidDate:0};
 const sourceFreshnessDetails=dataset.sources.map(source=>{
  const date=parsePublicationDate(source.publishedAt);
  const status=!date?(source.publishedAt==null||source.publishedAt==='unknown'||source.publicationDateStatus==='not_registered'?'undated':'invalidDate'):(date<seasonCutoff?'preSeason':'currentSeason');
  sourceFreshnessCounts[status]++;
  const item={sourceId:source.id,publishedAt:date||null,status,recordedFreshness:source.sourceFreshness||null};
  sourceFreshnessById.set(source.id,item);
  return item;
 });
 const leadSourceFreshness=dataset.leads.map(lead=>{
  const refs=(lead.sourceIds||[]).map(id=>sourceFreshnessById.get(id)).filter(Boolean);
  const counts={preSeason:0,currentSeason:0,undated:0,invalidDate:0};
  for(const ref of refs)counts[ref.status]++;
  const dates=refs.map(ref=>ref.publishedAt).filter(Boolean).sort();
  const hasCurrent=counts.currentSeason>0,hasPre=counts.preSeason>0;
  const review=lead.seasonReview&&lead.seasonReview.status||'missing';
  return {leadId:lead.id,map:lead.map,sourceCount:refs.length,counts,earliestSourceDate:dates[0]||null,latestSourceDate:dates.at(-1)||null,hasMixedSeasonSources:hasCurrent&&hasPre,seasonReviewStatus:review,requiresCurrentReview:!hasCurrent||hasPre||review!=='CURRENT_SEASON_VERIFIED'};
 });
 const leadFreshnessByMap={};for(const name of MAP_NAMES)leadFreshnessByMap[name]={leads:0,withCurrentSource:0,preSeasonOnly:0,mixedPreAndCurrent:0,undatedOnly:0,missingSourceDates:0,reviewBlocked:0};
 for(const item of leadSourceFreshness){const row=leadFreshnessByMap[item.map];if(!row)continue;row.leads++;if(item.counts.currentSeason)row.withCurrentSource++;if(item.counts.preSeason&&!item.counts.currentSeason)row.preSeasonOnly++;if(item.hasMixedSeasonSources)row.mixedPreAndCurrent++;if(item.counts.undated&&!item.counts.preSeason&&!item.counts.currentSeason)row.undatedOnly++;if(item.counts.undated||item.counts.invalidDate)row.missingSourceDates++;if(item.requiresCurrentReview)row.reviewBlocked++;}
 const sourceFreshnessAudit={cutoff:seasonCutoff,season:dataset.currentSeason&&dataset.currentSeason.season||'unknown',counts:sourceFreshnessCounts,total:sourceFreshnessDetails.length,sources:sourceFreshnessDetails,leadSourceFreshness,byMap:leadFreshnessByMap,disclaimer:'来源发布日期仅用于时效分层；日期新不代表内容正确、点位存在或坐标已验证。未登记日期不会推断为当前赛季。'};
 const expectedResearchCategories=['valuable','container','card'];
 const resourceResearchCoverage={categories:expectedResearchCategories,maps:{}};
 for(const mapName of MAP_NAMES){
  const row={total:0,byCategory:{valuable:0,container:0,card:0,uncategorized:0},unmapped:0,withConflicts:0,missingAreaOrFloor:0,missingPositionDescription:0};
  resourceResearchCoverage.maps[mapName]=row;
 }
 for(const lead of dataset.leads){
  const row=resourceResearchCoverage.maps[lead.map];if(!row)continue;
  row.total++;
  const category=expectedResearchCategories.includes(lead.category)?lead.category:'uncategorized';
  row.byCategory[category]++;
  if(lead.coordinateStatus!=='mapped')row.unmapped++;
  if(Array.isArray(lead.conflicts)&&lead.conflicts.length)row.withConflicts++;
  if(!lead.area||!lead.floor)row.missingAreaOrFloor++;
  if(!lead.positionDescription)row.missingPositionDescription++;
 }
 resourceResearchCoverage.gaps=MAP_NAMES.flatMap(mapName=>expectedResearchCategories.filter(category=>resourceResearchCoverage.maps[mapName].byCategory[category]===0).map(category=>({map:mapName,category})));
 resourceResearchCoverage.disclaimer='此处统计的是 research-only 文字线索，不是正式资源点数量，也不代表地图该类别已覆盖完整；类别为零表示当前线索库没有登记该类候选，必须结合国服当前赛季资料继续查漏。';
 const leadFreshnessIndex=new Map(leadSourceFreshness.map(item=>[item.leadId,item]));
 const fieldVerificationQueue=dataset.leads.map(lead=>{
  const freshness=leadFreshnessIndex.get(lead.id);
  const hasLocation=!!(normalizeQueueText(lead.area)&&normalizeQueueText(lead.floor)&&normalizeQueueText(lead.positionDescription));
  const hasConflict=Array.isArray(lead.conflicts)&&lead.conflicts.length>0;
  const stage=hasConflict?'resolve_conflict_first':!hasLocation?'complete_location_details':freshness&&freshness.counts.currentSeason>0?'candidate_for_current_client_check':'refresh_historical_sources';
  return {leadId:lead.id,map:lead.map,name:lead.name||lead.id,category:lead.category||'uncategorized',type:lead.type||'unknown',area:lead.area||null,floor:lead.floor||null,positionDescription:lead.positionDescription||null,modeApplicability:lead.modeApplicability||null,sourceIds:Array.isArray(lead.sourceIds)?lead.sourceIds:[],seasonReviewStatus:lead.seasonReview&&lead.seasonReview.status||'missing',sourceFreshness:freshness||null,conflicts:Array.isArray(lead.conflicts)?lead.conflicts:[],reviewFlags:Array.isArray(lead.reviewFlags)?lead.reviewFlags:[],coordinateStatus:lead.coordinateStatus||'not_mapped',stage,verificationSteps:['在国服当前客户端确认地图、赛季、模式与难度。','按区域和楼层定位描述位置；核对房间、桌面/容器或门禁对象是否一致。','确认该点是固定、概率还是条件刷新；随机/概率点需多局复核。','记录当前版本截图与地图底图身份，单独完成坐标校准。','未完成实测与校准前保持 research-only，不进入正式点位或路线规划。']};
 });
 const verificationQueueCounts={};for(const item of fieldVerificationQueue)verificationQueueCounts[item.stage]=(verificationQueueCounts[item.stage]||0)+1;
 const normalizeReviewText=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();
 const collectGroups=(keyOf)=>{const groups=new Map();for(const lead of dataset.leads){const key=keyOf(lead);if(!key)continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(lead);}return [...groups.entries()].filter(([,items])=>items.length>1).map(([key,items])=>({key,leadIds:items.map(item=>item.id),maps:[...new Set(items.map(item=>item.map))]}));};
 const repeatedAreaFloorGroups=collectGroups(lead=>{const area=normalizeReviewText(lead.area),floor=normalizeReviewText(lead.floor);return area&&floor?[lead.map,area,floor].join('|'):'';});
 const repeatedDescriptionGroups=collectGroups(lead=>{const description=normalizeReviewText(lead.positionDescription);return description?[lead.map,description].join('|'):'';});
 const conflictLeads=dataset.leads.filter(lead=>Array.isArray(lead.conflicts)&&lead.conflicts.length).map(lead=>({id:lead.id,map:lead.map,name:lead.name,conflicts:lead.conflicts}));
 const seasonReviewStatuses={};for(const lead of dataset.leads){const status=lead.seasonReview&&lead.seasonReview.status||'missing';seasonReviewStatuses[status]=(seasonReviewStatuses[status]||0)+1;}
 const unresolvedLocationLeads=dataset.leads.filter(lead=>!normalizeReviewText(lead.area)||!normalizeReviewText(lead.floor)||!normalizeReviewText(lead.positionDescription)).map(lead=>lead.id);
 for(const group of repeatedAreaFloorGroups)warnings.push('同地图同区域同楼层存在多条独立线索，需逐条核对而非合并：'+group.leadIds.join('、'));
 for(const group of repeatedDescriptionGroups)warnings.push('同地图位置描述重复，需核实是否为泛化描述：'+group.leadIds.join('、'));
 if(unresolvedLocationLeads.length)warnings.push('存在区域/楼层/位置描述字段不完整的线索：'+unresolvedLocationLeads.join('、'));
 if(dataset.purpose&& !/unverified|not coordinates|未核验|非坐标/i.test(dataset.purpose))warnings.push('研究线索用途说明建议明确标注为未核验、非坐标资料');
 return {ok:errors.length===0,errorCount:errors.length,warningCount:warnings.length,errors,warnings,total:dataset.leads.length,sourceCount:dataset.sources.length,byMap,coverage,duplicateUrls,canonicalUrlGroups,sourceDomainGroups,independenceClusters,repeatedAreaFloorGroups,repeatedDescriptionGroups,conflictLeads,seasonReviewStatuses,unresolvedLocationLeads,sourceFreshnessAudit,resourceResearchCoverage,fieldVerificationQueue,verificationQueueCounts,disclaimer:'研究线索只用于查漏与后续人工核对；本审计不把攻略描述升级为正式点位，不证明刷新存在、楼层准确或每局出现。'};
}
root.NovaPointDataAudit={auditPointCatalog,auditResearchLeads,MAP_NAMES};
})(typeof globalThis!=='undefined'?globalThis:this);
