// Version à incrémenter à CHAQUE livraison touchant un fichier statique
const CACHE_NAME = 'liste_course-cache-v1';
const SHELL = ['./', './index.html', './style.css', './app.js', './manifest.json'];
const STATIC = ['./icon192.png', './icon512.png'];
const SHELL_URLS = SHELL.map((a) => new URL(a, self.location).href);

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll([...SHELL, ...STATIC])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([
    clients.claim(),
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  ]));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // Network-first : HTML/JS/CSS/manifest
  if (request.mode === 'navigate' || SHELL_URLS.includes(request.url)) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' }).then((r) => {
        const copy = r.clone();
        caches.open(CACHE_NAME).then((c) => c.put(request, copy));
        return r;
      }).catch(() => caches.match(request).then((m) => m || caches.match('./index.html')))
    );
    return;
  }
  // Cache-first : icônes et assets stables
  event.respondWith(caches.match(request).then((c) => c || fetch(request)));
});
