// Peças comuns dos testes: fichas de verdade e um jogador automático.
const test = require('node:test'), assert = require('node:assert');
const { Corrida, REGRAS, PODERES, MONSTROS, BONUS, COMBO, CHEFE, forcaDoChefe } = require('../js/corrida.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
// Lê as fichas de verdade: todo bicho novo entra nos testes sozinho.
const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const { ACESSORIOS, ROUPAS, desenharBicho, skinsDe, CENARIOS, BICHOS, ORELHAS, RABOS, MARCAS, PETISCOS } = vm.runInNewContext(ler('desenho.js') + ler('bichos.js') + ler('cenarios.js') + ler('chefes.js') + ';({ ACESSORIOS, ROUPAS, desenharBicho, skinsDe, CENARIOS, BICHOS, ORELHAS, RABOS, MARCAS, PETISCOS })');
const GATO = BICHOS[0];
const sorteio = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Jogador automático: usa só as mesmas ações de quem joga.
function jogar(bicho, semente, metros, comPoder, nivel, inicio) {
  const j = typeof nivel === 'function' ? nivel(bicho, sorteio(semente)) : new Corrida(bicho, sorteio(semente), nivel); // função: outro tipo de corrida
  if (inicio) Object.assign(j, { dist: inicio, proxChefe: Math.ceil(inicio / CHEFE.cada) * CHEFE.cada, itens: [], proxima: 30 });
  for (let i = 0; i < 1e6 && j.dist < metros && !j.fim && !(inicio && j.chefes); i++) {
    const obs = i % 12 ? [] : j.itens.filter(o => !['petisco', 'bonus'].includes(o.tipo) && !o.voa && o.z > -(o.comp / 2 || .34)).sort((a, b) => a.z - b.z);
    if (obs.length) {
      const especial = ['buraco', 'rolar'].includes(obs[0].tipo), borda = obs[0].z - (obs[0].comp || 0) / 2, v = j.velocidade;
      const linha = obs.filter(o => o.z - obs[0].z < 1), em = p => linha.find(o => o.pista === p)?.tipo;
      const alvo = [-1, 0, 1].filter(p => em(p) !== 'desviar').sort((a, b) => Math.abs(a - j.pista) - Math.abs(b - j.pista))[0];
      assert.notEqual(alvo, undefined, 'linha sem saída');
      const pula = especial || em(alvo) === 'pular';
      // No ar com outro pulo chegando: desce antes, como faria quem joga.
      if (pula && j.y > 0 && !j.ativo('voo') && borda > v * .2 && borda < v * .45) j.acao('abaixar');
      if (especial) { if (borda < v * (obs[0].comp ? .15 : .26) && borda > 0 && !j.y) j.acao('pular'); }
      else if (MONSTROS[obs[0].tipo]) { // espera o monstro travar e sai da pista dele
        const presas = linha.map(o => o.trava);
        if (presas.includes(j.pista)) j.acao(j.pista > 0 || (!j.pista && presas.includes(1)) ? 'esquerda' : 'direita');
      } else if (alvo !== j.pista) j.acao(alvo > j.pista ? 'direita' : 'esquerda');
      else if (linha[0].z < j.velocidade * .26 && linha[0].z > 0) {
        if (em(alvo) === 'pular' && !j.y) j.acao('pular');
        if (em(alvo) === 'abaixar' && j.tAbaixado < .35) j.acao('abaixar');
      }
    }
    if (comPoder && j.podeUsar) { j.acao('poder'); j.usos = (j.usos || 0) + 1; }
    j.escudo = false; // o escudo esconderia um percurso sem saída
    j.passoDe(1 / 120); j.eventos.length = 0;
  }
  return j;
}
// Os percursos são divididos em quatro partes, em arquivos separados, para rodarem ao mesmo tempo.
const fatia = (parte, de) => BICHOS.filter((b, i) => i % de === parte);
function livres(parte) {
  for (const b of fatia(parte, 4))
  test(`${b.id}: 40 percursos de 2 km sempre têm saída`, () => {
    for (let s = 1; s <= 40; s++) { const j = jogar(b, s * 7919, 2000); assert.equal(j.vidas, REGRAS.vidas, `semente ${s}, bateu até ${j.dist | 0} m`); assert.ok(j.petiscos > 0); }
  });
  for (const b of fatia(parte, 4))
  test(`${b.id}: usar ${b.poder.nome} nunca custa uma vida`, () => {
    for (let s = 1; s <= 40; s++) { const j = jogar(b, s * 7919, 2000, true); assert.ok(j.usos > 0); assert.ok(j.vidas >= REGRAS.vidas, `semente ${s}, bateu até ${j.dist | 0} m`); }
  });
}
function percursos(id, parte) {
  const k = CENARIOS[id];
  for (const b of fatia(parte, 4))
  test(`${k.nome} com ${b.id}: 30 percursos de 4 km têm saída, com e sem poder`, () => {
    for (let s = 1; s <= 30; s++) for (const poder of [false, true]) {
      const j = jogar(b, s * 7919, 4000, poder, k.nivel);
      assert.ok(j.vidas >= REGRAS.vidas && !j.fim, `semente ${s}, poder ${poder}, ${j.vidas} vidas em ${j.dist | 0} m`);
    }
  });
}
function viagens(parte) {
  globalThis.CENARIOS = CENARIOS; const { Viagem } = require('../js/viagem.js');
  for (const b of fatia(parte, 4)) for (const poder of [false, true])
  test(`Viagem com ${b.id}: 30 percursos de 4 km têm saída, ${poder ? 'com' : 'sem'} poder`, () => {
    for (let s = 1; s <= 30; s++) {
      const j = jogar(b, s * 7919, 4000, poder, (b, r) => new Viagem(b, r));
      assert.ok(j.vidas >= REGRAS.vidas && !j.fim, `semente ${s}, ${j.vidas} vidas em ${j.dist | 0} m`); assert.ok(j.etapa >= 8, `${j.etapa} portais`);
    }
  });
}
module.exports = { test, assert, Corrida, REGRAS, PODERES, MONSTROS, BONUS, COMBO, CHEFE, forcaDoChefe, skinsDe, CENARIOS, BICHOS, ORELHAS, RABOS, MARCAS, PETISCOS, GATO, sorteio, jogar, percursos, livres, viagens };

// Desenha uma corrida inteira num canvas falso, tão exigente quanto o do navegador.
function telaFalsa() {
  let abertos = 0;
  const c = new Proxy({ globalAlpha: 1 }, {
    get: (t, p) => p in t ? t[p] : (...a) => {
      for (let i = 0; i < a.length; i++) if (typeof a[i] === 'number' && !Number.isFinite(a[i])) assert.fail(`${String(p)} recebeu ${a[i]}`);
      if (p === 'ellipse' && !(a[2] >= 0 && a[3] >= 0)) assert.fail('raio negativo');
      if (p === 'save') abertos++;
      if (p === 'restore') abertos--;
      if (p === 'getTransform') return {};
      if (p === 'setTransform' && a.length === 6) assert.equal(abertos, 0, 'save sem restore');
      if (p === 'createLinearGradient' || p === 'createRadialGradient') return { addColorStop: o => assert.ok(o >= 0 && o <= 1) };
    },
    set(t, p, v) { if (typeof v === 'number' && !Number.isFinite(v)) assert.fail(`${String(p)} = ${v}`); t[p] = v; return true; }
  });
  return { getContext: () => c };
}
function desenhos(id, parte) { // parte 0: computador, parte 1: celular em pé
  const { Tela } = vm.runInNewContext(['desenho.js', 'bichos.js', 'cenarios.js', 'chefes.js', 'corrida.js', 'tela.js'].map(ler).join('\n') + ';({ Tela })', { matchMedia: () => ({ matches: false }), Math });
  const k = CENARIOS[id];
  for (const b of BICHOS) for (const [w, h] of [[[1200, 900], [390, 844]][parte]])
    test(`${k.nome}: desenha ${b.id} em ${w}x${h}, no menu e batendo até o fim`, () => {
      const t = Object.assign(new Tela(telaFalsa()), { w, h, d: 2 });
      let j = new Corrida(b, sorteio(w)); t.pulinho = 1;
      for (let i = 0; i < 60; i++) t.desenhar(j, 1 / 60, { cenario: k, menu: true, painel: h * .5 });
      for (let s = 1; s <= 3; s++) {
        j = new Corrida(b, sorteio(s * 7919), k.nivel); j.vidas = 12;
        for (let i = 0; i < 60 * 25; i++) {
          j.passoDe(1 / 120); j.passoDe(1 / 120);
          if (i === 200) { j.energia = b.poder.custo; j.acao('poder'); }
          for (const e of j.eventos.splice(0)) if (e.tipo === 'batida') { t.soltar('estrela', j.x, .7); t.tremor = 1; }
          t.desenhar(j, 1 / 60, { cenario: k, menu: false });
        }
      }
    });
}
Object.assign(module.exports, { desenhos, telaFalsa, ACESSORIOS, ROUPAS, desenharBicho });
