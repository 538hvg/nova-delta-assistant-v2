(function(root){
  'use strict';
  function getCalibrationSlot(mapState, layerId, signature){
    if(!mapState||typeof mapState!=='object')throw new TypeError('mapState is required');
    const key=typeof layerId==='string'&&layerId?layerId:'__base__';
    // An image that is still loading (or failed to identify) must block use of
    // calibration without erasing the last known image-bound calibration.
    // Once the exact image identity is available, the normal signature check
    // below decides whether the stored calibration can be reused.
    if(typeof signature!=='string'||!signature)return {pairs:[],transform:null,signature:''};
    if(!mapState.calibrationSets||typeof mapState.calibrationSets!=='object'||Array.isArray(mapState.calibrationSets))mapState.calibrationSets=Object.create(null);
    else if(Object.getPrototypeOf(mapState.calibrationSets)!==null){const safe=Object.create(null);for(const name of Object.keys(mapState.calibrationSets))safe[name]=mapState.calibrationSets[name];mapState.calibrationSets=safe;}
    if(!Object.prototype.hasOwnProperty.call(mapState.calibrationSets,key)||!mapState.calibrationSets[key]||typeof mapState.calibrationSets[key]!=='object'||Array.isArray(mapState.calibrationSets[key])){
      const legacy=key==='__base__'&&Array.isArray(mapState.calibrationPairs)
        ?{pairs:mapState.calibrationPairs,transform:mapState.calibration||null}:null;
      mapState.calibrationSets[key]=legacy||{pairs:[],transform:null};
    }
    const slot=mapState.calibrationSets[key];
    if(!Array.isArray(slot.pairs))slot.pairs=[];
    if(!Array.isArray(slot.validationPairs))slot.validationPairs=[];
    // Ignore corrupted or out-of-range persisted anchors before they can
    // influence a transform. If any anchor is discarded, invalidate the
    // transform too: it was fitted against a different point set.
    const originalPairs=slot.pairs;
    const validPairs=originalPairs.filter(p=>p&&typeof p==='object'&&Number.isFinite(p.sx)&&Number.isFinite(p.sy)&&p.sx>=0&&p.sy>=0&&p.sx<=4096&&p.sy<=4096&&Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&p.tx>=0&&p.tx<=1&&p.ty>=0&&p.ty<=1);
    if(validPairs.length!==originalPairs.length){slot.pairs=validPairs;slot.transform=null;}
    const originalValidationPairs=slot.validationPairs;
    const validValidationPairs=originalValidationPairs.filter(p=>p&&typeof p==='object'&&Number.isFinite(p.sx)&&Number.isFinite(p.sy)&&p.sx>=0&&p.sy>=0&&p.sx<=4096&&p.sy<=4096&&Number.isFinite(p.tx)&&Number.isFinite(p.ty)&&p.tx>=0&&p.tx<=1&&p.ty>=0&&p.ty<=1);
    if(validValidationPairs.length!==originalValidationPairs.length)slot.validationPairs=validValidationPairs;
    // A floor calibration belongs to one exact image identity. If its manifest
    // path, dimensions or content hash changes, old coordinates are unsafe.
    if(slot.signature!==signature){
      slot.pairs=[];slot.validationPairs=[];slot.transform=null;slot.signature=signature;
    }
    if(!Object.prototype.hasOwnProperty.call(slot,'transform'))slot.transform=null;
    // Persisted transforms are untrusted workspace data. Only accept the
    // affine shape produced by estimateAffineRansac; malformed RMS values
    // must never reach the UI's toFixed() status renderer or live projection.
    const t=slot.transform;
    if(t!==null&&(!t||typeof t!=='object'||
      !['a','b','c','d','e','f','rms'].every(k=>Number.isFinite(t[k]))||
      t.rms<0||t.rms>.025||!Number.isInteger(t.pairs)||t.pairs<4||t.pairs>slot.pairs.length||
      !Number.isFinite(t.a*t.e-t.b*t.c)||Math.abs(t.a*t.e-t.b*t.c)<1e-12)){
      slot.transform=null;
    }
    return slot;
  }
  root.NovaCalibrationStore={getCalibrationSlot};
})(typeof globalThis!=='undefined'?globalThis:this);
