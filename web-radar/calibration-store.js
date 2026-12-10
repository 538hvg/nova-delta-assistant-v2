(function(root){
  'use strict';
  function getCalibrationSlot(mapState, layerId){
    if(!mapState||typeof mapState!=='object')throw new TypeError('mapState is required');
    const key=typeof layerId==='string'&&layerId?layerId:'__base__';
    if(!mapState.calibrationSets||typeof mapState.calibrationSets!=='object'||Array.isArray(mapState.calibrationSets))mapState.calibrationSets={};
    if(!mapState.calibrationSets[key]){
      const legacy=key==='__base__'&&Array.isArray(mapState.calibrationPairs)
        ?{pairs:mapState.calibrationPairs,transform:mapState.calibration||null}:null;
      mapState.calibrationSets[key]=legacy||{pairs:[],transform:null};
    }
    const slot=mapState.calibrationSets[key];
    if(!Array.isArray(slot.pairs))slot.pairs=[];
    if(!Object.prototype.hasOwnProperty.call(slot,'transform'))slot.transform=null;
    return slot;
  }
  root.NovaCalibrationStore={getCalibrationSlot};
})(typeof globalThis!=='undefined'?globalThis:this);
