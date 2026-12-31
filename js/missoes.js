// Missões do dia: três por dia, iguais para todo mundo, sorteadas pela data. Funcionam sem internet.
// Só o andamento fica guardado, em s.missoes = { dia, feito: [a, b, c] }; a lista sai sempre do número do dia.
// valor: o que a missão mede na corrida. soma: junta todas as corridas do dia; sem ela, vale a melhor corrida.
const TIPOS_MISSAO = {
  petiscos: { soma: true, valor: j => j.ganhos, texto: m => `Junte ${m.alvo} petiscos` },
  metros: { soma: true, valor: j => j.dist, texto: m => `Corra ${m.alvo} m no total` },
  poder: { soma: true, valor: j => j.poderes, texto: m => `Use o poder ${m.alvo} vezes` },
  limpo: { valor: j => j.dist - j.batidaEm, texto: m => `Corra ${m.alvo} m sem bater` },
  alcance: { valor: j => j.dist, texto: m => `Chegue a ${m.alvo} m em uma corrida` },
  cheia: { valor: j => j.ganhos, texto: m => `Junte ${m.alvo} petiscos em uma só corrida` }
};
const Missoes = {
  // Número do dia no calendário de quem joga: vira à meia-noite do aparelho.
  hoje: (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5),
  // Uma leve, uma para experimentar outro bicho ou cenário e um desafio. O castelo fica de fora: o modo terror é escolha de cada um.
  lista(dia) {
    const gira = (l, n) => l[n % l.length], cenarios = Object.keys(CENARIOS).filter(c => !CENARIOS[c].terror), bonus = c => CENARIOS[c].nivel.bonus;
    const meio = gira(cenarios, Math.floor(dia / 2)), longe = gira(cenarios, Math.floor(dia / 3));
    return [
      { premio: 100, ...gira([{ tipo: 'petiscos', alvo: 100 }, { tipo: 'poder', alvo: 3 }, { tipo: 'metros', alvo: 1500 }], dia) },
      { premio: 150, ...(dia % 2 ? { tipo: 'petiscos', cenario: meio, alvo: Math.round(8 * bonus(meio)) * 10 } : { tipo: 'metros', bicho: gira(BICHOS, dia / 2).id, alvo: 1500 }) },
      { premio: 250, ...gira([{ tipo: 'limpo', alvo: 500 }, { tipo: 'alcance', cenario: longe, alvo: Math.round((1200 - 200 * bonus(longe)) / 50) * 50 }, { tipo: 'cheia', alvo: 150 }], dia) }
    ];
  },
  texto(m) {
    return TIPOS_MISSAO[m.tipo].texto(m) + (m.cenario ? `, no cenário ${CENARIOS[m.cenario].nome}` : '') + (m.bicho ? ` com ${BICHOS.find(b => b.id === m.bicho).nome}` : '');
  },
  // Troca as missões quando o dia vira. Não é chamada no meio da corrida: a que passa da meia-noite termina valendo para o dia em que começou.
  renovar(s, dia = this.hoje()) {
    const m = s.missoes;
    if (m?.dia !== dia || !Array.isArray(m.feito) || m.feito.length !== 3) s.missoes = { dia, feito: [0, 0, 0] };
  },
  // As de hoje com o andamento, para mostrar na tela.
  ver: s => Missoes.lista(s.missoes.dia).map((m, i) => ({ ...m, feito: Math.floor(s.missoes.feito[i]), cumprida: s.missoes.feito[i] >= m.alvo })),
  // Medidas da corrida agora. Contar compara com a foto anterior, para não somar o mesmo trecho duas vezes.
  foto: j => Object.fromEntries(Object.entries(TIPOS_MISSAO).map(([t, k]) => [t, k.valor(j)])),
  // Atualiza o andamento, paga os prêmios e devolve as missões cumpridas agora.
  contar(s, antes, agora, onde) {
    const { feito, dia } = s.missoes;
    return this.lista(dia).filter((m, i) => {
      if (feito[i] >= m.alvo || (m.bicho && m.bicho !== onde.bicho) || (m.cenario && m.cenario !== onde.cenario)) return false;
      feito[i] = Math.min(m.alvo, TIPOS_MISSAO[m.tipo].soma ? feito[i] + agora[m.tipo] - antes[m.tipo] : Math.max(feito[i], agora[m.tipo]));
      if (feito[i] < m.alvo) return false;
      s.ganhos += m.premio; return true;
    });
  }
};
