/* ALVVO showroom: every file is cached on first open, so the deck plays with no signal in the hall. */
const V='show-v1';
const FILES=['./','index.html','ink.js','qr-wa.svg','manifest.webmanifest','../blob.webp','../obj-00.webp','../work-chimera-full.webp','../favicon-blob.png',
 's/olh-phone.webp','s/gh-phone.webp','s/mw-phone.webp','s/fizzy-phone.webp',
 'm/bot-ar.mp4','m/websites.mp4','m/sizzle.mp4','m/gh-podium.mp4','m/mw.mp4','m/toons.mp4','m/quality.mp4','m/mutrah.mp4','m/knowledge.mp4'];
let ready=false;
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);
  for(const f of FILES){try{const r=await fetch(f,{cache:'no-cache'});if(r.ok)await c.put(f,r);}catch(_){}}
  ready=true;self.skipWaiting();const cs=await self.clients.matchAll({includeUncontrolled:true});cs.forEach(cl=>cl.postMessage('ready'));})());});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V)await caches.delete(k);await self.clients.claim();})());});
self.addEventListener('message',async e=>{if(e.data==='check'){const c=await caches.open(V);const all=await Promise.all(FILES.map(f=>c.match(f)));if(all.every(Boolean))e.source.postMessage('ready');}});
/* videos ask for byte ranges: answer them from the cached file */
async function ranged(req,res){const h=req.headers.get('range');if(!h||!res)return res;const buf=await res.arrayBuffer();const m=/bytes=(\d+)-(\d*)/.exec(h);
  const a=+m[1],b=m[2]?+m[2]:buf.byteLength-1;return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Range':`bytes ${a}-${b}/${buf.byteLength}`,'Accept-Ranges':'bytes','Content-Length':b-a+1,'Content-Type':res.headers.get('Content-Type')||'video/mp4'}});}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;
  e.respondWith((async()=>{const c=await caches.open(V);const hit=await c.match(req.url,{ignoreSearch:true});
    if(hit)return ranged(req,hit);
    try{const r=await fetch(req);if(r.ok&&(req.url.includes('fonts.g')||new URL(req.url).origin===location.origin))c.put(req.url,r.clone());return r;}
    catch(_){const f=await c.match('index.html');return f||Response.error();}})());});
