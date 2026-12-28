// Funcionamento offline. Ao publicar qualquer mudança, aumente a versão.
const VERSAO = 'procedimentos-v3.0.0';
const ARQUIVOS = ['./','index.html','manifest.webmanifest','css/app.css','js/nucleo.js','js/saidas.js','js/app.js','dados/base.js','fontes/archivo.woff2','icones/icone.svg','icones/icone-180.png','icones/icone-192.png','icones/icone-512.png','vendor/xlsx.full.min.js','vendor/jspdf.umd.min.js','vendor/jspdf.plugin.autotable.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(a => new Request(a,{cache:'reload'}))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('procedimentos-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'ativar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSAO).then(async c => await c.match(e.request,{ignoreSearch:true}) || (e.request.mode === 'navigate' ? await c.match('index.html') : null) || fetch(e.request)));
});
