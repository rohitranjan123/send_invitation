/*
 * Invite Studio service worker: makes the installed app open instantly and
 * keep working on a weak connection.
 *  - Pages: network first, falling back to the last copy, then /offline.
 *  - Built files, posters, art, stickers, fonts, music: cache first (they
 *    never change at the same address).
 *  - API calls, the control panel, payments and sign-in: always the network.
 */
const VERSION = "v2";
const SHELL = `shell-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const PAGES = `pages-${VERSION}`;
const PRECACHE = ["/offline", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, ASSETS, PAGES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const NEVER = [/^\/api\//, /^\/admin/, /^\/login/, /^\/dev\//, /^\/print\//, /^\/_next\/webpack-hmr/];
const ASSET = [/^\/_next\/static\//, /^\/thumbs\//, /^\/art\//, /^\/stickers\//, /^\/props\//, /^\/music\//, /\.(?:woff2?|png|webp|jpg|svg|ico)$/];

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER.some((r) => r.test(url.pathname))) return;

  if (ASSET.some((r) => r.test(url.pathname))) {
    event.respondWith(
      caches.open(ASSETS).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && res.type === "basic") cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Keep a copy of public pages (not personal ones) for when the connection drops.
          if (res.ok && !url.pathname.startsWith("/account") && !url.pathname.startsWith("/cart")) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(url.pathname + url.search, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(url.pathname + url.search, { ignoreVary: true })) ?? (await caches.match("/offline", { ignoreVary: true }))),
    );
  }
});
