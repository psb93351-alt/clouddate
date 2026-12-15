/* 구름데이트 오프라인 캐시: 앱 화면 파일을 저장해 두고, 인터넷이 없어도 열리게 함 */
const VER = 'clouddate-v14';
const SHELL = ['./', './index.html', './core.js', './bears.js', './app.js', './config.js', './store.js', './manifest.webmanifest', './icons/icon-192.png',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.css'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === location.origin;
  // 내 파일: 네트워크 먼저(최신 반영) → 실패하면 캐시. CDN(three.js·폰트): 캐시 먼저.
  if (own) e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  else if (/cdnjs|jsdelivr/.test(url.host)) e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { const cp = n.clone(); caches.open(VER).then(c => c.put(req, cp)); return n; })));
});
