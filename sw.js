// 可选：仅在 https 托管时生效，让「添加到主屏幕」后离线也能打开。
// 页面数据本身存 localStorage，与 SW 无关。
const CACHE = 'cq-ledger.netfirst';
const ASSETS = ['./', './index.html'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('cq-ledger')).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 页面(index.html)网络优先: 每次打开都拿最新版, 弱网才退缓存; 其余资源缓存优先
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isPage = url.pathname === '/' || url.pathname.endsWith('index.html');
  if (isPage) {
    e.respondWith(
      fetch(e.request)
        .then(r => {
          const cp = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, cp));
          return r;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))
  );
});
