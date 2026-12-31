/*
  Transforma o caminho do dedo em ações, sem depender da tela.
  - Um deslize vale uma ação, por mais longo que seja.
  - Mudar de direção sem soltar emenda outra ação. Voltar para trás pede um caminho maior,
    porque o polegar sempre recua um pouco sozinho.
  - Parar o dedo por um instante libera repetir a mesma direção.
  - Dois toques rápidos usam o poder.
*/
const GESTO = { minimo: 26, volta: 48, pausa: 110, toque: 14, tempoToque: 240, entreToques: 330, distToques: 70 };
const OPOSTA = { esquerda: 'direita', direita: 'esquerda', pular: 'abaixar', abaixar: 'pular' };

class Gestos {
  constructor() { this.dedos = new Map(); this.ultimoToque = null; }
  limpar() { this.dedos.clear(); this.ultimoToque = null; }
  desce(id, x, y, t) { this.dedos.set(id, { x, y, x0: x, y0: y, t0: t, t, ultima: null, agiu: false, andou: 0 }); }
  move(id, x, y, t) {
    const g = this.dedos.get(id); if (!g) return null;
    if (t - g.t > GESTO.pausa) { g.ultima = null; g.x = g.px ?? g.x; g.y = g.py ?? g.y; }
    g.t = t; g.px = x; g.py = y; g.andou = Math.max(g.andou, Math.hypot(x - g.x0, y - g.y0));
    const dx = x - g.x, dy = y - g.y, dist = Math.max(Math.abs(dx), Math.abs(dy));
    const acao = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'direita' : 'esquerda') : (dy > 0 ? 'abaixar' : 'pular');
    // Continua o mesmo deslize: a origem acompanha o dedo.
    if (dist && acao === g.ultima) { g.x = x; g.y = y; return null; }
    if (dist < (OPOSTA[acao] === g.ultima ? GESTO.volta : GESTO.minimo)) return null;
    g.x = x; g.y = y; g.ultima = acao; g.agiu = true; this.ultimoToque = null;
    return acao;
  }
  sobe(id, x, y, t) {
    const g = this.dedos.get(id); this.dedos.delete(id);
    if (!g || g.agiu || g.andou > GESTO.toque || t - g.t0 > GESTO.tempoToque) return null;
    const u = this.ultimoToque;
    if (u && t - u.t < GESTO.entreToques && Math.hypot(x - u.x, y - u.y) < GESTO.distToques) { this.ultimoToque = null; return 'poder'; }
    this.ultimoToque = { x, y, t };
    return null;
  }
}
if (typeof module !== 'undefined') module.exports = { Gestos, GESTO };
