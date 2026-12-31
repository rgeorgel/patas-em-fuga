/*
  Música de cada cenário, tocada na hora, sem arquivos.
  COMO ADICIONAR UM TEMA: copie um e troque as notas. Cenário sem tema fica só com os efeitos.
  - tom: nota mais grave da escala, em número MIDI (60 = dó central). bpm: batidas por minuto; cada compasso tem 8 passos.
  - partes A e B: quatro compassos cada. acordes = grau da escala (0 é o tom); melodia = um grau por passo, em base 36 (a = 10), ponto = silêncio.
  - baixo: graus acima do acorde. arpejo: 0, 1 e 2 são as três notas do acorde.
  - bumbo, caixa e prato: x toca.
*/
const ESCALAS = { maior: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], assombrada: [0, 2, 3, 5, 7, 8, 11] };
const TEMAS = {
  rua: { // passeio alegre
    bpm: 128, tom: 60, escala: 'maior', onda: 'triangle', volume: .05, baixo: '0..0.4..', arpejo: '.1.2.1.2', bumbo: 'x...x...', caixa: '..x...x.', prato: '.x.x.x.x',
    A: { acordes: [0, 4, 5, 3], melodia: ['4.2.4.5.', '6.4.1.4.', '7.5.2.5.', '5.3.0.1.'] },
    B: { acordes: [3, 4, 0, 4], melodia: ['7.7.5.3.', '8.8.6.4.', '9.7.4.7.', '8...6...'] }
  },
  sala: { // pontinha dos pés
    bpm: 112, tom: 65, escala: 'maior', onda: 'triangle', volume: .05, baixo: '0...4...', arpejo: '..2...1.', bumbo: 'x.......', caixa: '....x...', prato: '..x...x.',
    A: { acordes: [0, 5, 1, 4], melodia: ['0.24.2.4', '5.7.5.2.', '1.35.3.5', '6.4.1...'] },
    B: { acordes: [3, 0, 1, 4], melodia: ['7.5.3.5.', '4.2.0.2.', '3.1.3.5.', '4...6...'] }
  },
  telhado: { // gato na noite
    bpm: 122, tom: 57, escala: 'menor', onda: 'square', volume: .022, baixo: '0.2.4.2.', arpejo: '...1...2', bumbo: 'x...x...', caixa: '..x...x.', prato: 'x.xxx.xx',
    A: { acordes: [0, 5, 3, 4], melodia: ['4..2..0.', '5..4..2.', '3..5..7.', '6..4..1.'] },
    B: { acordes: [5, 6, 0, 0], melodia: ['9..7..5.', '8..6..4.', '7.4.2.4.', '0.......'] }
  },
  castelo: { // caixinha de música assombrada
    bpm: 96, tom: 62, escala: 'assombrada', onda: 'sine', volume: .06, baixo: '0.......', arpejo: '0.1.2.1.', bumbo: 'x.....x.', caixa: '', prato: '',
    A: { acordes: [0, 0, 5, 4], melodia: ['0...2.1.', '0...4...', '5...4.2.', '6...4...'] },
    B: { acordes: [3, 0, 4, 0], melodia: ['7...5.3.', '4...2...', '6.4.1.4.', '0.......'] }
  },
  gigante: { // marcha pesada
    bpm: 108, tom: 55, escala: 'menor', onda: 'square', volume: .024, baixo: '0.0.0.4.', arpejo: '........', bumbo: 'x.x.x.x.', caixa: '....x..x', prato: '',
    A: { acordes: [0, 0, 3, 4], melodia: ['0.0.4.2.', '0.0.4...', '3.3.7.5.', '4...1...'] },
    B: { acordes: [5, 6, 5, 4], melodia: ['5.7.9.7.', '6.8.a.8.', '5.7.9.7.', '8.6.4...'] }
  },
  mar: { // balanço da água
    bpm: 92, tom: 62, escala: 'maior', onda: 'sine', volume: .06, baixo: '0...4...', arpejo: '01210121', bumbo: 'x.......', caixa: '', prato: '....x...',
    A: { acordes: [0, 3, 5, 4], melodia: ['4...7...', '5...7.5.', '2...4.5.', '4...1...'] },
    B: { acordes: [3, 0, 3, 4], melodia: ['7.9.7.5.', '4...2...', '5.7.5.3.', '4.......'] }
  },
  espaco: { // sintetizador
    bpm: 134, tom: 52, escala: 'menor', onda: 'sawtooth', volume: .022, baixo: '00.00.0.', arpejo: '01210121', bumbo: 'x...x...', caixa: '....x...', prato: '..x...x.',
    A: { acordes: [0, 5, 2, 6], melodia: ['7.4.7.9.', '7.5.9.7.', '6.4.9.8.', '8.6.a.8.'] },
    B: { acordes: [5, 6, 0, 0], melodia: ['c...9...', 'd...a...', 'b.9.7.9.', '7.......'] }
  }
};
// Ordem das partes. As duas últimas vão sem melodia, para não cansar.
const FORMA = [['A', 1], ['A', 1], ['B', 1], ['A', 1], ['B', 0], ['A', 0]];
const hertz = midi => 440 * 2 ** ((midi - 69) / 12);

