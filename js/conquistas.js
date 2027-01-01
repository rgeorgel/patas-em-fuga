// Álbum de conquistas: cada figurinha é ganha uma vez e fica para sempre. As regras são só estas fichas.
// Fica guardada em s.itens como "conquista:<id>", com preço 0: assim vai para a conta junto com os itens da loja.
// valor(r, j, s): r = recordes por "bicho:cenário", já com a corrida de agora; j = a corrida, ou null fora dela; s = o progresso salvo.
// naCorrida: só dá para medir correndo, então o álbum não mostra andamento.
// Prêmio: o acessório de js/bichos.js que tiver "conquista" com o id dela.
const recordeCom = (r, bicho) => Math.max(0, ...Object.keys(r).filter(k => k.startsWith(bicho + ':')).map(k => r[k]));
const cenariosClaros = () => Object.keys(CENARIOS).filter(c => !CENARIOS[c].terror);
const CONQUISTAS = [
  ...BICHOS.map(b => ({ id: b.id, nome: `Craque: ${b.nome}`, texto: `Corra 1000 m com ${b.nome}`, alvo: 1000, unidade: ' m', valor: r => recordeCom(r, b.id), rosto: b.id })),
  { id: 'turma', nome: 'Turma completa', texto: 'Corra 300 m com cada um dos bichos', alvo: BICHOS.length, valor: r => BICHOS.filter(b => recordeCom(r, b.id) >= 300).length,
    desenho(c) { for (const [i, x, y] of [[4, -36, -34], [2, 36, -34], [0, -28, 0], [1, 28, 0]]) { c.save(); c.translate(x, y); c.scale(.62, .62); desenharBicho(c, BICHOS[i], {}, true); c.restore(); } } },
  { id: 'volta', nome: 'Volta ao mundo', texto: 'Corra 300 m em todos os cenários com o mesmo bicho (o castelo não conta)', alvo: cenariosClaros().length,
    valor: r => Math.max(...BICHOS.map(b => cenariosClaros().filter(c => r[`${b.id}:${c}`] >= 300).length)), bicho: 'papagaio' },
  { id: 'maratona', nome: 'Maratonista', texto: 'Chegue a 3000 m em uma corrida', alvo: 3000, unidade: ' m', valor: r => Math.max(0, ...BICHOS.map(b => recordeCom(r, b.id))), bicho: 'cachorro' },
  { id: 'coragem', nome: 'Sem medo', texto: 'Corra 500 m no castelo mal-assombrado', alvo: 500, unidade: ' m', valor: r => Math.max(0, ...BICHOS.map(b => r[`${b.id}:castelo`] || 0)), bicho: 'gato' },
  { id: 'intocavel', nome: 'Intocável', texto: 'Corra 1000 m sem bater', alvo: 1000, naCorrida: true, valor: (r, j) => j ? j.dist - j.batidaEm : 0, bicho: 'raposa' },
  { id: 'combo', nome: 'Boca cheia', texto: 'Faça um combo de 80 petiscos', alvo: 80, naCorrida: true, valor: (r, j) => j ? j.melhorCombo : 0,
    desenho(c) { for (const [i, x, y] of [[0, -34, -28], [1, 32, -34], [2, 0, -72], [3, -30, -108], [4, 36, -104]]) { c.save(); c.translate(x, y); PETISCOS[BICHOS[i].petisco](c); c.restore(); } } },
  { id: 'chefe', nome: 'Aqui não, chefe', texto: 'Vença um chefe', alvo: 1, naCorrida: true, valor: (r, j) => j ? j.chefes : 0, desenho(c) { c.scale(.48, .48); CENARIOS.rua.chefe.desenho(c, { bravo: true }, 0); } },
  { id: 'chefes', nome: 'Caça-chefes', texto: 'Vença três chefes na mesma corrida', alvo: 3, naCorrida: true, valor: (r, j) => j ? j.chefes : 0, desenho(c) { c.translate(0, -16); c.scale(.46, .46); CENARIOS.espaco.chefe.desenho(c, { bravo: true }, 0); } },
  { id: 'cofrinho', nome: 'Cofrinho', texto: 'Junte 5000 petiscos ao todo', alvo: 5000, valor: (r, j, s) => s.ganhos + s.outros,
    desenho(c) {
      forma(c, '#ff9ccf', elipse(0, -56, 58, 46), true); for (const s of [-1, 1]) { forma(c, '#ff9ccf', poligono(s * 46, -84, s * 40, -122, s * 14, -98), true); membro(c, '#e0719f', 17, s * 30, -14, s * 30, -8); }
      forma(c, '#e0719f', caixa(-18, -98, 36, 7, 3)); forma(c, '#ffc2e0', elipse(0, -46, 21, 15)); for (const s of [-1, 1]) { forma(c, '#a83c6c', elipse(s * 8, -46, 3.5, 5)); forma(c, TINTA, elipse(s * 27, -66, 5, 7)); }
    } }
];
const Conquistas = {
  chave: q => `conquista:${q.id}`,
  tem: (s, q) => Conta.tem(s, Conquistas.chave(q)),
  premio: q => ACESSORIOS.find(a => a.conquista === q.id),
  // Dá as figurinhas que faltavam e já foram merecidas, e devolve só as novas. Fora de uma corrida, vale o que está nos recordes.
  conferir(s, j = null, onde = null) {
    const r = { ...s.recordes }; if (j) { const k = `${onde.bicho}:${onde.cenario}`; r[k] = Math.max(r[k] || 0, j.dist); }
    return CONQUISTAS.filter(q => {
      if (this.tem(s, q) || q.valor(r, j, s) < q.alvo) return false;
      s.itens[this.chave(q)] = 0; return true;
    });
  },
  // O álbum inteiro, com o andamento do que dá para medir fora da corrida.
  ver: s => CONQUISTAS.map(q => ({ ...q, tem: Conquistas.tem(s, q), feito: q.naCorrida ? null : Math.min(q.alvo, Math.floor(q.valor(s.recordes, null, s))) }))
};
