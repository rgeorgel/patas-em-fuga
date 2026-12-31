const { test, assert, Corrida, GATO, CENARIOS, BICHOS, sorteio, telaFalsa } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const { CONQUISTAS, Conquistas, Conta, Compras, ACESSORIOS } = vm.runInNewContext(['nativo.js', 'ranking.js', 'desenho.js', 'bichos.js', 'cenarios.js', 'chefes.js', 'conta.js', 'compras.js', 'conquistas.js'].map(ler).join('\n') +
  ';({ CONQUISTAS, Conquistas, Conta, Compras, ACESSORIOS })', { location: { hostname: 'x' }, crypto });
const novo = mais => ({ ...Conta.vazio(), compras: [], ...mais }), ids = l => [...l].map(q => q.id);
const correr = mais => ({ dist: 0, batidaEm: 0, melhorCombo: 0, chefes: 0, ...mais }), RUA = { bicho: 'gato', cenario: 'rua' };

test('cada figurinha tem id próprio, que o servidor aceita, e desenho', () => {
  assert.equal(new Set(ids(CONQUISTAS)).size, CONQUISTAS.length);
  for (const q of CONQUISTAS) {
    assert.match(Conquistas.chave(q), /^[a-z0-9:_-]{1,40}$/); assert.ok(q.nome && q.texto && q.alvo > 0, q.id);
    if (q.desenho) q.desenho(telaFalsa().getContext('2d')); else assert.ok(BICHOS.some(b => b.id === (q.rosto || q.bicho)), q.id);
  }
});
test('jogo novo não tem nenhuma, e recordes antigos já valem', () => {
  assert.equal(Conquistas.conferir(novo()).length, 0);
  const s = novo({ recordes: { 'gato:rua': 3000, 'morsa:castelo': 500 } });
  assert.deepEqual(ids(Conquistas.conferir(s)), ['gato', 'maratona', 'coragem']); assert.equal(Conquistas.conferir(s).length, 0, 'uma vez só');
  assert.equal(Conta.saldo(s), 0);
});
test('a corrida de agora conta antes de virar recorde, e só para o bicho dela', () => {
  const s = novo(); assert.equal(Conquistas.conferir(s, correr({ dist: 999.9, batidaEm: 500 }), RUA).length, 0);
  assert.deepEqual(ids(Conquistas.conferir(s, correr({ dist: 1000, batidaEm: 500 }), RUA)), ['gato']); assert.equal(Object.keys(s.recordes).length, 0);
});
test('sem bater, combo e chefes vêm da corrida', () => {
  for (const [id, j] of [['intocavel', { dist: 1500, batidaEm: 500 }], ['combo', { melhorCombo: 80 }], ['chefe', { chefes: 1 }], ['chefes', { chefes: 3 }]])
    assert.ok(ids(Conquistas.conferir(novo(), correr(j), RUA)).includes(id), id);
  assert.ok(!ids(Conquistas.conferir(novo(), correr({ dist: 1500, batidaEm: 501 }), RUA)).includes('intocavel'));
  const j = new Corrida(GATO, sorteio(1)); for (const q of CONQUISTAS) assert.ok(Number.isFinite(q.valor({}, j, novo())), q.id);
});
test('volta ao mundo pede o mesmo bicho; a turma, todos eles', () => {
  const claros = Object.keys(CENARIOS).filter(c => !CENARIOS[c].terror), marcas = f => Object.fromEntries(claros.map((c, i) => [`${f(i)}:${c}`, 300]));
  assert.ok(ids(Conquistas.conferir(novo({ recordes: marcas(() => 'raposa') }))).includes('volta'));
  assert.ok(!ids(Conquistas.conferir(novo({ recordes: marcas(i => BICHOS[i].id) }))).includes('volta'));
  assert.deepEqual(ids(Conquistas.conferir(novo({ recordes: Object.fromEntries(BICHOS.map(b => [b.id + ':rua', 300])) }))), ['turma']);
});
test('a figurinha vai e volta pela conta sem mexer no saldo', () => {
  const s = novo({ ganhos: 5000 }); assert.deepEqual(ids(Conquistas.conferir(s)), ['cofrinho']); assert.equal(Conta.saldo(s), 5000);
  const outro = novo(); Conta.unir(outro, { outros: 0, itens: s.itens, marcas: {}, enviados: {}, uso: null }, false, true);
  assert.ok(Conquistas.tem(outro, { id: 'cofrinho' }) && Conta.saldo(outro) === 0);
});
test('os acessórios do álbum são de figurinhas que existem e nenhum pacote pago os libera', () => {
  const premios = [...ACESSORIOS].filter(a => a.conquista); assert.equal(premios.length, 4);
  for (const a of premios) { assert.ok(ids(CONQUISTAS).includes(a.conquista), a.id); assert.ok(!Compras.tem(novo({ compras: ['apoiador', 'pacote_guarda_roupa', 'pacote_estelar', 'pacote_terror'] }), Conquistas.chave({ id: a.conquista }))); }
});
test('o álbum mostra andamento só do que dá para medir fora da corrida', () => {
  const l = Conquistas.ver(novo({ recordes: { 'gato:rua': 450 } })), q = id => l.find(q => q.id === id);
  assert.equal(q('gato').feito, 450); assert.equal(q('volta').feito, 1); assert.equal(q('combo').feito, null); assert.ok(l.every(q => !q.tem));
});
