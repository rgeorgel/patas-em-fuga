const { test, assert, BICHOS, sorteio, telaFalsa } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const { MOVEIS, LUGARES, Casa, Quarto, TelaCasa, Conta, Compras } = vm.runInNewContext(['nativo.js', 'ranking.js', 'desenho.js', 'bichos.js', 'cenarios.js', 'chefes.js', 'corrida.js', 'tela.js', 'conta.js', 'compras.js', 'casinha.js'].map(ler).join('\n') +
  ';({ MOVEIS, LUGARES, Casa, Quarto, TelaCasa, Conta, Compras })', { location: { hostname: 'x' }, crypto, Math });
const novo = mais => ({ ...Conta.vazio(), compras: [], ...mais }), movel = id => MOVEIS.find(m => m.id === id), ids = BICHOS.map(b => b.id);
const completa = n => Object.fromEntries(Object.keys(LUGARES).map(l => { const d = MOVEIS.filter(m => m.lugar === l); return [l, d[n % d.length]]; }));

test('os móveis têm id próprio, que o servidor aceita, e cada lugar tem escolha', () => {
  assert.equal(new Set(MOVEIS.map(m => m.id)).size, MOVEIS.length);
  for (const m of MOVEIS) { assert.match(Casa.chave(m), /^[a-z0-9:_-]{1,40}$/); assert.ok(LUGARES[m.lugar] && m.nome && (m.preco === undefined || m.preco > 0), m.id); }
  for (const [l, k] of Object.entries(LUGARES)) { const d = MOVEIS.filter(m => m.lugar === l); assert.ok(d.length >= 3, l); if (k.fixo) assert.ok(d.some(m => !m.preco), l); }
  const s = novo({ compras: ['apoiador', 'pacote_guarda_roupa', 'pacote_estelar', 'pacote_terror'] });
  for (const m of MOVEIS) assert.ok(!Compras.tem(s, Casa.chave(m)), 'nenhum pacote pago traz móveis');
});
test('comprar desconta uma vez, usar e tirar são de graça', () => {
  const s = novo({ ganhos: 1500 }), sofa = movel('sofa');
  assert.equal(Casa.usar(s, movel('lareira')), 'falta'); assert.equal(Conta.saldo(s), 1500); assert.equal(Casa.movel(s, 'sofa'), null);
  assert.equal(Casa.usar(s, sofa), 'comprou'); assert.equal(Conta.saldo(s), 100); assert.equal(Casa.movel(s, 'sofa'), sofa);
  assert.equal(Casa.usar(s, sofa), 'tirou'); assert.equal(Casa.movel(s, 'sofa'), null); assert.equal(Casa.usar(s, sofa), 'pos'); assert.equal(Conta.saldo(s), 100);
  assert.equal(Casa.usar(s, movel('creme')), 'fica'); assert.equal(Casa.movel(s, 'parede').id, 'creme');
  assert.equal(Casa.usar(s, movel('papelao')), 'tirou'); assert.equal(Casa.movel(s, 'cama'), null);
});
test('móvel que não é da pessoa, ou que não existe, não aparece', () => {
  const s = novo({ casa: { cama: 'castelo', sofa: 'xyz', parede: null, chao: 'sofa' } });
  assert.equal(Casa.movel(s, 'cama').id, 'papelao'); assert.equal(Casa.movel(s, 'sofa'), null); assert.equal(Casa.movel(s, 'parede').id, 'creme'); assert.equal(Casa.movel(s, 'chao').id, 'madeira');
});
test('os bichos passeiam dentro do quarto, usam todos os móveis e um de cada vez', () => {
  for (const larg of [557, 1400]) for (let n = 0; n < 5; n++) {
    const q = new Quarto(ids, sorteio(77 + n)), moveis = completa(n), usados = new Set(), andou = new Set();
    for (let i = 0; i < 60 * 240; i++) {
      q.passo(1 / 60, moveis, larg);
      const usos = q.bichos.map(b => b.uso).filter(Boolean); assert.equal(new Set(usos).size, usos.length); usos.forEach(u => usados.add(u));
      for (const b of q.bichos) { assert.ok(b.x >= 0 && b.x <= 1 && b.p >= 0 && b.p <= 1, `${b.id} ${b.x} ${b.p}`); if (b.alvo) andou.add(b.id); }
    }
    assert.equal(andou.size, ids.length); assert.deepEqual([...usados].sort(), Object.keys(LUGARES).filter(l => LUGARES[l].uso).sort());
  }
});
test('carinho acorda quem dorme, e tirar o móvel levanta quem usava', () => {
  const q = new Quarto(ids, sorteio(3)), b = q.bichos[0], moveis = completa(1);
  Object.assign(b, { uso: 'cama', p: .11, espera: 9 }); q.carinho(b); assert.equal(b.uso, null); assert.ok(b.pulo > 0 && b.p >= .3);
  Object.assign(b, { uso: 'sofa', p: 0, espera: 9 }); q.passo(1 / 60, { ...moveis, sofa: null }, 600); assert.equal(b.uso, null);
});
test('desenha todos os móveis e miniaturas em qualquer tela, e o toque acha o bicho', () => {
  for (const m of MOVEIS) Casa.miniatura({ width: 168, ...telaFalsa() }, m);
  const fichas = Object.fromEntries(BICHOS.map(b => [b.id, b]));
  for (const [w, h, painel] of [[1200, 900, 780], [390, 844, 700], [390, 844, 400], [844, 390, 300], [844, 390, 150], [320, 568, 300]]) for (let n = 0; n < 5; n++) for (const calmo of [false, true]) {
    const t = new TelaCasa({ c: telaFalsa().getContext(), w, h, d: 2, calmo }), q = new Quarto(ids, sorteio(n + 1)), cena = { moveis: completa(n), fichas, painel, vestido: 'gato', acessorio: null, roupa: null };
    for (let i = 0; i < 400; i++) t.desenhar(q, i % 50 ? .05 : 0, cena);
    for (const b of q.bichos) { const [x, y, e] = t.onde(t.m, b.x, b.p); assert.ok(t.achar(q, x, y - t.altura(cena.moveis, b) * e - 40 * e)); t.amar(b); }
    assert.equal(t.achar(q, -500, -500), null); t.desenhar(q, .05, cena);
  }
});
test('a casinha abre sem internet e entra na página', () => {
  for (const f of ['../sw.js', '../200.html']) assert.ok(fs.readFileSync(path.join(__dirname, f), 'utf8').includes('js/casinha.js'));
});
