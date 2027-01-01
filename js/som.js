// Sons sintetizados na hora, sem arquivos.
const Som = {
  mudo: false, ctx: null,
  ligar() { try { this.ctx ??= new AudioContext(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch { /* segue sem som */ } },
  nota(de, ate, dura, tipo = 'sine', vol = .12, espera = 0) {
    if (this.mudo || !this.ctx) return;
    const t = this.ctx.currentTime + espera, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dura);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dura);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dura);
  },
  tocar(nome) {
    const n = (...a) => this.nota(...a);
    ({
      pulo: () => n(280, 620, .16, 'triangle'), abaixar: () => n(420, 170, .13, 'triangle', .09), lado: () => n(340, 430, .06, 'sine', .07),
      petisco: () => { n(880, 900, .07, 'triangle', .08); n(1320, 1340, .1, 'triangle', .08, .05); },
      batida: () => n(200, 55, .28, 'square', .1),
      fim: () => { n(440, 430, .16, 'triangle', .12, .15); n(330, 320, .16, 'triangle', .12, .32); n(220, 150, .4, 'triangle', .12, .49); },
      comecar: () => [392, 523, 659].forEach((f, i) => n(f, f * 1.01, .12, 'triangle', .1, i * .08)),
      comprar: () => [523, 659, 784, 1046].forEach((f, i) => n(f, f * 1.01, .12, 'triangle', .1, i * .07)),
      poder: () => [440, 660, 990].forEach((f, i) => n(f, f * 1.5, .16, 'triangle', .12, i * .06)),
      pronto: () => { n(660, 670, .09, 'triangle', .1); n(990, 1000, .16, 'triangle', .1, .09); },
      acabou: () => n(620, 300, .2, 'triangle', .08),
      bonus: () => [660, 880, 1175].forEach((f, i) => n(f, f * 1.02, .11, 'triangle', .1, i * .06)),
      escudo: () => { n(1400, 500, .2, 'triangle', .11); n(900, 300, .25, 'square', .05, .06); },
      combo: () => [784, 988, 1319].forEach((f, i) => n(f, f * 1.01, .1, 'sine', .1, i * .05)),
      acertou: () => [659, 988].forEach((f, i) => n(f, f * 1.01, .13, 'triangle', .11, i * .09)),
      perdeu: () => n(500, 260, .2, 'sine', .08),
      chefe: () => [110, 110, 147, 98].forEach((f, i) => n(f, f * .97, .26, 'sawtooth', .08, i * .22)),
      ataque: () => n(330, 90, .26, 'sawtooth', .07),
      venceu: () => [523, 659, 784, 1046, 1319].forEach((f, i) => n(f, f * 1.01, .15, 'triangle', .12, i * .09)),
      quebra: () => n(260, 80, .14, 'square', .07),
      fantasma: () => { n(420, 760, .5, 'sine', .07); n(424, 540, .7, 'sine', .06, .4); },
      zumbi: () => { n(120, 70, .5, 'sawtooth', .06); n(95, 60, .5, 'sawtooth', .05, .3); },
      trava: () => { n(1250, 1180, .08, 'square', .04); n(1250, 1180, .1, 'square', .04, .1); },
      pe: () => { n(80, 55, .3, 'triangle', .12); n(80, 50, .3, 'triangle', .12, .4); },
      troca: () => [523, 784, 1046].forEach((f, i) => n(f, f * 1.2, .14, 'triangle', .12, .15 + i * .08)),
      surgiu: () => n(330, 660, .5, 'sine', .07),
      portal: () => { n(300, 1400, .45, 'sine', .11); [784, 1046, 1568].forEach((f, i) => n(f, f * 1.01, .16, 'triangle', .08, .18 + i * .07)); },
      pisada: () => { n(120, 30, .35, 'square', .1); n(60, 28, .5, 'triangle', .16); },
      formiga: () => { for (let i = 0; i < 7; i++) n(1900 - (i % 2) * 500, 1500 - (i % 2) * 400, .03, 'square', .04, i * .06); },
      et: () => { for (let i = 0; i < 5; i++) n(620 + (i % 2) * 210, 830 - (i % 2) * 210, .13, 'sine', .07, i * .12); },
      meteoro: () => n(1500, 180, .8, 'sine', .07),
      tubarao: () => [82, 87, 82, 87].forEach((f, i) => n(f, f, .13, 'sawtooth', .07, i * .17)),
      orca: () => { n(700, 1500, .35, 'sine', .07); n(1500, 500, .5, 'sine', .07, .33); },
      apagou: () => n(300, 45, .7, 'triangle', .13),
      trovao: () => { n(90, 32, 1.1, 'sawtooth', .07); n(62, 30, 1.4, 'square', .05, .12); },
      gato: () => { n(520, 860, .14, 'triangle', .1); n(860, 430, .26, 'triangle', .1, .13); },
      coelho: () => { n(900, 1300, .07, 'sine', .1); n(1000, 1500, .08, 'sine', .1, .11); },
      papagaio: () => { n(1100, 600, .12, 'sawtooth', .06); n(700, 1300, .12, 'sawtooth', .06, .14); n(1200, 700, .14, 'sawtooth', .06, .28); },
      raposa: () => { n(700, 420, .1, 'triangle', .11); n(760, 400, .16, 'triangle', .11, .15); },
      morsa: () => { n(150, 95, .28, 'sawtooth', .1); n(130, 70, .4, 'sawtooth', .1, .24); },
      capivara: () => { n(620, 760, .12, 'sine', .1); n(700, 540, .22, 'sine', .1, .15); },
      tartaruga: () => { n(380, 520, .12, 'sine', .12); n(520, 340, .22, 'sine', .12, .13); },
      cachorro: () => { n(300, 130, .1, 'sawtooth', .1); n(320, 130, .12, 'sawtooth', .1, .17); }
    })[nome]?.();
  }
};
