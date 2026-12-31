// O aplicativo Android (pasta app/) abre estes mesmos arquivos dentro do Capacitor, que deixa os plugins em window.Capacitor.
const Nativo = {
  get app() { return !!globalThis.Capacitor?.isNativePlatform?.(); },
  plugin(nome) { return this.app ? globalThis.Capacitor.Plugins?.[nome] : undefined; },
  // O botão voltar do Android. "voltar" devolve false quando já está na tela inicial, e aí o app vai para segundo plano.
  aoVoltar(voltar) { const app = this.plugin('App'); app?.addListener('backButton', () => { if (!voltar()) app.minimizeApp(); }); }
};
