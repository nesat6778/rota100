// Rota 100: oyunu telefona kaydeder, internetsiz de açılmasını sağlar.
const CACHE = 'rota100-20261225152058';
const FILES = ['./', 'manifest.webmanifest', 'simge-192.png', 'simge-512.png', 'simge-apple.png'];
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const FONT = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&display=swap';

async function keep(cache, url) {
  const r = await fetch(url, { mode: 'cors', cache: 'reload' });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  await cache.put(url, r.clone());
  return r;
}

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all([...FILES, THREE].map(u => keep(c, u)));
  try {                                       // yazı tipi inmese de oyun çalışır
    const css = await (await keep(c, FONT)).text();
    const latin = css.split('/*').filter(b => b.trim().startsWith('latin')).join();
    await Promise.all([...new Set([...latin.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]))].map(u => keep(c, u)));
  } catch {}
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('rota100-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {        // önce güncel oyun; internet yoksa ya da 3 saniyede gelmezse kayıtlı oyun
    const net = fetch(e.request);
    e.waitUntil(net.then(async r => { if (r.ok && !r.redirected) { const copy = r.clone(); await (await caches.open(CACHE)).put('./', copy); } }).catch(() => {}));
    e.respondWith((async () => {
      const saved = await (await caches.open(CACHE)).match('./');
      if (!saved) return net;
      return Promise.race([net.then(r => r.ok ? r : saved), new Promise(r => setTimeout(r, 3000, saved))]).catch(() => saved);
    })());
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then(r => r || fetch(e.request)));
});
