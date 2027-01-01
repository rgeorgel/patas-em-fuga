const { test, assert, CENARIOS, BICHOS, sorteio, telaFalsa } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
globalThis.CENARIOS = CENARIOS;
const { Viagem, VIAGEM, PORTAL, ROTA, cenarioDe, portalDoMenu } = require('../js/viagem.js');
const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
// Corre sem perder vida, chamando f a cada passo.
const correr = (j, metros, f) => { for (let i = 0; i < 1e6 && j.dist < metros; i++) { j.vidas = 9; j.passoDe(1 / 120); f?.(j); j.eventos.length = 0; } return j; };

test('a rota passa uma vez por cada cenário, menos o de terror', () => {
  assert.deepEqual([...ROTA].sort(), Object.keys(CENARIOS).filter(c => !CENARIOS[c].terror).sort()); assert.equal(ROTA[0], 'rua');
  assert.equal(cenarioDe('viagem'), VIAGEM); assert.equal(cenarioDe('mar'), CENARIOS.mar); assert.equal(cenarioDe('constructor'), undefined);
  assert.ok(!Object.hasOwn(CENARIOS, 'viagem')); assert.equal(portalDoMenu('rua'), null);
});
test('o portal muda o cenário, dá tempo de reagir e nunca se mistura com o chefe', () => {
  for (const b of BICHOS) for (let s = 1; s <= 12; s++) {
    let etapa = 0, petiscos = 0, desde = 0;
    correr(new Viagem(b, sorteio(s * 7919)), 6500, j => {
      assert.ok(!(j.portal && j.chefe), `${b.id}: chefe com portal em ${j.dist | 0} m`);
      assert.ok(j.ganhos >= petiscos, 'os petiscos nunca diminuem'); petiscos = j.ganhos;
      if (j.etapa === etapa) return;
      assert.equal(j.etapa, ++etapa); assert.equal(j.cenario, ROTA[etapa % ROTA.length]); assert.equal(j.nivel.gravidade, CENARIOS[j.cenario].nivel.gravidade);
      assert.ok(j.dist - desde >= PORTAL.cada - 1); desde = j.dist;
      const perto = j.itens.filter(o => !['petisco', 'bonus'].includes(o.tipo)).map(o => o.z - (o.comp || 0) / 2);
      assert.ok(Math.min(...perto) / j.cruzeiro > 1.3, `${b.id}: obstáculo a ${Math.min(...perto)} m do portal`);
      assert.ok(j.eventos.some(e => e.tipo === 'portal' && e.cenario === j.cenario));
    });
  }
});
test('cada petisco vale o bônus de onde foi pego', () => {
  const j = new Viagem(BICHOS[0], sorteio(1), 2); j.petiscos = 10; assert.equal(j.ganhos, 20);
  j.atravessar(0); assert.equal(j.ganhos, 20); j.petiscos += 10; assert.equal(j.ganhos, 20 + 10 * 2 * CENARIOS[ROTA[1]].nivel.bonus);
});
test('a viagem interrompida volta igual, em qualquer ponto', () => {
  for (const m of [100, 285, 320, 1100, 2500]) {
    const j = correr(new Viagem(BICHOS[1], sorteio(5), 2), m), v = Viagem.retomar(BICHOS[1], JSON.parse(JSON.stringify(j.guardar())));
    assert.ok(v instanceof Viagem); assert.deepEqual(v.guardar(), j.guardar()); assert.equal(v.cenario, j.cenario); assert.equal(v.ganhos, j.ganhos); assert.equal(v.nivel.bonus, j.nivel.bonus);
    correr(v, m + 700); assert.ok(v.etapa > j.etapa);
  }
  for (const ruim of [null, {}, { ...new Viagem(BICHOS[0]).guardar(), etapa: -1 }, { ...new Viagem(BICHOS[0]).guardar(), etapa: 'x' }]) assert.equal(Viagem.retomar(BICHOS[0], ruim), null);
});
const { Tela } = vm.runInNewContext(['desenho.js', 'bichos.js', 'cenarios.js', 'chefes.js', 'corrida.js', 'tela.js'].map(ler).join('\n') + ';({ Tela })', { matchMedia: () => ({ matches: false }), Math });
for (const [w, h] of [[1200, 900], [390, 844]]) test(`desenha a viagem inteira em ${w}x${h}`, () => {
  const t = Object.assign(new Tela(telaFalsa()), { w, h, d: 2 });
  for (const b of BICHOS) {
    const j = new Viagem(b, sorteio(w)); let n = 0;
    for (let i = 0; i < 30; i++) t.desenhar(j, 1 / 60, { cenario: VIAGEM, menu: true, painel: h * .5, portal: portalDoMenu('viagem') });
    correr(j, 2300, () => {
      if (j.eventos.some(e => e.tipo === 'portal')) t.clarao = 1;
      if (n++ % 4 === 0 || t.clarao === 1) t.desenhar(j, 1 / 30, { cenario: CENARIOS[j.cenario], portal: j.portal && { z: j.portal.z, cenario: CENARIOS[j.proximoCenario] }, menu: false });
    });
    assert.ok(j.etapa >= 6);
  }
});
