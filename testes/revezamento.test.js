const { test, assert, Corrida, REGRAS, CHEFE, CENARIOS, BICHOS, sorteio, jogar, telaFalsa } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
globalThis.BICHOS = BICHOS; globalThis.CENARIOS = CENARIOS;
const { Revezamento } = require('../js/revezamento.js'), { Viagem } = require('../js/viagem.js');
const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const copia = j => JSON.parse(JSON.stringify(j.guardar()));
// Trio a partir de qualquer bicho, e um obstáculo que não dá para evitar.
const trio = i => [0, 1, 2].map(n => BICHOS[(i + n) % BICHOS.length]);
const montar = (i, s = 1, nivel, Tipo) => { const [a, ...r] = trio(i), j = Tipo ? new Tipo(a, sorteio(s)) : new Corrida(a, sorteio(s), nivel); j.reservas = r; return j; };
const derrubar = j => { j.vidas = 1; j.protegido = 0; j.escudo = false; j.tPoder = 0; j.bater({ tipo: 'desviar', pista: j.pista }); };

test('a equipe tem até três bichos que existem, sem repetir, na ordem tocada', () => {
  const R = Revezamento;
  for (const ruim of [null, undefined, 'gato', {}, [1, 'dragao']]) assert.deepEqual(R.limpar(ruim), []);
  assert.deepEqual(R.limpar(['gato', 'gato', 'morsa']), ['gato', 'morsa']);
  assert.deepEqual(R.completar([], 'tartaruga'), ['tartaruga', 'capivara', 'gato']); assert.deepEqual(R.completar([], 'morsa'), ['morsa', 'tartaruga', 'capivara']); assert.deepEqual(R.completar(['raposa'], 'gato'), ['raposa', 'gato', 'cachorro']);
  let l = ['gato', 'morsa', 'raposa']; assert.deepEqual(l = R.alternar(l, 'gato'), ['morsa', 'raposa']);
  assert.deepEqual(l = R.alternar(l, 'coelho'), ['morsa', 'raposa', 'coelho']); assert.deepEqual(R.alternar(l, 'gato'), ['morsa', 'raposa', 'gato'], 'cheia: troca o último');
});
test('quem perde as vidas passa a vez, e a corrida só acaba no terceiro', () => {
  const j = montar(0); j.dist = 400; j.energia = 9; j.petiscos = 30; j.tDobro = 5; derrubar(j);
  assert.equal(j.bicho, trio(0)[1]); assert.equal(j.vidas, REGRAS.vidas); assert.equal(j.energia, 0); assert.ok(!j.fim && j.protegido > 0);
  assert.equal(j.dist, 400); assert.equal(j.petiscos, 30); assert.equal(j.tDobro, 5, 'item da equipe continua');
  const e = j.eventos.find(e => e.tipo === 'troca'); assert.equal(e.saiu, trio(0)[0]); assert.ok(!j.eventos.some(e => e.tipo === 'fim'));
  j.dist = 900; derrubar(j); assert.equal(j.bicho, trio(0)[2]); assert.ok(!j.fim); derrubar(j); assert.ok(j.fim);
  assert.deepEqual(j.trechos, [400, 900]); assert.equal(j.eventos.filter(e => e.tipo === 'fim').length, 1);
});
test('sem reservas, tudo termina como antes', () => { const j = new Corrida(BICHOS[0], sorteio(1)); derrubar(j); assert.ok(j.fim); assert.equal(j.vez, 0); });
test('quem entra encontra a pista livre, também em buraco, monstro e chefe', () => {
  for (const [id, k] of Object.entries(CENARIOS)) for (let s = 1; s <= 10; s++) for (const inicio of [0, CHEFE.cada - 20]) {
    const j = montar(s, s * 7919, k.nivel); if (inicio) Object.assign(j, { dist: inicio, itens: [], proxima: 30 });
    for (let i = 0; i < 60 * s; i++) { j.vidas = 9; j.passoDe(1 / 120); } derrubar(j);
    assert.ok(j.itens.every(o => ['petisco', 'bonus'].includes(o.tipo) || o.voa), id);
    for (let i = 0; i < 150; i++) { j.passoDe(1 / 120); assert.equal(j.vidas, REGRAS.vidas, `${id}, semente ${s}`); }
  }
});
for (const [nome, nivel, Tipo] of [...Object.values(CENARIOS).map(k => [k.nome, k.nivel]), ['Viagem', null, Viagem]])
test(`${nome}: depois de cada troca o percurso continua com saída`, () => {
  for (let i = 0; i < BICHOS.length; i++) for (let s = 1; s <= 3; s++) {
    let trocas = 0;
    const j = jogar(BICHOS[i], s * 7919 + i, 1500, s % 2, (b, r) => {
      const c = Tipo ? new Tipo(b, r) : new Corrida(b, r, nivel); c.reservas = trio(i).slice(1);
      const passo = c.passoDe; c.passoDe = function (d) { passo.call(this, d); if (trocas < 2 && this.dist > (trocas + 1) * 450) { trocas++; derrubar(this); } };
      return c;
    });
    assert.equal(trocas, 2); assert.equal(j.bicho, trio(i)[2]); assert.ok(!j.fim && j.vidas >= REGRAS.vidas, `trio ${i}, semente ${s}, ${j.vidas} vidas em ${j.dist | 0} m`);
  }
});
test('a corrida interrompida volta com o bicho da vez', () => {
  for (const Tipo of [null, Viagem]) {
    const j = montar(2, 5, CENARIOS.rua.nivel, Tipo); for (let i = 0; i < 600; i++) { j.vidas = 9; j.passoDe(1 / 120); } derrubar(j);
    const g = copia(j); assert.ok(!('reservas' in g)); assert.equal(g.vez, 1);
    const v = Tipo ? Viagem.retomar(trio(2)[g.vez], g) : Corrida.retomar(trio(2)[g.vez], CENARIOS.rua.nivel, g); assert.deepEqual(copia(v), g);
    v.reservas = trio(2).slice(g.vez + 1); derrubar(v); assert.ok(!v.fim); assert.equal(v.bicho, trio(2)[2]); derrubar(v); assert.ok(v.fim);
  }
});
test('marca de revezamento não dá figurinha de um bicho nem de distância', () => {
  const { Conquistas, Conta } = vm.runInNewContext(['nativo.js', 'ranking.js', 'desenho.js', 'bichos.js', 'cenarios.js', 'chefes.js', 'conta.js', 'conquistas.js'].map(ler).join('\n') + ';({ Conquistas, Conta })', { location: { hostname: 'x' }, crypto });
  const s = Conta.vazio(); s.recordes['trio:rua'] = 9000; s.recordes['trio:castelo'] = 9000; assert.equal(Conquistas.conferir(s).length, 0);
  assert.equal(Conquistas.conferir(s, { dist: 9000, batidaEm: 8999, melhorCombo: 0, chefes: 0 }, { bicho: 'trio', cenario: 'mar' }).length, 0);
});
const { Tela } = vm.runInNewContext(['desenho.js', 'bichos.js', 'cenarios.js', 'chefes.js', 'corrida.js', 'tela.js'].map(ler).join('\n') + ';({ Tela })', { matchMedia: () => ({ matches: false }), Math });
test('desenha a troca de todos os bichos', () => {
  for (let i = 0; i < BICHOS.length; i++) {
    const t = Object.assign(new Tela(telaFalsa()), { w: 390, h: 844, d: 2 }), j = montar(i, 3, CENARIOS.rua.nivel);
    for (let n = 0; n < 400; n++) { if (n === 60 || n === 200) { derrubar(j); t.trocar(j.eventos.find(e => e.tipo === 'troca').saiu, j); } j.eventos.length = 0; j.passoDe(1 / 60); t.desenhar(j, 1 / 60, { cenario: CENARIOS.rua, menu: false }); }
    assert.equal(t.saindo, null);
  }
});
