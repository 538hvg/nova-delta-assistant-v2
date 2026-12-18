import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

class FakeElement {
  constructor(tag='div') { this.tag=tag; this.id=''; this.style={}; this.children=[]; this.handlers={}; this.textContent=''; this.className=''; this.value=''; this.disabled=false; this.clicked=0; this.dispatched=[]; }
  append(...items) { this.children.push(...items); }
  addEventListener(name, fn) { this.handlers[name]=fn; }
  click() { this.clicked++; this.handlers.click?.(); }
  dispatchEvent(event) { this.dispatched.push(event.type); return true; }
  scrollIntoView() { this.scrolled=true; }
  insertBefore(item, before) { const index=this.children.indexOf(before); if(index<0)this.children.push(item); else this.children.splice(index,0,item); }
  get lastElementChild() { return this.children.at(-1); }
}

test('browser voice UI executes map switch and marker commands', async () => {
  const elements = new Map();
  const get = id => { if(!elements.has(id))elements.set(id,new FakeElement()); return elements.get(id); };
  const header = new FakeElement('header');
  header.append(new FakeElement('status'));
  const document = {
    querySelector: selector => selector==='header'?header:null,
    createElement: tag => {
      const element=new FakeElement(tag);
      Object.defineProperty(element,'id',{get(){return this._id||''},set(value){this._id=value;if(value)elements.set(value,this)}});
      return element;
    },
    getElementById: get
  };
  let recognition;
  const spoken=[];
  let speechPauseCalls=0,speechResumeCalls=0;
  let clock=0;
  const FakeDate=class extends Date { static now(){return ++clock*3000;} };
  class FakeRecognition {
    constructor(){ recognition=this; }
    start(){ this.onstart?.(); }
    stop(){ this.onend?.(); }
  }
  class FakeUtterance { constructor(text){this.text=text;} }
  const window = {
    NovaVoice: undefined,
    SpeechRecognition: FakeRecognition,
    speechSynthesis: { speak: utterance => {spoken.push(utterance.text);utterance.onend?.()}, pause(){speechPauseCalls++}, resume(){speechResumeCalls++} },
    isSecureContext: true,
    addEventListener(){},
  };
  const context = {window,document,SpeechSynthesisUtterance:FakeUtterance,Event:class Event{constructor(type){this.type=type;}},Date:FakeDate,setTimeout,clearTimeout};
  context.globalThis=context;
  vm.runInNewContext(fs.readFileSync(new URL('./voice-command.js',import.meta.url),'utf8'),context);
  vm.runInNewContext(fs.readFileSync(new URL('./voice-ui.js',import.meta.url),'utf8'),context);

  const mic=get('novaVoiceMic');
  assert.equal(mic.textContent,'🎙 开始语音');
  mic.click();
  assert.equal(mic.textContent,'⏹ 停止语音');

  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'打开航天基地'}],{isFinal:true})]});
  assert.equal(get('mapSelect').value,'航天基地');
  assert.deepEqual(get('mapSelect').dispatched,['change']);

  const commandInput=get('novaVoiceCommandInput');
  commandInput.value='打开零号大坝';
  get('novaVoiceCommandSubmit').click();
  assert.equal(get('mapSelect').value,'零号大坝','typed or keyboard-dictated commands must use the same command parser');
  assert.equal(commandInput.value,'','submitted command input should clear after execution');

  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'这里有大红'}],{isFinal:true})]});
  assert.equal(get('pointType').value,'loot');
  assert.equal(get('pointName').value,'待核验大红候选点');
  assert.equal(get('placeMode').clicked,1);

  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'标记当前位置'}],{isFinal:true})]});
  assert.equal(get('setPlayer').clicked,1);

  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'暂停播报'}],{isFinal:true})]});
  assert.equal(speechPauseCalls,1,'voice pause command must pause the active browser speech engine');
  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'恢复播报'}],{isFinal:true})]});
  assert.equal(speechResumeCalls,1,'voice resume command must resume the browser speech engine');

  window.NovaRouteStatus={status:'navigating',trackingState:'available',hasPosition:true,nextPoint:{id:'vault-a',name:'行政楼保险柜'},extraction:{id:'exit-a',name:'东侧撤离点'},remainingObjectives:2,visitedCount:1,visitedPoints:[{id:'loot-a',name:'水泥厂保险柜'},{id:'key-a',name:'行政楼门禁'}],routeStopCount:3};
  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'我搜过哪些点'}],{isFinal:true})]});
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(spoken.some(text=>text.includes('水泥厂保险柜')&&text.includes('行政楼门禁')),'voice must read the actual visited point names');
  window.NovaRouteStatus.trackingState='lost';window.NovaRouteStatus.status='position-lost';
  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'定位丢了怎么办'}],{isFinal:true})]});
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(spoken.some(text=>text.includes('原路线目标和最终撤离点会保留')),'tracking recovery advice must explain route preservation');
  window.NovaRouteStatus.map='零号大坝';window.NovaRouteStatus.floor={building:'行政楼',floor:'二层',label:'行政楼 二层'};window.NovaRouteStatus.raidExitStatus='confirmed';window.NovaRouteStatus.raidExits=[{id:'exit-a',name:'东侧撤离点'},{id:'exit-b',name:'北部撤离点'}];
  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'当前地图是什么'}],{isFinal:true})]});
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(spoken.some(text=>text.includes('当前地图是零号大坝')),'voice must report current map');
  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'现在在哪一层'}],{isFinal:true})]});
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(spoken.some(text=>text.includes('行政楼 二层')),'voice must report current selected floor');
  recognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'本局撤离清单'}],{isFinal:true})]});
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(spoken.some(text=>text.includes('东侧撤离点')&&text.includes('北部撤离点')),'voice must report only confirmed current-raid exits');
});
