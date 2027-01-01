const { test, assert, Corrida, REGRAS, BONUS, COMBO, CHEFE, forcaDoChefe, CENARIOS, BICHOS, GATO, sorteio, jogar, telaFalsa } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const vazia = (bicho = GATO, nivel) => { const j = new Corrida(bicho, sorteio(3), nivel); j.itens = []; j.proxima = 1e6; return j; };
const rodar = (j, s, f) => { for (let i = 0; i < s * 120; i++) { j.passoDe(1 / 120); f?.(j); } return j; };
const petisco = (z = 1) => ({ tipo: 'petisco', pista: 0, z, y: .25 }), pedra = z => ({ tipo: 'desviar', pista: 0, z, y: 0 });
const eventos = j => j.eventos.map(e => e.tipo);

test('escudo aguenta uma batida só, sem gastar vida nem combo', () => {
  const j = vazia(); j.itens = [{ tipo: 'bonus', bonus: 'escudo', pista: 0, z: 2, y: .25 }]; rodar(j, .5); assert.ok(j.escudo);
  j.combo = 12; j.tCombo = 5; j.itens = [pedra(3)]; rodar(j, .5);
  assert.equal(j.vidas, REGRAS.vidas); assert.ok(!j.escudo && j.combo === 12 && j.batidaEm === 0); assert.ok(eventos(j).includes('escudo'));
  rodar(j, 2); j.itens = [pedra(3)]; rodar(j, .5); assert.equal(j.vidas, REGRAS.vidas - 1); assert.equal(j.combo, 0);
});
test('itens em dobro e ímã funcionam com qualquer bicho e acabam sozinhos', () => {
  for (const b of BICHOS) {
    const j = vazia(b); j.pegarBonus('dobro'); j.pegarBonus('ima');
    j.itens = [-1, 1].map(pista => ({ ...petisco(8), pista })); rodar(j, 2); assert.equal(j.petiscos, 2, b.id); assert.equal(j.ganhos, 4, b.id);
    rodar(j, BONUS.dobro.dura); assert.ok(!j.tDobro && !j.tIma); j.itens = [petisco()]; rodar(j, .3); assert.equal(j.ganhos, 5, b.id);
  }
});
test('combo multiplica, para no máximo, e some na batida ou sem petiscos', () => {
  const j = vazia(), comer = n => { for (let i = 0; i < n; i++) j.comer(); };
  comer(29); assert.equal(j.multiplicador, 1); assert.equal(j.ganhos, 29); comer(1); assert.equal(j.multiplicador, 1.5); assert.equal(j.ganhos, 30);
  comer(170); assert.equal(j.multiplicador, 2); assert.ok(eventos(j).filter(e => e === 'combo').length === 2);
  const g = j.ganhos; rodar(j, COMBO.dura + .1); assert.equal(j.combo, 0); assert.equal(j.ganhos, g); assert.equal(j.melhorCombo, 200);
});
test('itens aparecem de tempos em tempos, sempre fora dos obstáculos', () => {
  for (const [id, k] of Object.entries(CENARIOS)) for (let s = 1; s <= 10; s++) {
    const j = new Corrida(GATO, sorteio(s * 7919), k.nivel), vistos = [];
    for (let i = 0; i < 60 * 120 && j.dist < 900; i++) {
      j.vidas = 9; j.passoDe(1 / 120);
      for (const o of j.itens) if (o.tipo === 'bonus' && !o.visto) { o.visto = true; vistos.push(o); assert.ok(BONUS[o.bonus]); for (const p of j.itens) if (!['petisco', 'bonus'].includes(p.tipo) && !p.voa) assert.ok(Math.abs(p.z - o.z) - (p.comp || 0) / 2 > 2, `${id}: item colado em ${p.tipo}`); }
    }
    assert.ok(vistos.length >= 2 && vistos.length <= 4, `${id}: ${vistos.length}`);
  }
});
test('chefe chega em pista limpa a cada 1.000 m, dá tempo de reagir e paga o prêmio', () => {
  for (const [id, k] of Object.entries(CENARIOS)) for (const b of BICHOS) {
    const j = new Corrida(b, sorteio(77), k.nivel); let chegou = [], avisou = 0, menor = 9, antes = null;
    for (let i = 0; i < 120 * 400 && j.dist < 2600; i++) {
      j.vidas = 9; const extra = j.extra; j.passoDe(1 / 120);
      for (const e of j.eventos.splice(0)) {
        if (e.tipo === 'chefe') chegou.push(j.dist);
        if (e.tipo === 'ataque') { assert.ok(j.chefe.plano.pistas.some(t => t !== 'desviar'), 'sem saída'); menor = Math.min(menor, forcaDoChefe(j.chefe.n).aviso + CHEFE.longe); }
        if (e.tipo === 'venceu') { assert.ok(j.extra >= extra + CHEFE.premio); antes = j.dist; }
      }
      if (j.chefe?.fase === 'ataca') assert.ok(j.itens.every(o => o.chefe || o.z <= j.chefe.z + 1 || ['petisco', 'bonus'].includes(o.tipo)), `${id}: linha comum atrás do chefe`);
      // Linha nova sempre nasce longe: foi assim que o fim do chefe já fechou a passagem uma vez.
      for (const o of j.itens) if (!o.conferido) { o.conferido = true; if (!o.chefe && ['pular', 'abaixar', 'desviar'].includes(o.tipo) && j.dist > 100) assert.ok(o.z > 40, `${id}: ${o.tipo} nasceu a ${o.z} m`); }
    }
    assert.equal(chegou.length, 2, `${id} ${b.id}`); assert.ok(chegou.every((d, i) => Math.abs(d - (i + 1) * 1000) < 70)); assert.equal(j.chefes, 2);
  }
});
test('cada volta do chefe é mais difícil que a anterior, em todo cenário, e sempre tem saída', () => {
  for (let n = 1; n < 5; n++) {
    const a = forcaDoChefe(n), b = forcaDoChefe(n + 1);
    assert.ok(b.ondas > a.ondas && b.aviso < a.aviso && b.entre < a.entre && b.naLivre > a.naLivre, `volta ${n + 1}`);
  }
  for (let n = 1; n < 30; n++) { const f = forcaDoChefe(n); assert.ok(f.entre >= f.aviso + CHEFE.longe && f.aviso + CHEFE.longe > .9, `volta ${n}`); }
  for (const [id, k] of Object.entries(CENARIOS)) for (const b of BICHOS) for (let n = 1; n <= 6; n++) for (let s = 1; s <= 5; s++) {
    // Só a luta: começa logo antes da marca e para assim que o chefe perde.
    const j = jogar(b, s * 7919, n * 1000 + 900, false, k.nivel, n * 1000 - 20);
    assert.equal(j.chefes, 1, `${id} ${b.id} volta ${n}, semente ${s}: ${j.dist | 0} m`); assert.ok(j.vidas >= REGRAS.vidas, `${id} ${b.id} volta ${n}, semente ${s}: bateu`);
  }
});
test('quem não reage ao chefe apanha, e quem tem poder passa por cima', () => {
  const luta = (id, poder) => { const j = vazia(BICHOS.find(b => b.id === id)); j.dist = 1000; j.vidas = 5; j.pista = 0; j.chefe = { n: 1, fase: 'ataca', z: 11, x: 0, t: 0, onda: 0, ondas: 6, plano: null, soltou: false }; if (poder) { j.energia = 99; j.acao('poder'); } return rodar(j, 3.5); };
  assert.ok(luta('gato').vidas < 5);
  for (const id of ['tartaruga', 'raposa', 'papagaio']) assert.equal(luta(id, true).vidas, 5, id);
});
test('corrida guardada no meio do chefe volta igual, e a de uma versão antiga também abre', () => {
  const j = new Corrida(GATO, sorteio(5)); j.dist = 990; rodar(j, 6, j => { j.vidas = 9; }); assert.ok(j.chefe);
  const v = Corrida.retomar(GATO, j.nivel, j.guardar()); assert.deepEqual(v.guardar(), j.guardar());
  const g = j.guardar(); for (const c of ['extra', 'combo', 'tCombo', 'melhorCombo', 'escudo', 'tDobro', 'tIma', 'proxBonus', 'chefe', 'proxChefe', 'chefes']) delete g[c];
  g.dist = 2500; g.proxima = 44; const velha = Corrida.retomar(GATO, j.nivel, g); rodar(velha, 20, j => { j.vidas = 9; }); assert.ok(Number.isFinite(velha.ganhos) && velha.chefes <= 1);
});
test('todo cenário tem chefe, desenhado do começo ao fim em qualquer tela', () => {
  const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
  const { Tela } = vm.runInNewContext(['desenho.js', 'bichos.js', 'cenarios.js', 'chefes.js', 'corrida.js', 'tela.js'].map(ler).join('\n') + ';({ Tela })', { matchMedia: () => ({ matches: false }), Math });
  for (const [id, k] of Object.entries(CENARIOS)) for (const [w, h] of [[1200, 900], [390, 844]]) {
    assert.ok(k.chefe?.nome && k.chefe.cor && k.chefe.bala, id);
    const t = Object.assign(new Tela(telaFalsa()), { w, h, d: 2 }), j = new Corrida(GATO, sorteio(9), k.nivel), fases = new Set(), tipos = new Set(); j.dist = 940;
    for (let i = 0; i < 60 * 22; i++) {
      j.vidas = i < 1100 ? 9 : 1; j.escudo = i % 200 < 100; if (i % 300 === 0) { j.pegarBonus('ima'); j.pegarBonus('dobro'); }
      j.passoDe(1 / 120); j.passoDe(1 / 120); if (j.chefe) fases.add(j.chefe.fase); for (const o of j.itens) if (o.chefe || o.tipo === 'bonus') tipos.add(o.tipo);
      t.desenhar(j, 1 / 60, { cenario: k, menu: false });
    }
    assert.deepEqual([...fases], ['chega', 'ataca', 'sai'], id); assert.ok(tipos.has('desviar') && tipos.has('bonus'));
  }
});
