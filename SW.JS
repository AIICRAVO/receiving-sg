const CACHE_NAME = 'materiais-offline-v1';

const ARQUIVOS_OFFLINE = [
  './',
  './index.html',
  './dados.json',
  'https://unpkg.com',
  './fotos/spool01-fotos.pdf',
  './packing-lists/PL-P84-001.pdf'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ARQUIVOS_OFFLINE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => key !== CACHE_NAME && caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
