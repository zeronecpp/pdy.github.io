const CACHE_NAME = 'paldea-pokedex-hd-v1';

self.addEventListener('install', event => {
  const files = ['config.js', 'quest.css', 'quest.js', 'bank.js', 'ball.svg', 'title.svg',
    'primary.svg', 'junior.svg', 'gift.svg', 'flame.svg', 'valley.webp', 'storm.webp'];
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(['./', './images/hd/25.bin', ...files.map(file => './words/' + file)]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for on-demand HD .bin artwork files
  if (url.pathname.includes('/images/hd/') && url.pathname.endsWith('.bin')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(req).then(cached => {
          if (cached) return cached;
          return fetch(req).then(res => {
            if (res && res.ok) {
              cache.put(req, res.clone());
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // Network-first for HTML and the vocabulary feature so GitHub Pages updates apply immediately
  if (url.pathname.includes('/words/') || req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      }).catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (url.pathname.endsWith('/index.html')) return caches.match('./');
        return Response.error();
      })
    );
  }
});
