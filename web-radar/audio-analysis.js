(function(){
'use strict';
const api={};
function features(time,frequency,previous){
 let sum=0,peak=0,weighted=0,total=0,flux=0;
 for(let i=0;i<time.length;i++){const v=time[i];sum+=v*v;peak=Math.max(peak,Math.abs(v))}
 for(let i=0;i<frequency.length;i++){
  const db=frequency[i],mag=Number.isFinite(db)?Math.pow(10,db/20):0;
  total+=mag;weighted+=mag*i;
  if(previous){const old=previous[i]||0;flux+=Math.max(0,mag-old)}
 }
 return {rms:Math.sqrt(sum/Math.max(1,time.length)),peak,centroid:total?weighted/total:0,flux:previous?flux/Math.max(1,frequency.length):0};
}
api.features=features;
function init(){
 const $=id=>document.getElementById(id);
 const panel=$('pcCapturePanel');
 if(!panel||!$('captureStart'))return;
 const box=document.createElement('div');
 box.className='notice full';box.style.marginTop='12px';
 box.innerHTML='<b>游戏声音观察（独立授权）</b><div class="small" id="audioObserveStatus">默认关闭。只在本机计算短时声学特征，不录音、不上传原始声音。</div><div class="row" style="margin-top:8px"><button type="button" id="audioObserveStart">开启声音分析</button><button type="button" id="audioObserveStop" disabled>停止声音分析</button></div><div class="small" id="audioObserveEvents" style="margin-top:8px">尚无声音事件。</div>';
 const anchor=$('captureStatus');anchor?.insertAdjacentElement('afterend',box);
 let stream=null,context=null,source=null,analyser=null,raf=0,lastSpectrum=null,lastEventAt=0,noiseFloor=.008,events=0;
 const status=$('audioObserveStatus'),list=$('audioObserveEvents'),start=$('audioObserveStart'),stop=$('audioObserveStop');
 function cleanup(){
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(source){try{source.disconnect()}catch{}source=null}
  if(analyser){try{analyser.disconnect()}catch{}analyser=null}
  if(context){const c=context;context=null;c.close().catch(()=>{})}
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  start.disabled=false;stop.disabled=true;
 }
 function frame(){
  if(!analyser||!context)return;
  const t=new Float32Array(analyser.fftSize),f=new Float32Array(analyser.frequencyBinCount);
  analyser.getFloatTimeDomainData(t);analyser.getFloatFrequencyData(f);
  const x=features(t,f,lastSpectrum);lastSpectrum=new Float32Array(f.length);
  for(let i=0;i<f.length;i++)lastSpectrum[i]=Number.isFinite(f[i])?Math.pow(10,f[i]/20):0;
  const now=performance.now();
  noiseFloor=noiseFloor*.985+Math.min(x.rms,.04)*.015;
  const transient=x.rms>Math.max(.018,noiseFloor*2.8)&&x.peak>Math.max(.055,noiseFloor*6)&&x.flux>.0018;
  if(transient&&now-lastEventAt>260){
   lastEventAt=now;events++;
   const line=document.createElement('div');
   line.textContent='声音瞬态候选 #'+events+' · RMS '+x.rms.toFixed(3)+' · 峰值 '+x.peak.toFixed(3)+' · 频谱质心 '+x.centroid.toFixed(1)+' · 通量 '+x.flux.toFixed(4);
   list.prepend(line);while(list.children.length>6)list.lastElementChild.remove();
  }
  status.textContent='声音已在本机分析 · '+(context.state==='running'?'运行中':'音频上下文暂停')+' · 事件候选 '+events+'。这不是脚步分类结果。';
  raf=requestAnimationFrame(frame);
 }
 start.addEventListener('click',async()=>{
  if(stream)return;
  if(!navigator.mediaDevices?.getDisplayMedia){status.textContent='浏览器不支持屏幕/系统音频共享。请在电脑最新版 Chrome/Edge 的 localhost 页面尝试。';return}
  start.disabled=true;status.textContent='请在系统共享弹窗中选择游戏窗口/屏幕，并明确勾选共享系统音频。';
  try{
   stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
   const tracks=stream.getAudioTracks();
   if(!tracks.length){cleanup();status.textContent='没有收到系统音频轨道。请重新开启，并在共享弹窗中勾选“共享系统音频/标签页音频”（选项因系统而异）。';return}
   tracks.forEach(track=>track.addEventListener('ended',()=>{cleanup();status.textContent='系统音频共享已结束。'} ,{once:true}));
   stream.getVideoTracks().forEach(track=>track.stop());
   const Ctx=window.AudioContext||window.webkitAudioContext;
   if(!Ctx)throw new Error('浏览器不支持 Web Audio API');
   context=new Ctx();await context.resume();
   source=context.createMediaStreamSource(new MediaStream(tracks));
   analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=0;
   source.connect(analyser);
   lastSpectrum=null;events=0;noiseFloor=.008;start.disabled=true;stop.disabled=false;
   status.textContent='已取得系统音频轨道；仅本机提取 RMS/峰值/频谱特征，不保存音频。';
   raf=requestAnimationFrame(frame);
  }catch(e){cleanup();status.textContent='声音采集未启动：'+(e.message||e.name)}
 });
 stop.addEventListener('click',()=>{cleanup();status.textContent='声音分析已停止；未保存或上传音频。'});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&context?.state==='running')context.suspend().catch(()=>{});else if(!document.hidden&&context?.state==='suspended')context.resume().catch(()=>{})});
}
api.init=init;
window.NovaAudioAnalysis=api;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();