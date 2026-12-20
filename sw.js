const CACHE = 'metalofono-preview-v104-about-license-registration';
// Experimental branch: isolated validation of scheduled MIDI audio.
const FILES = [
  './',
  './index.html',
  './LEEME.md',
  './LICENSE',
  './README.md',
  './THIRD-PARTY-LICENSES.txt',
  './LICENSE-MUSESCORE-GENERAL.txt',
  './LICENSE-OPENSHEETMUSICDISPLAY.txt',
  './manual-pagina-1.svg',
  './manual-pagina-2-aprobada.svg',
  './manual-pagina-3.svg',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './midi-soundfont.js?v=67',
  './score-viewer.js',
  './vendor/spessasynth_lib/dist/index.js',
  './vendor/spessasynth_lib/dist/spessasynth_processor.min.js',
  './vendor/spessasynth_core/dist/index.js',
  './vendor/spessasynth_core/dist/rolldown-runtime-D8jQpDG7.js',
  './vendor/fflate/esm/browser.js',
  './vendor/stb-vorbis/dist/index.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('metalofono-preview-') && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => {
        if (request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
