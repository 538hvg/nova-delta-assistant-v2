// PC-only manual loot sample capture UI. Samples stay in page memory until exported.
(function(root){
  'use strict';
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);
  const video=$('captureVideo'),capture=$('lootSampleCapture'),exportButton=$('lootSampleExport');
  const status=$('lootSampleStatus'),list=$('lootSampleList'),count=$('lootSampleCount');
  if(!video||!capture||!exportButton||!root.NovaLootObservation)return;
  const api=root.NovaLootObservation;
  let observations=[];
  const labelNames={gold:'金色',red:'红色',other:'其他',uncertain:'无法确定'};
  function refresh(){
    count.textContent=observations.length+'/100';
    exportButton.disabled=!observations.length;
    capture.disabled=observations.length>=100;
    list.replaceChildren();
    observations.forEach((item,index)=>{
      const row=document.createElement('div');row.className='loot-sample-row';
      const img=document.createElement('img');img.src=item.image;img.alt='本地物资样本 '+(index+1);
      const meta=document.createElement('div');meta.className='loot-sample-meta';
      const title=document.createElement('strong');title.textContent=(index+1)+'. '+labelNames[item.label];
      const detail=document.createElement('small');detail.textContent=item.map+' · '+item.mode+' · '+item.season+' · '+item.width+'×'+item.height;
      const remove=document.createElement('button');remove.type='button';remove.textContent='删除';remove.addEventListener('click',()=>{observations.splice(index,1);refresh();status.textContent='已删除该样本。'});
      meta.append(title,detail);row.append(img,meta,remove);list.append(row);
    });
  }
  capture.addEventListener('click',()=>{
    try{
      if(!video.srcObject||video.readyState<2||!video.videoWidth||!video.videoHeight)throw new Error('请先点击“选择游戏窗口”，并等待游戏画面显示。');
      const rect={x:Number($('lootCropX').value)/100,y:Number($('lootCropY').value)/100,w:Number($('lootCropW').value)/100,h:Number($('lootCropH').value)/100};
      const values=Object.values(rect);
      if(!values.every(Number.isFinite)||values.some(v=>v<0||v>1)||rect.w<=0||rect.h<=0||rect.x+rect.w>1||rect.y+rect.h>1)throw new Error('截图区域百分比无效，请检查 X/Y/宽/高。');
      const sample=api.captureCrop(video,rect,{maxSide:512});
      const item=api.createObservation(sample,{label:$('lootSampleLabel').value,map:$('mapSelect').value,mode:$('routeGraphMode').value,season:$('routeGraphSeason').value.trim()||'unknown'});
      observations.push(item);refresh();
      status.textContent='已采集第 '+observations.length+' 张：'+labelNames[item.label]+'。样本仅保存在当前页面内存，导出前不要刷新页面。';
    }catch(error){status.textContent='采集失败：'+(error.message||String(error));}
  });
  exportButton.addEventListener('click',()=>{
    try{
      const dataset=api.createDataset(observations);
      const blob=new Blob([JSON.stringify(dataset,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),anchor=document.createElement('a');
      anchor.href=url;anchor.download='nova-loot-observations-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
      document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent='已导出 '+dataset.observations.length+' 张本地标注样本。';
    }catch(error){status.textContent='导出失败：'+(error.message||String(error));}
  });
  $('captureStart')?.addEventListener('click',()=>setTimeout(()=>{if(!video.srcObject)status.textContent='等待游戏窗口共享完成后再采集。';},1200));
  $('captureStop')?.addEventListener('click',()=>{status.textContent='游戏采集已停止；已有样本仍保留在当前页面，记得导出。'});
  window.addEventListener('pagehide',()=>{observations=[];});
  refresh();
})(typeof globalThis!=='undefined'?globalThis:this);
