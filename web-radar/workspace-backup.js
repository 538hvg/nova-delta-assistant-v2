(function(root){
  'use strict';
  const FORMAT='nova-web-radar-backup';
  const VERSION=1;
  const MAX_BYTES=100*1024*1024;
  const FORBIDDEN_KEYS=new Set(['__proto__','prototype','constructor']);

  function canonical(value){
    if(value===null||typeof value!=='object')return JSON.stringify(value);
    if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
    const keys=Object.keys(value).sort();
    for(const key of keys)if(FORBIDDEN_KEYS.has(key))throw new TypeError('Backup contains a forbidden object key');
    return '{'+keys.map(key=>JSON.stringify(key)+':'+canonical(value[key])).join(',')+'}';
  }
  function byteLength(value){
    if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(value).length;
    return unescape(encodeURIComponent(value)).length;
  }
  function assertPlainData(value,depth){
    if(depth>80)throw new TypeError('Backup nesting is too deep');
    if(value===null||typeof value==='string'||typeof value==='boolean')return;
    if(typeof value==='number'){if(!Number.isFinite(value))throw new TypeError('Backup contains a non-finite number');return;}
    if(Array.isArray(value)){if(value.length>250000)throw new TypeError('Backup array is too large');for(const item of value)assertPlainData(item,depth+1);return;}
    if(typeof value!=='object')throw new TypeError('Backup contains unsupported data');
    const prototype=Object.getPrototypeOf(value);
    const constructor=prototype&&Object.prototype.hasOwnProperty.call(prototype,'constructor')?prototype.constructor:null;
    if(prototype!==null&&Object.getPrototypeOf(prototype)!==null)throw new TypeError('Backup contains unsupported data');
    if(prototype!==null&&(typeof constructor!=='function'||constructor.name!=='Object'))throw new TypeError('Backup contains unsupported data');
    for(const key of Object.keys(value)){if(FORBIDDEN_KEYS.has(key))throw new TypeError('Backup contains a forbidden object key');assertPlainData(value[key],depth+1);}
  }
  function subtleCrypto(){
    const cryptoApi=root.crypto;
    if(!cryptoApi||!cryptoApi.subtle)throw new Error('当前环境不支持 SHA-256；请使用 HTTPS 或 localhost 浏览器环境');
    return cryptoApi.subtle;
  }
  async function sha256(text){
    const bytes=new TextEncoder().encode(text);
    const digest=await subtleCrypto().digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  }
  function validatePayload(payload){
    if(!payload||typeof payload!=='object'||Array.isArray(payload))throw new TypeError('备份数据主体无效');
    const allowed=['workspace','calibrations','routeGraphs','assets','metadata','drafts'];
    for(const key of Object.keys(payload))if(!allowed.includes(key))throw new TypeError('备份包含未知数据分区：'+key);
    if(!Object.prototype.hasOwnProperty.call(payload,'workspace'))throw new TypeError('备份缺少地图工作区数据');
    if(payload.calibrations!=null&&(typeof payload.calibrations!=='object'||Array.isArray(payload.calibrations)))throw new TypeError('校准数据分区无效');
    if(payload.routeGraphs!=null&&(typeof payload.routeGraphs!=='object'||Array.isArray(payload.routeGraphs)))throw new TypeError('路线图数据分区无效');
    if(payload.assets!=null&&(typeof payload.assets!=='object'||Array.isArray(payload.assets)))throw new TypeError('素材数据分区无效');
    if(payload.drafts!=null&&(!Array.isArray(payload.drafts)||payload.drafts.length>5000))throw new TypeError('本机恢复草稿分区无效');
    return true;
  }
  async function create(payload,options){
    assertPlainData(payload,0);validatePayload(payload);
    const body=canonical(payload);
    const size=byteLength(body);
    if(size>MAX_BYTES)throw new RangeError('备份超过 100 MiB 安全上限');
    return {
      format:FORMAT,
      version:VERSION,
      createdAt:new Date().toISOString(),
      app:'NOVA Web Radar',
      includeAssets:!!options?.includeAssets,
      payload,
      integrity:{algorithm:'SHA-256',digest:await sha256(body),canonicalization:'sorted-json-keys-v1'}
    };
  }
  async function inspect(input){
    let backup=input;
    if(typeof input==='string'){
      if(byteLength(input)>MAX_BYTES+1024*1024)throw new RangeError('备份文件超过安全上限');
      try{backup=JSON.parse(input)}catch{throw new TypeError('备份文件不是有效 JSON')}
    }
    if(!backup||typeof backup!=='object'||Array.isArray(backup)||backup.format!==FORMAT||backup.version!==VERSION)throw new TypeError('不支持的 NOVA 备份格式或版本');
    if(!backup.integrity||backup.integrity.algorithm!=='SHA-256'||backup.integrity.canonicalization!=='sorted-json-keys-v1'||typeof backup.integrity.digest!=='string'||! /^[a-f0-9]{64}$/.test(backup.integrity.digest))throw new TypeError('备份完整性信息缺失或格式错误');
    assertPlainData(backup.payload,0);validatePayload(backup.payload);
    const body=canonical(backup.payload);
    if(byteLength(body)>MAX_BYTES)throw new RangeError('备份超过 100 MiB 安全上限');
    const actual=await sha256(body);
    if(actual!==backup.integrity.digest)throw new Error('备份 SHA-256 校验失败；文件可能损坏或被修改');
    return {valid:true,format:FORMAT,version:VERSION,createdAt:backup.createdAt||null,includeAssets:backup.includeAssets===true,byteLength:byteLength(body),payload:backup.payload};
  }
  root.NovaWorkspaceBackup={create,inspect,canonical,validatePayload,MAX_BYTES};
})(typeof globalThis!=='undefined'?globalThis:this);
