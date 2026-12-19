(function(root){
  'use strict';
  function getCalibrationSlot(mapState, layerId, signature){
    if(!mapState||typeof mapState!=='object')throw new TypeError('mapState is required');
    const key=typeof layerId==='string'&&layerId?layerId:'__base__';
    if(!mapState.calibrationSets||typeof mapState.calibrationSets!=='object'||Array.isArray(mapState.calibrationSets))mapState.calibrationSets=Object.create(null);
    else if(Object.getPrototypeOf(mapState.calibrationSets)!==null){const safe=Object.create(null);for(const name of Object.keys(mapState.calibrationSets))safe[name]=mapState.calibrationSets[name];mapState.calibrationSets=safe;}
    if(!Object.prototype.hasOwnProperty.call(mapState.calibrationSets,key)||!mapState.calibrationSets[key]||typeof mapState.calibrationSets[key]!=='object'||Array.isArray(mapState.calibrationSets[key])){
      const legacy=key==='__base__'&&Array.isArray(mapState.calibrationPairs)
        ?{pairs:mapState.calibrationPairs,transform:mapState.calibration||null}:null;
      mapState.calibrationSets[key]=legacy||{pairs:[],transform:null};
    }
    const slot=mapState.calibrationSets[key];
    if(!Array.isArray(slot.pairs))slot.pairs=[];
    // A floor calibration belongs to one exact image identity. If its manifest
    // path, dimensions or content hash changes, old coordinates are unsafe.
    if(typeof signature!=='string'||!signature){
      // Without an exact image identity, a previously fitted transform cannot
      // be trusted. Keep the slot fail-closed until the image is identified.
      slot.pairs=[];slot.transform=null;slot.signature='';
    }else if(slot.signature!==signature){
      slot.pairs=[];slot.transform=null;slot.signature=signature;
    }
    if(!Object.prototype.hasOwnProperty.call(slot,'transform'))slot.transform=null;
    return slot;
  }
  root.NovaCalibrationStore={getCalibrationSlot};
})(typeof globalThis!=='undefined'?globalThis:this);
