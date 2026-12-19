// PC-only manual loot sample capture UI. Samples stay in page memory until exported.
(function(root){
  'use strict';
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);
  const video=$('captureVideo'),capture=$('lootSampleCapture'),exportButton=$('lootSampleExport'),auditButton=$('lootSampleAudit'),auditResult=$('lootSampleAuditResult'),preview=$('lootSamplePreview');
  const status=$('lootSampleStatus'),list=$('lootSampleList'),count=$('lootSampleCount'),reportExport=$('lootSampleReportExport');
  if(!video||!capture||!exportButton||!auditButton||!auditResult||!preview||!reportExport||!root.NovaLootObservation||!root.NovaLootAudit||!root.NovaLootSplit)return;
  const api=root.NovaLootObservation,ctx=preview.getContext('2d');
  let observations=[],cropRect=null,dragStart=null,raf=0,alive=true,lastQualityReport=null;
  const labelNames={gold:'金色',red:'红色',other:'其他',uncertain:'无法确定'};
  function syncCropInputs(rect){
    $('lootCropX').value=Math.round(rect.x*100);$('lootCropY').value=Math.round(rect.y*100);
    $('lootCropW').value=Math.round(rect.w*100);$('lootCropH').value=Math.round(rect.h*100);
  }
  function videoViewport(){
    const w=preview.width,h=preview.height;
    if(!video.videoWidth||!video.videoHeight)return {x:0,y:0,w,h};
    const scale=Math.min(w/video.videoWidth,h/video.videoHeight),dw=video.videoWidth*scale,dh=video.videoHeight*scale;
    return {x:(w-dw)/2,y:(h-dh)/2,w:dw,h:dh};
  }
  function drawPreview(){
    if(!alive)return;
    const w=preview.width,h=preview.height;
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#050a10';ctx.fillRect(0,0,w,h);
    if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
      const view=videoViewport();ctx.drawImage(video,view.x,view.y,view.w,view.h);
      if(cropRect){
        const x=view.x+cropRect.x*view.w,y=view.y+cropRect.y*view.h,rw=cropRect.w*view.w,rh=cropRect.h*view.h;
        ctx.fillStyle='rgba(66,215,238,.12)';ctx.fillRect(x,y,rw,rh);
        ctx.strokeStyle='#42d7ee';ctx.lineWidth=3;ctx.setLineDash([8,4]);ctx.strokeRect(x,y,rw,rh);ctx.setLineDash([]);
      }
    }else{
      ctx.fillStyle='#91a6b8';ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillText('先选择并共享游戏窗口',w/2,h/2);
    }
    raf=requestAnimationFrame(drawPreview);
  }
  function pointFromEvent(event){
    const rect=preview.getBoundingClientRect(),view=videoViewport();
    const x=(event.clientX-rect.left)*preview.width/rect.width,y=(event.clientY-rect.top)*preview.height/rect.height;
    return {x:Math.max(0,Math.min(1,(x-view.x)/view.w)),y:Math.max(0,Math.min(1,(y-view.y)/view.h))};
  }
  preview.addEventListener('pointerdown',event=>{
    if(!video.srcObject||video.readyState<2)return;
    event.preventDefault();const p=pointFromEvent(event);dragStart=p;cropRect={x:p.x,y:p.y,w:0,h:0};preview.setPointerCapture(event.pointerId);
  });
  preview.addEventListener('pointermove',event=>{
    if(!dragStart)return;const p=pointFromEvent(event);
    cropRect={x:Math.min(dragStart.x,p.x),y:Math.min(dragStart.y,p.y),w:Math.abs(p.x-dragStart.x),h:Math.abs(p.y-dragStart.y)};
  });
  function finishSelection(){
    if(!dragStart)return;dragStart=null;
    if(!cropRect||cropRect.w<.01||cropRect.h<.01){cropRect=null;status.textContent='选区太小，请在物品卡片周围重新拖动。';return}
    syncCropInputs(cropRect);status.textContent='截图区域已选定。检查框选范围后，点击“截取当前画面并标记”。';
  }
  preview.addEventListener('pointerup',finishSelection);
  preview.addEventListener('pointercancel',finishSelection);
  function refresh(){
    count.textContent=observations.length+'/100';exportButton.disabled=!observations.length;auditButton.disabled=!observations.length;reportExport.disabled=!lastQualityReport;capture.disabled=observations.length>=100;
    list.replaceChildren();
    observations.forEach((item,index)=>{
      const row=document.createElement('div');row.className='loot-sample-row';
      const img=document.createElement('img');img.src=item.image;img.alt='本地物资样本 '+(index+1);
      const meta=document.createElement('div');meta.className='loot-sample-meta';
      const title=document.createElement('strong');title.textContent=(index+1)+'. '+labelNames[item.label];
      const detail=document.createElement('small');detail.textContent=item.map+' · '+item.mode+' · '+item.season+' · '+item.width+'×'+item.height;
      const remove=document.createElement('button');remove.type='button';remove.textContent='删除';remove.addEventListener('click',()=>{observations.splice(index,1);lastQualityReport=null;refresh();status.textContent='已删除该样本；请重新检查质量报告。'});
      meta.append(title,detail);row.append(img,meta,remove);list.append(row);
    });
  }
  capture.addEventListener('click',()=>{
    try{
      if(!video.srcObject||video.readyState<2||!video.videoWidth||!video.videoHeight)throw new Error('请先点击“选择游戏窗口”，并等待游戏画面显示。');
      const rect=cropRect||{x:Number($('lootCropX').value)/100,y:Number($('lootCropY').value)/100,w:Number($('lootCropW').value)/100,h:Number($('lootCropH').value)/100};
      const values=Object.values(rect);
      if(!values.every(Number.isFinite)||values.some(v=>v<0||v>1)||rect.w<=0||rect.h<=0||rect.x+rect.w>1||rect.y+rect.h>1)throw new Error('请在上方画面拖动框选物品卡片，或检查截图百分比。');
      const sample=api.captureCrop(video,rect,{maxSide:512});
      const selectedMap=$('mapSelect').value;
      const item=api.createObservation(sample,{label:$('lootSampleLabel').value,map:selectedMap==='全部地图'?'unknown':selectedMap,mode:$('routeGraphMode').value,season:$('routeGraphSeason').value.trim()||'unknown'});
      observations.push(item);lastQualityReport=null;refresh();
      status.textContent='已采集第 '+observations.length+' 张：'+labelNames[item.label]+'。样本仅保存在当前页面内存，导出前不要刷新页面。';
    }catch(error){status.textContent='采集失败：'+(error.message||String(error));}
  });
  auditButton.addEventListener('click',async()=>{
    auditButton.disabled=true;status.textContent='正在本地检查样本……';
    try{
      const dataset=api.createDataset(observations),report=root.NovaLootAudit.auditDataset(dataset),split=root.NovaLootSplit.splitDataset(dataset);
      const lines=['样本总数：'+report.total,'类别统计：金色 '+report.counts.gold+' / 红色 '+report.counts.red+' / 其他 '+report.counts.other+' / 不确定 '+report.counts.uncertain,
        '地图分布：'+Object.entries(report.maps).map(([k,v])=>k+' '+v).join('、'),
        '模式分布：'+Object.entries(report.modes).map(([k,v])=>k+' '+v).join('、'),
        '完全重复截图：'+report.duplicateIds.length+' 张','小尺寸截图：'+report.smallImages.length+' 张',
        '分组隔离：'+split.uniqueImageGroups+' 个独立截图组（相同截图不会跨集合）','训练/验证/测试：'+split.counts.train+' / '+split.counts.validation+' / '+split.counts.test,'各集合截图组：'+split.groupCounts.train+' / '+split.groupCounts.validation+' / '+split.groupCounts.test];
      const sharpness=[];
      for(const item of observations)sharpness.push(await root.NovaLootAudit.measureObservationSharpness(item));
      const measured=sharpness.filter(x=>x.available),unavailable=sharpness.length-measured.length;
      const threshold=35,soft=measured.filter(x=>x.score<threshold);
      lines.push('清晰度估算：成功 '+measured.length+' 张 / 无法分析 '+unavailable+' 张',
        '清晰度偏低候选（暂用阈值 '+threshold+'，需实机样本校准）：'+soft.length+' 张');
      if(measured.length)lines.push('各样本清晰度分数：',...measured.map(x=>x.id+'：'+x.score.toFixed(2)+(x.score<threshold?'（建议复核）':'')));
      if(unavailable)lines.push('有 '+unavailable+' 张无法完成清晰度计算，请检查图像是否损坏。');
      if(report.warnings.length)lines.push('样本质量提醒：',...report.warnings.map((v,i)=>(i+1)+'. '+v));
      if(split.warnings.length)lines.push('数据集划分提醒：',...split.warnings.map((v,i)=>(i+1)+'. '+v));
      lines.push(split.disclaimer);
      lastQualityReport={schema:'nova-loot-quality-report-v1',generatedAt:new Date().toISOString(),audit:report,sharpness,split};
      reportExport.disabled=false;
      auditResult.textContent=lines.join('\n');auditResult.style.whiteSpace='pre-wrap';
      status.textContent='样本检查完成：'+report.total+' 张。只提示复核，不会修改或删除样本。';
    }catch(error){auditResult.textContent='检查失败：'+(error.message||String(error));}
    finally{auditButton.disabled=!observations.length;}
  });
  reportExport.addEventListener('click',()=>{
    if(!lastQualityReport)return;
    const blob=new Blob([JSON.stringify(lastQualityReport,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download='nova-loot-quality-report-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
    document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent='已导出质量报告和训练/验证/测试划分清单（不包含原始截图）。';
  });
  exportButton.addEventListener('click',()=>{
    try{
      const dataset=api.createDataset(observations),blob=new Blob([JSON.stringify(dataset,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),anchor=document.createElement('a');
      anchor.href=url;anchor.download='nova-loot-observations-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
      document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent='已导出 '+dataset.observations.length+' 张本地标注样本。';
    }catch(error){status.textContent='导出失败：'+(error.message||String(error));}
  });
  $('captureStart')?.addEventListener('click',()=>setTimeout(()=>{if(!video.srcObject)status.textContent='等待游戏窗口共享完成后再采集。';},1200));
  $('captureStop')?.addEventListener('click',()=>{status.textContent='游戏采集已停止；已有样本仍保留在当前页面，记得导出。'});
  window.addEventListener('pagehide',()=>{alive=false;cancelAnimationFrame(raf);observations=[];});
  refresh();drawPreview();
})(typeof globalThis!=='undefined'?globalThis:this);
