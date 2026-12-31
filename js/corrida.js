// Regras do jogo, sem nada de desenho. Pistas: -1, 0, 1. z = distância até o bicho.
// Dificuldade padrão. Cada cenário traz a sua em js/cenarios.js.
const NIVEL = { tempo: [1.02, .75], bonus: 1, buracos: 0, rolantes: 0 };
// Monstros seguem o bicho e, a "trava" segundos dele, escolhem a pista e atacam. Aí dá para escapar.
// passa: a que tipo de obstáculo equivalem (do fantasma dá para se abaixar; do zumbi, só desviar).
// Cada cenário diz em nivel.tipos quais aparecem nele.
const MONSTROS = {
  fantasma: { trava: .42, passa: 'abaixar' }, zumbi: { trava: .47, passa: 'desviar' },
  // cai: vem do alto (ver PISAO), e mais para a frente às vezes cai um par.
  pe: { trava: .55, passa: 'desviar', cai: true }, meteoro: { trava: .55, passa: 'pular', cai: true },
  formiga: { trava: .45, passa: 'pular' },
  et: { trava: .46, passa: 'desviar' },
  tubarao: { trava: .45, passa: 'pular' }, orca: { trava: .5, passa: 'desviar' }
};
// Bota e meteoro descem entre estes instantes, em segundos antes de chegar no bicho.
const PISAO = { comeca: .4, chega: .22 };
// No castelo, a cada ciclo de metros a luz apaga por um trecho.
const APAGAO = { ciclo: 130, de: 60, ate: 115, raio: 2.8 };
const REGRAS = { vidas: 3, maxVidas: 7, gravidade: 14.5, inicial: 9.5, maxima: 20, limite: 26, aceleracao: 75, visao: 46, tempoAbaixado: .65, protecao: 1.7 };

// O que cada poder faz ao começar. O efeito contínuo fica em passoDe, passa e bater.
const ALTURA_VOO = 1.9;
const PODERES = {
  vida: j => { j.vidas++; },
  ima: () => {},
  duplo: () => {},
  voo: j => {
    j.protegido = Math.max(j.protegido, .5);
    const v = j.cruzeiro, passo = v * .13; let pista = j.pista;
    for (let z = v * .7, n = 0; z < v * (j.bicho.poder.dura - .2); z += passo, n++) {
      if (n % 7 === 6) { pista = pista ? 0 : (j.sorteio() < .5 ? -1 : 1); continue; }
      j.itens.push({ tipo: 'petisco', pista, z, y: ALTURA_VOO });
    }
  },
  arrancada: () => {},
  casco: () => {},
  // Derruba tudo o que já está à vista e fecha os buracos.
  urro: j => {
    j.itens = j.itens.filter(o => o.tipo !== 'buraco');
    for (const o of j.itens) if (o.tipo !== 'petisco' && !o.voa) o.voa = { t: 0, lado: o.pista > j.x || (o.pista === j.x && j.sorteio() < .5) ? 1 : -1 };
    j.avisar('quebra');
  }
};

