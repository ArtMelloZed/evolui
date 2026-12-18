// Service worker: deixa o app abrir sem internet.
// Ao mudar qualquer arquivo, aumente a versão para o celular baixar a nova.
const VERSAO = 'evolui-v24';
const ARQUIVOS = ['./', 'index.html', 'styles.css', 'app.js', 'movimentos.js', 'treino.js', 'gerador.js', 'avaliacao.js', 'taco.js', 'alimentacao.js', 'coach.js', 'resumo.js', 'dias.js', 'saude.js', 'cardapio.js', 'diario.js', 'manifest.json', 'img/fundo.jpg', 'img/qr.png', 'instalar.js', 'nuvem.js', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// rede primeiro (pega atualização), cache se estiver offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // só cuida dos arquivos do app e do SDK do Firebase; login e banco (googleapis) passam direto
  const u = new URL(e.request.url);
  if (u.origin !== location.origin && u.hostname !== 'www.gstatic.com') return;
  e.respondWith(
    // sempre pergunta ao servidor se há versão nova (ignora o cache do navegador)
    (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' }))
      .then(r => { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request))
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});
