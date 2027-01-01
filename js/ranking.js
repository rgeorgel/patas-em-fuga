// Ranking online (a API fica em servidor/). Sem endereço ou sem resposta, o jogo segue só com os recordes do aparelho.
// Endereço da API no ar, com https e sem barra no fim.
const RANKING_NO_AR = 'https://api-patas.georgel.ca';
// No aplicativo o endereço da página também é localhost, mas a API é a que está no ar.
const RANKING_URL = !Nativo.app && ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:6700' : RANKING_NO_AR;

// "sessao": token de quem entrou na conta.
async function chamarApi(caminho, metodo, corpo, sessao, espera = 6000) {
  if (!RANKING_URL) throw new Error('Ranking online desligado.');
  const r = await fetch(`${RANKING_URL}/${caminho}`, {
    method: metodo, signal: AbortSignal.timeout(espera),
    headers: { ...(corpo && { 'Content-Type': 'application/json' }), ...(sessao && { Authorization: `Bearer ${sessao}` }) },
    ...(corpo && { body: JSON.stringify(corpo) })
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(dados.erro || 'O servidor está ocupado. Tente daqui a pouco.'), { codigo: r.status });
  return dados;
}

const Ranking = {
  pedir: (caminho, metodo = 'GET', corpo) => chamarApi(`ranking/${caminho}`, metodo, corpo),
  top(cenario) { return this.pedir(cenario); },
  // Devolve o número da partida, ou null sem conexão. Insiste enquanto "vale" (a corrida ainda está acontecendo):
  // sem número ela não entra no ranking. O servidor conta o tempo a partir daqui, por isso as tentativas param após cerca de um minuto.
  async comecar(cenario, vale = () => true, esperas = [1, 2, 4, 5, 5, 5, 10, 10, 10]) {
    for (let i = 0; ; i++) {
      try { return (await this.pedir(`${cenario}/partidas`, 'POST')).partida; }
      catch (erro) { if (i >= esperas.length || erro.codigo >= 400 && erro.codigo < 500 && erro.codigo !== 429) return null; }
      await new Promise(ok => setTimeout(ok, esperas[i] * 1000));
      if (!vale()) return null;
    }
  },
  enviar(cenario, marca) { return this.pedir(cenario, 'POST', marca); },
  entra(top, metros, enviado = 0) { return metros > enviado && metros > 0 && (top.length < 10 || metros > top[top.length - 1].metros); },
  denunciar(cenario, apelido, jogador) { return this.pedir(`${cenario}/denuncias`, 'POST', { apelido, jogador }); },
  // Número sorteado que identifica o aparelho, sem nenhum dado da pessoa.
  novoJogador() {
    const h = [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');
    return h.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
  }
};
