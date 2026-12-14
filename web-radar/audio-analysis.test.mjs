import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('./audio-analysis.js',import.meta.url),'utf8');
const sandbox={window:{},document:{readyState:'loading',addEventListener(){}},Float32Array,Math,Number};
vm.runInNewContext(source,sandbox);
const f=sandbox.window.NovaAudioAnalysis.features;
const quiet=f(new Float32Array([0,0,0,0]),new Float32Array([-100,-100,-100]),null);
assert.equal(quiet.rms,0);assert.equal(quiet.peak,0);assert.equal(quiet.flux,0);
const loud=f(new Float32Array([1,-1,1,-1]),new Float32Array([-20,-10,-30]),null);
assert.equal(loud.rms,1);assert.equal(loud.peak,1);assert.equal(loud.crest_factor,1);assert.ok(loud.spectral_flatness>=0&&loud.spectral_flatness<=1);assert.ok(loud.centroid>0);
const singleTone=new Float32Array(1024).fill(-Infinity);singleTone[10]=0;
const centroidHz=f(new Float32Array([0,0]),singleTone,null,48000).centroid;
assert.ok(Math.abs(centroidHz-234.375)<.001,'spectral centroid is reported in Hz, not FFT-bin indices');
const next=f(new Float32Array([0,0]),new Float32Array([-10,-5,-20]),new Float32Array([0.01,0.01,0.01]));
assert.ok(next.flux>0);
const empty=f(new Float32Array(0),new Float32Array(0),null);
assert.equal(empty.rms,0);assert.equal(empty.peak,0);assert.equal(empty.crest_factor,0);assert.equal(empty.spectral_flatness,0);assert.equal(empty.centroid,0);
const silentBins=f(new Float32Array([0,0]),new Float32Array([-Infinity,NaN]),new Float32Array([0,0]));
assert.equal(silentBins.centroid,0);assert.equal(silentBins.flux,0);assert.equal(silentBins.crest_factor,0);assert.equal(silentBins.spectral_flatness,0);
assert.deepEqual(Object.keys(loud).sort(),['centroid','crest_factor','flux','high_band_ratio','low_band_ratio','mid_band_ratio','peak','rms','spectral_flatness','zero_crossing_rate']);
assert.equal(loud.zero_crossing_rate,1,'alternating samples have a crossing at every interval');
const bandSpectrum=new Float32Array(1024).fill(-Infinity);
bandSpectrum[4]=0;bandSpectrum[43]=0;bandSpectrum[213]=0;
const bands=f(new Float32Array([0,0,0,0]),bandSpectrum,null,48000);
assert.ok(Math.abs(bands.low_band_ratio-1/3)<.001,'100 Hz component is assigned to the low band');
assert.ok(Math.abs(bands.mid_band_ratio-1/3)<.001,'1 kHz component is assigned to the mid band');
assert.ok(Math.abs(bands.high_band_ratio-1/3)<.001,'5 kHz component is assigned to the high band');
assert.ok(Math.abs(bands.low_band_ratio+bands.mid_band_ratio+bands.high_band_ratio-1)<.001,'band ratios sum to one');

