// Local dataset quality audit. Heuristics flag samples for review; they never relabel or delete data.
(function(root){
  'use strict';
  const TARGET_LABELS=['gold','red','other','uncertain'];
  function auditDataset(dataset){
    const api=root.NovaLootObservation;
    if(!api)throw new Error('物资样本校验模块尚未加载');
    const validation=api.validateDataset(dataset);
    if(!validation.ok)throw new Error('样本集校验失败：'+validation.reason);
    const counts={gold:0,red:0,other:0,uncertain:0},maps={},modes={},seasons={},seen=new Map();
    const duplicateIds=[],smallImages=[],review=[];
    for(const item of dataset.observations){
      counts[item.label]=(counts[item.label]||0)+1;
      maps[item.map]=(maps[item.map]||0)+1;modes[item.mode]=(modes[item.mode]||0)+1;seasons[item.season]=(seasons[item.season]||0)+1;
      if(seen.has(item.image))duplicateIds.push({id:item.id,duplicateOf:seen.get(item.image)});
      else seen.set(item.image,item.id);
      if(item.width<160||item.height<90)smallImages.push({id:item.id,width:item.width,height:item.height});
    }
    const total=dataset.observations.length;
    const present=TARGET_LABELS.filter(label=>counts[label]>0);
    const max= Math.max(0,...present.map(label=>counts[label]));
    const min= present.length?Math.min(...present.map(label=>counts[label])):0;
    const warnings=[];
    if(total===0)warnings.push('样本集为空，先采集一些真实物品截图。');
    if(present.length<TARGET_LABELS.length)warnings.push('标签类别不完整：'+TARGET_LABELS.filter(label=>!counts[label]).join('、')+' 尚无样本。');
    if(total>0&&present.length>1&&min<max*.25)warnings.push('类别数量明显不均衡，少数类别样本不足，建议优先补采。');
    if(duplicateIds.length)warnings.push('发现完全相同的截图内容；检查是否重复采集，避免训练集被重复样本带偏。');
    if(smallImages.length)warnings.push('发现尺寸较小的截图；文字/物品细节可能不足，建议重新截取。');
    for(const label of TARGET_LABELS)if(counts[label]>0&&counts[label]<20)warnings.push(label+' 当前 '+counts[label]+' 张，低于试验性参考量 20 张；这不是模型训练通过标准。');
    return {ok:true,total,counts,maps,modes,seasons,duplicateIds,smallImages,warnings,review,referencePerLabel:20,disclaimer:'仅检查结构、重复内容、截图尺寸和类别分布；不判断标签真伪，不自动删除或修改样本，也不代表模型准确率。'};
  }
  root.NovaLootAudit={auditDataset};
})(typeof globalThis!=='undefined'?globalThis:this);
