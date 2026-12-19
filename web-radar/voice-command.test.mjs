import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
const sandbox={};
vm.runInNewContext(await readFile(new URL('./voice-command.js',import.meta.url),'utf8'),sandbox);
const voice=sandbox.NovaVoice;
const cases=[
 ['切换到零号大坝', 'switch_map','零号大坝'],
 ['打开航天基地', 'switch_map','航天基地'],
 ['切换到潮汐监狱','switch_map','潮汐监狱'],
 ['暂停播报','pause_voice'],
 ['恢复播报','resume_voice'],
 ['重复上一条','repeat_last'],
 ['放大地图','zoom_in'],
 ['缩小地图','zoom_out'],
 ['标记当前位置','mark_player'],
 ['标记这里有大红','mark_valuable'],
 ['帮我规划路线','plan_route'],
 ['下一站去哪','next_stop'],
 ['下一站是什么','next_stop'],
 ['还剩几个目标','remaining_goals'],
 ['还有几个点','remaining_goals'],
 ['撤离点在哪里','extraction_location'],
 ['最终撤离点在哪','extraction_location'],
 ['我搜过哪些点','visited_points'],
 ['哪些点搜过','visited_points'],
 ['定位丢了怎么办','tracking_help'],
 ['定位中断怎么办','tracking_help'],
 ['当前地图是什么','current_map'],
 ['现在在哪一层','current_floor'],
 ['本局撤离清单','raid_exits'],
 ['本局哪些撤离点','raid_exits'],
 ['导航到撤离点','navigate_extract'],
 ['我现在在哪里','where_am_i'],
 ['附近有什么','nearby'],
 ['打开雷达','open_radar']
];
for(const [input,intent,map] of cases){
 const result=voice.parseVoiceCommand(input);
 assert.equal(result.intent,intent,input);
 if(map)assert.equal(result.map,map,input);
}
assert.equal(voice.parseVoiceCommand('我   现在    在哪里').intent,'where_am_i','repeated whitespace should normalize before matching');
assert.equal(voice.parseVoiceCommand('打开，   航天基地').intent,'switch_map','Chinese punctuation and whitespace should normalize');
assert.equal(voice.parseVoiceCommand('随便说点别的').intent,'unknown');
assert.equal(voice.parseVoiceCommand('   ').intent,'unknown');
const spoken=[];
const queue=voice.createSpeechQueue(async(message,meta)=>{spoken.push({message,level:meta.level})},{cooldowns:{danger:0,navigation:0,ordinary:0}});
assert.equal(queue.enqueue('路线开始','navigation',1000),true);
assert.equal(queue.enqueue('前方危险','danger',1001),true);
await new Promise(resolve=>setImmediate(resolve));
assert.deepEqual(spoken.map(x=>x.message),['路线开始','前方危险']);
queue.pause();
assert.equal(queue.enqueue('普通提示','ordinary',2000),false);
assert.equal(queue.enqueue('危险提示','danger',2001),true);
queue.resume();
let pauseCalls=0,resumeCalls=0;
const controllable=voice.createSpeechQueue(async()=>{}, {onPause(){pauseCalls++},onResume(){resumeCalls++}});
controllable.pause();
assert.equal(pauseCalls,1,'pausing speech must notify the active speech engine');
controllable.resume();
assert.equal(resumeCalls,1,'resuming speech must notify the active speech engine');
console.log('Voice command and speech queue tests passed.');