const validateDataset=sandbox.window.NovaAudioAnalysis.validateDataset;
const validDataset={
 schema:'nova-audio-events-v3',dataset_schema:'nova-audio-dataset-v1',
 capture:{sample_rate_hz:48000,fft_size:2048,window_samples:2048,window_duration_ms:42.667},
 events:[{event_index:1,elapsed_ms:120,map:'zero-dam',label:'human_player_footstep',label_source:'human',labelled_elapsed_ms:500,
  features:{rms:.1,peak:.2,spectral_centroid:1200,spectral_flux:.03,low_band_ratio:.2,mid_band_ratio:.5,high_band_ratio:.3,zero_crossing_rate:.12}}]
};
assert.equal(validateDataset(validDataset).valid,true,'legacy v3 human-labelled samples remain importable');
const currentDataset=structuredClone(validDataset);currentDataset.schema='nova-audio-events-v4';currentDataset.feature_units={spectral_centroid:'Hz'};
assert.equal(validateDataset(currentDataset).valid,true,'v4 samples declare spectral centroid units');
const provenanceDataset=structuredClone(currentDataset);provenanceDataset.schema='nova-audio-events-v5';provenanceDataset.capture.source='system_loopback';provenanceDataset.capture.channel_count=2;
assert.equal(validateDataset(provenanceDataset).valid,true,'v5 samples declare system-loopback provenance and channel count');
const legacyV5=structuredClone(provenanceDataset);delete legacyV5.capture.source_confirmation;
assert.equal(validateDataset(legacyV5).valid,true,'previous v5 datasets remain importable');
const unconfirmedSource=structuredClone(provenanceDataset);unconfirmedSource.schema='nova-audio-events-v6';delete unconfirmedSource.capture.source_confirmation;
assert.ok(validateDataset(unconfirmedSource).errors.some(x=>x.includes('用户已确认')),'v5 samples require explicit user attestation of system-audio selection');
const missingCaptureSource=structuredClone(provenanceDataset);delete missingCaptureSource.capture.source;
assert.ok(validateDataset(missingCaptureSource).errors.some(x=>x.includes('系统回环')),'v5 samples without capture provenance are rejected');
const attestedV6=structuredClone(provenanceDataset);attestedV6.schema='nova-audio-events-v6';attestedV6.capture.source_confirmation='user_attested_system_audio';
assert.equal(validateDataset(attestedV6).valid,true,'v6 datasets accept explicit source attestation');
for (const label of ['gunfire','explosion','vehicle','ambient_noise','other_sound']) { const sample=structuredClone(attestedV6);sample.events[0].label=label;sample.events[0].label_source='human';sample.events[0].labelled_elapsed_ms=500;assert.equal(validateDataset(sample).valid,true,'v6 accepts interference label '+label); }
const invalidChannelCount=structuredClone(provenanceDataset);invalidChannelCount.capture.channel_count=0;
assert.ok(validateDataset(invalidChannelCount).errors.some(x=>x.includes('声道数')),'invalid audio channel metadata is rejected');
const missingCentroidUnit=structuredClone(currentDataset);delete missingCentroidUnit.feature_units;
assert.ok(validateDataset(missingCentroidUnit).errors.some(x=>x.includes('单位')),'v4 samples without centroid units are rejected');
const silenceBands=structuredClone(validDataset);silenceBands.events[0].features.low_band_ratio=0;silenceBands.events[0].features.mid_band_ratio=0;silenceBands.events[0].features.high_band_ratio=0;
assert.equal(validateDataset(silenceBands).valid,true,'zero in-band energy is valid and must not block export');
const inconsistentWindow=structuredClone(validDataset);inconsistentWindow.capture.window_duration_ms=100;
assert.ok(validateDataset(inconsistentWindow).errors.some(x=>x.includes('时长与采样率')),'inconsistent capture metadata is rejected');
const missingLabelTime=structuredClone(validDataset);delete missingLabelTime.events[0].labelled_elapsed_ms;
assert.ok(validateDataset(missingLabelTime).errors.some(x=>x.includes('标注时间')),'human labels require annotation timestamps');
const duplicate={...validDataset,events:[...validDataset.events,{...validDataset.events[0]}]};
assert.ok(validateDataset(duplicate).errors.some(x=>x.includes('重复')),'duplicate event IDs are rejected');
const badFeature=structuredClone(validDataset);badFeature.events[0].features.high_band_ratio=2;
assert.ok(validateDataset(badFeature).errors.some(x=>x.includes('超出')),'out-of-range feature values are rejected');
const missingSource=structuredClone(validDataset);delete missingSource.events[0].label_source;
assert.ok(validateDataset(missingSource).errors.some(x=>x.includes('来源标记')),'labels without human provenance are rejected');
const badOrder=structuredClone(validDataset);badOrder.events.push({...badOrder.events[0],event_index:2,elapsed_ms:50});
assert.ok(validateDataset(badOrder).errors.some(x=>x.includes('排序')),'out-of-order samples are rejected');

