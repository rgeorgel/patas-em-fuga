// Revezamento: três bichos na mesma corrida. Quem fica sem vidas passa a vez ao próximo (ver "trocar" em js/corrida.js).
// Vale em qualquer cenário. Recorde, ranking e desafio são separados dos de um bicho só: com três se vai bem mais longe.
const Revezamento = {
  id: 'trio', // ocupa o lugar do bicho nos recordes ("trio:rua") e nos desafios
  tamanho: 3,
  ranking: cenario => `${cenario}-trio`,
  // Só bichos que existem, sem repetir.
  limpar: lista => [...new Set(Array.isArray(lista) ? lista : [])].filter(id => BICHOS.some(b => b.id === id)).slice(0, 3),
  // Preenche as vagas a partir do bicho escolhido, na ordem do menu.
  completar(lista, primeiro) {
    const i = Math.max(0, BICHOS.findIndex(b => b.id === primeiro));
    return this.limpar([...this.limpar(lista), ...BICHOS.slice(i), ...BICHOS.slice(0, i)].map(b => b.id || b));
  },
  // Tocar num bicho: quem está na equipe sai, quem não está entra no fim. Com a equipe cheia, entra no lugar do último.
  alternar(lista, id) {
    if (lista.includes(id)) return lista.filter(b => b !== id);
    return [...lista.slice(0, this.tamanho - 1), id];
  }
};
if (typeof module !== 'undefined') module.exports = { Revezamento };
