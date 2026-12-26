(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NovaPointBulkEdit=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const EDITABLE_FIELDS=new Set([
    'name','type','category','spawnBehavior','mode','floor','subtype',
    'condition','source','sourceTitle','sourceUrl','verification',
    'autoVisitEligible','description','notes','remark','remarks','location',
    'building','room','accessMethod','entryMethod'
  ]);
  function normalizePatch(patch){
    if(!patch||typeof patch!=='object'||Array.isArray(patch))throw new TypeError('批量修改内容必须是对象');
    const entries=Object.entries(patch).filter(([,value])=>value!==undefined);
    if(!entries.length)throw new Error('至少填写一个要批量修改的字段');
    const result={};
  const allowed={category:new Set(['valuable','card','outdoor','other']),verification:new Set(['unverified','community','verified']),mode:new Set(['all','normal','confidential','classified','supercritical']),spawnBehavior:new Set(['fixed','random','chance','unknown'])};
    for(const [key,value] of entries){
      if(!EDITABLE_FIELDS.has(key))throw new Error('不允许批量修改字段：'+key);
      if(key==='autoVisitEligible'){
        if(typeof value!=='boolean')throw new TypeError('自动访问标记必须为布尔值');
      }else if(typeof value!=='string'){
        throw new TypeError('字段 '+key+' 只能设置为文本');
      }
      if(allowed[key]&&!allowed[key].has(value))throw new TypeError('字段 '+key+' 的取值无效');
      result[key]=value;
    }
    return result;
  }
  function applyBulkPatch(points,selectedIds,patch){
    if(!Array.isArray(points))throw new TypeError('点位列表必须是数组');
    if(!Array.isArray(selectedIds)||!selectedIds.length)throw new Error('请至少选择一个点位');
    const ids=new Set(selectedIds.filter(id=>typeof id==='string'&&id.length));
    if(!ids.size)throw new Error('所选点位 ID 无效');
    const safePatch=normalizePatch(patch);
    if(safePatch.verification==='verified')throw new Error('批量操作不能将点位标记为已实测；请逐个完成图片身份核对和实测确认');
    const found=new Set();
    let changedCount=0;
    const next=points.map(point=>{
      if(!point||typeof point!=='object'||!ids.has(point.id))return point;
      found.add(point.id);
      const changed=Object.entries(safePatch).some(([key,value])=>!Object.is(point[key],value));
      if(!changed)return point;
      changedCount++;
      return {...point,...safePatch};
    });
    const missingIds=[...ids].filter(id=>!found.has(id));
    return {points:next,selectedCount:ids.size,matchedCount:found.size,changedCount,missingIds,changedIds:next.filter((point,index)=>point!==points[index]).map(point=>point.id)};
  }
  return {applyBulkPatch,normalizePatch,editableFields:[...EDITABLE_FIELDS]};
});
