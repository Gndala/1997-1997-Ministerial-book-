/* البوابة الإدارية — Service Worker
   يحفظ التطبيق والمكتبات والخطوط لتعمل بدون إنترنت.
   غيّر رقم الإصدار أدناه عند أي تحديث لملفات الصور لإجبار التحديث. */
const CACHE = 'portal-v1';

const LOCAL = [
  './', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './favicon-32.png',
  './10867902.png', './1b579338.jpg', './26f0aff9.png', './295b90a4.jpg', './396fc83a.jpg', './6f81a770.jpg',
  './783282fd.jpg', './bf15b65a.jpg', './f0a4d315.jpg', './f82fcaaa.jpg', './fad32667.jpg', './fc21e166.jpg', './fd11f3f4.jpg'
];
const REMOTE = [
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Cairo:wght@600;700;800;900&display=swap'
];
const HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(LOCAL.map(async u => {
      try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) await c.put(u, r); } catch (_) {}
    }));
    await Promise.all(REMOTE.map(async u => {
      try { const r = await fetch(u, { mode: 'no-cors' }); await c.put(u, r); } catch (_) {}
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !HOSTS.includes(url.hostname)) return;

  // الصفحة: الشبكة أولاً (للحصول على آخر نسخة) ثم النسخة المحفوظة بدون إنترنت
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await fetch(req);
        if (r && r.ok) c.put('./index.html', r.clone());
        return r;
      } catch (_) {
        return (await c.match('./index.html')) || (await c.match('./')) || Response.error();
      }
    })());
    return;
  }

  // باقي الملفات: من المحفوظ فوراً وتُحدَّث في الخلفية
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || Response.error();
  })());
});
