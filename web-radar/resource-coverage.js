(function(root){
'use strict';
const MAPS=['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站'];
const STATUSES=['not_started','researching','candidate_found','needs_current_verification','no_reliable_lead','not_audited','audited','not_present_verified'];
function summarizeResourceCoverage(coverage,pointCatalog,workspace,mapName){
 if(!MAPS.includes(mapName))throw new Error('未知地图');
 if(!coverage||coverage.schemaVersion!==1||!Array.isArray(coverage.maps)||!Array.isArray(coverage.categories))throw new Error('资源覆盖清单格式无效');
 const mapAudit=coverage.maps.find(item=>item.map===mapName);
 if(!mapAudit||!Array.isArray(mapAudit.categories))throw new Error('资源覆盖清单缺少当前地图');
 const rows=mapAudit.categories;
 const counts=Object.fromEntries(STATUSES.map(status=>[status,0]));
 for(const row of rows){if(!STATUSES.includes(row.status))throw new Error('资源覆盖状态无效：'+row.status);counts[row.status]++}
 const records=Array.isArray(pointCatalog?.records)?pointCatalog.records.filter(point=>point.map===mapName):[];
 const localPoints=(workspace?.maps?.[mapName]?.points||[]);
 const bound=localPoints.filter(point=>point.coordinateStatus==='image-local'&&typeof point.coordinateImageKey==='string'&&point.coordinateImageKey.length>0).length;
 const verification={verified:0,community:0,unverified:0};
 for(const point of records){const status=point.verification||'unverified';if(Object.hasOwn(verification,status))verification[status]++}
 return {map:mapName,categoryTotal:rows.length,statusCounts:counts,leadCategories:counts.candidate_found+counts.researching+counts.needs_current_verification,unstartedCategories:counts.not_started+counts.not_audited,verifiedCategories:counts.audited+counts.not_present_verified,catalogRecordCount:records.length,catalogVerification:verification,localPointCount:localPoints.length,imageBoundLocalPointCount:bound,unboundLocalPointCount:localPoints.length-bound,rows:rows.map(row=>({categoryId:row.categoryId,status:row.status,note:row.note||''}))};
}
root.NovaResourceCoverage={MAPS,STATUSES,summarizeResourceCoverage};
})(typeof window!=='undefined'?window:globalThis);
