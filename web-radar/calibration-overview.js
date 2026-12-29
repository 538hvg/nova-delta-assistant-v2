(function(root){
  'use strict';
  function summarizeCalibrationCoverage(mapStates,layers,knownMaps){
    const states=mapStates&&typeof mapStates==='object'?mapStates:{};
    const layerRows=Array.isArray(layers)?layers:[];
    const mapNames=Array.from(new Set([
      ...(Array.isArray(knownMaps)?knownMaps:[]),
      ...layerRows.map(item=>item&&item.map).filter(Boolean),
      ...Object.keys(states)
    ]));
    return mapNames.map(mapName=>{
      const mapState=states[mapName]&&typeof states[mapName]==='object'?states[mapName]:{};
      const slots=mapState.calibrationSets&&typeof mapState.calibrationSets==='object'?mapState.calibrationSets:{};
      const expected=layerRows.filter(item=>item&&item.map===mapName);
      const rows=expected.map(layer=>{
        const slot=slots[layer.id];
        const pairs=Array.isArray(slot&&slot.pairs)?slot.pairs:[];
        const validationPairs=Array.isArray(slot&&slot.validationPairs)?slot.validationPairs:[];
        const fitted=!!(slot&&slot.transform);
        return {id:layer.id,building:layer.building||'',floor:layer.floor||'',fitAnchors:pairs.length,validationAnchors:validationPairs.length,hasFit:fitted,hasFourValidation:validationPairs.length>=4,signaturePresent:!!(slot&&slot.signature)};
      });
      const base=slots.__base__;
      const basePairs=Array.isArray(base&&base.pairs)?base.pairs:[];
      const baseValidation=Array.isArray(base&&base.validationPairs)?base.validationPairs:[];
      const fitted=rows.filter(row=>row.hasFit).length;
      const reviewable=rows.filter(row=>row.hasFit&&row.hasFourValidation).length;
      return {map:mapName,expectedLayers:expected.length,fittedLayers:fitted,reviewableLayers:reviewable,pendingLayers:expected.length-fitted,base:{fitAnchors:basePairs.length,validationAnchors:baseValidation.length,hasFit:!!(base&&base.transform)},layers:rows};
    });
  }
  root.NovaCalibrationOverview={summarizeCalibrationCoverage};
})(typeof globalThis!=='undefined'?globalThis:this);
