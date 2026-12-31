// Ranking online (a API fica em servidor/). Sem endereço ou sem resposta, o jogo segue só com os recordes do aparelho.
// Endereço da API no ar, com https e sem barra no fim.
const RANKING_NO_AR = 'https://api-patas.georgel.ca';
const RANKING_URL = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:6700' : RANKING_NO_AR;

const Ranking = {
  async pedir(caminho, metodo = 'GET', corpo) {
    if (!RANKING_URL) throw new Error('Ranking online desligado.');
    const r = await fetch(`${RANKING_URL}/ranking/${caminho}`, {
      method: metodo, signal: AbortSignal.timeout(6000),
      ...(corpo && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
    });
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(dados.erro || 'O ranking está ocupado. Tente daqui a pouco.'), { codigo: r.status });
    return dados;
  },
  top(cenario) { return this.pedir(cenario); },
  // Devolve o número da partida, ou null sem conexão.
  comecar(cenario) { return this.pedir(`${cenario}/partidas`, 'POST').then(d => d.partida, () => null); },
  enviar(cenario, marca) { return this.pedir(cenario, 'POST', marca); },
  entra(top, metros, enviado = 0) { return metros > enviado && metros > 0 && (top.length < 10 || metros > top[top.length - 1].metros); },
  // Número sorteado que identifica o aparelho, sem nenhum dado da pessoa.
  novoJogador() {
    const h = [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');
    return h.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
  }
};
