const { test, assert, BICHOS, skinsDe } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ler = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
// Uma Play Store e um servidor de mentira.
function montar({ compras = [], responde = () => 200, app = true, comprar } = {}) {
  const pedidos = [], loja = {
    getPurchases: async () => { if (compras instanceof Error) throw compras; return { purchases: compras }; },
    getProducts: async () => ({ products: [{ identifier: 'apoiador', priceString: 'R$ 9,90' }] }),
    purchaseProduct: comprar || (async o => { assert.equal(o.autoAcknowledgePurchases, false); return paga(o.productIdentifier); })
  };
  const mundo = { location: { hostname: 'localhost' }, crypto, AbortSignal, Capacitor: app ? { isNativePlatform: () => true, Plugins: { NativePurchases: loja } } : undefined,
    fetch: async (url, o) => { const corpo = JSON.parse(o.body); pedidos.push([url, corpo.produto, o.headers.Authorization]); const codigo = responde(corpo); if (codigo === 'caiu') throw new Error('rede'); return { ok: codigo === 200, status: codigo, json: async () => ({ erro: 'x' }) }; } };
  const r = vm.runInNewContext(ler('js/nativo.js') + ler('js/ranking.js') + ler('js/conta.js') + ler('js/compras.js') + ';({ Compras, PRODUTOS, Conta, RANKING_URL })', mundo);
  return { ...r, pedidos, s: { ...r.Conta.vazio(), compras: [] } };
}
const paga = (id, mais) => ({ productIdentifier: id, purchaseToken: 'token-' + id, purchaseState: '1', isAcknowledged: false, ...mais });
const lista = l => [...l];

test('o servidor vende os mesmos produtos', () => {
  const doServidor = JSON.parse(ler('servidor/Regras.cs').match(/Produtos = (\[.*?\])/)[1]);
  assert.deepEqual(doServidor.sort(), lista(montar().PRODUTOS.map(p => p.id)).sort());
});
test('cada pacote libera o que promete, e só isso', () => {
  const { Compras, s } = montar();
  const chaves = BICHOS.flatMap(b => skinsDe(b).map(k => `${b.id}:${k.id}`)).concat('laco', 'astronauta');
  const libera = id => { s.compras = [id]; return chaves.filter(c => Compras.tem(s, c)); };
  assert.equal(libera('apoiador').length, BICHOS.length); assert.ok(Compras.dobro(s));
  assert.equal(libera('pacote_estelar').length, BICHOS.length); assert.ok(!Compras.dobro(s));
  assert.equal(libera('pacote_terror').length, BICHOS.length * 4);
  assert.deepEqual(libera('pacote_guarda_roupa'), ['laco', 'astronauta']);
  s.compras = []; s.comprasConta = ['apoiador']; assert.ok(Compras.tem(s, 'gato:ouro'), 'vale também pela conta');
});
test('no aplicativo a API é a do ar; no computador, a local', () => {
  assert.match(montar().RANKING_URL, /^https:/); assert.equal(montar({ app: false }).RANKING_URL, 'http://localhost:6700');
});
test('comprar só libera depois do servidor', async () => {
  let m = montar(); assert.match(await m.Compras.comprar(m.s, 'apoiador'), /liberado/); assert.deepEqual(lista(m.s.compras), ['apoiador']);
  for (const [codigo, texto] of [[409, /pendente/], [422, /não reconheceu/], [502, /falta confirmar/], ['caiu', /falta confirmar/]]) {
    m = montar({ responde: () => codigo }); assert.match(await m.Compras.comprar(m.s, 'apoiador'), texto); assert.equal(m.s.compras.length, 0);
  }
  m = montar({ comprar: async () => { throw new Error('desistiu'); } }); assert.match(await m.Compras.comprar(m.s, 'apoiador'), /não foi concluída/);
});
test('ao abrir: termina compra parada, tira a reembolsada e não repete à toa', async () => {
  const m = montar({ compras: [paga('apoiador'), paga('pacote_terror', { isAcknowledged: true }), paga('pacote_estelar', { purchaseState: '2' }), paga('estranho')] });
  m.s.compras = ['pacote_terror', 'pacote_guarda_roupa']; await m.Compras.atualizar(m.s);
  assert.deepEqual(lista(m.s.compras), ['apoiador', 'pacote_terror']); assert.deepEqual(m.pedidos.map(p => p[1]), ['apoiador']);
  m.s.conta = { token: 'abc' }; m.s.comprasConta = ['apoiador']; m.pedidos.length = 0; await m.Compras.atualizar(m.s);
  assert.ok(m.pedidos.some(p => p[1] === 'pacote_terror' && p[2] === 'Bearer abc'), 'liga à conta a compra feita antes dela');
});
test('Play Store ou servidor fora do ar não tira o que foi comprado', async () => {
  let m = montar({ compras: new Error('fora') }); m.s.compras = ['apoiador']; await assert.rejects(m.Compras.atualizar(m.s)); assert.deepEqual(lista(m.s.compras), ['apoiador']);
  m = montar({ compras: [paga('apoiador')], responde: () => 'caiu' }); m.s.compras = ['apoiador']; await m.Compras.atualizar(m.s); assert.deepEqual(lista(m.s.compras), ['apoiador']);
  m = montar({ app: false }); m.s.compras = ['apoiador']; await m.Compras.atualizar(m.s); assert.equal(m.s.compras.length, 1);
});
