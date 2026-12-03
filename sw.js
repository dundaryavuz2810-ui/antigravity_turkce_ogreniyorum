const CACHE_VERSION = 'turkce-ogreniyorum-v4.0.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles/app.css',
  './src/main.js',
  './src/app/state.js',
  './src/app/renderAuth.js',
  './src/app/renderHeader.js',
  './src/app/renderHome.js',
  './src/app/renderProfile.js',
  './src/app/renderExams.js',
  './src/app/renderSpeakingAcademy.js',
  './src/app/renderListening.js',
  './src/app/renderReadingWriting.js',
  './src/app/renderVocab.js',
  './src/app/renderProgress.js',
  './src/data/categories.js',
  './src/data/svgGallery.js',
  './src/data/vocabData.js',
  './src/data/listeningData.js',
  './src/data/speakingData.js',
  './src/data/readingWritingData.js',
  './src/services/storageService.js',
  './src/services/authService.js',
  './src/services/timerService.js',
  './src/services/questionService.js',
  './src/services/speechService.js',
  './src/services/writingService.js',
  './src/services/assessmentService.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/questions/a1.json',
  './data/questions/a2.json',
  './data/questions/b1.json',
  './data/questions/b2.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset).catch(() => null)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
