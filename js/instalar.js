// Instalar o jogo como aplicativo. O Android oferece por um evento; no iPhone a pessoa instala pelo menu Compartilhar.
const Instalar = {
  convite: null, mudou() {},
  // Já aberto como aplicativo?
  get dentro() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
  get iphone() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); },
  get pode() { return !Nativo.app && !this.dentro && window.top === window && (!!this.convite || this.iphone); },
  // Devolve false quando não há convite do navegador, e aí mostramos o passo a passo.
  pedir() {
    if (!this.convite) return false;
    this.convite.prompt(); this.convite = null; this.mudou(); // o convite só vale uma vez
    return true;
  }
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); Instalar.convite = e; Instalar.mudou(); });
addEventListener('appinstalled', () => { Instalar.convite = null; Instalar.mudou(); });
// Sem isso o jogo funciona igual, só não abre sem internet.
// No aplicativo os arquivos já estão no aparelho.
if (!Nativo.app) try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* bloqueado aqui */ }