const validateCollection=sandbox.window.NovaAudioAnalysis.validateCollection;
const sessionA=structuredClone(validDataset);sessionA.dataset_id='session-a';sessionA.events[0].session_id='session-a';
const sessionB=structuredClone(validDataset);sessionB.dataset_id='session-b';sessionB.events[0].session_id='session-b';
assert.equal(validateDataset(sessionA).valid,true,'session-scoped event IDs are accepted');
assert.equal(validateCollection({collection_schema:'nova-audio-collection-v1',sessions:[sessionA,sessionB]}).valid,true,'separate sessions may reuse event_index values');
assert.ok(validateCollection({collection_schema:'nova-audio-collection-v1',sessions:[sessionA,sessionA]}).errors.some(x=>x.includes('重复')),'duplicate session IDs are rejected');
const mismatchedSession=structuredClone(sessionA);mismatchedSession.events[0].session_id='session-other';
assert.ok(validateDataset(mismatchedSession).errors.some(x=>x.includes('场次 ID')),'events cannot be assigned to another session');

const isTransient=sandbox.window.NovaAudioAnalysis.isTransient;
const isTransientSignal=sandbox.window.NovaAudioAnalysis.isTransientSignal;
const rhythm=sandbox.window.NovaAudioAnalysis.rhythmHint;
const updateNoiseFloor=sandbox.window.NovaAudioAnalysis.updateNoiseFloor;
const baseline=.008;
assert.equal(updateNoiseFloor(baseline,.04,true),baseline,'candidate transients must not contaminate the adaptive noise floor');
const strongPeak={rms:.03,peak:.08,flux:.003};
assert.equal(isTransientSignal(strongPeak,baseline),true,'strong transient-like frames are detected independently of event cooldown');
assert.equal(isTransient(strongPeak,baseline,100,200),false,'cooldown suppresses duplicate event records');
assert.equal(updateNoiseFloor(baseline,strongPeak.rms,isTransientSignal(strongPeak,baseline)),baseline,'transient-like frames during cooldown must not contaminate the noise floor');
assert.ok(updateNoiseFloor(baseline,.004,false)<baseline,'quiet non-candidate frames lower the noise floor');
assert.ok(updateNoiseFloor(baseline,.02,false)>baseline,'ordinary non-candidate ambience can slowly raise the noise floor');
assert.equal(updateNoiseFloor(baseline,NaN,false),baseline*.985,'invalid RMS input is treated as zero rather than poisoning the baseline');
assert.equal(isTransient({rms:.03,peak:.08,flux:.003},.008,100,200),false,'cooldown blocks near-duplicate peaks');
assert.equal(isTransient({rms:.03,peak:.08,flux:.003},.008,100,500),true,'strong transient outside cooldown is retained');
assert.equal(isTransient({rms:.005,peak:.01,flux:.0001},.008,0,500),false,'quiet frames are ignored');
assert.equal(rhythm([100,400]).interval_ms,null,'two events are insufficient');
const regular=rhythm([0,400,800,1200]);
assert.equal(regular.interval_ms,400);
assert.equal(regular.regularity,1);
assert.match(regular.note,/规律/);
const irregular=rhythm([0,250,900,1300]);
assert.ok(irregular.regularity<1);

const groupSequences=sandbox.window.NovaAudioAnalysis.groupEventSequences;
const sequenceGroups=groupSequences([0,350,700,3100,3500,9000]);
assert.equal(sequenceGroups.length,3,'large gaps split independent transient sequences');
assert.equal(sequenceGroups[0].event_count,3,'nearby events form one time sequence');
assert.equal(sequenceGroups[0].duration_ms,700,'sequence duration spans first to last event');
assert.equal(sequenceGroups[0].interval_ms,350,'sequence reports average event interval');
assert.equal(sequenceGroups[0].rhythm_note,rhythm([0,350,700]).note,'sequence exposes its non-classifying rhythm hint');
assert.match(sequenceGroups[0].note,/不代表脚步确认/,'time grouping must not claim semantic classification');
assert.equal(groupSequences([123])[0].event_count,1,'a single transient remains a one-event group');
assert.equal(groupSequences([]).length,0,'empty input yields no groups');

console.log('audio-analysis feature tests passed');
