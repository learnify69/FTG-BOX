/* FTG Box PWA service worker — scoped to /FTG-BOX/. */
const CACHE_NAME = "ftg-box-shell-v15";
const APP_ROOT = "/FTG-BOX/";
const OFFLINE_URL = APP_ROOT + "offline.html";
const CORE_ASSETS = [
  APP_ROOT, OFFLINE_URL, APP_ROOT + "manifest.json",
  APP_ROOT + "icons/ftg-box.svg", APP_ROOT + "icons/icon-192.svg",
  APP_ROOT + "icons/icon-512.svg", APP_ROOT + "icons/icon-maskable-512.svg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // These two documents are the minimum viable online/offline shell.
    await cache.add(APP_ROOT);
    await cache.add(OFFLINE_URL);

    // Optional shell assets must not prevent service-worker installation.
    await Promise.allSettled(
      CORE_ASSETS.filter(url => url !== APP_ROOT && url !== OFFLINE_URL)
        .map(url => cache.add(url))
    );
  })());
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

// Push notification receiver. A push provider/server must still send subscribed messages.
self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = payload.title || "FTG Box";
  const options = {
    body: payload.body || "There is something new on FTG Box.",
    icon: APP_ROOT + "icons/icon-192.svg",
    badge: APP_ROOT + "icons/icon-192.svg",
    tag: payload.tag || "ftg-box-update",
    renotify: Boolean(payload.renotify),
    data: { url: payload.url || APP_ROOT }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(
    event.notification.data && event.notification.data.url
      ? event.notification.data.url
      : APP_ROOT,
    self.location.origin
  );

  // Keep notification clicks inside the FTG Box origin and app scope.
  if (target.origin !== self.location.origin || !target.pathname.startsWith(APP_ROOT)) {
    target.href = new URL(APP_ROOT, self.location.origin).href;
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin + APP_ROOT) && "focus" in client) {
        await client.navigate(target.href);
        return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});
