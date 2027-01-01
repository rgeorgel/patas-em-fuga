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
// Itens da pista: qualquer bicho pega. dura = segundos; o escudo fica até levar uma batida.
const BONUS = { escudo: { nome: 'Escudo' }, dobro: { nome: 'Em dobro', dura: 8 }, ima: { nome: 'Ímã', dura: 7 } };
// Metros até o primeiro item e entre um e outro (de, até).
const ENTRE_BONUS = { primeiro: 150, de: 260, ate: 460 };
// Petiscos seguidos valem mais. A sequência acaba numa batida ou após "dura" segundos sem pegar nenhum.
const COMBO = { dura: 5, niveis: [[80, 2], [30, 1.5]] };
// Chefe: a cada tantos metros ele fica à frente e ataca em ondas. Avisa por alguns segundos (ver forcaDoChefe), solta, e o ataque leva "longe" segundos até o bicho.
// Os ataques são obstáculos comuns (com chefe: true, para o desenho), então os poderes funcionam contra eles. O visual está em js/chefes.js.
const CHEFE = { cada: 1000, longe: .55, premio: 20, saida: 1.6 };
// Cada volta do chefe (n = 1 aos 1.000 m, 2 aos 2.000 m...) é mais difícil, até o teto na quinta. Vale para todos os cenários.
// ondas: quantos ataques. aviso: segundos para reagir antes de soltar. entre: segundos de uma onda à outra, nunca menos que
// aviso + longe, para um ataque chegar antes de o outro ser anunciado. naLivre: chance de a pista livre também pedir pulo ou abaixada.
const forcaDoChefe = n => {
  const i = Math.max(0, Math.min(4, n - 1));
  return { ondas: 6 + i * 2, aviso: .7 - i * .07, entre: 1.43 - i * .11, naLivre: i && .2 + i * .16 };
};
const REGRAS = { vidas: 3, maxVidas: 7, gravidade: 14.5, inicial: 9.5, maxima: 20, limite: 26, aceleracao: 75, visao: 46, tempoAbaixado: .65, protecao: 1.7 };

// Calmaria: fração da velocidade enquanto dura, e a distância até onde o monstro com sono se afasta da pista.
const CALMA = { ritmo: .7, beira: 2.1 };

// Derruba tudo o que já está à vista e fecha os buracos.
function limparPista(j) {
  j.itens = j.itens.filter(o => o.tipo !== 'buraco');
  for (const o of j.itens) if (!['petisco', 'bonus'].includes(o.tipo) && !o.voa) o.voa = { t: 0, lado: o.pista > j.x || (o.pista === j.x && j.sorteio() < .5) ? 1 : -1 };
}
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
  urro: j => { limparPista(j); j.avisar('quebra'); },
  calma: () => {}
};

