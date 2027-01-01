// Deixa o jogo abrir sem internet. Com conexão, usa sempre a versão do servidor e atualiza a cópia guardada;
// por isso não há número de versão para trocar a cada mudança. Arquivo novo do jogo entra em ARQUIVOS.
const COPIA = 'patas';
const ARQUIVOS = [
  '200.html', 'manifest.json', 'css/fontes.css', 'css/estilo.css', 'fontes/lilita-one-400.woff2', 'fontes/nunito-600.woff2', 'fontes/nunito-800.woff2', 'icones/icone-192.png',
  'js/nativo.js', 'js/desenho.js', 'js/bichos.js', 'js/cenarios.js', 'js/chefes.js', 'js/corrida.js', 'js/aula.js', 'js/viagem.js', 'js/tela.js', 'js/som.js', 'js/musica.js', 'js/gestos.js',
  'js/ranking.js', 'js/conta.js', 'js/compras.js', 'js/missoes.js', 'js/conquistas.js', 'js/revezamento.js', 'js/casinha.js', 'js/desafio.js', 'js/instalar.js', 'js/principal.js'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const guardar = async (pedido, r) => { if (r.ok) await (await caches.open(COPIA)).put(pedido, r.clone()); return r; };
async function daRede(pedido, chave) {
  const rede = fetch(pedido).then(r => guardar(chave, r));
  const copia = await caches.match(chave);
  if (!copia) return rede;
  // Conexão ruim: depois de 4 s, a cópia serve. A resposta que chegar mais tarde ainda atualiza a cópia.
  return Promise.race([rede, new Promise(ok => setTimeout(ok, 4000, copia))]).catch(() => copia);
}
self.addEventListener('fetch', e => {
  const p = e.request, u = new URL(p.url);
  if (p.method !== 'GET') return;
  // Toda página é o jogo; a cópia fica em um endereço só.
  if (p.mode === 'navigate') { if (/\/(200\.html)?$/.test(u.pathname)) e.respondWith(daRede(p, new URL('200.html', self.registration.scope).href)); }
  else if (u.origin === location.origin) e.respondWith(daRede(p, p));
  // O ranking, em outro endereço, nunca passa por aqui.
});
