import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { validateLayerManifest } from './layer-manifest-validation.mjs';
import { acceptTelemetryUpdate } from './telemetry-ordering.mjs';
import { inspectImageAsset } from './asset-integrity.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const PIN = process.env.NOVA_RADAR_PIN || String(crypto.randomInt(0, 100000000)).padStart(8, '0');
const DATA_DIR = process.env.NOVA_RADAR_DATA_DIR || path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'radar-state.json');
// Six 6 MiB images plus base64 and JSON overhead.
const MAX_BODY = 50 * 1024 * 1024;
const MAX_SOURCE_ID = 128;
let latest = null;
let revision = 0;
let persistQueue = Promise.resolve();
const clients = new Set();
const failures = new Map();
const telemetryRates = new Map();
const latestTelemetryBySource = new Map();
let listenPort = PORT;

try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  latest = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  revision = Number.isSafeInteger(latest?.revision) ? latest.revision : 0;
} catch { latest = null; revision = 0; }

const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.webp':'image/webp' };
function send(res, status, body, type='application/json; charset=utf-8') {
  if (res.headersSent || res.destroyed) return;
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}
function isLoopbackAddress(address) {
  const normalized = String(address || '').replace(/^::ffff:/i, '');
  return normalized === '127.0.0.1' || normalized === '::1' || normalized.startsWith('127.');
}
function isLocalRequest(req) {
  return isLoopbackAddress(req.socket.remoteAddress);
}
function authorized(req, res, url) {
  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const f = failures.get(ip);
  if (f && f.until > now && f.count >= 20) { send(res, 429, {error:'Too many attempts'}); return false; }
  if (url.searchParams.get('pin') !== PIN) {
    const entry = f && f.until > now ? f : {count:0,until:now+60000};
    entry.count++; failures.set(ip, entry);
    send(res, 403, {error:'Invalid pairing code'}); return false;
  }
  failures.delete(ip); return true;
}
function lanAddresses() {
  const out=[];
  for (const list of Object.values(os.networkInterfaces())) for (const n of list || []) {
    if (n.family === 'IPv4' && !n.internal) out.push('http://' + n.address + ':' + listenPort);
  }
  return [...new Set(out)];
}
function broadcast(payload) {
  const line = 'id: ' + payload.revision + '\ndata: ' + JSON.stringify(payload) + '\n\n';
  for (const res of clients) {
    try { if (!res.write(line)) res.once('drain', () => {}); }
    catch { clients.delete(res); try { res.end(); } catch {} }
  }
}
async function persist(value) {
  const temp = STATE_FILE + '.' + process.pid + '.tmp';
  await fs.promises.writeFile(temp, JSON.stringify(value), { encoding:'utf8', mode:0o600 });
  await fs.promises.rename(temp, STATE_FILE);
}
const allowedMaps = new Set(['零号大坝','长弓溪谷','巴克什','航天基地','潮汐监狱','AZ3核电站']);
const mapManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', 'manifest.json'), 'utf8'));
const bundledMapFiles = Object.fromEntries(Object.entries(mapManifest.maps || {})
  .filter(([name, entry]) => allowedMaps.has(name) && typeof entry?.image === 'string' &&
    entry.image.startsWith('/maps/') && path.basename(entry.image) === entry.image.slice('/maps/'.length))
  .map(([name, entry]) => [name, path.basename(entry.image)]));
const layerManifest = validateLayerManifest(JSON.parse(fs.readFileSync(path.join(ROOT, 'maps', 'layers.manifest.json'), 'utf8')), allowedMaps);
const layerById = new Map((layerManifest.layers || []).map(layer => [layer.id, layer]));
const allowedPointTypes = new Set(['loot','key','extract','spawn','landmark']);
function validImageCoordinateKey(value) {
  return value == null || (typeof value === 'string' && value.length <= 2048);
}

