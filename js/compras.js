// Compras com dinheiro de verdade: só no aplicativo Android, pela Play Store. Os preços vêm de lá.
// Produto novo entra aqui, em Regras.cs (testes/compras.test.js confere) e na Play Console, com o mesmo id.
// "da": quais chaves da loja o produto libera. Tudo é para sempre, e a pessoa vê antes o que leva.
const PRODUTOS = [
  { id: 'apoiador', nome: 'Apoiador', frase: 'Petiscos em dobro em toda corrida e a skin Ouro em todos os bichos.', dobro: true, skin: 'ouro', da: c => c.endsWith(':ouro') },
  { id: 'pacote_estelar', nome: 'Pacote Estelar', frase: 'A skin Estelar de todos os bichos.', skin: 'estelar', da: c => c.endsWith(':estelar') },
  { id: 'pacote_terror', nome: 'Pacote Terror', frase: 'Zumbi, Múmia, Esqueleto e Vampiro em todos os bichos.', skin: 'vampiro', da: c => /:(zumbi|mumia|esqueleto|vampiro)$/.test(c) },
  { id: 'pacote_guarda_roupa', nome: 'Guarda-roupa', frase: 'Todas as roupas e todos os acessórios à venda na loja.', roupa: 'astronauta', da: c => !c.includes(':') }
];

const Compras = {
  precos: {}, // id: preço já escrito na moeda da pessoa; vazio enquanto a Play Store não responde
  get loja() { return Nativo.plugin('NativePurchases'); },
  // s.compras: feitas com a conta do Google deste aparelho. s.comprasConta: ligadas à conta do jogo, em qualquer aparelho.
  comprou: (s, id) => s.compras.includes(id) || s.comprasConta.includes(id),
  tem(s, chave) { return PRODUTOS.some(p => this.comprou(s, p.id) && p.da(chave)); },
  dobro(s) { return PRODUTOS.some(p => p.dobro && this.comprou(s, p.id)); },

  async buscarPrecos() {
    if (!this.loja) return;
    const { products } = await this.loja.getProducts({ productIdentifiers: PRODUTOS.map(p => p.id), productType: 'inapp' });
    this.precos = Object.fromEntries(products.map(p => [p.identifier, p.priceString]));
  },
  // O servidor pergunta ao Google se a compra existe e confirma o recebimento.
  validar: (s, compra) => chamarApi('compras', 'POST', { produto: compra.productIdentifier, token: compra.purchaseToken }, s.conta?.token, 20000),

  // Abre a janela de pagamento da Play Store. Devolve o texto para mostrar.
  async comprar(s, id) {
    let compra;
    try { compra = await this.loja.purchaseProduct({ productIdentifier: id, productType: 'inapp', autoAcknowledgePurchases: false }); }
    catch { await this.atualizar(s).catch(() => {}); return this.comprou(s, id) ? 'Este pacote já é seu!' : 'A compra não foi concluída.'; }
    try { await this.validar(s, compra); }
    catch (e) {
      if (e.codigo === 409) return 'Pagamento pendente. O pacote chega assim que ele for aprovado.';
      if (e.codigo === 422) return 'A Play Store não reconheceu esta compra.';
      return 'Compra recebida, mas falta confirmar com o servidor. Abra o jogo com internet para liberar.';
    }
    if (!s.compras.includes(id)) s.compras.push(id);
    return 'Obrigado! Tudo liberado.';
  },
  // Traz de volta o que já foi comprado, termina compras que ficaram no meio e tira as reembolsadas.
  // Sem resposta da Play Store, lança e nada muda.
  async atualizar(s) {
    if (!this.loja) return;
    const { purchases } = await this.loja.getPurchases({ productType: 'inapp' }), valem = [];
    for (const c of purchases) {
      const id = c.productIdentifier;
      if (c.purchaseState !== '1' || !PRODUTOS.some(p => p.id === id)) continue; // 1: paga
      if (s.compras.includes(id) && c.isAcknowledged && (!s.conta || s.comprasConta.includes(id))) { valem.push(id); continue; }
      try { await this.validar(s, c); valem.push(id); }
      catch (e) { if (e.codigo !== 422 && s.compras.includes(id)) valem.push(id); } // servidor fora do ar não tira nada
    }
    s.compras = valem;
  }
};
