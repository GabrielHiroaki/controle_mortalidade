const VERSAO = "granja-v1";
const ARQUIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Biblioteca do Firebase: guarda uma cópia para abrir o app sem internet
  if (url.hostname === "www.gstatic.com") {
    e.respondWith(
      caches.open(VERSAO).then(async c => {
        const guardado = await c.match(req);
        const rede = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => guardado);
        return guardado || rede;
      })
    );
    return;
  }

  // Arquivos do próprio app: rede primeiro, cache se estiver sem internet
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req)
        .then(r => { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); return r; })
        .catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
    );
  }
});
