import test from 'node:test';
import assert from 'node:assert/strict';
import '../point-manager.js';
const {filterPoints,normalize}=globalThis.NovaPointManager;
const points=[
 {id:'1',name:'东楼设备领用室',type:'loot',category:'valuable',verification:'community',floor:'1F',source:'攻略'},
 {id:'2',name:'西侧撤离点',type:'extract',category:'other',verification:'verified',floor:'地面'},
 {id:'3',name:'房卡门禁',type:'key',category:'card',verification:'unverified',condition:'需要房卡'}
];
test('中文名称可按子串搜索',()=>assert.deepEqual(filterPoints(points,{query:'设备领用'}).map(p=>p.id),['1']));
test('全角与半角文本规范化',()=>assert.equal(normalize('ＡＺ３'),'az3'));
test('类型、分类和核验状态可组合筛选',()=>assert.deepEqual(filterPoints(points,{type:'loot',category:'valuable',verification:'community'}).map(p=>p.id),['1']));
test('搜索可命中备注和开启条件',()=>assert.deepEqual(filterPoints(points,{query:'需要房卡'}).map(p=>p.id),['3']));
test('空查询保留所有匹配筛选的记录',()=>assert.equal(filterPoints(points).length,3));
test('无效输入安全返回空数组',()=>assert.deepEqual(filterPoints(null),[]));

test('search matches notes, location, and resource aliases shown by the editor placeholder',()=>{
 const records=[
  {id:'a',name:'仓库',notes:'二楼西侧有保险箱'},
  {id:'b',name:'控制室',location:'航天基地核心区',aliases:['主控室','指挥室']}
 ];
 assert.deepEqual(filterPoints(records,{query:'保险箱'}).map(point=>point.id),['a']);
 assert.deepEqual(filterPoints(records,{query:'核心区'}).map(point=>point.id),['b']);
 assert.deepEqual(filterPoints(records,{query:'指挥室'}).map(point=>point.id),['b']);
});
test('search handles numeric and array metadata without coercing objects',()=>{
 const records=[{id:'a',name:'资源点',room:204,aliases:['西楼','仓储区'],notes:{private:'not searchable'}}];
 assert.deepEqual(filterPoints(records,{query:'204'}).map(point=>point.id),['a']);
 assert.deepEqual(filterPoints(records,{query:'仓储区'}).map(point=>point.id),['a']);
 assert.deepEqual(filterPoints(records,{query:'private'}),[]);
});
