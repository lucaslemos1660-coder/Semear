// Semear — service worker (v1)
// Funciona tanto na raiz (Vercel) quanto em subpasta (GitHub Pages /Semear/).
// Página: rede primeiro (cada publicação chega na hora); sem internet, usa a última cópia.
// Bíblia (biblia-aa.json, 3,8 MB) e mapas das Rotas: cache primeiro — baixa uma vez e abre na hora depois.
// Trocou uma imagem em mapas/? Dê outro nome ao arquivo, senão o aparelho segue com a antiga.
// Pexels, Supabase, CDN e demais endereços externos: passam direto, sem cache.
const VERSAO = "semear-v2";
const base = (caminho) => new URL(caminho, self.registration.scope).href;
const CASCA = ["./", "index.html", "manifest.webmanifest", "icone-192.png", "icone-512.png"].map(base);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(CASCA)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname.endsWith("/biblia-aa.json") || url.pathname.includes("/mapas/")) {
    e.respondWith(
      caches.match(req).then((achou) => achou || fetch(req).then((r) => {
        if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
        return r;
      }))
    );
    return;
  }

  if (req.mode === "navigate" || url.pathname.endsWith(".html") || url.href === base("./")) {
    e.respondWith(
      fetch(req).then((r) => {
        if (r.ok && req.mode === "navigate" && !url.pathname.endsWith("quadrinho.html")) {
          const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(base("index.html"), copia));
        }
        return r;
      }).catch(() => caches.match(req).then((achou) => achou || caches.match(base("index.html"))))
    );
    return;
  }

  e.respondWith(caches.match(req).then((achou) => achou || fetch(req)));
});
