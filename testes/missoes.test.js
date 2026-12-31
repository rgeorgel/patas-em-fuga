const { test, assert, Corrida, GATO, CENARIOS, BICHOS, sorteio } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { Missoes, TIPOS_MISSAO } = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/missoes.js'), 'utf8') + ';({ Missoes, TIPOS_MISSAO })', { CENARIOS, BICHOS });
const iguais = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const diaCom = f => { for (let d = 20000; ; d++) if (Missoes.lista(d).some(f)) return d; };
const novo = dia => { const s = { ganhos: 0 }; Missoes.renovar(s, dia); return s; };
const medidas = mais => ({ petiscos: 0, metros: 0, poder: 0, limpo: 0, alcance: 0, cheia: 0, ...mais });

test('todo dia tem três missões diferentes, possíveis e fora do castelo, e elas mudam no dia seguinte', () => {
  const vistos = new Set();
  for (let d = 20000; d < 20400; d++) {
    const l = Missoes.lista(d), textos = l.map(Missoes.texto); assert.equal(new Set(textos).size, 3);
    for (const [i, m] of l.entries()) {
      assert.ok(TIPOS_MISSAO[m.tipo] && m.alvo > 0 && m.alvo <= 1500 && Number.isInteger(m.alvo) && m.premio > 0, textos[i]);
      assert.ok(!m.cenario || !CENARIOS[m.cenario].terror); assert.doesNotMatch(textos[i], /undefined|NaN/);
      assert.notEqual(Missoes.texto(Missoes.lista(d + 1)[i]), textos[i]); vistos.add(m.cenario || m.bicho);
    }
  }
  for (const b of BICHOS) assert.ok(vistos.has(b.id), b.id);
  for (const [id, c] of Object.entries(CENARIOS)) assert.equal(vistos.has(id), !c.terror, id);
});
test('o dia vira à meia-noite do aparelho', () => {
  assert.equal(Missoes.hoje(new Date(2026, 11, 31, 23, 59)) + 1, Missoes.hoje(new Date(2027, 0, 1, 0, 0)));
  const s = novo(20000); s.missoes.feito[0] = 5; Missoes.renovar(s, 20000); assert.equal(s.missoes.feito[0], 5);
  Missoes.renovar(s, 20001); iguais(s.missoes, { dia: 20001, feito: [0, 0, 0] });
  s.missoes = { dia: 20001 }; Missoes.renovar(s, 20001); iguais(s.missoes.feito, [0, 0, 0]);
});
test('soma corridas diferentes e paga uma vez só', () => {
  const s = novo(diaCom(m => m.tipo === 'poder')), onde = { bicho: 'x', cenario: 'x' }, usar = n => Missoes.contar(s, medidas(), medidas({ poder: n }), onde).length;
  assert.equal(usar(2), 0); assert.equal(s.ganhos, 0); assert.equal(usar(2), 1); assert.equal(s.ganhos, 100); assert.equal(usar(2), 0); assert.equal(s.ganhos, 100);
});
test('missão de uma corrida só guarda a melhor, sem somar', () => {
  const s = novo(diaCom(m => m.tipo === 'limpo')), correr = n => Missoes.contar(s, medidas(), medidas({ limpo: n }), { bicho: 'x', cenario: 'x' }).length;
  assert.equal(correr(300), 0); assert.equal(correr(300), 0); assert.equal(s.missoes.feito[2], 300); assert.equal(correr(500), 1); assert.equal(s.ganhos, 250);
});
test('missão de bicho ou de cenário só conta no lugar certo', () => {
  for (const campo of ['bicho', 'cenario']) {
    const d = diaCom(m => m[campo]), i = Missoes.lista(d).findIndex(m => m[campo]), m = Missoes.lista(d)[i], s = novo(d), tudo = medidas({ [m.tipo]: m.alvo });
    Missoes.contar(s, medidas(), tudo, { bicho: 'x', cenario: 'x' }); assert.equal(s.missoes.feito[i], 0);
    Missoes.contar(s, medidas(), tudo, { bicho: 'x', cenario: 'x', [campo]: m[campo] }); assert.equal(s.missoes.feito[i], m.alvo);
  }
});
test('a corrida mede poder e trecho sem bater, também depois de retomada', () => {
  let j = new Corrida(GATO, sorteio(1)); j.proxima = 1e6; j.itens = [];
  const correr = () => { for (let i = 0; i < 240; i++) j.passoDe(1 / 120); };
  correr(); j.energia = GATO.poder.custo; j.acao('poder'); j.acao('poder');
  let f = Missoes.foto(j); assert.equal(f.poder, 1); assert.equal(f.limpo, j.dist);
  j.bater({ tipo: 'desviar', pista: 0 }); assert.equal(Missoes.foto(j).limpo, 0);
  correr(); f = Missoes.foto(j); assert.ok(f.limpo > 0 && f.limpo < f.metros);
  j = Corrida.retomar(GATO, j.nivel, j.guardar()); iguais(Missoes.foto(j), JSON.parse(JSON.stringify(f)));
});
test('o arquivo das missões abre sem internet e entra na página', () => {
  for (const f of ['../sw.js', '../200.html']) assert.ok(fs.readFileSync(path.join(__dirname, f), 'utf8').includes('js/missoes.js'));
});