function validRouteGraph(graph,mapName) {
  if (!graph || typeof graph !== 'object' || Array.isArray(graph) ||
      graph.schemaVersion !== 1 || graph.coordinateSystem !== 'normalized-image-uv' ||
      graph.map !== mapName || !allowedMaps.has(graph.map) ||
      (!['normal','confidential','classified','supercritical'].includes(graph.mode) || (graph.mode === 'supercritical' && mapName !== 'AZ3核电站')) ||
      typeof graph.season !== 'string' || !graph.season.trim() || graph.season.length > 64 ||
      !graph.coordinateImageKeys || typeof graph.coordinateImageKeys !== 'object' || Array.isArray(graph.coordinateImageKeys) ||
      !Array.isArray(graph.nodes) || graph.nodes.length < 1 || graph.nodes.length > 20000 ||
      !Array.isArray(graph.edges) || graph.edges.length > 60000 ||
      (graph.updatedAt != null && (!Number.isFinite(graph.updatedAt) || graph.updatedAt < 0))) return false;
  for (const [layer,key] of Object.entries(graph.coordinateImageKeys)) {
    if (layer.length > 128 || typeof key !== 'string' || !key || key.length > 2048) return false;
  }
  const nodes = new Map();
  for (const node of graph.nodes) {
    if (!node || typeof node !== 'object' || Array.isArray(node) ||
        typeof node.id !== 'string' || !node.id || node.id.length > 128 || nodes.has(node.id) ||
        !Number.isFinite(node.x) || node.x < 0 || node.x > 1 ||
        !Number.isFinite(node.y) || node.y < 0 || node.y > 1 ||
        (node.layerId != null && (typeof node.layerId !== 'string' || node.layerId.length > 128)) ||
        typeof node.coordinateImageKey !== 'string' || !node.coordinateImageKey || node.coordinateImageKey.length > 2048 ||
        typeof node.source !== 'string' || !node.source.trim() || node.source.length > 500 ||
        (node.updatedAt != null && (!Number.isFinite(node.updatedAt) || node.updatedAt < 0)) ||
        graph.coordinateImageKeys[node.layerId || ''] !== node.coordinateImageKey ||
        (node.layerId != null && node.layerId !== '' && layerById.get(node.layerId)?.map !== mapName)) return false;
    nodes.set(node.id,node);
  }
  const edgeIds = new Set();
  for (const edge of graph.edges) {
    if (!edge || typeof edge !== 'object' || Array.isArray(edge) ||
        typeof edge.id !== 'string' || !edge.id || edge.id.length > 128 || edgeIds.has(edge.id) ||
        typeof edge.from !== 'string' || typeof edge.to !== 'string' || edge.from === edge.to ||
        !nodes.has(edge.from) || !nodes.has(edge.to) || !['walk','transition'].includes(edge.kind) ||
        typeof edge.verified !== 'boolean' || !Number.isFinite(edge.cost) || edge.cost <= 0 || edge.cost > 100000 ||
        (edge.terrainPenalty != null && (!Number.isFinite(edge.terrainPenalty) || edge.terrainPenalty < 0 || edge.terrainPenalty > 100000)) ||
        (edge.dangerPenalty != null && (!Number.isFinite(edge.dangerPenalty) || edge.dangerPenalty < 0 || edge.dangerPenalty > 100000)) ||
        (edge.oneWay != null && typeof edge.oneWay !== 'boolean') ||
        (edge.updatedAt != null && (!Number.isFinite(edge.updatedAt) || edge.updatedAt < 0))) return false;
    const from = nodes.get(edge.from), to = nodes.get(edge.to);
    const sameLayer = (from.layerId || '') === (to.layerId || '');
    if ((sameLayer && edge.kind !== 'walk') || (!sameLayer && (edge.kind !== 'transition' || edge.verified !== true))) return false;
    if (sameLayer && edge.cost + (edge.terrainPenalty || 0) + (edge.dangerPenalty || 0) + 1e-9 < Math.hypot(from.x-to.x,from.y-to.y)) return false;
    edgeIds.add(edge.id);
  }
  if (graph.edgeTombstones != null) {
    if (!Array.isArray(graph.edgeTombstones) || graph.edgeTombstones.length > 60000) return false;
    const tombstoneIds = new Set();
    for (const item of graph.edgeTombstones) {
      if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 128 ||
          !Number.isFinite(item.deletedAt) || item.deletedAt < 0 || tombstoneIds.has(item.id)) return false;
      tombstoneIds.add(item.id);
    }
  }
  return true;
}

