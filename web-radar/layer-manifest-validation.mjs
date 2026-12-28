export function validateLayerManifest(manifest, allowedMaps) {
  const fail = message => { throw new Error('Invalid floor layer manifest: ' + message); };
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) ||
      manifest.schemaVersion !== 1 || manifest.coordinateSystem !== 'normalized-image-uv' ||
      !Array.isArray(manifest.layers) || manifest.layers.length < 1 || manifest.layers.length > 500 ||
      !manifest.policy || manifest.policy.calibration !== 'PENDING' ||
      manifest.policy.pointCoordinatesMustBeLayerScoped !== true ||
      manifest.policy.neverConnectPointsAcrossLayersWithoutVerifiedVerticalTransition !== true ||
      typeof manifest.policy.verification !== 'string' || !manifest.policy.verification.trim()) {
    fail('invalid schema or layer list');
  }
  const ids = new Set(), images = new Set(), logicalLayers = new Set();
  for (const layer of manifest.layers) {
    if (!layer || typeof layer !== 'object' || Array.isArray(layer) ||
        typeof layer.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,127}$/.test(layer.id) ||
        ids.has(layer.id)) fail('invalid or duplicate layer ID');
    if (typeof layer.map !== 'string' || !allowedMaps.has(layer.map) ||
        typeof layer.building !== 'string' || !layer.building.trim() || layer.building.length > 120 ||
        typeof layer.floor !== 'string' || !layer.floor.trim() || layer.floor.length > 40) {
      fail('invalid map, building, or floor label for ' + layer.id);
    }
    const logicalKey = JSON.stringify([
      layer.map.trim().toLowerCase(),
      layer.building.trim().toLowerCase(),
      layer.floor.trim().toLowerCase()
    ]);
    if (logicalLayers.has(logicalKey)) fail('duplicate map/building/floor layer: ' + layer.id);
    if (!Number.isSafeInteger(layer.width) || layer.width < 1 || layer.width > 20000 ||
        !Number.isSafeInteger(layer.height) || layer.height < 1 || layer.height > 20000) {
      fail('invalid image dimensions for ' + layer.id);
    }
    if (typeof layer.image !== 'string' || !/^\/maps\/layers\/[a-z0-9][a-z0-9._-]{0,180}\.(?:png|webp)$/i.test(layer.image) ||
        layer.image.includes('..') || images.has(layer.image)) {
      fail('unsafe or duplicate image path for ' + layer.id);
    }
    if (typeof layer.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(layer.sha256)) {
      fail('invalid SHA-256 for ' + layer.id);
    }
    if (layer.calibration !== 'PENDING' && layer.calibration !== 'VERIFIED') {
      fail('invalid calibration status for ' + layer.id);
    }
    ids.add(layer.id);
    images.add(layer.image);
    logicalLayers.add(logicalKey);
  }
  return manifest;
}
