import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root=new URL('./maps/',import.meta.url);
const basemaps=JSON.parse(fs.readFileSync(new URL('manifest.json',root),'utf8'));
const floorManifest=JSON.parse(fs.readFileSync(new URL('layers.manifest.json',root),'utf8'));

test('basemap manifest exposes exactly the six supported maps with safe image paths',()=>{
 const entries=Object.entries(basemaps.maps||{});
 assert.equal(entries.length,6,'all six supported maps must be listed');
 for(const [name,item] of entries){
  assert.ok(name.trim(), 'map name must not be empty');
  assert.match(item.image,/^\/maps\/[a-z0-9-]+\.jpg$/i, name+' must use a root-relative JPG path');
  assert.ok(Number.isInteger(item.width)&&item.width>0,name+' width must be positive');
  assert.ok(Number.isInteger(item.height)&&item.height>0,name+' height must be positive');
 }
});

test('floor manifest contains unique, map-scoped, pending image records',()=>{
 assert.equal(floorManifest.schemaVersion,1);
 assert.equal(floorManifest.coordinateSystem,'normalized-image-uv');
 assert.ok(Array.isArray(floorManifest.layers));
 assert.ok(floorManifest.layers.length>=24,'expected all 24 imported floor-image records');
 const names=new Set(Object.keys(basemaps.maps));
 const ids=new Set();
 for(const layer of floorManifest.layers){
  assert.ok(layer.id&&!ids.has(layer.id),'layer IDs must be present and unique');
  ids.add(layer.id);
  assert.ok(names.has(layer.map),'layer must belong to a supported map: '+layer.id);
  assert.match(layer.image,/^\/maps\/layers\/[a-z0-9-]+\.(?:webp|png)$/i,'layer image path must be safe, root-relative, and use a supported source format');
  assert.ok(['available-in-integration-package-not-committed','bundled-locally-uncommitted'].includes(layer.assetStatus),'layer asset status must describe whether the binary is bundled or local-only');
  assert.ok(Number.isInteger(layer.width)&&layer.width>0,'layer width must be positive: '+layer.id);
  assert.ok(Number.isInteger(layer.height)&&layer.height>0,'layer height must be positive: '+layer.id);
  assert.equal(layer.calibration,'PENDING','image registration must never imply coordinate calibration');
 }
});

test('layer policy explicitly forbids cross-floor routing without verified transitions',()=>{
 assert.equal(floorManifest.policy.pointCoordinatesMustBeLayerScoped,true);
 assert.equal(floorManifest.policy.neverConnectPointsAcrossLayersWithoutVerifiedVerticalTransition,true);
 assert.match(floorManifest.policy.verification,/does not verify POI coordinates or walkable paths/i);
});