function validWorkspace(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state) ||
      !allowedMaps.has(state.map || '零号大坝') ||
      !state.maps || typeof state.maps !== 'object' || Array.isArray(state.maps)) return false;
  const entries = Object.entries(state.maps);
  if (entries.length > allowedMaps.size) return false;
  return entries.every(([name, map]) => {
    if (!allowedMaps.has(name) || !map || typeof map !== 'object' ||
        !Array.isArray(map.points) || map.points.length > 2000 ||
        !Array.isArray(map.route) || map.route.length > 2000 ||
        (map.layerId != null && map.layerId !== '' && (typeof map.layerId !== 'string' || layerById.get(map.layerId)?.map !== name))) return false;
    if (!map.points.every(point => point && typeof point.id === 'string' &&
        point.id.length > 0 && point.id.length <= 128 &&
        typeof point.name === 'string' && point.name.length <= 160 &&
        allowedPointTypes.has(point.type) &&
        Number.isFinite(point.x) && point.x >= 0 && point.x <= 1 &&
        Number.isFinite(point.y) && point.y >= 0 && point.y <= 1 &&
        validImageCoordinateKey(point.coordinateImageKey) &&
        (point.mode == null || ['all','normal','confidential','classified','supercritical'].includes(point.mode)) &&
        (point.mode !== 'supercritical' || name === 'AZ3核电站') &&
        (point.floor == null || (typeof point.floor === 'string' && point.floor.length <= 80)) &&
        (point.layerId == null || point.layerId === '' || (typeof point.layerId === 'string' && point.layerId.length > 0 && point.layerId.length <= 128 &&
          layerById.get(point.layerId)?.map === name)) &&
        (point.subtype == null || (typeof point.subtype === 'string' && point.subtype.length <= 120)) &&
        (point.condition == null || (typeof point.condition === 'string' && point.condition.length <= 240)) &&
        (point.source == null || (typeof point.source === 'string' && point.source.length <= 500)) &&
        (point.verification == null || ['unverified','community','verified'].includes(point.verification)) &&
        (point.category == null || ['valuable','card','outdoor','other'].includes(point.category)) &&
        (point.spawnBehavior == null || ['fixed','random','chance','unknown'].includes(point.spawnBehavior)) &&
        (point.updatedAt == null || (Number.isFinite(point.updatedAt) && point.updatedAt >= 0)))) return false;
    const pointIds = new Set();
    for (const point of map.points) { if (pointIds.has(point.id)) return false; pointIds.add(point.id); }
    if (map.pointTombstones != null) {
      if (!Array.isArray(map.pointTombstones) || map.pointTombstones.length > 12000) return false;
      const tombstoneIds = new Set();
      for (const item of map.pointTombstones) {
        if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 128 ||
            !Number.isFinite(item.deletedAt) || item.deletedAt < 0 || tombstoneIds.has(item.id)) return false;
        tombstoneIds.add(item.id);
      }
    }
    if (!map.route.every(id => typeof id === 'string' && id.length <= 128 && pointIds.has(id))) return false;
    if (map.routePath != null && (!Array.isArray(map.routePath) || map.routePath.length > 20000 || !map.routePath.every(id => typeof id === 'string' && pointIds.has(id)))) return false;
    if (map.visitedPointIds != null && (!Array.isArray(map.visitedPointIds) || map.visitedPointIds.length > 2000 || new Set(map.visitedPointIds).size !== map.visitedPointIds.length || !map.visitedPointIds.every(id => typeof id === 'string' && pointIds.has(id)))) return false;
    const routeLayers = new Set(map.route.map(id => map.points.find(point => point.id === id)?.layerId || ''));
    const routePathLayers = new Set((map.routePath || []).map(id => map.points.find(point => point.id === id)?.layerId || ''));
    const requiresVerifiedGraph = routeLayers.size > 1 || routePathLayers.size > 1;
    if (map.transitions != null) {
      if (!Array.isArray(map.transitions) || map.transitions.length > 1000) return false;
      const pointById = new Map(map.points.map(point => [point.id, point]));
      const transitionIds = new Set();
      for (const transition of map.transitions) {
        if (!transition || typeof transition.id !== 'string' || !transition.id || transition.id.length > 128 ||
            transitionIds.has(transition.id) || typeof transition.from !== 'string' || typeof transition.to !== 'string' ||
            transition.from === transition.to || typeof transition.verified !== 'boolean' ||
            (transition.kind != null && !['stairs','elevator','ladder','passage','other'].includes(transition.kind)) ||
            (transition.updatedAt != null && (!Number.isFinite(transition.updatedAt) || transition.updatedAt < 0)) ||
            !Number.isFinite(transition.cost) || transition.cost < 0 || transition.cost > 100000) return false;
        const from = pointById.get(transition.from), to = pointById.get(transition.to);
        const fromLayer = from?.layerId == null ? '' : from.layerId, toLayer = to?.layerId == null ? '' : to.layerId;
        const validTransitionLayer = id => !id || (layerById.get(id)?.map === name && layerById.get(id)?.floor !== '总览' && layerById.get(id)?.building !== '全图总览' && layerById.get(id)?.kind !== 'overview');
        if (!from || !to || typeof fromLayer !== 'string' || typeof toLayer !== 'string' || fromLayer === toLayer ||
            !validTransitionLayer(fromLayer) || !validTransitionLayer(toLayer)) return false;
        transitionIds.add(transition.id);
      }
      if (map.transitionTombstones != null) {
        if (!Array.isArray(map.transitionTombstones) || map.transitionTombstones.length > 12000) return false;
        const tombstoneIds = new Set();
        for (const item of map.transitionTombstones) {
          if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 128 ||
              !Number.isFinite(item.deletedAt) || item.deletedAt < 0 || tombstoneIds.has(item.id)) return false;
          tombstoneIds.add(item.id);
        }
      }
    }
    if (map.routeGraphs != null) {
      if (!Array.isArray(map.routeGraphs) || map.routeGraphs.length > 18) return false;
      const graphKeys = new Set();
      for (const graph of map.routeGraphs) {
        if (!validRouteGraph(graph,name)) return false;
        const key = graph.mode + '::' + graph.season;
        if (graphKeys.has(key)) return false;
        graphKeys.add(key);
      }
    }
    if (map.pendingRouteGraphEdges != null) {
      if (!Array.isArray(map.pendingRouteGraphEdges) || map.pendingRouteGraphEdges.length > 60000) return false;
      const pendingKeys = new Set();
      for (const item of map.pendingRouteGraphEdges) {
        const graph = (map.routeGraphs || []).find(candidate => candidate.map === name && candidate.mode === item?.mode && candidate.season === item?.season);
        const edge = item?.edge;
        const key = item?.mode + '::' + item?.season + '::' + edge?.id;
        if (!item || typeof item !== 'object' || Array.isArray(item) || !graph || typeof item.mode !== 'string' || typeof item.season !== 'string' ||
            !edge || typeof edge.id !== 'string' || !edge.id || edge.id.length > 128 ||
            typeof edge.from !== 'string' || typeof edge.to !== 'string' || !edge.from || !edge.to || edge.from === edge.to ||
            !['walk','transition'].includes(edge.kind) || typeof edge.verified !== 'boolean' ||
            !Number.isFinite(edge.cost) || edge.cost <= 0 || edge.cost > 100000 || pendingKeys.has(key)) return false;
        pendingKeys.add(key);
      }
    }
    if (requiresVerifiedGraph) {
      if (!map.routePath?.length) return false;
      const routePathIds = map.routePath;
      const pathGraphs = (map.routeGraphs || []).filter(graph => graph.map === name &&
        (!map.raidContext || (graph.mode === map.raidContext.mode && graph.season === map.raidContext.season)) &&
        routePathIds.every(id => graph.nodes.some(node => node.id === id)));
      const hasVerifiedPath = pathGraphs.some(graph => {
        const nodes = new Map(graph.nodes.map(node => [node.id,node]));
        const points = new Map(map.points.map(point => [point.id,point]));
        for (const id of routePathIds) {
          const node = nodes.get(id), point = points.get(id);
          if (!node || !point || point.verification !== 'verified' || (point.layerId || '') !== (node.layerId || '') ||
              point.x !== node.x || point.y !== node.y || point.coordinateImageKey !== node.coordinateImageKey) return false;
        }
        const edgeExists = (from,to) => graph.edges.some(edge => edge.verified === true &&
          ((edge.from === from && edge.to === to) || (edge.from === to && edge.to === from && edge.oneWay !== true)));
        for (let i=1;i<routePathIds.length;i++) if (!edgeExists(routePathIds[i-1],routePathIds[i])) return false;
        let last = -1;
        for (const id of map.route) { const index = routePathIds.indexOf(id); if (index <= last) return false; last = index; }
        return true;
      });
      if (!hasVerifiedPath) return false;
    }
    if (map.player != null && (!Number.isFinite(map.player.x) || map.player.x < 0 || map.player.x > 1 ||
        !Number.isFinite(map.player.y) || map.player.y < 0 || map.player.y > 1 ||
        !validImageCoordinateKey(map.player.coordinateImageKey) ||
        (map.player.layerId != null && map.player.layerId !== '' && (typeof map.player.layerId !== 'string' || layerById.get(map.player.layerId)?.map !== name)))) return false;
    return map.image == null || typeof map.image === 'string';
  });
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0, tooLarge = false;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) { tooLarge = true; chunks.length = 0; }
      else if (!tooLarge) chunks.push(chunk);
    });
    req.on('end', () => tooLarge ? reject(Object.assign(new Error('State too large'), {status:413})) : resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
const server = http.createServer(async (req,res)=>{
  let url;
  try { url = new URL(req.url, 'http://localhost'); }
  catch { return send(res,400,{error:'Invalid URL'}); }

  if (url.pathname === '/api/map-assets' && req.method === 'GET') {
    const maps = Object.entries(bundledMapFiles).map(([name, filename]) => {
      const assetPath = path.join(ROOT, 'maps', filename);
      const entry = mapManifest.maps?.[name];
      try {
        const stat = fs.statSync(assetPath);
        if (!stat.isFile()) throw new Error('Basemap asset is not a regular file');
        const inspected = inspectImageAsset(fs.readFileSync(assetPath), filename, entry || {});
        const integrity = inspected.integrity;
        const hashPinned = typeof entry?.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(entry.sha256);
        const integrityStatus = !hashPinned ? 'unverified' : (!inspected.sizeMatches || !inspected.hashMatches ? 'mismatch' : 'verified');
        return {
          name, path:'/maps/' + filename, available:integrity,
          integrity:integrityStatus, bytes:stat.size,
          width:inspected.width, height:inspected.height, sha256:inspected.sha256
        };
      } catch {
        return {name, path:'/maps/' + filename, available:false, integrity:'missing-or-invalid', bytes:0, width:entry?.width ?? null, height:entry?.height ?? null, sha256:null};
      }
    });
    return send(res,200,{maps,available:maps.filter(item=>item.available).length,total:maps.length});
  }
  if (url.pathname === '/api/layer-assets' && req.method === 'GET') {
    const layers = (layerManifest.layers || []).map(layer => {
      const filename = path.basename(layer.image || '');
      const safe = typeof layer.image === 'string' && layer.image.startsWith('/maps/layers/') && filename === layer.image.slice('/maps/layers/'.length);
      const assetPath = safe ? path.join(ROOT, 'maps', 'layers', filename) : '';
      try {
        const stat = fs.statSync(assetPath);
        if (!safe || !stat.isFile()) throw new Error('Layer asset is not a regular file');
        const inspected = inspectImageAsset(fs.readFileSync(assetPath), filename, layer);
        const integrity = inspected.integrity;
        const hashPinned = typeof layer.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(layer.sha256);
        const integrityStatus = !hashPinned ? 'unverified' : (!inspected.sizeMatches || !inspected.hashMatches ? 'mismatch' : 'verified');
        return {id:layer.id,map:layer.map,path:layer.image,available:integrity,integrity:integrityStatus,bytes:stat.size,width:inspected.width,height:inspected.height,sha256:inspected.sha256,calibration:layer.calibration};
      } catch {
        return {id:layer.id,map:layer.map,path:layer.image,available:false,integrity:'missing-or-invalid',bytes:0,width:layer.width,height:layer.height,sha256:null,calibration:layer.calibration};
      }
    });
    return send(res,200,{layers,available:layers.filter(item=>item.available).length,total:layers.length});
  }
  if (url.pathname === '/api/info' && req.method === 'GET') return send(res,200,{...(isLocalRequest(req) ? {pin:PIN} : {}),addresses:lanAddresses()});
  if (url.pathname === '/api/state' && req.method === 'GET') {
    if (!authorized(req,res,url)) return;
    return send(res,200,latest || {state:null,revision});
  }
  if (url.pathname === '/api/telemetry' && req.method === 'POST') {
    if (!authorized(req,res,url)) return;
    const ip = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const rate = telemetryRates.get(ip) || { window: now, count: 0 };
    if (now - rate.window >= 1000) { rate.window = now; rate.count = 0; }
    rate.count++;
    telemetryRates.set(ip, rate);
    if (rate.count > 12) return send(res,429,{error:'Telemetry rate limit'});
    try {
      const value = JSON.parse(await readBody(req));
      const isLost = value?.type === 'telemetry_lost';
      const validIdentity = value && allowedMaps.has(value.map) &&
        typeof value.sourceId === 'string' && value.sourceId.length > 0 &&
        value.sourceId.length <= MAX_SOURCE_ID;
      const validLayer = value?.layerId == null || value.layerId === '' ||
        (typeof value.layerId === 'string' && value.layerId.length <= 128 && layerById.get(value.layerId)?.map === value.map);
      const validPosition = validLayer && (isLost || (
        typeof value?.coordinateImageKey === 'string' && value.coordinateImageKey.length > 0 && validImageCoordinateKey(value.coordinateImageKey) &&
        Number.isFinite(value?.x) && value.x >= 0 && value.x <= 1 &&
        Number.isFinite(value?.y) && value.y >= 0 && value.y <= 1 &&
        Number.isFinite(value?.confidence) && value.confidence >= 0 && value.confidence <= 1 &&
        (value.heading == null || (Number.isFinite(value.heading) && value.heading >= 0 && value.heading < 360))
      ));
      if (!validIdentity || !validPosition || (value.type != null && !isLost)) {
        return send(res,400,{error:'Invalid telemetry'});
      }
      const capturedAt = value.capturedAt;
      // Require a real capture timestamp and reject frames older than the phone's
      // live-marker freshness window before they enter per-source ordering or SSE.
      if (!Number.isFinite(capturedAt)) return send(res,400,{error:'Telemetry timestamp is required'});
      if (capturedAt > now + 1000) return send(res,400,{error:'Telemetry timestamp is in the future'});
      if (now - capturedAt > 1800) return send(res,400,{error:'Telemetry timestamp is stale'});
      const sourceKey = JSON.stringify([value.map,value.sourceId]);
      const telemetry = isLost
        ? {type:'telemetry_lost',map:value.map,layerId:value.layerId||'',sourceId:value.sourceId,capturedAt,receivedAt:now}
        : {type:'telemetry',map:value.map,layerId:value.layerId||'',x:value.x,y:value.y,coordinateImageKey:value.coordinateImageKey,confidence:value.confidence,heading:value.heading ?? null,sourceId:value.sourceId,capturedAt,receivedAt:now};
      // Async request bodies can finish out of order. Apply one monotonic gate
      // to both position and loss events before storing or broadcasting them.
      if (!acceptTelemetryUpdate(latestTelemetryBySource,sourceKey,capturedAt,now,telemetry,256)) {
        return send(res,200,{ok:true,ignored:true,receivedAt:now});
      }
      const line = 'id: telemetry-' + now + '\ndata: ' + JSON.stringify(telemetry) + '\n\n';
      for (const client of clients) {
        try { client.write(line); } catch { clients.delete(client); try { client.end(); } catch {} }
      }
      return send(res,200,{ok:true,receivedAt:now});
    } catch (err) {
      if (err.status === 413) return send(res,413,{error:'Telemetry too large'});
      if (err instanceof SyntaxError) return send(res,400,{error:'Malformed JSON'});
      return send(res,500,{error:'Telemetry failed'});
    }
  }
  if (url.pathname === '/events' && req.method === 'GET') {
    if (!authorized(req,res,url)) return;
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
    res.write('retry: 2000\n');
    res.write(': connected\n\n');
    clients.add(res);
    // Every connection (including automatic EventSource reconnects) receives a
    // workspace snapshot plus each still-fresh source's latest live telemetry.
    if (latest) res.write('id: ' + revision + '\ndata: ' + JSON.stringify(latest) + '\n\n');
    const now = Date.now();
    for (const [key, entry] of latestTelemetryBySource) {
      if (!entry?.payload || !Number.isFinite(entry.capturedAt)) continue;
      const age = now - (Number.isFinite(entry.receivedAt) ? entry.receivedAt : entry.capturedAt);
      if (age < 0 || age > 1800) continue;
      res.write('id: telemetry-replay-' + entry.capturedAt + '-' + Buffer.from(key).toString('hex').slice(0,24) + '\ndata: ' + JSON.stringify(entry.payload) + '\n\n');
    }
    res.on('close',()=>clients.delete(res));
    return;
  }
  if (url.pathname === '/api/state' && req.method === 'POST') {
    if (!authorized(req,res,url)) return;
    try {
      const raw = await readBody(req);
      const value = JSON.parse(raw);
      if (!value || !validWorkspace(value.state) ||
          typeof value.sourceId !== 'string' || value.sourceId.length < 1 || value.sourceId.length > MAX_SOURCE_ID) {
        return send(res,400,{error:'Invalid state'});
      }
      if (Buffer.byteLength(JSON.stringify(value),'utf8') > MAX_BODY) return send(res,413,{error:'State too large'});
      // Compare the client's last observed revision inside the serialized write queue.
      // This prevents a delayed whole-workspace snapshot from overwriting newer data.
      if (value.baseRevision === undefined) {
        return send(res,400,{error:'Client update required',code:'BASE_REVISION_REQUIRED'});
      }
      if (!Number.isSafeInteger(value.baseRevision) || value.baseRevision < 0) {
        return send(res,400,{error:'Invalid base revision'});
      }
      const save = persistQueue.catch(() => {}).then(async () => {
        if (value.baseRevision !== revision) {
          return {conflict:true,latest};
        }
        const next = {...value, revision: revision + 1, updatedAt: Date.now()};
        await persist(next);
        revision = next.revision;
        latest = next;
        broadcast(next);
        return {conflict:false,revision:next.revision};
      });
      persistQueue = save;
      const result = await save;
      if (result.conflict) return send(res,409,{error:'Revision conflict',latest:result.latest || {state:null,revision}});
      return send(res,200,{ok:true,revision:result.revision});
    } catch (err) {
      if (err.status === 413) return send(res,413,{error:'State too large'});
      if (err instanceof SyntaxError) return send(res,400,{error:'Malformed JSON'});
      console.error('State save failed:',err.message);
      return send(res,500,{error:'Could not persist state'});
    }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res,405,{error:'Method not allowed'});
  let requested;
  try { requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname); }
  catch { return send(res,400,'Bad path','text/plain; charset=utf-8'); }
  const file = path.resolve(ROOT, '.' + requested);
  if (!file.startsWith(ROOT + path.sep)) return send(res,403,{error:'Forbidden'});
  fs.readFile(file,(err,data)=>{
    if(err)return send(res,404,'Not found','text/plain; charset=utf-8');
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':path.basename(file)==='index.html'?'no-store':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();else res.end(data);
  });
});
const heartbeat = setInterval(() => {
  for (const res of clients) {
    try { res.write(': heartbeat\n\n'); }
    catch { clients.delete(res); try { res.end(); } catch {} }
  }
}, 25000);
heartbeat.unref();
server.listen(PORT,'0.0.0.0',()=>{
  listenPort = server.address().port;
  console.log('\nNOVA Web Radar is running.');
  console.log('Open on this PC: http://localhost:'+listenPort);
  for(const address of lanAddresses())console.log('Phone / LAN: '+address);
  console.log('Pairing PIN: '+PIN);
  console.log('Keep this terminal open while syncing. Press Ctrl+C to stop.\n');
});
