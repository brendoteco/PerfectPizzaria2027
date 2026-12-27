/* Cache de abertura Selo10 (27/12/2026): versao nova entra na
   abertura normal, sem link especial (?atualiza=).
   Navegacao: REDE PRIMEIRO com espera maxima de 2,5s; se a rede
   demorar ou falhar, abre a copia do aparelho e a rede continua
   atualizando o cache atras. Antes era cache primeiro, entao a
   primeira abertura mostrava a versao velha (botao novo sumia).
   So navegacao e arquivos do proprio site; Firebase/pedido
   nunca cacheia. */
var CACHE = 'abertura-v3';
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
  var limpa = url.origin + url.pathname;
  var forcando = url.searchParams.has('guardiao') ||
    url.searchParams.has('atualiza') || url.searchParams.has('vcheck');
  if (forcando) {
    e.respondWith(fetch(req.url, { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) {
        caches.open(CACHE).then(function (c) { guardar(c, limpa, r); });
        return r;
      }).catch(function () {
        return caches.match(limpa, { ignoreSearch: true });
      }));
    return;
  }
  if (req.mode === 'navigate') {
    var rede = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then(function (r) {
        if (r && r.ok) {
          caches.open(CACHE).then(function (c) { guardar(c, limpa, r); });
        }
        return r;
      });
    e.waitUntil(rede.catch(function () {}));
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(limpa, { ignoreSearch: true }).then(function (hit) {
        if (!hit) return rede;
        var espera = new Promise(function (resolve) {
          setTimeout(function () { resolve(hit); }, 2500);
        });
        return Promise.race([rede.catch(function () { return hit; }), espera]);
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
