(function(){
'use strict';
const api={};
function features(time,frequency,previous,sampleRate=48000,previousRms=null){
 let sum=0,peak=0,weighted=0,total=0,flux=0,low=0,mid=0,high=0,crossings=0,logMagnitude=0,binCount=0;
 for(let i=0;i<time.length;i++){
  const v=time[i];sum+=v*v;peak=Math.max(peak,Math.abs(v));
  if(i>0&&((time[i-1]<0&&v>=0)||(time[i-1]>=0&&v<0)))crossings++;
 }
 const binHz=sampleRate/Math.max(2,frequency.length*2);
 for(let i=0;i<frequency.length;i++){
  const db=frequency[i],mag=Number.isFinite(db)?Math.pow(10,db/20):0,power=mag*mag,hz=i*binHz;
  total+=mag;weighted+=mag*hz;logMagnitude+=Math.log(Math.max(mag,1e-12));binCount++;
  if(hz>=80&&hz<400)low+=power;else if(hz>=400&&hz<2000)mid+=power;else if(hz>=2000&&hz<=8000)high+=power;
  if(previous)flux+=Math.max(0,mag-(previous[i]||0));
 }
 const bandTotal=low+mid+high;
 const rms=Math.sqrt(sum/Math.max(1,time.length));
 const hasPreviousRms=Number.isFinite(previousRms)&&previousRms>=0;
 return {rms,peak,rms_delta:hasPreviousRms?rms-previousRms:0,rms_ratio:hasPreviousRms?rms/Math.max(previousRms,1e-6):1,crest_factor:rms>0?peak/rms:0,spectral_flatness:binCount&&total>0?Math.exp(logMagnitude/binCount)/(total/binCount):0,centroid:total?weighted/total:0,flux:previous?flux/Math.max(1,frequency.length):0,
  low_band_ratio:bandTotal?low/bandTotal:0,mid_band_ratio:bandTotal?mid/bandTotal:0,high_band_ratio:bandTotal?high/bandTotal:0,
  zero_crossing_rate:crossings/Math.max(1,time.length-1)};
}
function isTransientSignal(x,noiseFloor){
 return x.rms>Math.max(.018,noiseFloor*2.8)&&x.peak>Math.max(.055,noiseFloor*6)&&x.flux>.0018;
}
function isTransient(x,noiseFloor,lastEventAt,now){
 return isTransientSignal(x,noiseFloor)&&now-lastEventAt>=280;
}
function updateNoiseFloor(noiseFloor,rms,isTransientLike){
 if(isTransientLike)return noiseFloor;
 const level=Number.isFinite(rms)?Math.max(0,Math.min(rms,.04)):0;
 return noiseFloor*.985+level*.015;
}
function describeEnvelope(values){
 const levels=(Array.isArray(values)?values:[]).filter(v=>Number.isFinite(v)&&v>=0);
 if(!levels.length)return {frame_count:0,peak_position:null,dynamic_range:0,pulse_count:0,shape:'insufficient',note:'帧数不足，无法描述短时包络'};
 const min=Math.min(...levels),max=Math.max(...levels),range=max-min,peakIndex=levels.indexOf(max);
 let rises=0,falls=0,pulses=0;
 for(let i=1;i<levels.length;i++){if(levels[i]>levels[i-1])rises++;else if(levels[i]<levels[i-1])falls++}
 const threshold=min+range*.35;
 for(let i=1;i<levels.length-1;i++)if(levels[i]>=threshold&&levels[i]>levels[i-1]&&levels[i]>=levels[i+1])pulses++;
 const dynamicRange=max/Math.max(min,1e-6);
 let shape='mixed',note='短时音量起伏混合';
 if(levels.length<4){shape='insufficient';note='帧数较少，形态仅供参考'}
 else if(range<=Math.max(.0005,max*.12)){shape='steady';note='短时音量相对平稳'}
 else if(pulses>=2){shape='multi_pulse';note='短时窗口内出现多次局部峰值'}
 else if(peakIndex>=levels.length-2&&rises>falls){shape='rising';note='短时音量整体趋于上升'}
 else if(peakIndex<=1&&falls>rises){shape='falling';note='短时音量整体趋于衰减'}
 return {frame_count:levels.length,peak_position:Number((peakIndex/Math.max(1,levels.length-1)).toFixed(3)),dynamic_range:Number(Math.min(dynamicRange,1e6).toFixed(3)),pulse_count:pulses,shape,note};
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
function summarizeIntervals(times){
 const sorted=(Array.isArray(times)?times:[]).filter(Number.isFinite).slice().sort((a,b)=>a-b),gaps=[];
 for(let i=1;i<sorted.length;i++){const gap=sorted[i]-sorted[i-1];if(gap>0)gaps.push(gap)}
 if(!gaps.length)return {interval_count:0,median_interval_ms:null,min_interval_ms:null,max_interval_ms:null,interval_cv:null};
 const ordered=gaps.slice().sort((a,b)=>a-b),middle=Math.floor(ordered.length/2),median=ordered.length%2?ordered[middle]:(ordered[middle-1]+ordered[middle])/2;
 const mean=gaps.reduce((sum,value)=>sum+value,0)/gaps.length,variance=gaps.reduce((sum,value)=>sum+(value-mean)*(value-mean),0)/gaps.length;
 return {interval_count:gaps.length,median_interval_ms:Math.round(median),min_interval_ms:Math.min(...gaps),max_interval_ms:Math.max(...gaps),interval_cv:Number((Math.sqrt(variance)/mean).toFixed(3))};
}
function groupEventSequences(times,maxGapMs=1600){
 const sorted=(Array.isArray(times)?times:[]).filter(Number.isFinite).slice().sort((a,b)=>a-b),groups=[];
 for(const time of sorted){let group=groups[groups.length-1];if(!group||time-group.end_ms>maxGapMs){group={start_ms:time,end_ms:time,count:1,event_times:[time]};groups.push(group)}else{group.end_ms=time;group.count++;group.event_times.push(time)}}
 return groups.map(group=>{const rhythm=rhythmHint(group.event_times),timing=summarizeIntervals(group.event_times);return {start_ms:group.start_ms,end_ms:group.end_ms,duration_ms:group.end_ms-group.start_ms,event_count:group.count,interval_ms:rhythm.interval_ms,regularity:rhythm.regularity,...timing,rhythm_note:rhythm.note,note:'仅按时间间隔分组；不代表脚步确认或真人/AI分类'}});
}
function makeId(prefix){return prefix+'-'+(window.crypto?.randomUUID?window.crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));}
function validateDataset(data){
 const errors=[];
 if(!data||typeof data!=='object')return {valid:false,errors:['数据必须是对象']};
 const legacyFeatureSchema=data.schema==='nova-audio-events-v3';
 const currentFeatureSchema=data.schema==='nova-audio-events-v4';
 const provenanceFeatureSchema=data.schema==='nova-audio-events-v5';
 const attestedFeatureSchema=data.schema==='nova-audio-events-v6';
 if(!legacyFeatureSchema&&!currentFeatureSchema&&!provenanceFeatureSchema&&!attestedFeatureSchema)errors.push('不支持的特征 schema');
 if((currentFeatureSchema||provenanceFeatureSchema||attestedFeatureSchema)&&data.feature_units?.spectral_centroid!=='Hz')errors.push('v4/v5 频谱质心单位必须明确为 Hz');
 if(data.dataset_schema!=='nova-audio-dataset-v1')errors.push('不支持的数据集 schema');
 if(data.dataset_id!==undefined&&(typeof data.dataset_id!=='string'||!data.dataset_id.trim()))errors.push('数据集 ID 无效');
 const capture=data.capture||{};
 if(provenanceFeatureSchema&&capture.source!=='system_loopback')errors.push('v5 必须声明系统回环音频来源');
 if(attestedFeatureSchema&&capture.source_confirmation!=='user_attested_system_audio')errors.push('v6 必须记录用户已确认选择系统音频；浏览器无法独立验证来源');
 if(capture.channel_count!==undefined&&(!Number.isInteger(capture.channel_count)||capture.channel_count<1||capture.channel_count>8))errors.push('音频声道数无效');
 if(!Number.isFinite(capture.sample_rate_hz)||capture.sample_rate_hz<8000)errors.push('采样率缺失或无效');
 if(!Number.isInteger(capture.fft_size)||capture.fft_size<256)errors.push('FFT 窗口长度无效');
 if(!Number.isInteger(capture.window_samples)||capture.window_samples!==capture.fft_size)errors.push('窗口样本数与 FFT 长度不一致');
 if(!Number.isFinite(capture.window_duration_ms)||capture.window_duration_ms<=0)errors.push('窗口时长无效');
 else if(Number.isFinite(capture.sample_rate_hz)&&Number.isInteger(capture.window_samples)&&Math.abs(capture.window_duration_ms-capture.window_samples/capture.sample_rate_hz*1000)>.1)errors.push('窗口时长与采样率/样本数不一致');
 if(!Array.isArray(data.events))errors.push('events 必须是数组');
 else{
  const ids=new Set();let lastTime=-1;
  data.events.forEach((event,index)=>{
   const prefix='事件 '+(index+1)+'：';
   if(!event||typeof event!=='object'){errors.push(prefix+'记录无效');return}
   if(event.session_id!==undefined&&data.dataset_id!==undefined&&event.session_id!==data.dataset_id)errors.push(prefix+'场次 ID 与数据集不匹配');
    if(!Number.isInteger(event.event_index)||event.event_index<1||ids.has(event.event_index))errors.push(prefix+'编号缺失或重复');
   ids.add(event.event_index);
   if(!Number.isFinite(event.elapsed_ms)||event.elapsed_ms<0||event.elapsed_ms<lastTime)errors.push(prefix+'时间戳无效或未按时间排序');
   else lastTime=event.elapsed_ms;
   if(event.label!==null&&!['human_player_footstep','ai_soldier_footstep','gunfire','explosion','vehicle','ambient_noise','other_sound','uncertain'].includes(event.label))errors.push(prefix+'标签不在允许列表');
   if(event.label!==null&&event.label_source!=='human')errors.push(prefix+'人工标签来源标记缺失');
   if(event.label!==null&&(!Number.isFinite(event.labelled_elapsed_ms)||event.labelled_elapsed_ms<event.elapsed_ms))errors.push(prefix+'人工标注时间缺失或早于事件');
   if(event.review_status!==undefined&&!['pending','confirmed','needs_review'].includes(event.review_status))errors.push(prefix+'复核状态无效');
   if(event.reviewed_elapsed_ms!==undefined&&(!Number.isFinite(event.reviewed_elapsed_ms)||!Number.isFinite(event.labelled_elapsed_ms)||event.reviewed_elapsed_ms<event.labelled_elapsed_ms))errors.push(prefix+'复核时间无效或早于人工标注');
   if(event.label!==null&&['confirmed','needs_review'].includes(event.review_status)&&!Number.isFinite(event.reviewed_elapsed_ms))errors.push(prefix+'已复核记录缺少有效复核时间');
   const f=event.features||{};
   if(f.spectral_flatness!==undefined&&(!Number.isFinite(f.spectral_flatness)||f.spectral_flatness<0||f.spectral_flatness>1))errors.push(prefix+'特征 spectral_flatness 超出 0–1 范围或无效');
   if(f.rms_delta!==undefined&&!Number.isFinite(f.rms_delta))errors.push(prefix+'特征 rms_delta 必须是有限数值');
   if(f.rms_ratio!==undefined&&(!Number.isFinite(f.rms_ratio)||f.rms_ratio<0))errors.push(prefix+'特征 rms_ratio 必须是非负有限数值');
   if(f.envelope_shape!==undefined&&!['insufficient','steady','multi_pulse','rising','falling','mixed'].includes(f.envelope_shape))errors.push(prefix+'特征 envelope_shape 无效');
   if(f.envelope_frame_count!==undefined&&(!Number.isInteger(f.envelope_frame_count)||f.envelope_frame_count<0||f.envelope_frame_count>32))errors.push(prefix+'特征 envelope_frame_count 无效');
   if(f.envelope_pulse_count!==undefined&&(!Number.isInteger(f.envelope_pulse_count)||f.envelope_pulse_count<0||f.envelope_pulse_count>32))errors.push(prefix+'特征 envelope_pulse_count 无效');
   if(f.envelope_peak_position!==undefined&&(!Number.isFinite(f.envelope_peak_position)||f.envelope_peak_position<0||f.envelope_peak_position>1))errors.push(prefix+'特征 envelope_peak_position 超出 0–1 范围');
   ['rms','peak','spectral_centroid','spectral_flux','low_band_ratio','mid_band_ratio','high_band_ratio','zero_crossing_rate'].forEach(key=>{
    if(!Number.isFinite(f[key]))errors.push(prefix+'特征 '+key+' 缺失或非有限数值');
   });
   ['rms','peak','spectral_centroid','spectral_flux'].forEach(key=>{if(Number.isFinite(f[key])&&f[key]<0)errors.push(prefix+'特征 '+key+' 不能为负数')});
   ['low_band_ratio','mid_band_ratio','high_band_ratio','zero_crossing_rate'].forEach(key=>{if(Number.isFinite(f[key])&&(f[key]<0||f[key]>1))errors.push(prefix+'特征 '+key+' 超出 0–1 范围')});
   const ratios=['low_band_ratio','mid_band_ratio','high_band_ratio'].map(k=>f[k]);
   if(ratios.every(Number.isFinite)){const total=ratios.reduce((x,y)=>x+y,0);if(total>.001&&Math.abs(total-1)>.03)errors.push(prefix+'频段比例之和偏离 1');}
  });
 }
 return {valid:errors.length===0,errors};
}
function summarizeDatasetQuality(data){
 const events=Array.isArray(data?.events)?data.events:[],labels={},times=[];let labelled=0,invalidFeatureRows=0;
 for(const event of events){
  const label=event?.label===null||event?.label===undefined?'unlabelled':event.label;
  labels[label]=(labels[label]||0)+1;if(label!=='unlabelled')labelled++;
  if(Number.isFinite(event?.elapsed_ms))times.push(event.elapsed_ms);
  const f=event?.features||{};
  if(!Number.isFinite(f.rms)||!Number.isFinite(f.peak)||!Number.isFinite(f.spectral_centroid)||!Number.isFinite(f.spectral_flux))invalidFeatureRows++;
 }
 const duration=times.length>1?Math.max(...times)-Math.min(...times):0;
 return {event_count:events.length,labelled_count:labelled,unlabelled_count:events.length-labelled,label_counts:labels,invalid_core_feature_count:invalidFeatureRows,span_ms:duration,events_per_minute:duration>0?Number((events.length*60000/duration).toFixed(2)):null,quality_note:events.length?'统计描述样本完整度与标签分布，不代表分类准确率':'暂无事件样本'};
}
function summarizeCaptureProfiles(sessions){
 const profiles=new Map();
 for(const session of Array.isArray(sessions)?sessions:[]){
  const capture=session?.capture||{};
  const profile={sample_rate_hz:Number.isFinite(capture.sample_rate_hz)?capture.sample_rate_hz:null,channel_count:Number.isInteger(capture.channel_count)?capture.channel_count:null,fft_size:Number.isInteger(capture.fft_size)?capture.fft_size:null,window_samples:Number.isInteger(capture.window_samples)?capture.window_samples:null,source:typeof capture.source==='string'?capture.source:'unknown',source_confirmation:typeof capture.source_confirmation==='string'?capture.source_confirmation:'unknown'};
  const key=JSON.stringify(profile);profiles.set(key,(profiles.get(key)||0)+1);
 }
 const groups=Array.from(profiles,([key,session_count])=>({...JSON.parse(key),session_count}));
 const fields=['sample_rate_hz','channel_count','fft_size','window_samples','source','source_confirmation'];
 const differences=fields.filter(field=>new Set(groups.map(group=>group[field])).size>1);
 const unknown=fields.filter(field=>groups.some(group=>group[field]===null||group[field]==='unknown'));
 return {profile_count:groups.length,session_count:(Array.isArray(sessions)?sessions.length:0),profiles:groups,differing_fields:differences,unknown_fields:unknown,needs_separate_review:differences.length>0||unknown.length>0,note:differences.length?'录音条件不一致；训练或比较前应分组评估。':unknown.length?'部分录音条件缺失；不能假定样本完全可比。':'录音元数据一致；这不保证麦克风、系统混音或游戏音量相同。'};
}
function summarizeLabelReview(events){
 const rows=Array.isArray(events)?events:[],summary={event_count:rows.length,labelled_count:0,unlabelled_count:0,pending_review_count:0,confirmed_count:0,flagged_count:0,legacy_unreviewed_count:0,agreement_rate:null,by_label:{}};
 for(const event of rows){
  if(event?.label===null||event?.label===undefined){summary.unlabelled_count++;continue}
  summary.labelled_count++;const label=event.label;if(!summary.by_label[label])summary.by_label[label]={labelled:0,pending:0,confirmed:0,flagged:0,legacy_unreviewed:0};const group=summary.by_label[label];group.labelled++;
  const state=event.review_status;
  if(state==='confirmed'){summary.confirmed_count++;group.confirmed++}
  else if(state==='needs_review'){summary.flagged_count++;group.flagged++}
  else if(state==='pending'){summary.pending_review_count++;group.pending++}
  else{summary.legacy_unreviewed_count++;group.legacy_unreviewed++}
 }
 const reviewed=summary.confirmed_count+summary.flagged_count;summary.agreement_rate=reviewed?Number((summary.confirmed_count/reviewed).toFixed(3)):null;
 return summary;
}
function summarizeCrossSessionLabelConflicts(sessions){
 const buckets=new Map();let labelled=0,skippedMissingFeatures=0,skippedMissingSession=0,skippedMissingCaptureProfile=0;
 const keyFor=(event,capture)=>{const f=event?.features||{};const required=['spectral_flatness','spectral_centroid','crest_factor','zero_crossing_rate','low_band_ratio','mid_band_ratio','high_band_ratio'];if(required.some(k=>!Number.isFinite(f[k])))return null;const profileFields=['sample_rate_hz','channel_count','fft_size','window_samples'];if(profileFields.some(k=>!Number.isFinite(capture?.[k])||capture[k]<=0))return false;const profile={sample_rate_hz:capture.sample_rate_hz,channel_count:capture.channel_count,fft_size:capture.fft_size,window_samples:capture.window_samples,source:capture.source||'unknown',source_confirmation:capture.source_confirmation||'unknown'};const dominant=f.low_band_ratio>=f.mid_band_ratio&&f.low_band_ratio>=f.high_band_ratio?'low':f.mid_band_ratio>=f.high_band_ratio?'mid':'high';return JSON.stringify(profile)+'::'+[f.envelope_shape||'unknown',Math.round(f.spectral_flatness*10),Math.round(Math.log10(Math.max(1,f.spectral_centroid))*2),Math.round(f.crest_factor),Math.round(f.zero_crossing_rate*10),dominant].join('|')};
 for(const session of Array.isArray(sessions)?sessions:[]){const sid=typeof session?.dataset_id==='string'&&session.dataset_id.trim()?session.dataset_id.trim():(typeof session?.session_id==='string'&&session.session_id.trim()?session.session_id.trim():null);for(const event of Array.isArray(session?.events)?session.events:[]){if(!event?.label)continue;labelled++;if(!sid){skippedMissingSession++;continue}const key=keyFor(event,session.capture);if(key===false){skippedMissingCaptureProfile++;continue}if(!key){skippedMissingFeatures++;continue}if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({session_id:sid,event_index:event.event_index??null,label:event.label,review_status:event.review_status||'unreviewed',capture_profile:{sample_rate_hz:session.capture.sample_rate_hz,channel_count:session.capture.channel_count,fft_size:session.capture.fft_size,window_samples:session.capture.window_samples,source:session.capture.source||'unknown',source_confirmation:session.capture.source_confirmation||'unknown'}});}}
 const conflicts=[];for(const [fingerprint,rows] of buckets){const sessionIds=new Set(rows.map(x=>x.session_id));if(sessionIds.size<2)continue;const labels=[...new Set(rows.map(x=>x.label))];if(labels.length<2)continue;conflicts.push({fingerprint,capture_profile:rows[0].capture_profile,session_count:sessionIds.size,event_count:rows.length,labels,examples:rows.slice(0,6),examples_truncated:rows.length>6});}
 conflicts.sort((a,b)=>b.session_count-a.session_count||b.event_count-a.event_count);
 return {labelled_event_count:labelled,comparable_event_count:labelled-skippedMissingFeatures-skippedMissingSession-skippedMissingCaptureProfile,skipped_missing_features:skippedMissingFeatures,skipped_missing_session:skippedMissingSession,skipped_missing_capture_profile:skippedMissingCaptureProfile,conflict_group_count:conflicts.length,conflicts,notice:'这是粗粒度声学特征相似但人工标签不同的候选冲突，不代表两段声音实际相同；需回听原始录音确认。'};
}
function validateCollection(data){
 const errors=[];if(!data||data.collection_schema!=='nova-audio-collection-v1'||!Array.isArray(data.sessions))return {valid:false,errors:['不支持的合并数据集格式']};
 const ids=new Set();data.sessions.forEach((session,index)=>{
  const prefix='场次 '+(index+1)+'：';
  if(!session||typeof session!=='object'||Array.isArray(session)){errors.push(prefix+'记录必须是对象');return}
  const result=validateDataset(session);if(!result.valid)errors.push(prefix+result.errors.join('；'));
  const id=typeof session.dataset_id==='string'?session.dataset_id.trim():'';
  if(!id)errors.push(prefix+'场次 ID 缺失或无效');
  else if(ids.has(id))errors.push(prefix+'场次 ID 重复');
  else ids.add(id);
 });
 return {valid:errors.length===0,errors};
}
api.features=features;api.isTransientSignal=isTransientSignal;api.isTransient=isTransient;api.updateNoiseFloor=updateNoiseFloor;api.rhythmHint=rhythmHint;api.groupEventSequences=groupEventSequences;api.summarizeIntervals=summarizeIntervals;api.describeEnvelope=describeEnvelope;api.validateDataset=validateDataset;api.summarizeDatasetQuality=summarizeDatasetQuality;api.summarizeCaptureProfiles=summarizeCaptureProfiles;api.summarizeLabelReview=summarizeLabelReview;api.summarizeCrossSessionLabelConflicts=summarizeCrossSessionLabelConflicts;api.validateCollection=validateCollection;
function init(){
 const $=id=>document.getElementById(id);
 const panel=$('pcCapturePanel');
 if(!panel||!$('captureStart')||$('novaAudioObserver'))return;
 const box=document.createElement('section');box.id='novaAudioObserver';box.className='notice full';box.style.marginTop='12px';
 box.innerHTML='<b>游戏声音观察（独立授权）</b><div class="small" id="audioObserveStatus">默认关闭。仅本机分析声学特征，不录音、不上传原始声音。</div><label class="small" style="display:block;margin-top:7px"><input id="audioObserveSourceConfirm" type="checkbox"> 我会在系统共享弹窗中选择游戏窗口/屏幕，并明确勾选“共享系统音频”（不是浏览器标签页音频）。</label><div class="small">注意：浏览器不能可靠验证音频轨道来自哪里；此项是人工确认，不是自动鉴定。</div><div class="row" style="margin-top:8px"><button type="button" id="audioObserveStart">开启声音分析</button><button type="button" id="audioObserveStop" disabled>停止声音分析</button><button type="button" id="audioObserveExport" disabled>导出本场特征</button><button type="button" id="audioObserveExportBundle" disabled>导出合并数据集</button></div><div class="row" style="margin-top:8px"><label class="small">导入历史标注 JSON（可多选） <input id="audioObserveImport" type="file" accept="application/json,.json" multiple></label></div><div class="small" id="audioObserveLibrary" style="margin-top:5px">尚未导入历史场次；数据只保存在当前页面内存中。</div><div id="audioObserveConflicts" style="margin-top:6px"></div><div class="small" id="audioObserveCount" style="margin-top:6px">尚无事件样本。</div><div class="small" id="audioObserveSequences" style="margin-top:5px">尚无连续事件组。</div><div id="audioObserveEvents" style="margin-top:8px">等待声音事件。</div>';
 const anchor=$('captureStatus');if(anchor)anchor.insertAdjacentElement('afterend',box);else panel.appendChild(box);
 const status=$('audioObserveStatus'),list=$('audioObserveEvents'),sequencePanel=$('audioObserveSequences'),start=$('audioObserveStart'),sourceConfirm=$('audioObserveSourceConfirm'),stop=$('audioObserveStop'),exportButton=$('audioObserveExport'),bundleButton=$('audioObserveExportBundle'),importInput=$('audioObserveImport'),library=$('audioObserveLibrary'),count=$('audioObserveCount');
 let stream=null,context=null,source=null,analyser=null,raf=0,lastSpectrum=null,lastRms=null,rmsHistory=[],lastEventAt=-Infinity,noiseFloor=.008,eventIndex=0,sessionStartedAt=0;
 let samples=[],eventTimes=[],sessionSampleRate=0,sessionChannelCount=null,sessionId=null,importedSessions=[];
 function updateCount(){
  const quality=summarizeDatasetQuality({events:samples});
  const groups=groupEventSequences(eventTimes),review=summarizeLabelReview(samples);count.textContent='复核确认 '+review.confirmed_count+' · 待复核 '+review.pending_review_count+' · 需复查 '+review.flagged_count+' · 旧标注未复核 '+review.legacy_unreviewed_count+' · 候选 '+quality.event_count+' 条 · 已标注 '+quality.labelled_count+' 条 · 未标注 '+quality.unlabelled_count+' 条 · 核心特征缺失 '+quality.invalid_core_feature_count+' 条 · 时间序列 '+groups.length+' 组 · '+rhythmHint(eventTimes).note;
  sequencePanel.textContent=groups.length?'最近 '+Math.min(4,groups.length)+' 组（仅按时间分组，不判断声音类别）：\n'+groups.slice(-4).map((g,i)=>'第 '+(groups.length-Math.min(4,groups.length)+i+1)+' 组：'+g.event_count+' 个候选事件 · 持续 '+(g.duration_ms/1000).toFixed(2)+' 秒'+(g.interval_ms!==null?' · 平均间隔 '+g.interval_ms+'ms':'')+(g.regularity!==null?' · 节奏规律度 '+g.regularity:'')).join('\n'):'尚无连续事件组。';
  exportButton.disabled=samples.length===0;bundleButton.disabled=samples.length===0&&importedSessions.length===0;const captureProfiles=summarizeCaptureProfiles(importedSessions),conflicts=summarizeCrossSessionLabelConflicts(importedSessions);library.textContent='已导入 '+importedSessions.length+' 场历史标注；录音配置 '+captureProfiles.profile_count+' 种。'+captureProfiles.note+' 跨场次标签冲突候选 '+conflicts.conflict_group_count+' 组（需人工复查）。仅保存在本页面内存中。';
  const conflictPanel=$('audioObserveConflicts');conflictPanel.replaceChildren();
  if(!conflicts.conflict_group_count){conflictPanel.textContent='暂无跨场次标签冲突候选。已跳过：缺少采集配置 '+conflicts.skipped_missing_capture_profile+' 条、缺少场次编号 '+conflicts.skipped_missing_session+' 条、核心声学特征不完整 '+conflicts.skipped_missing_features+' 条；这些样本不会参与跨场次冲突判断。';return}
  const heading=document.createElement('div');heading.className='small';heading.textContent='冲突候选详情（只读；特征相似不代表声音相同）';conflictPanel.appendChild(heading);
  conflicts.conflicts.forEach((group,index)=>{const details=document.createElement('details');details.style.cssText='margin-top:5px;padding:6px;border:1px solid #315168;border-radius:6px';const summary=document.createElement('summary');summary.textContent='候选组 '+(index+1)+' · '+group.session_count+' 场 · '+group.event_count+' 条 · 标签：'+group.labels.join(' / ');details.appendChild(summary);const profile=group.capture_profile||{};const profileNote=document.createElement('div');profileNote.className='small';profileNote.style.marginTop='5px';profileNote.textContent='共同录音配置：'+profile.sample_rate_hz+'Hz · '+profile.channel_count+' 声道 · FFT '+profile.fft_size+' · 窗口 '+profile.window_samples+' 点 · 来源声明 '+(profile.source||'未知')+' · 来源确认 '+(profile.source_confirmation==='user_attested_system_audio'?'用户已确认（非自动验证）':'未知/未确认')+'。配置相同不代表麦克风、混音或音量完全相同。';details.appendChild(profileNote);group.examples.forEach(example=>{const item=document.createElement('div');item.className='small';item.style.marginTop='5px';item.textContent='场次 '+example.session_id+' · 事件 #'+(example.event_index??'未知')+' · 标签 '+example.label+' · 复核 '+example.review_status;details.appendChild(item)});if(group.examples_truncated){const more=document.createElement('div');more.className='small';more.style.marginTop='5px';more.textContent='仅显示前 6 条；本组实际共有 '+group.event_count+' 条，未显示 '+(group.event_count-group.examples.length)+' 条。';details.appendChild(more)}const note=document.createElement('div');note.className='small';note.style.marginTop='6px';note.textContent='当前仅保存特征与标签，没有原始音频，无法在此直接回听；请结合你本地留存的原始录音人工核对。';details.appendChild(note);conflictPanel.appendChild(details)});

 }
 function cleanup(){
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(source){try{source.disconnect()}catch{}source=null}
  if(analyser){try{analyser.disconnect()}catch{}analyser=null}
  if(context){const c=context;context=null;c.close().catch(()=>{})}
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  start.disabled=false;stop.disabled=true;
 }
 function addEvent(x,now,envelope){
  eventIndex++;const elapsed=Math.round(now-sessionStartedAt);eventTimes.push(elapsed);
  const record={session_id:sessionId,event_index:eventIndex,elapsed_ms:elapsed,map:$('mapSelect')?.value||null,label:null,features:{rms:Number(x.rms.toFixed(6)),peak:Number(x.peak.toFixed(6)),rms_delta:Number(x.rms_delta.toFixed(6)),rms_ratio:Number(x.rms_ratio.toFixed(4)),crest_factor:Number(x.crest_factor.toFixed(4)),spectral_flatness:Number(x.spectral_flatness.toFixed(5)),spectral_centroid:Number(x.centroid.toFixed(3)),spectral_flux:Number(x.flux.toFixed(6)),low_band_ratio:Number(x.low_band_ratio.toFixed(5)),mid_band_ratio:Number(x.mid_band_ratio.toFixed(5)),high_band_ratio:Number(x.high_band_ratio.toFixed(5)),zero_crossing_rate:Number(x.zero_crossing_rate.toFixed(5)),envelope_shape:envelope.shape,envelope_frame_count:envelope.frame_count,envelope_peak_position:envelope.peak_position,envelope_pulse_count:envelope.pulse_count}};
  samples.push(record);
  const row=document.createElement('div');row.style.cssText='margin-top:8px;padding:7px;border:1px solid #315168;border-radius:6px';
  const summary=document.createElement('div');
  summary.textContent='候选 #'+eventIndex+' · '+(elapsed/1000).toFixed(2)+'s · RMS '+x.rms.toFixed(3)+' · 帧间变化 '+(x.rms_delta>=0?'+':'')+x.rms_delta.toFixed(3)+' · 峰值 '+x.peak.toFixed(3)+' · 峰均比 '+x.crest_factor.toFixed(2)+' · 平坦度 '+x.spectral_flatness.toFixed(3)+' · 质心 '+x.centroid.toFixed(1)+'Hz · 通量 '+x.flux.toFixed(4);
  const envelopeNote=document.createElement('div');envelopeNote.className='small';envelopeNote.textContent='短时包络：'+envelope.note+' · 局部峰值 '+envelope.pulse_count+' · 峰值位置 '+(envelope.peak_position===null?'未知':Math.round(envelope.peak_position*100)+'%')+'（描述特征，不是声音分类）';
  const rhythm=document.createElement('div');rhythm.className='small';const hint=rhythmHint(eventTimes);rhythm.textContent=hint.interval_ms?'事件间隔均值 '+hint.interval_ms+'ms · 规律度 '+hint.regularity+'（非分类结果）':hint.note;
  const group=document.createElement('div');group.className='row';group.style.marginTop='5px';
  [['真人玩家脚步','human_player_footstep'],['AI小兵脚步','ai_soldier_footstep'],['枪声','gunfire'],['爆炸','explosion'],['载具声','vehicle'],['环境声','ambient_noise'],['其他声音','other_sound'],['不确定','uncertain']].forEach(([label,value])=>{
   const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='width:auto;min-height:30px;padding:4px 7px;font-size:12px';
   button.addEventListener('click',()=>{if(record.label!==null)return;record.label=value;record.label_source='human';record.labelled_elapsed_ms=Math.round(performance.now()-sessionStartedAt);record.review_status='pending';group.textContent='人工标注：'+label+' · 待复核';group.querySelectorAll('button[data-label]').forEach(b=>b.disabled=true);reviewGroup.hidden=false;updateCount()});group.appendChild(button);
  });
  const reviewGroup=document.createElement('div');reviewGroup.className='row';reviewGroup.style.marginTop='5px';reviewGroup.hidden=true;
  [['复核确认','confirmed'],['需要复查','needs_review']].forEach(([label,state])=>{const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText='width:auto;min-height:28px;padding:3px 7px;font-size:12px';button.addEventListener('click',()=>{if(!record.label)return;record.review_status=state;record.reviewed_elapsed_ms=Math.round(performance.now()-sessionStartedAt);reviewGroup.textContent=state==='confirmed'?'复核状态：已确认':'复核状态：需要复查';updateCount()});reviewGroup.appendChild(button)});
  row.append(summary,envelopeNote,rhythm,group,reviewGroup);list.prepend(row);while(list.children.length>8)list.lastElementChild.remove();updateCount();
 }
 function frame(){
  if(!analyser||!context)return;
  const time=new Float32Array(analyser.fftSize),spectrum=new Float32Array(analyser.frequencyBinCount);
  analyser.getFloatTimeDomainData(time);analyser.getFloatFrequencyData(spectrum);
  const x=features(time,spectrum,lastSpectrum,context.sampleRate,lastRms),now=performance.now();
  lastRms=x.rms;
  rmsHistory.push(x.rms);if(rmsHistory.length>12)rmsHistory.shift();
  lastSpectrum=new Float32Array(spectrum.length);
  for(let i=0;i<spectrum.length;i++)lastSpectrum[i]=Number.isFinite(spectrum[i])?Math.pow(10,spectrum[i]/20):0;
  const transientLike=isTransientSignal(x,noiseFloor);
  const candidate=transientLike&&now-lastEventAt>=280;
  noiseFloor=updateNoiseFloor(noiseFloor,x.rms,transientLike);
  if(candidate){lastEventAt=now;addEvent(x,now,describeEnvelope(rmsHistory))}
  status.textContent='本机声音分析 '+(context.state==='running'?'运行中':'已暂停')+' · 候选事件 '+eventIndex+'。枪声/爆炸等也可能触发，不能视为脚步。';
  raf=requestAnimationFrame(frame);
 }
 start.addEventListener('click',async()=>{
  if(stream)return;
  if(!sourceConfirm?.checked){status.textContent='请先确认你将选择游戏窗口/屏幕并勾选系统音频；否则不要把样本标记为系统回环。';return;}
  if(!navigator.mediaDevices?.getDisplayMedia){status.textContent='浏览器不支持系统音频共享；请使用电脑最新版 Chrome/Edge 和 localhost 页面。';return}
  start.disabled=true;status.textContent='请在共享弹窗中选择游戏窗口/屏幕，并明确勾选系统音频。';
  try{
   stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
   const tracks=stream.getAudioTracks();
   if(!tracks.length){cleanup();status.textContent='没有收到音频轨道。请确认共享弹窗支持并已勾选系统音频。';return}
   tracks.forEach(track=>track.addEventListener('ended',()=>{cleanup();status.textContent='系统音频共享已结束。'},{once:true}));
   stream.getVideoTracks().forEach(track=>track.stop());
   const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)throw new Error('浏览器不支持 Web Audio API');
   context=new Ctx();sessionSampleRate=context.sampleRate;sessionChannelCount=Number.isInteger(tracks[0].getSettings?.().channelCount)?tracks[0].getSettings().channelCount:null;await context.resume();
   source=context.createMediaStreamSource(new MediaStream(tracks));analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=0;source.connect(analyser);
   samples=[];eventTimes=[];eventIndex=0;sessionId=makeId('session');lastSpectrum=null;lastRms=null;rmsHistory=[];lastEventAt=-Infinity;noiseFloor=.008;sessionStartedAt=performance.now();list.textContent='等待声音事件。';updateCount();
   start.disabled=true;stop.disabled=false;status.textContent='已取得音频轨道；只分析短时特征，不保存录音。';raf=requestAnimationFrame(frame);
  }catch(error){cleanup();status.textContent='声音采集未启动：'+(error.message||error.name)}
 });
 stop.addEventListener('click',()=>{cleanup();status.textContent='声音分析已停止；本次特征仍可导出。'});
 exportButton.addEventListener('click',()=>{
  if(!samples.length)return;
  const payload={schema:'nova-audio-events-v6',dataset_schema:'nova-audio-dataset-v1',dataset_id:sessionId||makeId('session'),capture:{source:'system_loopback',source_confirmation:'user_attested_system_audio',channel_count:sessionChannelCount,sample_rate_hz:sessionSampleRate,fft_size:2048,window_samples:2048,window_duration_ms:sessionSampleRate?Number((2048/sessionSampleRate*1000).toFixed(3)):null},feature_units:{spectral_centroid:'Hz'},feature_note:'Spectral centroid is in Hz. Band ratios use 80–400 Hz, 400–2000 Hz, and 2000–8000 Hz; zero-crossing rate is frame-local. RMS delta and ratio compare the current frame with the immediately previous frame. Envelope shape summarizes up to 12 recent RMS frames (about 0.5 seconds at 48 kHz/2048 samples); it describes short-term level shape, not a sound class. These features are not standalone footstep labels.',created_at:new Date().toISOString(),notice:'Feature-only human annotations; no raw audio. Crest factor is peak/RMS; spectral flatness is the geometric/arithmetic mean ratio of spectral magnitudes. Both are descriptive frame features, not footstep or interference classifiers. Labels are not model predictions.',rhythm_summary:rhythmHint(eventTimes),sequence_groups:groupEventSequences(eventTimes),events:samples};
  const validation=validateDataset(payload);if(!validation.valid){status.textContent='导出被拦截：'+validation.errors.join('；');return}const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='nova-audio-events-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
   importInput.addEventListener('change',async()=>{
   const files=Array.from(importInput.files||[]);let added=0,skipped=0;const known=new Set(importedSessions.map(x=>x.dataset_id));
   for(const file of files){try{
    if(file.size>5*1024*1024)throw new Error('文件超过 5MB 限制');
    const parsed=JSON.parse(await file.text());let candidates=[];
    if(parsed?.collection_schema==='nova-audio-collection-v1'){const checked=validateCollection(parsed);if(!checked.valid)throw new Error(checked.errors.join('；'));candidates=parsed.sessions}else candidates=[parsed];
    for(const original of candidates){const checked=validateDataset(original);if(!checked.valid)throw new Error(checked.errors.join('；'));const copy=JSON.parse(JSON.stringify(original));copy.dataset_id=copy.dataset_id||makeId('imported');if(known.has(copy.dataset_id)){skipped++;continue}copy.events.forEach(event=>{if(event.session_id===undefined)event.session_id=copy.dataset_id});const recheck=validateDataset(copy);if(!recheck.valid)throw new Error(recheck.errors.join('；'));importedSessions.push(copy);known.add(copy.dataset_id);added++}
   }catch(error){skipped++;status.textContent='未导入 '+file.name+'：'+(error.message||'文件无效')}}
   updateCount();status.textContent='导入完成：新增 '+added+' 场，跳过/拒绝 '+skipped+' 个文件或重复场次。';importInput.value='';
  });
  bundleButton.addEventListener('click',()=>{
   const sessions=importedSessions.slice();
   if(samples.length){const current={schema:'nova-audio-events-v6',dataset_schema:'nova-audio-dataset-v1',dataset_id:sessionId||makeId('session'),capture:{source:'system_loopback',source_confirmation:'user_attested_system_audio',channel_count:sessionChannelCount,sample_rate_hz:sessionSampleRate,fft_size:2048,window_samples:2048,window_duration_ms:sessionSampleRate?Number((2048/sessionSampleRate*1000).toFixed(3)):null},feature_units:{spectral_centroid:'Hz'},feature_note:'Spectral centroid is in Hz. Band ratios use 80–400 Hz, 400–2000 Hz, and 2000–8000 Hz; zero-crossing rate is frame-local. These features are not standalone footstep labels.',created_at:new Date().toISOString(),notice:'Feature-only human annotations; no raw audio. Labels are not model predictions.',rhythm_summary:rhythmHint(eventTimes),sequence_groups:groupEventSequences(eventTimes),events:samples};sessions.push(current)}
   const payload={collection_schema:'nova-audio-collection-v1',created_at:new Date().toISOString(),notice:'Merged feature-only datasets. Each session retains its own capture metadata and event numbering; no raw audio.',sessions};
   const validation=validateCollection(payload);if(!validation.valid){status.textContent='合并导出被拦截：'+validation.errors.join('；');return}
   const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='nova-audio-collection-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&context?.state==='running')context.suspend().catch(()=>{});else if(!document.hidden&&context?.state==='suspended')context.resume().catch(()=>{})});
}
api.init=init;window.NovaAudioAnalysis=api;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();