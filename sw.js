/**
 * sw.js — Mia 3.0 Progressive Web App Service Worker (#405, #410)
 * Caches static UI shell safely while bypassing `/api/` authenticated routes.
 */
const MIA_SW_CACHE = 'mia-portal-v3.0.2';
const SHELL_ASSETS = [
  './',
  './index.html',
  './404.html',
  './styles.css',
  './redesign.css',
  './extras.css',
  './missing_features.css',
  './data.js',
  './mia_live_data.js',
  './app.js',
  './extras.js',
  './missing_features.js',
  './discord_auth.js',
  './live_db.js',
  './widgets.js',
  './manifest.json',
  './master/index.html',
  './master/master.css',
  './master/master.js',
  './assets/welcome_banner.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(MIA_SW_CACHE).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {})),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== MIA_SW_CACHE).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache authenticated API or dynamic OAuth requests
  if (url.pathname.startsWith('/api/') || url.pathname.endsWith('mia_live.json')) {
    return;
  }
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && url.origin === location.origin) {
          const copy = res.clone();
          caches.open(MIA_SW_CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req)),
  );
});
