/* Cache de abertura PDV/Selo10: tela abre do aparelho, atualiza atras.
   So navegacao e arquivos do proprio site; Firebase/pedido nunca cacheia.
   Pedido de atualizacao (?guardiao=, ?atualiza=, ?vcheck=) vai na rede
   primeiro: senao a recarga de correcao caia na copia velha do cache. */
var CACHE = 'abertura-v2';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function guardar(c, chave, r) {
  if (!r || !r.ok || r.status === 206) return;
  try { c.put(chave, r.clone()).catch(function () {}); } catch (e) {}
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var forcando = url.searchParams.has('guardiao') ||
    url.searchParams.has('atualiza') || url.searchParams.has('vcheck');
  if (forcando) {
    e.respondWith(fetch(req.url, { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) {
        var limpa = url.origin + url.pathname;
        caches.open(CACHE).then(function (c) { guardar(c, limpa, r); });
        return r;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true });
      }));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (hit) {
        var rede = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
          .then(function (r) { guardar(c, req, r); return r; })
          .catch(function () { return hit; });
        return hit || rede;
      });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var rede = fetch(req).then(function (r) {
      caches.open(CACHE).then(function (c) { guardar(c, req, r); });
      return r;
    }).catch(function () { return hit; });
    return hit || rede;
  }));
});
