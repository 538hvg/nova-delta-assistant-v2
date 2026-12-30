(function(root){
  'use strict';
  const MAPS={
    '零号大坝':['零号大坝','大坝','zero dam'],
    '长弓溪谷':['长弓溪谷','长弓','longbow'],
    '航天基地':['航天基地','太空城','space city'],
    '巴克什':['巴克什','巴克什城','bakhsh'],
    '潮汐监狱':['潮汐监狱','潮汐','tide prison'],
    'AZ3核电站':['az3核电站','az3','核电站']
  };
  function normalize(text){
    return String(text??'').normalize('NFKC').toLowerCase()
      .replace(/[，。！？、,.!?；;：:]/g,' ').replace(/\s+/g,'').trim();
  }
  function parseVoiceCommand(input){
    const text=normalize(input);
    if(!text)return {intent:'unknown',confidence:0,raw:String(input??'')};
    for(const [map,aliases] of Object.entries(MAPS)){
      if(aliases.some(alias=>text.includes(normalize(alias)))){
        if(/切换|打开|进入|换到|去/.test(text))return {intent:'switch_map',map,confidence:.98,raw:String(input)};
      }
    }
    const rules=[
      ['pause_voice',/暂停播报|关闭播报|别说了|静音/],
      ['resume_voice',/恢复播报|继续播报|打开播报|取消静音/],
      ['repeat_last',/重复上一条|再说一遍|重复播报/],
      ['zoom_in',/放大地图|放大一点|放大/],
      ['zoom_out',/缩小地图|缩小一点|缩小/],
      ['mark_player',/标记当前位置|标记我在这里|我在这里/],
      ['mark_valuable',/标记这里有大红|这里有大红|标记大红/],
      ['plan_route',/帮我规划路线|规划路线/],
      ['next_stop',/下一站去哪|下一站是什么|下一站|接下来去哪/],
      ['remaining_goals',/还剩几个目标|剩余目标|还有几个点|还要搜几个|剩几个目标/],
      ['extraction_location',/撤离点在哪里|撤离点在哪|最终撤离点在哪里|最终撤离点在哪/],
      ['visited_points',/我搜过哪些点|搜过哪些点|哪些点搜过|已访问点位|搜过的点/],
      ['tracking_help',/定位丢了怎么办|定位丢失怎么办|没定位了怎么办|定位中断怎么办|定位断了怎么办/],
      ['current_map',/当前地图是什么|现在是什么地图|我在哪张地图|当前是哪张图/],
      ['current_floor',/当前楼层是什么|现在在哪一层|我在哪层|当前建筑楼层/],
      ['raid_exits',/本局撤离清单|本局哪些撤离点|这局能从哪撤|本局可用撤离点/],
      ['navigate_extract',/导航到撤离点|去撤离点|最近撤离点/],
      ['where_am_i',/我现在在哪里|我在哪里|当前位置/],
      ['nearby',/附近有什么|附近物资|周围有什么/],
      ['open_radar',/打开雷达|显示雷达|启动雷达/]
    ];
    for(const [intent,pattern] of rules)if(pattern.test(text))return {intent,confidence:.95,raw:String(input)};
    return {intent:'unknown',confidence:.2,raw:String(input)};
  }
  function createSpeechQueue(speak,options={}){
    if(typeof speak!=='function')throw new TypeError('speak must be a function');
    const cooldowns={danger:1200,navigation:2200,ordinary:5000,...options.cooldowns};
    const priority={ordinary:1,navigation:2,danger:3};
    let lastAt={},paused=false,lastMessage='',queue=[],busy=false;
    function enqueue(message,level='ordinary',now=Date.now()){
      if(typeof message!=='string'||!message.trim()||!(level in priority))return false;
      if(paused&&level!=='danger')return false;
      if(now-(lastAt[level]??-Infinity)<cooldowns[level])return false;
      lastAt[level]=now;lastMessage=message.trim();
      queue.push({message:lastMessage,level});
      queue.sort((a,b)=>priority[b.level]-priority[a.level]);
      drain();return true;
    }
    async function drain(){
      if(busy)return;busy=true;
      try{while(queue.length){const item=queue.shift();await speak(item.message,{level:item.level})}}
      finally{busy=false;if(queue.length)drain()}
    }
    return {
      enqueue,
      pause(){paused=true;queue=queue.filter(x=>x.level==='danger');if(typeof options.onPause==='function')options.onPause()},
      resume(){paused=false;if(typeof options.onResume==='function')options.onResume()},
      repeat(now=Date.now()){return lastMessage?enqueue(lastMessage,'navigation',now):false},
      clear(){queue=[]},
      get paused(){return paused},
      get pending(){return queue.length}
    };
  }
  root.NovaVoice={parseVoiceCommand,createSpeechQueue};
})(typeof window!=='undefined'?window:globalThis);
