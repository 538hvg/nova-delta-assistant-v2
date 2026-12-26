(function(root){
'use strict';
function fingerprint(values){
 const hashes=[2166136261,2246822519,3266489917,668265263];
 const primes=[16777619,3266489917,668265263,374761393];
 for(let i=0;i<values.length;i++){
  const value=values[i]&255;
  for(let j=0;j<hashes.length;j++){hashes[j]^=value;hashes[j]=Math.imul(hashes[j],primes[j]);}
 }
 return hashes.map(value=>(value>>>0).toString(16).padStart(8,'0')).join('');
}
function fingerprintText(value){return fingerprint(String(value||''));}
function fingerprintBytes(values){if(!values||!Number.isSafeInteger(values.length)||values.length<0)throw new TypeError('pixel bytes are required');return fingerprint(values);}
function getMapCoordinateMode(state){if(!state||state.imageLoaded!==true)return 'blocked-no-image';if(state.imageIdentityReady!==true)return 'blocked-image-identity';if(state.layerSelected&&state.layerImageLoadState!=='ready')return 'blocked-layer-image';return state.layerSelected?'layer-local-uv':'map-local-uv'}
function canUseMapCoordinates(state){const mode=getMapCoordinateMode(state);return mode==='map-local-uv'||mode==='layer-local-uv'}
function getLayerImageKey(layer){if(!layer||typeof layer.map!=='string'||typeof layer.id!=='string'||typeof layer.image!=='string'||!Number.isFinite(layer.width)||!Number.isFinite(layer.height)||layer.width<=0||layer.height<=0)return '';return 'layer:'+JSON.stringify({map:layer.map,id:layer.id,image:layer.image,width:layer.width,height:layer.height,sha256:layer.sha256||null})}
function pointBelongsToImage(point,imageKey){return !!point&&typeof imageKey==='string'&&imageKey.length>0&&point.coordinateImageKey===imageKey}
function isImageCoordinateCacheEntryCurrent(cached,expected){return !!cached&&!!expected&&cached.map===expected.map&&cached.layerId===expected.layerId&&cached.layerIdentity===expected.layerIdentity&&cached.source===expected.source&&cached.width===expected.width&&cached.height===expected.height}
root.NovaMapCoordinateGuard={canUseMapCoordinates,fingerprintBytes,fingerprintText,getMapCoordinateMode,getLayerImageKey,isImageCoordinateCacheEntryCurrent,pointBelongsToImage};
})(typeof globalThis!=='undefined'?globalThis:this);
