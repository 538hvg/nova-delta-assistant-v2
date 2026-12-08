import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const PIN = process.env.NOVA_RADAR_PIN || String(crypto.randomInt(0, 100000000)).padStart(8, '0');
const DATA_DIR = path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'radar-state.json');
// Six map images may each be up to 6 MiB; allow base64 + JSON overhead.
const MAX_BODY = 50 * 1024 * 1024;
let latest = null;
const clients = new Set();
const failures = new Map();

try { fs.mkdirSync(DATA_DIR, { recursive: true }); latest = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); }
catch { latest = null; }

const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml' };
function send(res, status, body, type='application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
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
    if (n.family === 'IPv4' && !n.internal) out.push('http://' + n.address + ':' + PORT);
  }
  return [...new Set(out)];
}
function broadcast(payload) {
  const line = 'data: ' + JSON.stringify(payload) + '\n\n';
  for (const res of clients) { try { res.write(line); } catch { clients.delete(res); } }
}
const server = http.createServer((req,res)=>{
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/info' && req.method === 'GET') return send(res,200,{pin:PIN,addresses:lanAddresses()});
  if (url.pathname === '/api/state' && req.method === 'GET') {
    if (!authorized(req,res,url)) return;
    return send(res,200,latest || {state:null});
  }
  if (url.pathname === '/events' && req.method === 'GET') {
    if (!authorized(req,res,url)) return;
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});
    res.write(': connected\n\n'); clients.add(res);
    req.on('close',()=>clients.delete(res)); return;
  }
  if (url.pathname === '/api/state' && req.method === 'POST') {
    if (!authorized(req,res,url)) return;
    let size=0, chunks=[];
    req.on('data',chunk=>{size+=chunk.length;if(size>MAX_BODY){send(res,413,{error:'State too large'});req.destroy();}else chunks.push(chunk)});
    req.on('end',()=>{
      try {
        const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!value || !value.state || typeof value.state !== 'object' || typeof value.sourceId !== 'string') return send(res,400,{error:'Invalid state'});
        const encoded=JSON.stringify(value);
        if (encoded.length>MAX_BODY) return send(res,413,{error:'State too large'});
        latest=value;
        fs.writeFile(STATE_FILE,JSON.stringify(value),err=>{ if(err) console.error('State persistence failed:',err.message); });
        broadcast(value);
        return send(res,200,{ok:true});
      } catch { return send(res,400,{error:'Malformed JSON'}); }
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res,405,{error:'Method not allowed'});
  const requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const file = path.resolve(ROOT, '.' + requested);
  if (!file.startsWith(ROOT + path.sep)) return send(res,403,{error:'Forbidden'});
  fs.readFile(file,(err,data)=>{
    if(err)return send(res,404,'Not found','text/plain; charset=utf-8');
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')res.end();else res.end(data);
  });
});
server.listen(PORT,'0.0.0.0',()=>{
  console.log('\nNOVA Web Radar is running.');
  console.log('Open on this PC: http://localhost:'+PORT);
  for(const address of lanAddresses())console.log('Phone / LAN: '+address);
  console.log('Pairing PIN: '+PIN);
  console.log('Keep this terminal open while syncing. Press Ctrl+C to stop.\n');
});
