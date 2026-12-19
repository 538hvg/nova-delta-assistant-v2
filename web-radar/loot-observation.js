// Local-only loot sample capture and annotation dataset. No network or game-control APIs.
(function(root){
  'use strict';
  const SCHEMA='nova-loot-observations-v1';
  const LABELS=new Set(['gold','red','other','uncertain']);
  const MODES=new Set(['normal','confidential','classified','supercritical','unknown']);
  function captureCrop(video,rect,options={}){
    if(!video||!Number.isFinite(video.videoWidth)||!Number.isFinite(video.videoHeight)||video.videoWidth<1||video.videoHeight<1)throw new Error('游戏画面尚未就绪');
    if(!rect||![rect.x,rect.y,rect.w,rect.h].every(Number.isFinite)||rect.x<0||rect.y<0||rect.w<=0||rect.h<=0||rect.x+rect.w>1||rect.y+rect.h>1)throw new Error('物品截图区域无效');
    if(typeof document==='undefined')throw new Error('当前环境不支持本地截图');
    const maxSide=Math.max(64,Math.min(1024,Math.floor(options.maxSide||512)));
    const sx=Math.round(rect.x*video.videoWidth),sy=Math.round(rect.y*video.videoHeight);
    const sw=Math.max(1,Math.round(rect.w*video.videoWidth)),sh=Math.max(1,Math.round(rect.h*video.videoHeight));
    const scale=Math.min(1,maxSide/Math.max(sw,sh)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(sw*scale));canvas.height=Math.max(1,Math.round(sh*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('无法创建截图画布');
    ctx.drawImage(video,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
    const image=canvas.toDataURL('image/webp',.84);
    if(!image.startsWith('data:image/webp;base64,')||image.length>2_000_000)throw new Error('截图过大或编码失败，请缩小截图区域');
    return {image,width:canvas.width,height:canvas.height};
  }
  function createObservation(sample,metadata={}){
    if(!sample||typeof sample.image!=='string'||!sample.image.startsWith('data:image/webp;base64,'))throw new Error('缺少有效的本地物品截图');
    if(sample.image.length>2_000_000)throw new Error('单张样本超过大小限制');
    if(!Number.isInteger(sample.width)||!Number.isInteger(sample.height)||sample.width<1||sample.height<1||sample.width>1024||sample.height>1024)throw new Error('截图尺寸无效');
    const label=metadata.label;
    if(!LABELS.has(label))throw new Error('必须选择金色、红色、其他或无法确定');
    const mode=MODES.has(metadata.mode)?metadata.mode:'unknown';
    const map=typeof metadata.map==='string'&&metadata.map.trim()?metadata.map.trim():'unknown';
    const season=typeof metadata.season==='string'&&metadata.season.trim()?metadata.season.trim():'unknown';
    return {id:metadata.id||((typeof crypto!=='undefined'&&crypto.randomUUID)?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(16).slice(2)),
      label,labelSource:'human',map,mode,season,capturedAt:Number.isFinite(metadata.capturedAt)?metadata.capturedAt:Date.now(),
      width:sample.width,height:sample.height,image:sample.image};
  }
  function createDataset(observations=[]){
    if(!Array.isArray(observations)||observations.length>100)throw new Error('样本数量必须在 0 到 100 之间');
    const dataset={schema:SCHEMA,createdAt:Date.now(),observations:observations.slice()};
    const check=validateDataset(dataset);if(!check.ok)throw new Error('样本集无效：'+check.reason);
    return dataset;
  }
  function validateDataset(dataset){
    if(!dataset||dataset.schema!==SCHEMA||!Array.isArray(dataset.observations)||dataset.observations.length>100)return {ok:false,reason:'invalid-schema-or-count'};
    const ids=new Set();
    for(const item of dataset.observations){
      if(!item||typeof item.id!=='string'||!item.id||ids.has(item.id))return {ok:false,reason:'invalid-or-duplicate-id'};
      ids.add(item.id);
      if(!LABELS.has(item.label)||item.labelSource!=='human')return {ok:false,reason:'invalid-human-label'};
      if(!MODES.has(item.mode)||typeof item.map!=='string'||typeof item.season!=='string')return {ok:false,reason:'invalid-context'};
      if(!Number.isFinite(item.capturedAt)||!Number.isInteger(item.width)||!Number.isInteger(item.height)||item.width<1||item.height<1||item.width>1024||item.height>1024)return {ok:false,reason:'invalid-image-metadata'};
      if(typeof item.image!=='string'||!item.image.startsWith('data:image/webp;base64,')||item.image.length>2_000_000)return {ok:false,reason:'invalid-image-data'};
    }
    return {ok:true,count:dataset.observations.length};
  }
  root.NovaLootObservation={SCHEMA,LABELS:[...LABELS],captureCrop,createObservation,createDataset,validateDataset};
})(typeof globalThis!=='undefined'?globalThis:this);