// As notas de um passo, em dados simples: { que, midi, passos }. que: melodia, baixo, arpejo, bumbo, caixa ou prato.
function notasDoPasso(tema, passo) {
  const [parte, comMelodia] = FORMA[Math.floor(passo / 32) % FORMA.length], p = tema[parte], comp = Math.floor(passo / 8) % 4, i = passo % 8, acorde = p.acordes[comp];
  const e = ESCALAS[tema.escala], midi = g => tema.tom + e[g % 7] + 12 * Math.floor(g / 7), notas = [];
  const m = p.melodia[comp];
  if (comMelodia && m[i] !== '.') { let n = 1; while (i + n < 8 && m[i + n] === '.') n++; notas.push({ que: 'melodia', midi: midi(parseInt(m[i], 36)), passos: Math.min(n, 4) }); }
  if (tema.baixo[i] !== '.') notas.push({ que: 'baixo', midi: midi(acorde + +tema.baixo[i]) - 24, passos: 1.5 });
  if (tema.arpejo[i] !== '.') notas.push({ que: 'arpejo', midi: midi(acorde + 2 * tema.arpejo[i]), passos: 1 });
  for (const que of ['bumbo', 'caixa', 'prato']) if (tema[que][i] === 'x') notas.push({ que });
  return notas;
}

const Musica = {
  ligada: true, id: null, passo: 0, proximo: 0, saida: null, ruido: null,
  // Chamada a cada quadro da corrida: marca as notas dos próximos instantes. ritmo: 1 no começo, sobe com a velocidade.
  tocar(id, ritmo = 1) {
    const ctx = Som.ctx, tema = TEMAS[id];
    if (!this.ligada || Som.mudo || !tema || ctx?.state !== 'running') return this.parar();
    if (id !== this.id) { this.parar(); this.id = id; this.passo = 0; }
    if (!this.saida) {
      this.saida = ctx.createGain(); this.saida.gain.setValueAtTime(0, ctx.currentTime); this.saida.gain.linearRampToValueAtTime(1, ctx.currentTime + .4);
      this.saida.connect(ctx.destination); this.proximo = ctx.currentTime + .06;
    }
    if (this.proximo < ctx.currentTime) this.proximo = ctx.currentTime + .03; // o aparelho engasgou: segue daqui, sem amontoar notas
    const dura = 30 / tema.bpm / ritmo;
    for (; this.proximo < ctx.currentTime + .2; this.proximo += dura, this.passo++) for (const n of notasDoPasso(tema, this.passo)) this.nota(tema, n, this.proximo, dura);
  },
  // Some depressa. A mesma música continua de onde parou; para voltar ao começo, use recomecar.
  parar() {
    const s = this.saida; if (!s) return;
    this.saida = null; const t = Som.ctx.currentTime;
    s.gain.cancelScheduledValues(t); s.gain.setTargetAtTime(0, t, .05); setTimeout(() => s.disconnect(), 500);
  },
  recomecar() { this.parar(); this.passo = 0; },
  nota(tema, { que, midi, passos }, t, dura) {
    const ctx = Som.ctx, g = ctx.createGain(); g.connect(this.saida);
    const fim = (vol, s) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + s); return t + s + .02; };
    if (que === 'caixa' || que === 'prato') {
      if (!this.ruido) { this.ruido = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate); const b = this.ruido.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
      const r = ctx.createBufferSource(), f = ctx.createBiquadFilter(); r.buffer = this.ruido;
      f.type = que === 'prato' ? 'highpass' : 'bandpass'; f.frequency.value = que === 'prato' ? 7000 : 1800;
      r.connect(f).connect(g); r.start(t); r.stop(que === 'prato' ? fim(.018, .04) : fim(.05, .11));
      return;
    }
    const o = ctx.createOscillator(); o.connect(g); o.start(t);
    if (que === 'bumbo') { o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .1); o.stop(fim(.11, .14)); return; }
    o.type = que === 'melodia' ? tema.onda : 'triangle'; o.frequency.setValueAtTime(hertz(midi), t);
    o.stop(fim({ melodia: tema.volume, baixo: .07, arpejo: .022 }[que], dura * passos * (que === 'melodia' ? 1.1 : 1)));
  }
};
if (typeof module !== 'undefined') module.exports = { TEMAS, FORMA, ESCALAS, notasDoPasso };
