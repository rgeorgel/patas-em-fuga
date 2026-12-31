const { test, assert, CENARIOS, BICHOS } = require('./ajuda.js');
const { Aula, LICOES } = require('../js/aula.js');
const andar = (j, s, f) => { for (let i = 0; i < s * 120 && !j.completa; i++) { f?.(j, i); j.passoDe(1 / 120); } return j; };
// Faz o movimento pedido "quando" metros antes do obstáculo.
const aluno = quando => j => {
  const id = LICOES[j.licao].id, o = j.itens.find(o => o.licao && !o.voa && o.z > .34);
  if (id === 'poder') { if (j.podeUsar) j.acao('poder'); return; }
  if (!o || o.z > quando) return;
  if (id === 'desviar') { if (o.pista === j.pista) j.acao('direita'); } else if (!j.y && !j.tAbaixado) j.acao(id);
};

test('todo bicho termina a aula em qualquer cenário, sem errar e sem perder vida', () => {
  for (const b of BICHOS) for (const k of Object.values(CENARIOS)) for (const quando of [2.6, 3.5]) {
    const j = andar(new Aula(b, k.nivel), 60, aluno(quando)), onde = `${b.id} em ${k.nome}, a ${quando} m`;
    assert.ok(j.completa, onde); assert.ok(j.vidas >= 3 && !j.fim, onde); assert.ok(j.tempo < 35, `${onde}: ${j.tempo} s`);
    const tipos = j.eventos.map(e => e.tipo); assert.ok(!tipos.slice(0, tipos.indexOf('pronto')).includes('quebra'), onde); // depois do poder, é o urro da morsa
    assert.equal(j.eventos.filter(e => e.tipo === 'acertou').length, 3);
  }
});
test('o obstáculo espera por quem não faz nada, e nada termina a corrida', () => {
  const j = andar(new Aula(BICHOS[0]), 120);
  assert.equal(j.licao, 0); assert.ok(j.velocidade < .01); assert.ok(j.itens[0].z >= 2.4); assert.equal(j.vidas, 3);
});
test('errar repete a lição sem tirar vida', () => {
  const j = new Aula(BICHOS[0]); j.licao = 1; j.itens = []; j.montar();
  andar(j, 4, j => { const o = j.itens.find(o => o.licao); if (o && !j.y && o.z < 6 && !j.fez) { j.fez = true; j.acao('pular'); } if (j.fez && j.y > 0) j.acao('abaixar'); });
  for (const o of j.itens) if (o.licao) o.z = .2;
  j.y = j.tPulo = j.tAbaixado = 0; andar(j, 2);
  assert.equal(j.vidas, 3); assert.equal(j.licao, 1); assert.match(j.texto(true), /^Quase!/); assert.ok(j.itens.some(o => o.licao));
});
test('a trilha de petiscos volta para quem a perdeu', () => {
  const j = new Aula(BICHOS[0]); j.licao = 3; j.itens = []; j.montar(); j.acao('direita');
  andar(j, 3); assert.equal(j.podeUsar, false); andar(j, 5); assert.equal(j.podeUsar, true); assert.match(j.texto(false), /Aperte E/);
});
