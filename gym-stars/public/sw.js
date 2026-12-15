'use strict';
// Кешируем только публичные файлы. API, фотографии и вход всегда требуют сети.
const version = 'rsg-shell-24';
const shell = ['/', '/app.js', '/i18n.js', '/style.css', '/diary.css', '/fonts/fonts.css',
  '/mark.svg', '/ribbon.webp','/charms.webp','/poses.png','/figures.png', '/site.webmanifest', '/icon-180.png', '/icon-192.png', '/icon-512.png',
  ...['nunito','cormorant'].flatMap(f => ['latin','cyrillic'].map(l => '/fonts/' + f + '-' + l + '.woff2'))];
self.addEventListener('install', e => e.waitUntil(caches.open(version).then(c => c.addAll(shell))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k => k.startsWith('rsg-shell-') && k !== version).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !shell.includes(url.pathname) || url.search) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(url.pathname)));
});


