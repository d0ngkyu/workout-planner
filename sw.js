const CACHE = 'wp-v6';
const FILES = ['./', 'index.html', 'src/styles.css', 'src/app.js', 'src/plan.js', 'src/exercises.js', 'src/figure.js', 'src/bodymap.js', 'src/profile.js', 'src/onboarding.js', 'src/muscle-data.js', 'src/guide-content.js', 'src/grow.js', 'src/character.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'art/armcircle/frame-1.svg', 'art/armcircle/frame-2.svg', 'art/armcircle/frame-3.svg', 'art/bridge/frame-1.svg', 'art/bridge/frame-2.svg', 'art/bridge/frame-3.svg', 'art/calfstretch/frame-1.svg', 'art/calfstretch/frame-2.svg', 'art/calfstretch/frame-3.svg', 'art/catcow/frame-1.svg', 'art/catcow/frame-2.svg', 'art/catcow/frame-3.svg', 'art/chest/frame-1.svg', 'art/chest/frame-2.svg', 'art/chest/frame-3.svg', 'art/child/frame-1.svg', 'art/child/frame-2.svg', 'art/child/frame-3.svg', 'art/hamstring/frame-1.svg', 'art/hamstring/frame-2.svg', 'art/hamstring/frame-3.svg', 'art/highknee/frame-1.svg', 'art/highknee/frame-2.svg', 'art/highknee/frame-3.svg', 'art/hipflexor/frame-1.svg', 'art/hipflexor/frame-2.svg', 'art/hipflexor/frame-3.svg', 'art/legswing/frame-1.svg', 'art/legswing/frame-2.svg', 'art/legswing/frame-3.svg', 'art/plank/frame-1.svg', 'art/plank/frame-2.svg', 'art/plank/frame-3.svg', 'art/pushup-knee/frame-1.svg', 'art/pushup-knee/frame-2.svg', 'art/pushup-knee/frame-3.svg', 'art/pushup/frame-1.svg', 'art/pushup/frame-2.svg', 'art/pushup/frame-3.svg', 'art/quadstretch/frame-1.svg', 'art/quadstretch/frame-2.svg', 'art/quadstretch/frame-3.svg', 'art/shoulder/frame-1.svg', 'art/shoulder/frame-2.svg', 'art/shoulder/frame-3.svg', 'art/squat/frame-1.svg', 'art/squat/frame-2.svg', 'art/squat/frame-3.svg', 'art/superman/frame-1.svg', 'art/superman/frame-2.svg', 'art/superman/frame-3.svg', 'art/walk/frame-1.svg', 'art/walk/frame-2.svg', 'art/walk/frame-3.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 네트워크 우선, 안 되면 저장본 (업데이트가 바로 반영되도록)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => cs[0] ? cs[0].focus() : self.clients.openWindow('./')));
});
