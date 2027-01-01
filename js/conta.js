// Conta do jogador: leva petiscos, itens da loja e recordes de um aparelho para outro.
// Sem conta (ou sem conexão) tudo segue guardado só no aparelho. Os petiscos nunca são guardados como saldo:
//   saldo = ganhos neste aparelho + ganhos nos outros aparelhos - o que custou cada item.
// Como os ganhos só crescem, dá para reenviar ou juntar dois aparelhos sem contar nada duas vezes.
const Conta = {
  // O que pertence a quem joga; sair da conta volta a isto.
  vazio: () => ({ aparelho: Ranking.novoJogador(), ganhos: 0, outros: 0, itens: {}, recordes: {}, bicho: 'gato', cenario: 'rua', usando: null, roupa: null, skins: {}, apelido: '', jogador: null, enviados: {}, conta: null, usoEnviado: '', comprasConta: [], missoes: null, trio: false, equipe: [], casa: {} }),
  // Antes havia um saldo e uma lista de itens. O que já foi comprado fica, sem descontar de novo.
  migrar(salvo) {
    if (salvo.petiscos !== undefined) {
      salvo.ganhos = salvo.petiscos; salvo.itens = Object.fromEntries((salvo.meus || []).map(i => [i, 0]));
      delete salvo.petiscos; delete salvo.meus;
    }
    // A casinha entrou depois no que vai para a conta. Sem isto, o primeiro envio pareceria uma troca de roupa feita aqui.
    try { const u = JSON.parse(salvo.usoEnviado); if (!u.casa) salvo.usoEnviado = JSON.stringify({ ...u, casa: {} }); } catch { /* nada enviado ainda */ }
    return salvo;
  },
  saldo: s => Math.max(0, s.ganhos + s.outros - Object.values(s.itens).reduce((a, b) => a + b, 0)),
  tem: (s, item) => Object.hasOwn(s.itens, item),
  uso: s => ({ bicho: s.bicho, cenario: s.cenario, usando: s.usando, roupa: s.roupa, skins: s.skins, casa: s.casa }),
  // Junta a resposta do servidor. "trocar": pode mudar o bicho e a roupa em uso agora.
  unir(s, r, enviado, trocar) {
    s.outros = r.outros; s.itens = { ...s.itens, ...r.itens }; s.enviados = r.enviados; s.comprasConta = r.compras || [];
    for (const [k, m] of Object.entries(r.marcas)) s.recordes[k] = Math.max(s.recordes[k] || 0, m);
    if (enviado) s.usoEnviado = enviado;
    else if (trocar && JSON.stringify(this.uso(s)) === s.usoEnviado) {
      for (const [k, v] of Object.entries(r.uso || {})) if (v || k === 'usando' || k === 'roupa') s[k] = v;
      s.usoEnviado = JSON.stringify(this.uso(s));
    }
  },
  // Uma ida ao servidor. A escolha do bicho só vai se mudou aqui, para não desfazer a de outro aparelho.
  async sincronizar(s, podeTrocar) {
    const sessao = s.conta, uso = JSON.stringify(this.uso(s)), enviar = uso !== s.usoEnviado;
    const r = await chamarApi('conta/progresso', 'POST', { aparelho: s.aparelho, ganhos: s.ganhos, itens: s.itens, marcas: s.recordes, uso: enviar ? JSON.parse(uso) : null }, sessao.token);
    if (s.conta === sessao) this.unir(s, r, enviar && uso, podeTrocar());
  },
  // caminho: criar (vale a roupa daqui), entrar ou nova-senha (vale a da conta).
  async abrir(s, caminho, dados) {
    const nova = caminho === 'criar', r = await chamarApi(`conta/${caminho}`, 'POST', nova ? { ...dados, jogador: s.jogador } : dados, null, 15000);
    s.conta = { token: r.token, nome: r.nome, email: r.email }; s.jogador = r.jogador; s.apelido = r.nome; s.outros = 0;
    s.usoEnviado = nova ? '' : JSON.stringify(this.uso(s));
  },
  excluir: (quem, senha) => chamarApi('conta/excluir', 'POST', { quem, senha }, null, 15000),
  pedirCodigo: email => chamarApi('conta/esqueci', 'POST', { email }, null, 15000)
};
