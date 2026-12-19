// Local dataset quality audit. Heuristics flag samples for review; they never relabel or delete data.
(function(root){
  'use strict';
  const TARGET_LABELS=['gold','red','other','uncertain'];
  function measureLaplacianVariance(imageData){
    if(!imageData||!imageData.data||!Number.isInteger(imageData.width)||!Number.isInteger(imageData.height)||imageData.width<3||imageData.height<3)throw new Error('清晰度计算需要至少 3×3 像素图像');
    const {data,width,height}=imageData,gray=new Float32Array(width*height);
    for(let i=0,p=0;i<data.length;i+=4,p++)gray[p]=.299*data[i]+.587*data[i+1]+.114*data[i+2];
    let sum=0,sumSq=0,count=0;
    for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
      const i=y*width+x,v=gray[i-1]+gray[i+1]+gray[i-width]+gray[i+width]-4*gray[i];
      sum+=v;sumSq+=v*v;count++;
    }
    const mean=sum/count;
    return Math.max(0,sumSq/count-mean*mean);
  }
  async function measureObservationSharpness(item){
    if(typeof Image==='undefined'||typeof document==='undefined')return {id:item&&item.id,available:false,reason:'当前环境不支持浏览器图像解码'};
    return new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>{
        try{
          const canvas=document.createElement('canvas'),scale=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight));
          canvas.width=Math.max(3,Math.round(img.naturalWidth*scale));canvas.height=Math.max(3,Math.round(img.naturalHeight*scale));
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          if(!ctx)throw new Error('无法创建本地图像分析画布');
          ctx.drawImage(img,0,0,canvas.width,canvas.height);
          resolve({id:item.id,available:true,width:canvas.width,height:canvas.height,score:measureLaplacianVariance(ctx.getImageData(0,0,canvas.width,canvas.height))});
        }catch(error){resolve({id:item.id,available:false,reason:error.message||String(error)});}
      };
      img.onerror=()=>resolve({id:item&&item.id,available:false,reason:'图像解码失败'});
      img.src=item.image;
    });
  }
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
    const total=dataset.observations.length,present=TARGET_LABELS.filter(label=>counts[label]>0);
    const max=Math.max(0,...present.map(label=>counts[label])),min=present.length?Math.min(...present.map(label=>counts[label])):0;
    const warnings=[];
    if(total===0)warnings.push('样本集为空，先采集一些真实物品截图。');
    if(present.length<TARGET_LABELS.length)warnings.push('标签类别不完整：'+TARGET_LABELS.filter(label=>!counts[label]).join('、')+' 尚无样本。');
    if(total>0&&present.length>1&&min<max*.25)warnings.push('类别数量明显不均衡，少数类别样本不足，建议优先补采。');
    if(duplicateIds.length)warnings.push('发现完全相同的截图内容；检查是否重复采集，避免训练集被重复样本带偏。');
    if(smallImages.length)warnings.push('发现尺寸较小的截图；文字/物品细节可能不足，建议重新截取。');
    for(const label of TARGET_LABELS)if(counts[label]>0&&counts[label]<20)warnings.push(label+' 当前 '+counts[label]+' 张，低于试验性参考量 20 张；这不是模型训练通过标准。');
    return {ok:true,total,counts,maps,modes,seasons,duplicateIds,smallImages,warnings,review,referencePerLabel:20,disclaimer:'仅检查结构、重复内容、截图尺寸和类别分布；清晰度需单独计算；不判断标签真伪，不自动删除或修改样本，也不代表模型准确率。'};
  }
  root.NovaLootAudit={auditDataset,measureLaplacianVariance,measureObservationSharpness};
})(typeof globalThis!=='undefined'?globalThis:this);
