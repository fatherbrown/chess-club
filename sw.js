// Keeps a copy of the whole app on the phone so it also opens with no connection.
// Raise the version when any file changes: the phone then fetches the new files.
const VERSION = 'chess-club-31';
const FILES = [
  "./",
  "index.html",
  "app.js",
  "chess.js",
  "book.js",
  "strong.js",
  "park.js",
  "novice.js",
  "i18n.js",
  "en.js",
  "stockfish/stockfish-19-lite-single.js",
  "stockfish/stockfish-19-lite-single.wasm",
  "book/fics15.bin",
  "worker.js",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "engines/cinnamon.js",
  "engines/cinnamon.wasm",
  "engines/fractal.js",
  "engines/fractal.wasm",
  "engines/gunborg.js",
  "engines/gunborg.wasm",
  "engines/irina.js",
  "engines/irina.wasm",
  "engines/shallowblue.js",
  "engines/shallowblue.wasm",
  "engines/spacedog.js",
  "engines/spacedog.wasm",
  "pieces/bb.svg",
  "pieces/bk.svg",
  "pieces/bn.svg",
  "pieces/bp.svg",
  "pieces/bq.svg",
  "pieces/br.svg",
  "pieces/wb.svg",
  "pieces/wk.svg",
  "pieces/wn.svg",
  "pieces/wp.svg",
  "pieces/wq.svg",
  "pieces/wr.svg"
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
    // fonts and anything else fetched later are kept too
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  })));
});
