// Rode com: node --test testes/*.test.js (os arquivos rodam em paralelo)
const { test, assert, Corrida, REGRAS, PODERES, MONSTROS, skinsDe, CENARIOS, BICHOS, ORELHAS, RABOS, MARCAS, PETISCOS, GATO, sorteio, jogar } = require('./ajuda.js');

test('fichas e skins usam peças que existem e ids únicos', () => {
  for (const b of BICHOS) {
    assert.ok(PETISCOS[b.petisco] && PODERES[b.poder.id] && b.poder.custo > 0, b.id);
    assert.equal(new Set(skinsDe(b).map(s => s.id)).size, skinsDe(b).length);
    for (const s of [{}, ...skinsDe(b)]) {
      const v = { ...b, ...s }, onde = `${b.id} ${s.id}`;
      assert.ok(ORELHAS[v.orelha] && RABOS[v.rabo] && (!v.marca || MARCAS[v.marca]), onde);
      for (const c of ['corpo', 'escuro', 'claro', 'coleira', ...(b.corpo === 'ave' ? ['asa', 'bico'] : [])]) assert.match(v.cores[c], /^#[0-9a-f]{6}$/, `${onde} ${c}`);
    }
  }
});
test('a dificuldade cresce sem parar e respeita a ordem dos cenários', () => {
  const em = (id, dist) => { const j = new Corrida(GATO, sorteio(1), CENARIOS[id].nivel); j.dist = dist; return j; };
  for (const id of Object.keys(CENARIOS)) for (const [a, b] of [[0, 500], [500, 1000], [1000, 2000], [2000, 3000]]) { assert.ok(em(id, b).intervalo < em(id, a).intervalo); assert.ok(em(id, b).cruzeiro > em(id, a).cruzeiro); }
  for (const d of [0, 1000, 3000]) assert.ok(em('rua', d).intervalo > em('sala', d).intervalo && em('sala', d).intervalo > em('telhado', d).intervalo);
});
test('buraco derruba quem não pula, em qualquer pista, e o bônus conta', () => {
  for (const [pista, pula, vidas] of [[0, false, 2], [1, false, 2], [1, true, 3]]) {
    const j = new Corrida(GATO, sorteio(1), CENARIOS.telhado.nivel); j.proxima = 1e6; j.pista = j.x = pista;
    j.itens = [{ tipo: 'buraco', pista: 0, z: 3, y: 0, comp: 2.2 }]; if (pula) j.acao('pular');
    for (let i = 0; i < 300; i++) j.passoDe(1 / 120);
    assert.equal(j.vidas, vidas); assert.equal(j.itens.length, 0);
  }
  const t = tipo => { const n = CENARIOS[tipo].nivel, j = new Corrida(GATO, sorteio(1), n); j.petiscos = 5; return j.ganhos; };
  assert.deepEqual([t('rua'), t('sala'), t('telhado')], [5, 7, 10]);
});
test('monstros perseguem, travam a pista e tiram uma vida de quem não escapa', () => {
  const caso = (tipo, reagir) => {
    const j = new Corrida(GATO, sorteio(1), CENARIOS.castelo.nivel); j.proxima = 1e6; j.itens = [{ tipo, pista: -1, z: 18, y: 0, variante: 0, sobe: 0, trava: null }];
    j.acao('direita'); const o = j.itens[0]; let fez = false;
    for (let i = 0; i < 360; i++) { j.passoDe(1 / 120); if (o.trava !== null && !fez) { fez = true; assert.equal(o.trava, 1); reagir && j.acao(reagir); } }
    assert.ok(fez); return j.vidas;
  };
  for (const t of ['fantasma', 'zumbi']) { assert.equal(caso(t), 2); assert.equal(caso(t, 'esquerda'), 3); assert.equal(caso(t, 'pular'), 2); }
  assert.equal(caso('fantasma', 'abaixar'), 3); assert.equal(caso('zumbi', 'abaixar'), 2);
});
test('bota de gigante, tubarão e orca atacam e cada um tem sua saída', () => {
  const caso = (cenario, tipo, reagir, dupla, de = 0) => {
    const j = new Corrida(GATO, sorteio(4), CENARIOS[cenario].nivel); j.proxima = 1e6; j.pista = j.x = de;
    j.itens = [{ tipo, pista: tipo === 'orca' ? 2.6 : 1, z: 18, y: 0, variante: 0, sobe: 0, trava: null, alto: 1, dupla }];
    let fez = false;
    for (let i = 0; i < 400; i++) {
      j.passoDe(1 / 120); const presas = j.itens.map(o => o.trava);
      if (!fez && presas[0] !== null && presas[0] !== undefined && (MONSTROS[tipo].passa !== 'pular' || reagir !== 'pular' || j.itens[0].z < j.velocidade * .26)) {
        fez = true; if (dupla) assert.equal(new Set(presas).size, 2);
        if (reagir === 'sair') { const livre = [-1, 0, 1].find(p => !presas.includes(p) && Math.abs(p - j.pista) === 1); assert.notEqual(livre, undefined); j.acao(livre > j.pista ? 'direita' : 'esquerda'); }
        else if (reagir) j.acao(reagir);
      }
    }
    assert.ok(fez); return j.vidas;
  };
  for (const [k, t] of [['gigante', 'pe'], ['mar', 'tubarao'], ['mar', 'orca'], ['espaco', 'et'], ['espaco', 'meteoro'], ['gigante', 'formiga']]) { assert.equal(caso(k, t), 2, t); assert.equal(caso(k, t, 'sair'), 3, t); assert.equal(caso(k, t, 'abaixar'), 2, t); }
  assert.equal(caso('mar', 'tubarao', 'pular'), 3); assert.equal(caso('mar', 'orca', 'pular'), 2); assert.equal(caso('gigante', 'pe', 'pular'), 2);
  assert.equal(caso('gigante', 'formiga', 'pular'), 3); assert.equal(caso('espaco', 'meteoro', 'pular'), 3); assert.equal(caso('espaco', 'et', 'pular'), 2);
  for (const [k, t] of [['gigante', 'pe'], ['espaco', 'meteoro']]) for (const de of [-1, 0, 1]) assert.equal(caso(k, t, 'sair', true, de), 3, `par de ${t}, pista ${de}`);
});
test('castelo tem apagões, e mesmo neles dá tempo de ver o que vem', () => {
  const j = new Corrida(GATO, sorteio(1), CENARIOS.castelo.nivel);
  j.dist = 10; assert.equal(j.escuro, 0); const claro = j.alcance; j.dist = 80; assert.equal(j.escuro, 1); assert.ok(j.alcance < claro);
  for (const d of [80, 1510, 3980]) { j.dist = d; assert.ok(j.alcance / j.cruzeiro >= .9, `${d} m`); }
  assert.equal(new Corrida(GATO, sorteio(1)).alcance, Infinity);
});
test('todo cenário tem os três tipos de obstáculo', () => {
  for (const [id, k] of Object.entries(CENARIOS)) { for (const t of ['pular', 'abaixar', 'desviar']) assert.ok(k.obstaculos[t].length >= 2, `${id} ${t}`); assert.ok(k.enfeites.length && k.fundo && k.nome); }
});
const comPoder = (id, itens = []) => { const b = BICHOS.find(b => b.id === id), j = new Corrida(b, sorteio(3)); j.itens = itens; j.proxima = 1e6; j.energia = b.poder.custo; j.acao('poder'); return j; };
const rodar = (j, s, f) => { for (let i = 0; i < s * 120; i++) { j.passoDe(1 / 120); f?.(j); } return j; };
test('cada poder faz o que promete', () => {
  assert.equal(comPoder('gato').vidas, 4);
  assert.equal(rodar(comPoder('cachorro', [-1, 1].map(pista => ({ tipo: 'petisco', pista, z: 8, y: .25 }))), 2).petiscos, 2);
  const c = rodar(comPoder('coelho', [{ tipo: 'desviar', pista: 0, z: 6, y: 0 }]), .05); c.acao('pular'); rodar(c, .3); c.acao('pular'); let alto = 0; rodar(c, 1, j => { alto = Math.max(alto, j.y); });
  assert.ok(alto > 1.8, `altura ${alto}`); assert.equal(c.vidas, 3);
  const p = rodar(comPoder('papagaio', [{ tipo: 'desviar', pista: 0, z: 25, y: 0 }]), 4); assert.equal(p.vidas, 3); assert.ok(p.y > 1.8); assert.ok(p.petiscos > 0); rodar(p, 3); assert.equal(p.y, 0);
  const r = comPoder('raposa', ['desviar', 'pular', 'abaixar'].map((tipo, i) => ({ tipo, pista: 0, z: 10 + i * 8, y: 0 }))); assert.ok(r.velocidade > r.cruzeiro); rodar(r, 3); assert.equal(r.vidas, 3);
  const tres = () => ['desviar', 'pular', 'abaixar'].map((tipo, i) => ({ tipo, pista: 0, z: 10 + i * 8, y: 0 }));
  const t = comPoder('tartaruga', [...tres(), { tipo: 'buraco', pista: 0, z: 38, y: 0, comp: 3 }]); assert.equal(t.velocidade, t.cruzeiro); rodar(t, 5); assert.equal(t.vidas, 3);
  t.itens = [{ tipo: 'desviar', pista: 0, z: 60, y: 0 }]; rodar(t, 7); assert.equal(t.vidas, 2, 'o casco acaba');
  const m = comPoder('morsa', [...tres(), { tipo: 'buraco', pista: 0, z: 34, y: 0, comp: 3 }, { tipo: 'zumbi', pista: 1, z: 40, y: 0, sobe: 0, trava: null }, { tipo: 'petisco', pista: 0, z: 20, y: .25 }]);
  assert.ok(m.itens.every(o => o.voa || o.tipo === 'petisco')); rodar(m, 5); assert.equal(m.vidas, 3); assert.equal(m.petiscos, 1);
  const k = comPoder('capivara', [{ tipo: 'zumbi', pista: 0, z: 12, y: 0, sobe: 0, trava: null }, { tipo: 'pe', pista: 0, z: 20, y: 0, sobe: 0, trava: 0, alto: .3 }]);
  rodar(k, 1); assert.ok(k.velocidade < k.cruzeiro * .75); rodar(k, 3); assert.equal(k.vidas, 3, 'monstro com sono não machuca');
  k.itens = [{ tipo: 'desviar', pista: 0, z: 6, y: 0 }]; rodar(k, 1); assert.equal(k.vidas, 2, 'obstáculo comum ainda machuca'); rodar(k, 5); assert.equal(k.ritmo, 1, 'o ritmo volta');
  k.itens = [{ tipo: 'zumbi', pista: 0, z: 18, y: 0, sobe: 0, trava: null }]; rodar(k, 3); assert.equal(k.vidas, 1, 'a calmaria acaba');
  const g = new Corrida(GATO, sorteio(1)); g.acao('poder'); assert.equal(g.vidas, 3, 'sem carga não funciona');
  g.vidas = 7; g.energia = 99; g.acao('poder'); assert.equal(g.vidas, 7);
});
test('parado, perde as vidas e a corrida termina', () => {
  const j = new Corrida(GATO, sorteio(5));
  for (let i = 0; i < 120 * 300 && !j.fim; i++) j.passoDe(1 / 120);
  assert.ok(j.fim); assert.equal(j.vidas, 0);
  const d = j.dist; j.acao('pular'); j.passoDe(1); assert.equal(j.dist, d);
});
test('não sai das pistas e cada obstáculo pede a ação certa', () => {
  const j = new Corrida(GATO, sorteio(1)); j.acao('direita'); j.acao('direita'); assert.equal(j.pista, 1);
  for (const [tipo, acao, vidas] of [['pular', 'pular', 3], ['pular', 'abaixar', 2], ['abaixar', 'abaixar', 3], ['abaixar', 'pular', 2], ['desviar', 'pular', 2]]) {
    const k = new Corrida(GATO, sorteio(1)); k.itens = [{ tipo, pista: 0, z: 1.6, y: 0 }]; k.acao(acao);
    for (let i = 0; i < 60; i++) k.passoDe(1 / 120);
    assert.equal(k.vidas, vidas, `${tipo} com ${acao}`);
  }
});
test('cada cenário só solta obstáculos que ele sabe desenhar', () => {
  for (const [id, k] of Object.entries(CENARIOS)) {
    const j = new Corrida(GATO, sorteio(11), k.nivel), tipos = new Set();
    for (let i = 0; i < 3000; i++) { j.novaLinha(); for (const o of j.itens.splice(0)) tipos.add(o.tipo); }
    for (const t of tipos) assert.ok(['petisco', 'buraco', 'bonus'].includes(t) || k.obstaculos[t], `${id} soltou ${t}`);
    assert.deepEqual(Object.keys(MONSTROS).filter(t => tipos.has(t)).sort(), [...(k.nivel.tipos || [])].sort(), id);
  }
});
test('roupas e acessórios vestem todo bicho e toda skin, de frente e de costas', () => {
  const { telaFalsa, ACESSORIOS, ROUPAS, desenharBicho } = require('./ajuda.js'), c = telaFalsa().getContext('2d');
  const ids = [...ACESSORIOS, ...ROUPAS].map(i => i.id); assert.equal(new Set(ids).size, ids.length);
  for (const i of [...ACESSORIOS, ...ROUPAS]) assert.ok((i.preco > 0) !== !!i.conquista && i.nome, i.id);
  for (const b of BICHOS) for (const s of [{}, ...skinsDe(b)]) for (const r of [null, ...ROUPAS]) for (const a of [null, ...ACESSORIOS]) for (const frente of [true, false]) {
    c.setTransform(1, 0, 0, 1, 0, 0); // acusa save sem restore do desenho anterior
    desenharBicho(c, { ...b, ...s, id: b.id }, { rabo: .5, passo: 1, correndo: !frente, noAr: !frente }, frente, a, r);
  }
});
test('corrida guardada volta igual e segue do mesmo ponto', () => {
  for (const [id, k] of Object.entries(CENARIOS)) {
    const j = jogar(GATO, 7919, 900, true, k.nivel), g = JSON.parse(JSON.stringify(j.guardar())), v = Corrida.retomar(GATO, k.nivel, g);
    assert.deepEqual(v.guardar(), j.guardar(), id); assert.equal(v.ganhos, j.ganhos);
    j.sorteio = sorteio(9); v.sorteio = sorteio(9); // daqui em diante, o mesmo acaso para os dois
    for (let i = 0; i < 600; i++) { j.passoDe(1 / 120); v.passoDe(1 / 120); }
    assert.deepEqual(v.guardar(), j.guardar(), id);
  }
  const fim = new Corrida(GATO); fim.vidas = 0; fim.fim = true;
  for (const ruim of [null, {}, { itens: [] }, fim.guardar()]) assert.equal(Corrida.retomar(GATO, CENARIOS.rua.nivel, ruim), null);
});