class Corrida {
  constructor(bicho, sorteio = Math.random, nivel = NIVEL) {
    Object.assign(this, {
      bicho, sorteio, nivel, especial: false, pista: 0, x: 0, y: 0, vy: 0, abaixado: 0, tAbaixado: 0, tPulo: 0,
      estica: 0, vEstica: 0, passo: 0, tempo: 0, dist: 0, vidas: REGRAS.vidas, petiscos: 0,
      protegido: 0, ritmo: 1, fim: false, energia: 0, tPoder: 0, usouDuplo: false, tRaio: 0, apagado: false, poderes: 0, batidaEm: 0, itens: [], proxima: 20, eventos: []
    });
    while (this.proxima < REGRAS.visao) this.novaLinha();
  }
  // Cópia da corrida em dados simples, para continuar depois de o aplicativo fechar. Bicho e nível são dados de novo na volta.
  guardar() { const { bicho, sorteio, nivel, eventos, ...dados } = this; return JSON.parse(JSON.stringify(dados)); }
  static retomar(bicho, nivel, dados) {
    if (!Array.isArray(dados?.itens) || !(dados.dist >= 0) || !(dados.vidas > 0) || dados.fim) return null;
    return Object.assign(new Corrida(bicho, Math.random, nivel), dados, { eventos: [] });
  }
  // Sobe 1 a cada REGRAS.aceleracao metros até a máxima; depois continua subindo devagar até o limite.
  get cruzeiro() {
    const v = REGRAS.inicial + this.dist / REGRAS.aceleracao, m = REGRAS.maxima;
    return (v <= m ? v : Math.min(REGRAS.limite, m + (v - m) * .15)) * this.bicho.velocidade;
  }
  // Segundos entre uma linha e outra: encurta sempre, sem passar do mínimo do nível.
  get intervalo() { const [a, b] = this.nivel.tempo; return b + (a - b) * Math.exp(-this.dist / 900); }
  // 0 = claro, 1 = luz apagada, com passagem suave.
  get escuro() {
    if (!this.nivel.escuro) return 0;
    const m = this.dist % APAGAO.ciclo;
    return Math.max(0, Math.min(1, (m - APAGAO.de) / 6, (APAGAO.ate - m) / 6));
  }
  // Até que distância se enxerga. É medida em segundos de corrida, para ser justa em qualquer velocidade.
  get alcance() {
    if (!this.nivel.escuro) return Infinity;
    const seg = 1.75 - .8 * this.escuro * (this.tRaio > APAGAO.raio - .3 ? 0 : 1);
    return Math.max(9, this.cruzeiro * seg);
  }
  // Petiscos que vão para o saldo, já com o bônus do cenário.
  get ganhos() { return Math.floor(this.petiscos * this.nivel.bonus); }
  get velocidade() { return this.fim ? 0 : this.cruzeiro * this.ritmo * (this.ativo('arrancada') ? 1.5 : 1); }
  ativo(id) { return this.tPoder > 0 && this.bicho.poder.id === id; }
  get blindado() { return this.ativo('arrancada') || this.ativo('casco'); }
  get podeUsar() { const p = this.bicho.poder; return !this.fim && this.tPoder <= 0 && this.energia >= p.custo && !(p.id === 'vida' && this.vidas >= REGRAS.maxVidas); }
  avisar(tipo, dados) { this.eventos.push({ tipo, ...dados }); }

  // Uma pista sempre fica passável, livre ou com algo que dá para pular ou passar por baixo.
  novaLinha() {
    const r = this.sorteio, z = this.proxima, boa = Math.floor(r() * 3) - 1;
    const dificil = Math.min(1.3, this.dist / 900), leve = () => r() < .5 ? 'pular' : 'abaixar';
    let naBoa = null;
    // Linha especial do cenário, Buraco e novelo: pular, nunca dois seguidos. Monstros podem vir em sequência: ver MONSTROS.
    const n = this.nivel, s = r(), livre = !this.especial, buraco = livre && s < n.buracos, rola = livre && !buraco && s < n.buracos + n.rolantes;
    const base = n.buracos + n.rolantes, monstro = s >= base && s < base + (n.monstros || 0);
    this.especial = buraco || rola;
    if (buraco) { naBoa = 'pular'; this.itens.push({ tipo: 'buraco', pista: 0, z, y: 0, comp: Math.max(2.2, this.cruzeiro * .2) }); }
    else if (rola) {
      const n = r() < dificil * .5 ? 2 : 1, fase = r() * 6.28; naBoa = 'pular';
      for (let i = 0; i < n; i++) this.itens.push({ tipo: 'rolar', z, y: 0, variante: 0, fase: fase + i * Math.PI, pista: Math.sin(fase + i * Math.PI) * 1.05, giro: 0 });
    } else if (monstro) {
      const tipo = n.tipos[Math.floor(r() * n.tipos.length)], pista = Math.floor(r() * 3) - 1;
      // A orca vem de fora da pista, pela lateral.
      this.itens.push({ tipo, pista: tipo === 'orca' ? (pista || 1) * 2.6 : pista, z, y: 0, variante: 0, sobe: 0, trava: null, alto: 1, dupla: !!MONSTROS[tipo].cai && r() < dificil * .45 });
    } else for (const pista of [-1, 0, 1]) {
      let tipo = null;
      if (pista === boa) { if (r() < .35 + dificil * .3) naBoa = tipo = leve(); }
      else if (r() < .55 + dificil * .3) tipo = r() < .6 ? 'desviar' : leve();
      if (tipo) this.itens.push({ tipo, pista, z, y: 0, variante: r() });
    }
    if (r() < .75) for (let i = 0; i < 5; i++) {
      const d = (i - 2) * this.cruzeiro * .09;
      this.itens.push({ tipo: 'petisco', pista: boa, z: z + d, y: naBoa === 'pular' ? 1.05 - Math.abs(i - 2) * .24 : .25 });
    }
    this.proxima += this.cruzeiro * this.intervalo;
  }