class Corrida {
  constructor(bicho, sorteio = Math.random, nivel = NIVEL) {
    Object.assign(this, {
      bicho, sorteio, nivel, especial: false, pista: 0, x: 0, y: 0, vy: 0, abaixado: 0, tAbaixado: 0, tPulo: 0,
      estica: 0, vEstica: 0, passo: 0, tempo: 0, dist: 0, vidas: REGRAS.vidas, petiscos: 0,
      protegido: 0, ritmo: 1, fim: false, energia: 0, tPoder: 0, usouDuplo: false, tRaio: 0, apagado: false, poderes: 0, batidaEm: 0,
      extra: 0, combo: 0, tCombo: 0, melhorCombo: 0, escudo: false, tDobro: 0, tIma: 0, proxBonus: ENTRE_BONUS.primeiro, chefe: null, proxChefe: CHEFE.cada, chefes: 0,
      // Revezamento: reservas são as fichas de quem ainda vai entrar, vez é quantos já saíram e trechos, a distância em que cada um saiu.
      reservas: [], vez: 0, trechos: [],
      itens: [], proxima: 20, eventos: []
    });
    this.encher();
  }
  // Cópia da corrida em dados simples, para continuar depois de o aplicativo fechar. Bichos e nível são dados de novo na volta.
  guardar() { const { bicho, reservas, sorteio, nivel, eventos, ...dados } = this; return JSON.parse(JSON.stringify(dados)); }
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
  // Petiscos que vão para o saldo, já com o bônus do cenário. extra: o que veio de combo, item em dobro e chefes.
  get ganhos() { return Math.floor((this.petiscos + this.extra) * this.nivel.bonus); }
  get multiplicador() { return COMBO.niveis.find(n => this.combo >= n[0])?.[1] || 1; }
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
    // No meio do caminho até a próxima linha, onde nunca há obstáculo.
    if (this.dist + z >= this.proxBonus) this.novoBonus(z + this.cruzeiro * this.intervalo / 2, Math.max(-1, Math.min(1, boa + Math.floor(r() * 3) - 1)));
    this.proxima += this.cruzeiro * this.intervalo;
  }
  novoBonus(z, pista) {
    const r = this.sorteio, tipos = Object.keys(BONUS).filter(b => b !== 'escudo' || !this.escudo);
    this.itens.push({ tipo: 'bonus', bonus: tipos[Math.floor(r() * tipos.length)], pista, z, y: .25 });
    this.proxBonus = this.dist + z + ENTRE_BONUS.de + r() * (ENTRE_BONUS.ate - ENTRE_BONUS.de);
  }
  // Enche a pista até onde se enxerga. Na marca do chefe para de criar linhas: ele vem atrás da última.
  encher() {
    while (this.proxima < REGRAS.visao && (!this.chefe || this.chefe.fase === 'sai')) {
      const m = this.dist + this.proxima;
      if (m < this.proxChefe) { this.novaLinha(); continue; }
      const n = Math.floor(m / CHEFE.cada); this.proxChefe = (n + 1) * CHEFE.cada;
      this.chefe = { n, fase: 'chega', z: this.proxima, x: 0, t: 0, onda: 0, ondas: forcaDoChefe(n).ondas, plano: null, soltou: false };
      this.avisar('chefe');
    }
  }
  passoChefe(d, v) {
    const k = this.chefe, c = this.cruzeiro, r = this.sorteio, forca = forcaDoChefe(k.n);
    if (k.fase === 'sai') { if ((k.t += d) > CHEFE.saida) this.chefe = null; return; }
    k.z = Math.max(c * CHEFE.longe, k.fase === 'chega' ? this.proxima : 0);
    k.x += ((k.plano?.mira ?? 0) * .7 - k.x) * Math.min(1, d * 6);
    if (k.fase === 'chega') { if (k.z <= c * CHEFE.longe) k.fase = 'ataca'; return; }
    // Conta o tempo pelo chão percorrido: depois de uma batida, as ondas não se amontoam.
    k.t += v * d / c;
    if (!k.plano) {
      // Ou uma onda na pista toda (pular ou abaixar), ou fecha a pista do bicho e mais uma.
      const s = r(), todas = s < .25 ? 'pular' : s < .5 ? 'abaixar' : null, outras = [-1, 0, 1].filter(p => p !== this.pista), livre = outras[Math.floor(r() * 2)];
      const naLivre = r() < forca.naLivre ? (r() < .5 ? 'pular' : 'abaixar') : null;
      k.plano = { mira: todas ? 0 : this.pista, livre: todas ? this.pista : livre, pistas: [-1, 0, 1].map(p => todas || (p === livre ? naLivre : 'desviar')) };
      this.avisar('trava');
    }
    if (!k.soltou && k.t >= forca.aviso) {
      k.soltou = true; this.avisar('ataque');
      const { livre, pistas } = k.plano, naLivre = pistas[livre + 1];
      pistas.forEach((tipo, i) => { if (tipo) this.itens.push({ tipo, pista: i - 1, z: k.z, y: 0, variante: 0, chefe: true }); });
      for (const i of [-1, 0, 1]) this.itens.push({ tipo: 'petisco', pista: livre, z: k.z + i * c * .09, y: naLivre === 'pular' ? 1.05 - Math.abs(i) * .24 : .25 });
    }
    if (k.t < forca.entre) return;
    k.t = 0; k.plano = null; k.soltou = false;
    if (++k.onda < k.ondas) return;
    // Venceu: prêmio na hora, uma trilha de petiscos e um item, até as linhas de sempre voltarem.
    k.fase = 'sai'; this.chefes++; this.extra += CHEFE.premio; this.avisar('venceu');
    this.proxima = REGRAS.visao;
    let pista = this.pista;
    for (let i = 0; i < 12; i++) { if (i && i % 4 === 0) pista = pista ? 0 : (r() < .5 ? -1 : 1); this.itens.push({ tipo: 'petisco', pista, z: 14 + i * 2.2, y: .25 }); }
    this.novoBonus(42, pista);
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
    // A calmaria freia aos poucos e, quando acaba, o ritmo volta sozinho.
    const calma = this.ativo('calma'), teto = calma ? CALMA.ritmo : 1;
    this.ritmo = this.ritmo > teto ? Math.max(teto, this.ritmo - d * 1.2) : Math.min(teto, this.ritmo + d * .45);
    this.protegido = Math.max(0, this.protegido - d);
    this.x += (this.pista - this.x) * Math.min(1, d * 15);
    if (!this.fim) {
      this.tDobro = Math.max(0, this.tDobro - d); this.tIma = Math.max(0, this.tIma - d);
      if (this.combo && (this.tCombo -= d) <= 0) this.perderCombo();
    }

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
      if (o.tipo === 'petisco' && (this.ativo('ima') || this.tIma) && o.z < 10) {
        const f = Math.min(1, d * 9); o.pista += (this.x - o.pista) * f; o.y += (this.y + .2 - o.y) * f; o.z -= v * d * .4;
      }
      if (o.tipo === 'rolar') {
        o.fase += d * 2.6; const p = Math.sin(o.fase) * 1.05; o.giro += (p - o.pista) * 3.4; o.pista = p;
      }
      const monstro = MONSTROS[o.tipo];
      // Quem dormiu não acorda: vai para a beira da pista e não machuca mais.
      if (monstro && calma && !o.dorme) { o.dorme = true; o.beira = (o.pista || (this.pista > 0 ? -1 : 1)) > 0 ? CALMA.beira : -CALMA.beira; }
      if (o.dorme) { o.sobe = Math.min(1, o.sobe + d * 3); o.pista += (o.beira - o.pista) * Math.min(1, d * 5); if (monstro.cai) o.alto = Math.min(1, (o.alto ?? 1) + d * 4); continue; }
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
        if (Math.abs(o.y - this.y) < .8) { o.pego = true; this.comer(); this.avisar('petisco', { x: o.pista, y: o.y }); }
      } else if (o.tipo === 'bonus') {
        if (!this.fim && Math.abs(o.y - this.y) < .8) { o.pego = true; this.pegarBonus(o.bonus); }
      } else if (!this.fim && !this.protegido && !this.passa(o.tipo)) this.bater(o);
    }
    this.itens = this.itens.filter(o => o.z + (o.comp || 0) / 2 > -3.7 && !o.pego && !(o.voa?.t > 1));
    this.proxima -= v * d;
    if (this.chefe && !this.fim) this.passoChefe(d, v);
    this.encher();
  }
  comer() {
    const antes = this.multiplicador;
    this.petiscos++; this.combo++; this.tCombo = COMBO.dura; this.melhorCombo = Math.max(this.melhorCombo, this.combo);
    this.extra += this.multiplicador * (this.tDobro ? 2 : 1) - 1;
    if (this.multiplicador > antes) this.avisar('combo');
    this.carregar();
  }
  perderCombo() { if (this.multiplicador > 1) this.avisar('perdeu'); this.combo = this.tCombo = 0; }
  pegarBonus(id) {
    if (id === 'escudo') this.escudo = true;
    if (id === 'dobro') this.tDobro = BONUS.dobro.dura;
    if (id === 'ima') this.tIma = BONUS.ima.dura;
    this.avisar('bonus', { bonus: id });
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
    if (this.escudo) { this.escudo = false; this.protegido = REGRAS.protecao; this.avisar('escudo'); return; }
    this.perderCombo();
    this.batidaEm = this.dist; this.vidas--; this.vEstica = -4; this.ritmo = .5; this.protegido = REGRAS.protecao;
    this.avisar('batida');
    if (this.vidas <= 0 && this.reservas.length) this.trocar();
    else if (this.vidas <= 0) { this.fim = true; this.tPoder = 0; this.pista = Math.round(this.x); this.avisar('fim'); }
  }
  // Entra o próximo do revezamento, com vidas cheias e o poder do zero. A pista fica livre: o que vinha foi feito para o pulo e a velocidade do outro.
  trocar() {
    const saiu = this.bicho; [this.bicho, ...this.reservas] = this.reservas;
    this.vez++; this.trechos.push(this.dist);
    Object.assign(this, { vidas: REGRAS.vidas, energia: 0, tPoder: 0, usouDuplo: false, tAbaixado: 0 });
    limparPista(this); this.avisar('troca', { saiu });
  }
}
if (typeof module !== 'undefined') module.exports = { Corrida, REGRAS, PODERES, MONSTROS, BONUS, COMBO, CHEFE, forcaDoChefe };
