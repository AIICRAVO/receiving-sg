// ══════════════════════════════════════════════
//  Wareflow · Material Receiving · Service Worker
//  v3.0 — Cache-first with network fallback
// ══════════════════════════════════════════════

const CACHE_VERSION = 'wareflow-v3';
const CACHE_NAME    = `${CACHE_VERSION}`;

// Core app shell — always cached on install
const APP_SHELL = [
  './',
  './index.html',
  './dados.json',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js'
];

// ── INSTALL: pre-cache the app shell ──
self.addEventListener('install', event => {
  console.log('[SW] Installing Wareflow SW...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => {
        console.log('[SW] App shell cached.');
        return self.skipWaiting();
      })
  );
});

// ── ACTIVATE: clean up old caches ──
self.addEventListener('activate', event => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => {
            console.log('[SW] Deleting old cache:', key);
            return caches.delete(key);
          })
      )
    ).then(() => {
      console.log('[SW] Activated. Claiming clients.');
      return self.clients.claim();
    })
  );
});

// ── FETCH: cache-first strategy with network fallback ──
self.addEventListener('fetch', event => {
  // Skip non-GET and chrome-extension requests
  if (event.request.method !== 'GET') return;
  if (event.request.url.startsWith('chrome-extension')) return;

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        // Return cache immediately, then refresh in background
        const fetchPromise = fetch(event.request)
          .then(networkResponse => {
            if (networkResponse && networkResponse.ok) {
              caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, networkResponse.clone());
              });
            }
            return networkResponse;
          })
          .catch(() => null);

        return cachedResponse;
      }

      // Not in cache — fetch from network and cache it
      return fetch(event.request)
        .then(networkResponse => {
          if (!networkResponse || !networkResponse.ok) return networkResponse;
          // Cache PDFs and images dynamically
          const url = event.request.url;
          const shouldCache = url.includes('/fotos/') || url.includes('/packing-lists/');
          if (shouldCache) {
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, networkResponse.clone());
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Offline fallback for navigation requests
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503 });
        });
    })
  );
});
