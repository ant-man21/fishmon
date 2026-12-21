// Offline play. The build fills in FILES (every file of this version) and VERSION.
const VERSION = 'fishmon-__VERSION__', FILES = __FILES__;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fishmon-') && k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('v')) return; // ?v= is the update check
  if (e.request.mode === 'navigate') {
    // newest page first, but do not make anyone wait on a bad connection
    const slow = new Promise((_, no) => setTimeout(no, 3000));
    e.respondWith(Promise.race([fetch(e.request), slow]).catch(() => caches.match('./index.html')).then((r) => r || fetch(e.request)));
  } else e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