  acao(nome) {
    if (this.fim) return;
    if (nome === 'poder') {
      if (!this.podeUsar) return;
      this.poderes++; this.energia = 0; this.tPoder = this.bicho.poder.dura;
      PODERES[this.bicho.poder.id](this); this.avisar('poder');
      return;
    }
    if (nome === 'esquerda' || nome === 'direita') {
      const nova = Math.max(-1, Math.min(1, this.pista + (nome === 'direita' ? 1 : -1)));
      if (nova !== this.pista) { this.pista = nova; this.avisar('lado'); }
    }
    if (nome === 'pular') { this.tPulo = .14; this.tAbaixado = 0; }
    if (nome === 'abaixar') {
      this.tPulo = 0; this.tAbaixado = REGRAS.tempoAbaixado;
      if (this.y > 0) this.vy = Math.min(this.vy, -9);
      this.avisar('abaixar');
    }
  }

  passoDe(d) {
    this.tempo += d;
    const v = this.velocidade;
    this.dist += v * d; this.passo += d * (this.fim ? 0 : 9 + v * .75);
    this.ritmo = Math.min(1, this.ritmo + d * .45);
    this.protegido = Math.max(0, this.protegido - d);
    this.x += (this.pista - this.x) * Math.min(1, d * 15);

    if (this.tPoder > 0 && (this.tPoder -= d) <= 0) {
      this.tPoder = 0; this.protegido = Math.max(this.protegido, 1.3); // tempo para pousar e se ajeitar
      this.avisar('acabou');
    }
    const duplo = this.y > 0 && this.ativo('duplo') && !this.usouDuplo;
    this.tPulo = Math.max(0, this.tPulo - d);
    if (this.ativo('voo')) { this.y += (ALTURA_VOO - this.y) * Math.min(1, d * 6); this.vy = 0; this.tPulo = this.tAbaixado = 0; }
    else if (this.tPulo > 0 && (this.y === 0 || duplo)) {
      this.usouDuplo = duplo; this.vy = this.bicho.pulo; this.tPulo = 0; this.vEstica = 3; this.avisar('pulo'); }
    if (this.ativo('voo')) { /* sem gravidade */ }
    else if (this.y > 0 || this.vy > 0) {
      const plana = this.vy < 0 && this.tAbaixado === 0 ? this.bicho.planar || 1 : 1;
      this.vy -= REGRAS.gravidade * (this.nivel.gravidade || 1) * plana * d; this.y += this.vy * d;
      if (this.y <= 0) { this.y = this.vy = 0; this.vEstica = -3; this.avisar('chao'); }
    } else this.tAbaixado = Math.max(0, this.tAbaixado - d);
    this.abaixado += ((this.tAbaixado > 0 ? 1 : 0) - this.abaixado) * Math.min(1, d * 20);

    // Mola que estica e achata o corpo.
    this.vEstica += (-this.estica * 190 - this.vEstica * 13) * d;
    this.estica = Math.max(-.3, Math.min(.3, this.estica + this.vEstica * d));

    if (this.nivel.escuro && !this.fim) {
      const e = this.escuro > .5;
      if (e && !this.apagado) { this.tRaio = 1.6; this.avisar('apagou'); }
      this.apagado = e;
      if (e && (this.tRaio -= d) <= 0) { this.tRaio = APAGAO.raio; this.avisar('trovao'); }
    }
    for (const o of this.itens) {
      o.z -= v * d;
      if (o.voa) { o.voa.t += d; continue; }
      if (o.tipo === 'petisco' && this.ativo('ima') && o.z < 10) {
        const f = Math.min(1, d * 9); o.pista += (this.x - o.pista) * f; o.y += (this.y + .2 - o.y) * f; o.z -= v * d * .4;
      }
      if (o.tipo === 'rolar') {
        o.fase += d * 2.6; const p = Math.sin(o.fase) * 1.05; o.giro += (p - o.pista) * 3.4; o.pista = p;
      }
      const monstro = MONSTROS[o.tipo];
      if (monstro && v) {
        o.sobe = Math.max(o.sobe, Math.min(1, (v * 1.6 - o.z) / (v * .5)));
        if (o.sobe > 0 && !o.avisou) { o.avisou = true; this.avisar(o.tipo); }
        if (o.trava === null && o.z < v * monstro.trava) {
          o.trava = this.pista; this.avisar('trava');
          // O segundo do par nunca fecha a saída: sobra sempre uma pista livre bem ao lado.
          if (o.dupla) { const outra = this.pista ? -this.pista : (this.sorteio() < .5 ? -1 : 1); this.itens.push({ ...o, dupla: false, pista: outra, trava: outra, z: o.z + v * d }); }
        }
        if (monstro.cai) {
          o.alto = Math.max(0, Math.min(1, (o.z / v - PISAO.chega) / (PISAO.comeca - PISAO.chega)));
          if (!o.alto && !o.pisou) { o.pisou = true; this.avisar('pisada'); }
        }
        if (o.sobe > 0) o.pista += ((o.trava ?? this.pista) - o.pista) * Math.min(1, d * 7);
      }
      if (o.tipo === 'buraco') {
        if (!o.caiu && !this.fim && this.y === 0 && this.vy <= 0 && Math.abs(o.z) < o.comp / 2) {
          o.caiu = true;
          if (this.protegido || this.blindado) { this.vy = 4.2; this.avisar('pulo'); } else this.bater(o);
        }
        continue;
      }
      if (Math.abs(o.z) > .34 || Math.abs(o.pista - this.x) > .55) continue;
      if (o.tipo === 'petisco') {
        if (Math.abs(o.y - this.y) < .8) { o.pego = true; this.petiscos++; this.carregar(); this.avisar('petisco', { x: o.pista, y: o.y }); }
      } else if (!this.fim && !this.protegido && !this.passa(o.tipo)) this.bater(o);
    }
    this.itens = this.itens.filter(o => o.z + (o.comp || 0) / 2 > -3.7 && !o.pego && !(o.voa?.t > 1));
    this.proxima -= v * d;
    while (this.proxima < REGRAS.visao) this.novaLinha();
  }
  carregar() {
    const c = this.bicho.poder.custo;
    if (this.tPoder <= 0 && this.energia < c && ++this.energia === c) this.avisar('pronto');
  }
  passa(tipo) {
    if (tipo === 'rolar') tipo = 'pular';
    if (MONSTROS[tipo]) tipo = MONSTROS[tipo].passa;
    if ((this.ativo('voo') || this.ativo('duplo')) && this.y > (tipo === 'abaixar' ? 1.3 : 1.1)) return true;
    return tipo === 'pular' ? this.y > .28 : tipo === 'abaixar' ? this.tAbaixado > 0 : false;
  }
  bater(o) {
    if (o.tipo === 'buraco') this.vy = 4.6; // sai do buraco num pulo de susto
    else o.voa = { t: 0, lado: o.pista >= this.x ? 1 : -1 };
    if (this.blindado) { this.avisar('quebra'); return; }
    this.batidaEm = this.dist; this.vidas--; this.vEstica = -4; this.ritmo = .5; this.protegido = REGRAS.protecao;
    this.avisar('batida');
    if (this.vidas <= 0) { this.fim = true; this.tPoder = 0; this.pista = Math.round(this.x); this.avisar('fim'); }
  }
}
if (typeof module !== 'undefined') module.exports = { Corrida, REGRAS, PODERES, MONSTROS };
