// O aplicativo Android (pasta app/) abre estes mesmos arquivos dentro do Capacitor, que deixa os plugins em window.Capacitor.
const Nativo = {
  get app() { return !!globalThis.Capacitor?.isNativePlatform?.(); },
  plugin(nome) { return this.app ? globalThis.Capacitor.Plugins?.[nome] : undefined; },
  // O voltar do Android, no botão ou deslizando da borda. "voltar" devolve false quando já está na tela inicial, e aí o app vai para segundo plano.
  aoVoltar(voltar) {
    if (this.app) { const app = this.plugin('App'); app?.addListener('backButton', () => { if (!voltar()) app.minimizeApp(); }); return; }
    // No navegador, voltar sem histórico fecha o jogo: um passo a mais no histórico recebe o gesto no lugar.
    this.vigiado = !!history.state?.jogo;
    addEventListener('popstate', e => {
      this.vigiado = !!e.state?.jogo;
      if (!this.vigiado && voltar()) this.vigiar();
    });
  },
  // Chamado ao sair do menu e a cada toque: o Chrome ignora passos do histórico criados sem um toque da pessoa.
  // No iPhone instalado não há gesto de voltar, e criar histórico é que o ligaria.
  vigiado: false,
  vigiar() {
    if (this.app || this.vigiado || (Instalar.iphone && Instalar.dentro)) return;
    try { history.pushState({ jogo: true }, ''); this.vigiado = true; } catch { /* sem histórico aqui */ }
  }
};
