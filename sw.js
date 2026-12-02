/* FTG Box PWA service worker — scoped to /FTG-BOX/ */
const CACHE_NAME = 'ftg-box-shell-v1';
const APP_ROOT = '/FTG-BOX/';
const OFFLINE_URL = APP_ROOT + 'offline.html';
const CORE_ASSETS = [
  APP_ROOT,
  OFFLINE_URL,
  APP_ROOT + 'manifest.json',
  APP_ROOT + 'icons/ftg-box.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      // On updates, wait until the user chooses Update in the app.
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('ftg-box-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never cache third-party video, advertising, analytics, or cross-origin requests.
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(APP_ROOT)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(APP_ROOT, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match(APP_ROOT)) || (await caches.match(OFFLINE_URL))
      )
    );
    return;
  }

  // Cache only the PWA shell assets. Do not cache dynamic HTML subresources or media.
  const isShellAsset = url.pathname === APP_ROOT + 'manifest.json' ||
    url.pathname === APP_ROOT + 'icons/ftg-box.svg' ||
    url.pathname === OFFLINE_URL;
  if (!isShellAsset) return;

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
