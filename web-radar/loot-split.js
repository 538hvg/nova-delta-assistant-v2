// Deterministic group-aware train/validation/test split for local loot samples.
// Exact duplicate image payloads are indivisible; this is a preparation manifest, not model training.
(function(root){
  'use strict';
  const SPLITS=['train','validation','test'];
  const RATIOS={train:.70,validation:.15,test:.15};
  function hashText(value){
    let h=2166136261;
    for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);}
    return h>>>0;
  }
  function splitDataset(dataset,options={}){
    const api=root.NovaLootObservation;
    if(!api)throw new Error('物资样本校验模块尚未加载');
    const check=api.validateDataset(dataset);
    if(!check.ok)throw new Error('样本集校验失败：'+check.reason);
    const seed=String(options.seed??'nova-loot-split-v1');
    const observations=dataset.observations;
    const grouped=new Map();
    for(const item of observations){
      const key=item.image;
      if(!grouped.has(key))grouped.set(key,[]);
      grouped.get(key).push(item);
    }
    const groups=[...grouped.entries()].map(([signature,items])=>({
      signature,items,order:hashText(seed+'|'+signature),counts:items.reduce((a,x)=>(a[x.label]=(a[x.label]||0)+1,a),{})
    })).sort((a,b)=>b.items.length-a.items.length||a.order-b.order||a.signature.localeCompare(b.signature));
    const totals={train:0,validation:0,test:0};
    const labelTotals={};for(const label of api.LABELS)labelTotals[label]=0;for(const item of observations)labelTotals[item.label]++;
    const labelCounts={};for(const split of SPLITS){labelCounts[split]={};for(const label of Object.keys(labelTotals))labelCounts[split][label]=0;}
    const assignments={},groupCounts={train:0,validation:0,test:0};
    function loss(candidate,group){
      let score=0;
      for(const name of SPLITS){
        const count=totals[name]+(name===candidate?group.items.length:0),target=observations.length*RATIOS[name];
        score+=Math.pow((count-target)/Math.max(1,target),2);
        for(const [label,total] of Object.entries(labelTotals)){
          const value=labelCounts[name][label]+(name===candidate?(group.counts[label]||0):0),goal=total*RATIOS[name];
          score+=.2*Math.pow((value-goal)/Math.max(1,goal),2);
        }
      }
      return score;
    }
    for(const group of groups){
      const ranked=SPLITS.map(name=>({name,score:loss(name,group),tie:hashText(seed+'|'+name+'|'+group.signature)}))
        .sort((a,b)=>a.score-b.score||a.tie-b.tie);
      const chosen=ranked[0].name;
      totals[chosen]+=group.items.length;groupCounts[chosen]++;
      for(const [label,count] of Object.entries(group.counts))labelCounts[chosen][label]+=count;
      for(const item of group.items)assignments[item.id]=chosen;
    }
    const warnings=[];
    for(const label of Object.keys(labelTotals))if(!labelTotals[label])warnings.push('数据集整体缺少 '+label+' 类样本。');
    if(observations.length<20)warnings.push('样本总量少于20：当前划分仅用于流程检查，不足以评估模型泛化能力。');
    for(const name of SPLITS){
      if(!totals[name])warnings.push(name+' 集为空；样本或独立截图组太少，无法形成完整三分集。');
      else if(groupCounts[name]<2)warnings.push(name+' 集只有 '+groupCounts[name]+' 个独立截图组，评估结果会非常不稳定。');
      for(const label of Object.keys(labelTotals))if(labelTotals[label]>0&&!labelCounts[name][label])warnings.push(name+' 集缺少 '+label+' 类样本，不能据此评价该类别。');
    }
    return {schema:'nova-loot-split-manifest-v1',seed,ratios:{...RATIOS},total:observations.length,
      uniqueImageGroups:groups.length,counts:totals,groupCounts,labelCounts,assignments,warnings,
      duplicatePolicy:'Identical image data URLs are assigned as one indivisible group.',
      disclaimer:'仅生成确定性数据集划分清单；不训练模型、不验证标签真伪、不代表识别准确率。缺少采集会话元数据时，不保证不同截图来自不同对局或不同视频帧。'};
  }
  root.NovaLootSplit={splitDataset};
})(typeof globalThis!=='undefined'?globalThis:this);
