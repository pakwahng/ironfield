// Ironfield Vanguard: keeps a copy of the game so it installs like an app and opens without the internet.
// The page is fetched fresh whenever there is a connection, so updates arrive straight away.
const CACHE = 'ironfield-v1';
const FILES = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const ENGINE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const EXTRA_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => c.add(ENGINE).catch(() => {}))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // only tidy up this game's own old copies: other games on this site keep theirs
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ironfield-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url), here = new URL('./', self.location).href;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy))); }
      return res;
    }).catch(() => caches.open(CACHE).then(c => c.match('./')).then(r => r || Response.error())));
    return;
  }
  // leave everything else alone (online matches, other games)
  if (!url.href.startsWith(here) && !EXTRA_HOSTS.includes(url.hostname)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreVary: true }).then(r => r || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); e.waitUntil(c.put(req, copy)); }
    return res;
  }))));
});
