/* FTG Box PWA service worker — scoped to /FTG-BOX/. */
// OneSignal Web SDK shares this service worker registration with the FTG Box PWA.
try {
  importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
} catch (error) {
  // Keep core PWA/offline support available if the OneSignal SDK CDN is temporarily unreachable.
  console.warn("[FTG Push] OneSignal worker SDK could not be loaded:", error);
}

const CACHE_NAME = "ftg-box-shell-v3";
const APP_ROOT = "/FTG-BOX/";
const OFFLINE_URL = APP_ROOT + "offline.html";
const CORE_ASSETS = [
  APP_ROOT, OFFLINE_URL, APP_ROOT + "manifest.json",
  APP_ROOT + "icons/ftg-box.svg", APP_ROOT + "icons/icon-192.svg",
  APP_ROOT + "icons/icon-512.svg", APP_ROOT + "icons/icon-maskable-512.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS)));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("ftg-box-shell-") && key !== CACHE_NAME).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Never cache third-party video, advertising, analytics, or cross-origin requests.
  if (url.origin !== self.location.origin || !url.pathname.startsWith(APP_ROOT)) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(APP_ROOT, copy));
      }
      return response;
    }).catch(async () =>
      (await caches.match(request)) || (await caches.match(APP_ROOT)) || (await caches.match(OFFLINE_URL))
    ));
    return;
  }

  const shellPaths = [
    APP_ROOT + "manifest.json", APP_ROOT + "offline.html",
    APP_ROOT + "icons/ftg-box.svg", APP_ROOT + "icons/icon-192.svg",
    APP_ROOT + "icons/icon-512.svg", APP_ROOT + "icons/icon-maskable-512.svg"
  ];
  if (!shellPaths.includes(url.pathname)) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});