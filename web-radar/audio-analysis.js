(function(){
'use strict';
const api={};
function features(time,frequency,previous,sampleRate=48000){
 let sum=0,peak=0,weighted=0,total=0,flux=0,low=0,mid=0,high=0,crossings=0;
 for(let i=0;i<time.length;i++){
  const v=time[i];sum+=v*v;peak=Math.max(peak,Math.abs(v));
  if(i>0&&((time[i-1]<0&&v>=0)||(time[i-1]>=0&&v<0)))crossings++;
 }
 const binHz=sampleRate/Math.max(2,frequency.length*2);
 for(let i=0;i<frequency.length;i++){
  const db=frequency[i],mag=Number.isFinite(db)?Math.pow(10,db/20):0,power=mag*mag,hz=i*binHz;
  total+=mag;weighted+=mag*i;
  if(hz>=80&&hz<400)low+=power;else if(hz>=400&&hz<2000)mid+=power;else if(hz>=2000&&hz<=8000)high+=power;
  if(previous)flux+=Math.max(0,mag-(previous[i]||0));
 }
 const bandTotal=low+mid+high;
 return {rms:Math.sqrt(sum/Math.max(1,time.length)),peak,centroid:total?weighted/total:0,flux:previous?flux/Math.max(1,frequency.length):0,
  low_band_ratio:bandTotal?low/bandTotal:0,mid_band_ratio:bandTotal?mid/bandTotal:0,high_band_ratio:bandTotal?high/bandTotal:0,
  zero_crossing_rate:crossings/Math.max(1,time.length-1)};
}
function isTransient(x,noiseFloor,lastEventAt,now){
 return x.rms>Math.max(.018,noiseFloor*2.8)&&x.peak>Math.max(.055,noiseFloor*6)&&x.flux>.0018&&now-lastEventAt>=280;
}
function rhythmHint(times){
 if(times.length<3)return {interval_ms:null,regularity:null,note:'样本不足，暂不评估节奏'};
 const gaps=[];
 for(let i=1;i<times.length;i++){const d=times[i]-times[i-1];if(d>=180&&d<=1800)gaps.push(d)}
 if(gaps.length<2)return {interval_ms:null,regularity:null,note:'有效间隔不足'};
 const mean=gaps.reduce((a,b)=>a+b,0)/gaps.length;
 const variance=gaps.reduce((a,b)=>a+(b-mean)*(b-mean),0)/gaps.length;
 const cv=Math.sqrt(variance)/mean;
 return {interval_ms:Math.round(mean),regularity:Number(Math.max(0,1-cv).toFixed(3)),note:cv<.22?'节奏较规律（仅提示，不代表脚步确认）':cv<.5?'节奏有一定规律（仅提示）':'节奏变化较大（仅提示）'};
}
api.features=features;api.isTransient=isTransient;api.rhythmHint=rhythmHint;
function init(){
 const $=id=>document.getElementById(id);
 const panel=$('pcCapturePanel');
 if(!panel||!$('captureStart')||$('novaAudioObserver'))return;
 const box=document.createElement('section');box.id='novaAudioObserver';box.className='notice full';box.style.marginTop='12px';
 box.innerHTML='<b>游戏声音观察（独立授权）</b><div class="small" id="audioObserveStatus">默认关闭。仅本机分析声学特征，不录音、不上传原始声音。</div><div class="row" style="margin-top:8px"><button type="button" id="audioObserveStart">开启声音分析</button><button type="button" id="audioObserveStop" disabled>停止声音分析</button><button type="button" id="audioObserveExport" disabled>导出标注特征</button></div><div class="small" id="audioObserveCount" style="margin-top:6px">尚无事件样本。</div><div id="audioObserveEvents" style="margin-top:8px">等待声音事件。</div>';
 const anchor=$('captureStatus');if(anchor)anchor.insertAdjacentElement('afterend',box);else panel.appendChild(box);
 const status=$('audioObserveStatus'),list=$('audioObserveEvents'),start=$('audioObserveStart'),stop=$('audioObserveStop'),exportButton=$('audioObserveExport'),count=$('audioObserveCount');
 let stream=null,context=null,source=null,analyser=null,raf=0,lastSpectrum=null,lastEventAt=-Infinity,noiseFloor=.008,eventIndex=0,sessionStartedAt=0;
 let samples=[],eventTimes=[];
 function updateCount(){
  const labeled=samples.filter(x=>x.label!==null).length;
  count.textContent='候选 '+samples.length+' 条 · 已标注 '+labeled+' 条 · '+rhythmHint(eventTimes).note;
  exportButton.disabled=samples.length===0;
 }
 function cleanup(){
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(source){try{source.disconnect()}catch{}source=null}
  if(analyser){try{analyser.disconnect()}catch{}analyser=null}
  if(context){const c=context;context=null;c.close().catch(()=>{})}
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  start.disabled=false;stop.disabled=true;
 }
 function addEvent(x,now){
  eventIndex++;const elapsed=Math.round(now-sessionStartedAt);eventTimes.push(elapsed);
  const record={event_index:eventIndex,elapsed_ms:elapsed,map:$('mapSelect')?.value||null,label:null,features:{rms:Number(x.rms.toFixed(6)),peak:Number(x.peak.toFixed(6)),spectral_centroid:Number(x.centroid.toFixed(3)),spectral_flux:Number(x.flux.toFixed(6)),low_band_ratio:Number(x.low_band_ratio.toFixed(5)),mid_band_ratio:Number(x.mid_band_ratio.toFixed(5)),high_band_ratio:Number(x.high_band_ratio.toFixed(5)),zero_crossing_rate:Number(x.zero_crossing_rate.toFixed(5))}};
  samples.push(record);
  const row=document.createElement('div');row.style.cssText='margin-top:8px;padding:7px;border:1px solid #315168;border-radius:6px';
  const summary=document.createElement('div');
  summary.textContent='候选 #'+eventIndex+' · '+(elapsed/1000).toFixed(2)+'s · RMS '+x.rms.toFixed(3)+' · 峰值 '+x.peak.toFixed(3)+' · 质心 '+x.centroid.toFixed(1)+' · 通量 '+x.flux.toFixed(4);
  const rhythm=document.createElement('div');rhythm.className='small';const hint=rhythmHint(eventTimes);rhythm.textContent=hint.interval_ms?'事件间隔均值 '+hint.interval_ms+'ms · 规律度 '+hint.regularity+'（非分类结果）':hint.note;
  const group=document.createElement('div');group.className='row';group.style.marginTop='5px';
  [['真人玩家脚步','human_player_footstep'],['AI小兵脚步','ai_soldier_footstep'],['非脚步','not_footstep'],['不确定','uncertain']].forEach(([label,value])=>{
   const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='width:auto;min-height:30px;padding:4px 7px;font-size:12px';
   button.addEventListener('click',()=>{record.label=value;for(const b of group.children)b.disabled=true;group.textContent='人工标注：'+label;updateCount()});group.appendChild(button);
  });
  row.append(summary,rhythm,group);list.prepend(row);while(list.children.length>8)list.lastElementChild.remove();updateCount();
 }
 function frame(){
  if(!analyser||!context)return;
  const time=new Float32Array(analyser.fftSize),spectrum=new Float32Array(analyser.frequencyBinCount);
  analyser.getFloatTimeDomainData(time);analyser.getFloatFrequencyData(spectrum);
  const x=features(time,spectrum,lastSpectrum,context.sampleRate),now=performance.now();
  lastSpectrum=new Float32Array(spectrum.length);
  for(let i=0;i<spectrum.length;i++)lastSpectrum[i]=Number.isFinite(spectrum[i])?Math.pow(10,spectrum[i]/20):0;
  noiseFloor=noiseFloor*.985+Math.min(x.rms,.04)*.015;
  if(isTransient(x,noiseFloor,lastEventAt,now)){lastEventAt=now;addEvent(x,now)}
  status.textContent='本机声音分析 '+(context.state==='running'?'运行中':'已暂停')+' · 候选事件 '+eventIndex+'。枪声/爆炸等也可能触发，不能视为脚步。';
  raf=requestAnimationFrame(frame);
 }
 start.addEventListener('click',async()=>{
  if(stream)return;
  if(!navigator.mediaDevices?.getDisplayMedia){status.textContent='浏览器不支持系统音频共享；请使用电脑最新版 Chrome/Edge 和 localhost 页面。';return}
  start.disabled=true;status.textContent='请在共享弹窗中选择游戏窗口/屏幕，并明确勾选系统音频。';
  try{
   stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
   const tracks=stream.getAudioTracks();
   if(!tracks.length){cleanup();status.textContent='没有收到音频轨道。请确认共享弹窗支持并已勾选系统音频。';return}
   tracks.forEach(track=>track.addEventListener('ended',()=>{cleanup();status.textContent='系统音频共享已结束。'},{once:true}));
   stream.getVideoTracks().forEach(track=>track.stop());
   const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)throw new Error('浏览器不支持 Web Audio API');
   context=new Ctx();await context.resume();
   source=context.createMediaStreamSource(new MediaStream(tracks));analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=0;source.connect(analyser);
   samples=[];eventTimes=[];eventIndex=0;lastSpectrum=null;lastEventAt=-Infinity;noiseFloor=.008;sessionStartedAt=performance.now();list.textContent='等待声音事件。';updateCount();
   start.disabled=true;stop.disabled=false;status.textContent='已取得音频轨道；只分析短时特征，不保存录音。';raf=requestAnimationFrame(frame);
  }catch(error){cleanup();status.textContent='声音采集未启动：'+(error.message||error.name)}
 });
 stop.addEventListener('click',()=>{cleanup();status.textContent='声音分析已停止；本次特征仍可导出。'});
 exportButton.addEventListener('click',()=>{
  if(!samples.length)return;
  const payload={schema:'nova-audio-events-v3',feature_note:'Band ratios use 80–400 Hz, 400–2000 Hz, and 2000–8000 Hz; zero-crossing rate is frame-local. These features are not standalone footstep labels.',created_at:new Date().toISOString(),notice:'Feature-only human annotations; no raw audio. Labels are not model predictions.',rhythm_summary:rhythmHint(eventTimes),events:samples};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='nova-audio-events-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&context?.state==='running')context.suspend().catch(()=>{});else if(!document.hidden&&context?.state==='suspended')context.resume().catch(()=>{})});
}
api.init=init;window.NovaAudioAnalysis=api;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();