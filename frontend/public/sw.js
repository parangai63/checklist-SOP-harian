// Menyimpan kerangka app supaya tetap terbuka saat sinyal putus. Data tidak disimpan di sini, hanya berkas app.

const CACHE = "okp";
const assetsOf = (html) => [...html.matchAll(/(?:src|href)="(\/(?:assets\/)?[^"/]+\.(?:js|css|png))"/g)].map((m) => m[1]);

/** Versi app baru: berkas versi lama dibuang, lalu kerangkanya diganti. */
async function keepShell(res) {
  const cache = await caches.open(CACHE);
  const html = await res.text();
  const old = await cache.match("/");
  if (old && (await old.text()) === html) return;
  await Promise.all((await cache.keys()).map((k) => cache.delete(k)));
  await cache.addAll(assetsOf(html));
  await cache.put("/", new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
}

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(fetch("/").then(keepShell));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api")) return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then(
        (res) => {
          if (res.ok) e.waitUntil(keepShell(res.clone()).catch(() => {}));
          return res;
        },
        async () => (await caches.match("/")) || Response.error(),
      ),
    );
  } else if (/\/assets\/|\.png$/.test(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
        }
        return res;
      })),
    );
  }
});
