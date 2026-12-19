(function(){
'use strict';
const $=id=>document.getElementById(id);
if(!window.NovaVoice)return;
const header=document.querySelector('header');
if(!header)return;
const wrap=document.createElement('div');
wrap.id='novaVoiceControls';
wrap.style.cssText='display:flex;align-items:center;gap:6px;margin-left:auto;margin-right:12px;flex-wrap:wrap';
const status=document.createElement('span');
status.id='novaVoiceStatus';status.className='small';status.textContent='语音待命';
const mic=document.createElement('button');
mic.type='button';mic.id='novaVoiceMic';mic.textContent='🎙 开始语音';mic.style.cssText='width:auto;min-height:32px;padding:5px 10px;font-size:12px';
const commandInput=document.createElement('input');
commandInput.type='text';commandInput.id='novaVoiceCommandInput';commandInput.placeholder='输入指令 / 用键盘麦克风说话';commandInput.setAttribute?.('aria-label','雷达语音指令');commandInput.title='手机可使用输入法键盘上的麦克风转成文字，无需网页麦克风权限';commandInput.autocomplete='off';commandInput.style.cssText='width:190px;min-width:130px;min-height:32px;padding:5px 8px;font-size:12px';
const commandSubmit=document.createElement('button');
commandSubmit.type='button';commandSubmit.id='novaVoiceCommandSubmit';commandSubmit.textContent='执行';commandSubmit.style.cssText='width:auto;min-height:32px;padding:5px 10px;font-size:12px';
const repeat=document.createElement('button');
repeat.type='button';repeat.id='novaVoiceRepeat';repeat.textContent='重播';repeat.style.cssText='width:auto;min-height:32px;padding:5px 10px;font-size:12px';
wrap.append(status,commandInput,commandSubmit,mic,repeat);header.insertBefore(wrap,header.lastElementChild);
const synth=window.speechSynthesis;
let recognition=null,listening=false,lastTranscript='';
const queue=window.NovaVoice.createSpeechQueue((message)=>new Promise(resolve=>{
 if(!synth){status.textContent='当前浏览器不支持语音播报';resolve();return}
 const utterance=new SpeechSynthesisUtterance(message);utterance.lang='zh-CN';utterance.rate=1.05;
 utterance.onend=resolve;utterance.onerror=resolve;synth.speak(utterance);
}),{onPause:()=>synth?.pause(),onResume:()=>synth?.resume()});
function say(message,level='ordinary'){queue.enqueue(message,level)}
// A fresh spoken answer supersedes queued stale answers/announcements; the active utterance finishes first.
function answer(message){queue.clear();say(message,'navigation')}
function setStatus(message){status.textContent=message}
function stopListening(){if(recognition){try{recognition.stop()}catch{}}listening=false;mic.textContent='🎙 开始语音'}
function execute(command){
 const confidence=Math.round((command.confidence||0)*100);
 if(command.intent==='unknown'){setStatus('没听懂：'+(command.raw||''));return}
 const map=$('mapSelect');
 switch(command.intent){
 case 'switch_map':
  if(map){map.value=command.map;map.dispatchEvent(new Event('change',{bubbles:true}));say('已切换到'+command.map,'navigation')}
  break;
 case 'pause_voice':queue.pause();setStatus('语音播报已暂停');break;
 case 'resume_voice':queue.resume();setStatus('语音播报已恢复');say('语音播报已恢复');break;
 case 'repeat_last':queue.repeat();break;
 case 'zoom_in':$('zoomIn')?.click();say('已放大地图');break;
 case 'zoom_out':$('zoomOut')?.click();say('已缩小地图');break;
 case 'mark_player':$('setPlayer')?.click();say('已请求标记当前位置；请确认地图定位结果','navigation');break;
 case 'mark_valuable':
  if($('pointType'))$('pointType').value='loot';
  if($('pointName')&&!$('pointName').value)$('pointName').value='待核验大红候选点';
  $('placeMode')?.click();say('已进入大红候选点标记模式，请在地图上点击位置','navigation');break;
 case 'plan_route':$('routeBuild')?.click();say('已请求生成当前目标路线','navigation');break;
 case 'next_stop':{
  const route=window.NovaRouteStatus;
  answer(!route||route.status==='no-route'?'目前没有已规划的活动路线。':route.nextPoint?'下一站是'+route.nextPoint.name+'。':route.extraction?'下一站是最终撤离点，'+route.extraction.name+'。':'当前路线暂时没有可播报的下一站。');break;
 }
 case 'remaining_goals':{
  const route=window.NovaRouteStatus;
  answer(!route||route.status==='no-route'?'目前没有活动路线。':'还剩'+route.remainingObjectives+'个物资或门禁目标，已访问'+route.visitedCount+'个。');break;
 }
 case 'extraction_location':{
  const route=window.NovaRouteStatus;
  answer(route?.extraction?'当前路线选择的最终撤离点是'+route.extraction.name+'。':'当前路线尚未选择最终撤离点。');break;
 }
 case 'visited_points':{
  const route=window.NovaRouteStatus;
  if(!route||route.status==='no-route'){answer('当前没有活动路线记录。');break}
  const names=(route.visitedPoints||[]).map(point=>point.name);
  answer(names.length?'已经访问的点位有：'+names.slice(0,8).join('、')+(names.length>8?'，另外还有'+(names.length-8)+'个点位。':'。'):'当前路线还没有已确认访问的物资或门禁点。');break;
 }
 case 'current_map':{
  const route=window.NovaRouteStatus;
  answer(route?.map?'当前地图是'+route.map+'。':'当前地图信息暂不可用。');break;
 }
 case 'current_floor':{
  const route=window.NovaRouteStatus;
  answer(!route?'当前楼层信息暂不可用。':route.floor?'当前选择的楼层是'+route.floor.label+'。':'当前处于全图模式，尚未选择独立楼层。');break;
 }
 case 'raid_exits':{
  const route=window.NovaRouteStatus;
  if(!route){answer('本局撤离清单信息暂不可用。');break}
  if(route.raidExitStatus!=='confirmed'){answer(route.raidExitStatus==='stale'?'本局撤离清单已过期，请按游戏内当前显示重新确认。':'本局撤离清单尚未确认；地图上的候选撤离点不代表本局可用。');break}
  const names=(route.raidExits||[]).map(point=>point.name);
  answer(names.length?'本局已确认可用的撤离点有：'+names.join('、')+'。':'本局撤离清单已确认，但没有可用撤离点记录。');break;
 }
 case 'tracking_help':{
  const route=window.NovaRouteStatus;
  if(route?.trackingState==='lost'||route?.status==='position-lost')answer('定位中断了。原路线目标和最终撤离点会保留；先等待电脑端恢复可靠定位，恢复后雷达会继续导航。定位未恢复前不要把旧位置当成当前位置。','navigation');
  else if(route?.hasPosition)answer('当前雷达有可用定位。若之后定位中断，原路线目标和撤离点会保留，等待电脑端恢复定位即可继续导航。','navigation');
  else answer('目前没有可靠的实时定位。请检查电脑端采集是否运行、地图和楼层是否匹配；定位恢复前不要依赖路线指示盲走。');
  break;
 }
 case 'navigate_extract':
  $('routeBuild')?.click();say('已请求规划当前目标路线。请在目标清单中选择并确认撤离点','navigation');break;
 case 'where_am_i':{
  const detail=$('deviceInfo')?.textContent||$('cropFrameStatus')?.textContent||'尚未获得可靠位置';
  say(detail.slice(0,180),'navigation');break;
 }
 case 'nearby':{
  const detail=$('pointList')?.innerText||'当前地图没有已登记点位';
  say(detail.slice(0,180),'navigation');break;
 }
 case 'open_radar':$('mapShell')?.scrollIntoView({behavior:'smooth',block:'center'});say('雷达地图已定位到屏幕中央');break;
 }
 setStatus('已识别指令 · '+confidence+'%');
}
function startRecognition(){
 const API=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!API){setStatus('浏览器不支持语音识别；可使用语音播报');say('当前浏览器不支持语音识别');return}
 if(!window.isSecureContext){setStatus('麦克风需要 HTTPS 或本机 localhost');say('语音输入需要安全连接，请使用 HTTPS 或电脑本机 localhost');return}
 try{
  recognition=new API();recognition.lang='zh-CN';recognition.continuous=true;recognition.interimResults=false;recognition.maxAlternatives=1;
  recognition.onstart=()=>{listening=true;mic.textContent='⏹ 停止语音';setStatus('正在聆听普通话指令…')};
  recognition.onresult=event=>{
   for(let i=event.resultIndex;i<event.results.length;i++){
    if(!event.results[i].isFinal)continue;
    const transcript=event.results[i][0]?.transcript||'';if(!transcript||transcript===lastTranscript)continue;
    lastTranscript=transcript;setStatus('听到：'+transcript);
    execute(window.NovaVoice.parseVoiceCommand(transcript));
   }
  };
  recognition.onerror=event=>{setStatus('语音识别异常：'+event.error);if(event.error==='not-allowed'||event.error==='service-not-allowed')stopListening()};
  recognition.onend=()=>{listening=false;mic.textContent='🎙 开始语音';if(status.textContent.startsWith('正在聆听'))setStatus('语音已停止')};
  recognition.start();
 }catch(error){setStatus('无法启动麦克风：'+(error.message||error))}
}
function submitTextCommand(){const transcript=commandInput.value.trim();if(!transcript)return;lastTranscript=transcript;setStatus('输入指令：'+transcript);execute(window.NovaVoice.parseVoiceCommand(transcript));commandInput.value=''}
commandSubmit.addEventListener('click',submitTextCommand);
commandInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault?.();submitTextCommand()}});
mic.addEventListener('click',()=>{if(listening)stopListening();else startRecognition()});
repeat.addEventListener('click',()=>{if(queue.repeat())setStatus('正在重播上一条语音');else say('目前没有可重播的语音内容')});
window.NovaVoiceUI={say,stop:stopListening,get listening(){return listening}};
})();