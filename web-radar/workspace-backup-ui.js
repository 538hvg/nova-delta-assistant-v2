(function(root){
'use strict';
const FORMAT='nova-web-radar-backup';
function clone(value){return JSON.parse(JSON.stringify(value));}
function storageSnapshot(){
 const entries=[];
 try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key&&(/nova/i.test(key)||/radar/i.test(key)))entries.push([key,localStorage.getItem(key)]);}}catch{}
 return entries;
}
function validateWorkspace(workspace){
 const maps=['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站'];
 if(!workspace||typeof workspace!=='object'||!maps.includes(workspace.map)||!workspace.maps||typeof workspace.maps!=='object')throw Error('工作区结构无效');
 for(const [name,map] of Object.entries(workspace.maps)){
  if(!maps.includes(name)||!map||typeof map!=='object'||!Array.isArray(map.points)||!Array.isArray(map.route))throw Error('地图数据结构无效：'+name);
  if(map.points.length>2000||map.route.length>2000)throw Error('点位或路线数量超出安全限制：'+name);
 }
 return true;
}
function validateWorkspaceForRestore(workspace){
 const candidate=clone(workspace);
 if(typeof api.validateWorkspace==='function')return api.validateWorkspace(candidate)||candidate;
 validateWorkspace(candidate);return candidate;
}
function download(content,name){
 const blob=new Blob([content],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function status(message,error){
 const el=document.getElementById('workspaceBackupStatus');if(el){el.textContent=message;el.style.color=error?'#ffb4a9':'#9bd7c5';}
}
function attach(api){
 const exportButton=document.getElementById('workspaceBackupExport');
 const importInput=document.getElementById('workspaceBackupImport');
 const restoreButton=document.getElementById('workspaceBackupRestore');
 const preview=document.getElementById('workspaceBackupPreview');
 if(!exportButton||!importInput||!restoreButton)return;
 let inspected=null;
 exportButton.addEventListener('click',async()=>{
  exportButton.disabled=true;
  try{
   const workspace=clone(api.getWorkspace());
   validateWorkspace(workspace);
   const calibrations={},routeGraphs={};
   for(const [name,map] of Object.entries(workspace.maps||{})){
    calibrations[name]=clone(map.calibrationSets||{});
    routeGraphs[name]=clone(map.routeGraphs||[]);
   }
   const drafts=await root.NovaWorkspaceDraftStore?.exportAll?.()||[];
   const payload={workspace,calibrations,routeGraphs,drafts,assets:{policy:'静态底图/楼层素材由服务器资源包管理；本备份保存素材清单与身份绑定，不复制服务器文件。',mapImages:Object.fromEntries(Object.entries(workspace.maps||{}).filter(([,m])=>typeof m.image==='string'&&m.image.startsWith('data:')).map(([name,m])=>[name,m.image]))},metadata:{app:'NOVA Web Radar',mapCount:Object.keys(workspace.maps||{}).length,pointCount:Object.values(workspace.maps||{}).reduce((n,m)=>n+(m.points?.length||0),0),localStorage:storageSnapshot(),createdAt:new Date().toISOString()}};
   const backup=await root.NovaWorkspaceBackup.create(payload,{includeAssets:false});
   download(JSON.stringify(backup,null,2),'NOVA-Workspace-Backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json');
   status('✓ 备份已生成并通过 SHA-256 校验。已包含六图工作区、点位、路线、楼层校准、路网及本机 NOVA 浏览器存储及离线冲突恢复草稿；服务器静态素材需随项目资源包单独保存。');
  }catch(error){status('备份失败：'+(error.message||error),true)}
  finally{exportButton.disabled=false}
 });
 importInput.addEventListener('change',async()=>{
  inspected=null;restoreButton.disabled=true;if(preview)preview.textContent='正在检查备份…';
  const file=importInput.files?.[0];if(!file)return;
  try{
   if(file.size>105*1024*1024)throw Error('备份文件超过 105 MiB');
   const raw=await file.text();
   const result=await root.NovaWorkspaceBackup.inspect(raw);
   validateWorkspaceForRestore(result.payload.workspace);
   inspected=result;
   const maps=Object.keys(result.payload.workspace.maps||{}),points=maps.reduce((n,k)=>n+(result.payload.workspace.maps[k].points?.length||0),0);
   const summary='校验通过 · '+maps.length+' 张地图 · '+points+' 个点位 · '+(result.payload.metadata?.createdAt||result.createdAt||'创建时间未知')+'。恢复将替换当前工作区。';
   if(preview)preview.textContent=summary;
   restoreButton.disabled=false;status('✓ 文件格式、数据结构与 SHA-256 均通过校验；尚未写入当前数据。');
  }catch(error){if(preview)preview.textContent='无法恢复：'+(error.message||error);status('备份检查失败；当前数据未更改。',true)}
 });
 restoreButton.addEventListener('click',async()=>{
  if(!inspected)return;
  const payload=inspected.payload;
  try{
   const validatedWorkspace=validateWorkspaceForRestore(payload.workspace);
   if(!root.confirm('确定恢复此备份吗？当前六张地图工作区将被备份内容整体替换。建议先导出当前备份。'))return;
   const restoredDraftCount=await root.NovaWorkspaceDraftStore?.importAll?.(payload.drafts||[])||0;
   api.replaceWorkspace(clone(validatedWorkspace));
   for(const [key,value] of payload.metadata?.localStorage||[]){
    if(typeof key==='string'&&/^nova/i.test(key)&&typeof value==='string')try{localStorage.setItem(key,value)}catch{}
   }
   status('✓ 工作区已恢复，离线草稿 '+restoredDraftCount+' 条。页面正在重新载入地图和点位；静态地图素材仍需单独恢复。');
   setTimeout(()=>root.location.reload(),350);
  }catch(error){status('恢复失败：'+(error.message||error),true)}
 });
}
root.NovaWorkspaceBackupUI={attach};
})(globalThis);
