// Lobby · service worker
// Augmente VERSION à chaque modification pour que l'app se mette à jour.
const VERSION = 'lobby-1.0.3';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './js/app.js', './js/data.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './labs/liquid-glass/', './shots/liquid-glass.webp', './shots/liquid-glass-wide.webp',
    './shots/abysse.webp',   './shots/arise.webp',   './shots/asma.webp',   './shots/blourr.webp',   './shots/calibre.webp',   './shots/critical.webp',   './shots/dodge.webp',   './shots/emberfall.webp',   './shots/family.webp',   './shots/flashcards.webp',   './shots/freelance.webp',   './shots/gesture.webp',   './shots/login.webp',   './shots/maths.webp',   './shots/mchouch.webp',   './shots/miner.webp',   './shots/routezero.webp',   './shots/scorer.webp',   './shots/stratos.webp',   './shots/zscorer.webp',   './shots/zzcoin.webp', 
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // Ne supprime que les caches du lobby (le domaine est partagé avec les autres apps)
    await Promise.all(keys.filter(k => k.startsWith('lobby-') && k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Uniquement les fichiers du lobby : on ne touche ni aux autres apps, ni à l'API GitHub, ni aux pings.
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  if (req.cache === 'no-store') return;

  if (req.mode === 'navigate') {
    // Réseau d'abord, cache si hors ligne. Chaque page est rangée sous sa propre adresse
    // (le lobby et les démos des skills ne doivent pas s'écraser l'un l'autre).
    const key = url.origin + url.pathname;
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(key, copy)); } return r; })
      .catch(async () => (await caches.match(key, { ignoreSearch: true })) || caches.match('./index.html')));
    return;
  }
  // Cache d'abord, mise à jour en arrière-plan
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
