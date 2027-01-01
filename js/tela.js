// Desenha a corrida em perspectiva, com câmera, partículas e o giro do personagem.
const mistura = (a, b, t) => a + (b - a) * t;
// Três "Z" que sobem, para quem está dormindo.
function desenharSono(c, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const u = (t * .45 + i / 3) % 1, l = 5 + u * 8, X = x + u * 26 + Math.sin(u * 7) * 4, Y = y - u * 52, cor = `rgba(255,255,255,${Math.sin(u * Math.PI)})`;
    membro(c, cor, 4, X - l, Y - l, X + l, Y - l); membro(c, cor, 4, X + l, Y - l, X - l, Y + l); membro(c, cor, 4, X - l, Y + l, X + l, Y + l);
  }
}
class Tela {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d');
    this.perto = 1; this.base = 0; this.giro = 1; this.tremor = 0; this.t = 0; this.pulinho = 0; this.clarao = 0; this.saindo = null; this.particulas = [];
    this.calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  }
  ajustar() {
    const d = Math.min(devicePixelRatio || 1, 2), r = this.canvas.getBoundingClientRect();
    this.w = r.width; this.h = r.height; this.d = d;
    this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
  }
  // Revezamento: quem saiu dá uma cambalhota para o lado enquanto o próximo entra com um pulinho.
  trocar(bicho, j) { this.saindo = { bicho, x: j.x, lado: j.x > 0 ? -1 : 1, t: 0 }; this.pulinho = 1; this.soltar('vida', j.x, .7); }
  soltar(tipo, x, y) {
    const n = this.calmo ? 3 : ({ poeira: 7, brilho: 7, estrela: 12, fogo: 1, ima: 1, vida: 14, bolha: 1 })[tipo];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = .5 + Math.random();
      this.particulas.push({ tipo, x, y, z: 0, vx: Math.cos(a) * v * (tipo === 'poeira' ? .9 : 1.4), vy: tipo === 'poeira' ? v * .5 : Math.sin(a) * v * 1.4 + .8, t: 0, dura: .4 + Math.random() * .3, r: 2.5 + Math.random() * 3.5 });
    }
  }
  // portal: { z, cenario } do outro lado, ou nada. O que está além dele não aparece.
  desenhar(j, d, { cenario, menu, painel, acessorio, roupa, portal }) {
    const c = this.c, { w, h } = this, S = cenario.cores; this.t += d;
    // Transições suaves entre menu, corrida e fim.
    const alvo = menu ? 1 : j.fim ? 1 : 0, vira = menu || j.fim ? 1 : 0;
    this.perto += (alvo - this.perto) * Math.min(1, d * 5);
    // O bicho senta logo acima do painel aberto, seja qual for o tamanho dele.
    const base = Math.max(h * .3, Math.min(h * .72, (painel || h * .74) - h * .025));
    this.base = this.base ? this.base + (base - this.base) * Math.min(1, d * 7) : base;
    this.giro += Math.sign(vira - this.giro) * Math.min(Math.abs(vira - this.giro), d * 3.2);
    this.tremor = Math.max(0, this.tremor - d * 2.5); this.pulinho = Math.max(0, this.pulinho - d * 2.2); this.clarao = Math.max(0, this.clarao - d * 2.2);

    c.setTransform(this.d, 0, 0, this.d, 0, 0);
    if (this.tremor && !this.calmo) c.translate(Math.sin(this.t * 70) * 7 * this.tremor, Math.cos(this.t * 55) * 5 * this.tremor);
    // Em pé, a câmera chega mais perto e achata menos a distância: os obstáculos ficam maiores.
    const emPe = Math.max(0, Math.min(1, (h / w - 1) / .5)) * (1 - this.perto), foco = 4 + 1.4 * emPe;
    const hor = mistura(h * mistura(.36, .3, emPe), Math.min(h * .36, this.base * .8), this.perto);
    const U = mistura(Math.min(w * mistura(.25, .3, emPe), h * .24), Math.min(w * .5, h * .3, Math.max(60, (this.base - 56) / 1.5)), this.perto), chao = mistura(h * mistura(.79, .77, emPe), this.base, this.perto);
    const camX = j.x * mistura(mistura(.35, .55, emPe), 1, this.perto);
    const P = (X, z) => { const s = foco / (Math.max(z, -3.7) + foco); return [w / 2 + (X - camX) * U * s, hor + (chao - hor) * s, U * s]; };

    const livre = c.getTransform(), fimDaVista = portal ? portal.z : Infinity;
    cenario.fundo(c, w, h, hor, j.dist, camX);
    c.fillStyle = S.lado; c.fillRect(-10, hor, w + 20, h - hor + 10);
    const longe = REGRAS.visao, tras = -3.7;
    const quadro = (a, b, z0, z1, cor) => {
      z0 = Math.max(z0, tras); z1 = Math.min(z1, longe); if (z1 <= z0) return;
      const p = P(a, z0), q = P(b, z0), r = P(b, z1), s = P(a, z1);
      c.fillStyle = cor; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(r[0], r[1]); c.lineTo(s[0], s[1]); c.fill();
    };
    const off = j.dist % 4;
    for (let z = -8; z < longe; z += 4) quadro(-40, 40, z - off, z - off + 2, S.lado2);
    quadro(-1.72, 1.72, tras, longe, S.borda); quadro(-1.5, 1.5, tras, longe, S.pista);
    for (let z = -8; z < longe; z += 4) quadro(-1.5, 1.5, z - off, z - off + 2, S.pista2);
    for (const X of [-.5, .5]) for (let z = -8; z < longe; z += 2) quadro(X - .025, X + .025, z - off, z - off + 1, S.faixa);

    // Buracos: vão escuro com a parede do prédio seguinte ao fundo.
    if (!menu) for (const o of j.itens) {
      if (o.tipo !== 'buraco' || o.z > fimDaVista || (j.fim && o.z < 3)) continue;
      const z0 = Math.max(tras, o.z - o.comp / 2), z1 = Math.min(longe, o.z + o.comp / 2); if (z1 <= z0) continue;
      const a = P(-1.72, z0), b = P(1.72, z0), e = P(1.72, z1), f = P(-1.72, z1), alt = a[1] - f[1];
      c.save(); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.lineTo(f[0], f[1]); c.closePath(); c.clip();
      c.fillStyle = '#0d0930'; c.fillRect(a[0] - 5, f[1] - 2, b[0] - a[0] + 10, alt + 4);
      c.fillStyle = '#6b2c46'; c.fillRect(f[0], f[1], e[0] - f[0], alt * .5);
      for (let i = 0; i < 7; i++) { c.fillStyle = i % 3 ? '#ffd76b' : '#3d1a38'; c.fillRect(f[0] + (e[0] - f[0]) * (.06 + i * .135), f[1] + alt * .16, (e[0] - f[0]) * .07, alt * .2); }
      c.restore();
      c.lineWidth = Math.max(1, a[2] * .07); c.strokeStyle = '#ffd23f'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    }

    // Escuridão: cobre o chão além do alcance; cada coisa também some conforme a distância.
    const alcance = !cenario.nivel.escuro ? Infinity : menu ? 26 : j.alcance, luz = z => alcance === Infinity ? 1 : Math.max(0, Math.min(1, (alcance - z) / (alcance * .4)));
    if (alcance !== Infinity) {
      const y0 = P(0, alcance)[1], y1 = P(0, alcance * .45)[1], g = c.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, 'rgba(9,7,22,.97)'); g.addColorStop(1, 'rgba(9,7,22,0)');
      c.fillStyle = g; c.fillRect(-10, hor, w + 20, h - hor + 10);
      const e = menu ? 0 : j.escuro, claro = e && !this.calmo && j.tRaio > APAGAO.raio - .3;
      c.fillStyle = claro ? 'rgba(215,225,255,.28)' : `rgba(9,7,22,${e * .72})`; c.fillRect(-10, -10, w + 20, hor + 10);
      // Lanterna em volta do bicho, com as beiradas da tela no breu.
      const p = P(j.x, 0), r = Math.max(w, h) * .75, v = c.createRadialGradient(p[0], p[1] - p[2] * .5, p[2] * .8, p[0], p[1] - p[2] * .5, r);
      v.addColorStop(0, `rgba(255,214,120,${.1 + e * .1})`); v.addColorStop(.35, `rgba(9,7,22,${.12 + e * .4})`); v.addColorStop(1, `rgba(9,7,22,${.5 + e * .42})`);
      c.fillStyle = v; c.fillRect(-10, hor, w + 20, h - hor + 10);
    }

    // Pistas em perigo: o chefe avisa antes de atacar. Setas dizem se é para pular (sobem) ou se abaixar (descem).
    const chefe = !menu && j.chefe, plano = chefe && !j.fim && chefe.plano;
    if (plano) for (const [i, tipo] of plano.pistas.entries()) {
      if (!tipo) continue;
      const X = i - 1, forte = chefe.soltou ? .3 : .5 + Math.sin(this.t * 20) * (this.calmo ? 0 : .2), cor = { desviar: '255,42,60', pular: '255,210,63', abaixar: '90,200,255' }[tipo];
      quadro(X - .47, X + .47, .5, chefe.z, `rgba(${cor},${forte})`);
      if (tipo !== 'desviar') for (let z = 1.5; z < chefe.z - 1; z += 2.6) {
        const s = tipo === 'pular' ? .8 : -.8, a = P(X - .28, z), b = P(X, z + s), e = P(X + .28, z);
        c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, b[2] * .07); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.stroke();
      }
    }

    const fila = [], por = (X, z, y, sombra, desenho) => fila.push({ X, z, y, sombra, desenho });
    const n = Math.floor(j.dist / 4.5), resto = j.dist % 4.5, E = cenario.enfeites;
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
      const id = n + i + (s > 0 ? 0 : 2);
      por(s * (2.95 + (id * 7 % 3) * .25), i * 4.5 - resto - 1, 0, 0, () => E[id % E.length](c, this.t));
    }
    if (!menu) for (const o of j.itens) {
      if (o.tipo === 'buraco' || (menu && MONSTROS[o.tipo]) || o.z > longe || o.z > fimDaVista || (j.fim && o.z < 1 && !o.voa)) continue;
      if (o.tipo === 'petisco') por(o.pista, o.z, o.y + .3 + Math.sin(this.t * 5 + o.z) * .04, .16, () => { c.scale(Math.cos(this.t * 3 + o.z * .4) * .3 + .75, 1); PETISCOS[j.bicho.petisco](c); });
      else if (o.tipo === 'bonus') { por(o.pista, o.z, o.y + .38 + Math.sin(this.t * 5) * .05, .24, () => { forma(c, 'rgba(255,255,255,.4)', elipse(0, 0, 37 + Math.sin(this.t * 8) * 3)); c.scale(1.25, 1.25); DESENHO_BONUS[o.bonus](c); }); fila[fila.length - 1].brilha = true; }
      else if (o.chefe) {
        const v = o.voa, k = cenario.chefe;
        por(o.pista + (v ? v.lado * v.t * 3 : 0), o.z, v ? v.t * 4 - v.t * v.t * 4 : 0, v ? 0 : .4, () => { if (v) c.rotate(v.lado * v.t * 5); if (o.tipo === 'desviar') k.bala(c, this.t); else ONDAS[o.tipo](c, k.cor, this.t); });
        fila[fila.length - 1].brilha = true;
      } else if (MONSTROS[o.tipo]) {
        if (!o.sobe) continue;
        const f = cenario.obstaculos[o.tipo][0], v = o.voa;
        por(o.pista + (v ? v.lado * v.t * 2 : 0), o.z, v ? v.t * 3 : 0, v || MONSTROS[o.tipo].cai ? 0 : .4 * o.sobe, () => { if (o.tipo === 'fantasma') c.globalAlpha *= o.sobe * (v ? Math.max(0, 1 - v.t * 2) : 1); f(c, o, this.t, Math.max(.04, luz(o.z))); if (o.dorme && !MONSTROS[o.tipo].cai) desenharSono(c, 30, -95, this.t); });
        fila[fila.length - 1].brilha = true;
      } else {
        const lista = cenario.obstaculos[o.tipo], f = lista[Math.floor(o.variante * lista.length)], v = o.voa;
        if (v) por(o.pista + v.lado * v.t * 3, o.z, v.t * 4 - v.t * v.t * 4, 0, () => { c.rotate(v.lado * v.t * 5); f(c, o.giro); });
        else por(o.pista, o.z, 0, .44, () => f(c, o.giro));
      }
    }
    if (portal && portal.z > -2) por(0, portal.z, 0, 0, () => this.desenharPortal(portal, P, quadro, { hor, camX, dist: j.dist, livre, longe }));
    if (chefe) {
      // Vai embora pelo alto, girando. Um pouco atrás dos ataques que saem dele.
      const u = chefe.fase === 'sai' ? chefe.t / CHEFE.saida : 0;
      por(chefe.x, chefe.z + .4 + u * 14, u * u * 9, u ? 0 : 1.1, () => { c.scale(1.3, 1.3); c.rotate(u * u * 1.6); if (u) c.globalAlpha *= Math.max(0, 1 - u); cenario.chefe.desenho(c, { bravo: !u && (j.fim || (!!chefe.plano && !chefe.soltou)) }, this.t); });
      fila[fila.length - 1].brilha = true;
    }
    const frente = this.giro > .5, parado = menu || j.fim, t = this.t, hop = Math.sin(this.pulinho * Math.PI);
    const pose = {
      passo: j.passo, correndo: !parado, noAr: j.y > 0 || hop > .1, abaixado: j.abaixado,
      estica: j.estica + (parado ? Math.sin(t * 2.6) * .018 + hop * .1 : 0),
      rabo: Math.sin(t * (parado ? 5 : 9)), orelha: Math.max(0, Math.sin(t * 1.3) - .85) * 6,
      cabeca: parado ? Math.sin(t * 1.1) * .07 : (j.pista - j.x) * .15,
      pisca: t % 3.4 < .13, tonto: j.fim
    };
    const poder = j.tPoder > 0 && j.bicho.poder.id;
    if (poder) {
      // Aro que pulsa no chão e acelera quando o poder está acabando.
      const cor = { ima: '#7fe0ff', duplo: '#ff9ccf', voo: '#dcf045', arrancada: '#ff8a1f', casco: '#a5e65f', calma: '#a9c8ff', urro: '#ffffff' }[poder], bate = Math.sin(this.t * (j.tPoder < 1.5 ? 22 : 7));
      por(j.x, .02, 0, 0, () => { for (const r of [46, 62]) { c.strokeStyle = cor; c.lineWidth = 5; c.globalAlpha = .75 + bate * .25; c.beginPath(); c.ellipse(0, 0, r + bate * 4, (r + bate * 4) * .27, 0, 0, TAU); c.stroke(); } });
      if (d && poder === 'arrancada') this.soltar('fogo', j.x + (Math.random() - .5) * .4, j.y + .2);
      if (d && poder === 'ima' && Math.random() < .3) this.soltar('ima', j.x, j.y + .5);
    }
    if (!menu && !j.fim && j.tIma) {
      const bate = Math.sin(this.t * (j.tIma < 1.5 ? 22 : 7));
      por(j.x, .03, 0, 0, () => { c.strokeStyle = '#ff6f7d'; c.lineWidth = 5; c.globalAlpha = .75 + bate * .25; c.beginPath(); c.ellipse(0, 0, 54 + bate * 4, 15 + bate, 0, 0, TAU); c.stroke(); });
      if (d && Math.random() < .3) this.soltar('ima', j.x, j.y + .5);
    }
    if (cenario.agua && d && !this.calmo && Math.random() < d * 5) this.soltar('bolha', j.x + (Math.random() - .5) * .3, j.y + .8);
    const piscando = j.protegido && !j.fim && Math.floor(j.protegido * 10) % 2;
    por(j.x, 0, j.y + hop * .35, .34, () => {
      c.globalAlpha *= piscando ? .4 : 1;
      c.rotate((j.pista - j.x) * .24); c.scale(Math.max(.08, Math.abs(Math.cos(this.giro * Math.PI))), 1);
      if (cenario.escala) c.scale(cenario.escala, cenario.escala);
      desenharBicho(c, j.bicho, pose, frente, acessorio, roupa);
      if (j.escudo && !menu) {
        forma(c, 'rgba(110,200,255,.2)', elipse(0, -56, 57, 65)); c.strokeStyle = '#9fe0ff'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -56, 57, 65, 0, 0, TAU); c.stroke();
      }
      if (poder === 'casco') { // bolha de proteção
        forma(c, 'rgba(165,230,95,.24)', elipse(0, -56, 60, 68)); c.strokeStyle = '#d6ff9e'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -56, 60, 68, 0, 0, TAU); c.stroke();
        membro(c, 'rgba(255,255,255,.8)', 6, -44, -74, -38, -100, -20, -110);
      }
      if (poder === 'urro') for (const a of [0, .25, .5]) { // ondas do urro
        const u = 1 - j.tPoder / j.bicho.poder.dura - a; if (u <= 0) continue;
        c.strokeStyle = `rgba(255,255,255,${Math.max(0, .9 - u)})`; c.lineWidth = 7; c.beginPath(); c.ellipse(0, -60, 50 + u * 200, 40 + u * 150, 0, 0, TAU); c.stroke();
      }
    });
    const s = this.saindo;
    if (s && (menu || (s.t += d) > .9)) this.saindo = null;
    else if (s) por(s.x + s.lado * s.t * 3.2, .3 + s.t * 2, Math.max(0, s.t * 4.2 - s.t * s.t * 5), .34, () => {
      c.globalAlpha *= Math.min(1, (.9 - s.t) * 4); if (!this.calmo) { c.translate(0, -50); c.rotate(s.lado * s.t * 7); c.translate(0, 50); }
      desenharBicho(c, s.bicho, { ...pose, correndo: false, noAr: true, tonto: true }, true, acessorio, roupa);
    });
    fila.sort((a, b) => b.z - a.z);
    for (const f of fila) {
      const p = P(f.X, f.z), e = p[2] / 100; if (f.z < -2.7) continue;
      c.save(); c.globalAlpha = Math.min(1, (longe - f.z) / 5) * (f.brilha ? 1 : luz(f.z)); c.translate(p[0], p[1]); c.scale(e, e);
      if (f.sombra) { c.fillStyle = 'rgba(20,10,50,.25)'; c.beginPath(); c.ellipse(0, 0, f.sombra * 100 * Math.max(.5, 1 - f.y * .35), 9, 0, 0, TAU); c.fill(); }
      c.translate(0, -f.y * 100); f.desenho(); c.restore();
    }
    this.particulas = this.particulas.filter(p => (p.t += d) < p.dura);
    for (const p of this.particulas) {
      p.x += p.vx * d; p.y += p.vy * d; p.vy -= (p.tipo === 'bolha' ? -1.5 : 3) * d; p.z -= j.velocidade * d * .15;
      const q = P(p.x, p.z), k = 1 - p.t / p.dura, r = p.r * k * q[2] / 100;
      forma(c, { poeira: '#e9e6f2', brilho: '#ffe45c', estrela: '#fff', fogo: p.t < .15 ? '#ffd23f' : '#ff6a2b', ima: '#7fe0ff', vida: '#ff5a6e', bolha: 'rgba(220,248,255,.75)' }[p.tipo], elipse(q[0], q[1] - p.y * q[2], r));
    }
    if (this.clarao) { c.setTransform(this.d, 0, 0, this.d, 0, 0); c.fillStyle = `rgba(255,255,255,${this.clarao * (this.calmo ? .3 : .85)})`; c.fillRect(0, 0, w, h); }
  }
  // Arco com o próximo cenário visto por dentro. A fila de desenho encolhe tudo conforme a distância; aqui a conta é na tela (livre).
  desenharPortal({ z, cenario }, P, quadro, { hor, camX, dist, livre, longe }) {
    const c = this.c, { w, h } = this, [x, y, u] = P(0, z), S = cenario.cores, L = 1.78 * u, alto = 1.25 * u;
    const arco = k => { c.beginPath(); c.moveTo(x - L * k, y); c.lineTo(x - L * k, y - alto); c.arc(x, y - alto, L * k, Math.PI, 0); c.lineTo(x + L * k, y); };
    const brilho = this.calmo ? .5 : .5 + Math.sin(this.t * 5) * .5;
    c.save(); c.setTransform(livre);
    c.save(); arco(1); c.closePath(); c.clip();
    cenario.fundo(c, w, h, hor, dist, camX); c.fillStyle = S.lado; c.fillRect(-10, hor, w + 20, h - hor + 10);
    quadro(-1.72, 1.72, z, longe, S.borda); quadro(-1.5, 1.5, z, longe, S.pista);
    for (const X of [-.5, .5]) quadro(X - .025, X + .025, z, longe, S.faixa);
    c.fillStyle = `rgba(255,255,255,${.14 + brilho * .1})`; c.fillRect(-10, -10, w + 20, h + 20);
    c.restore();
    c.lineJoin = 'round'; c.lineCap = 'butt';
    for (const [cor, larg] of [[TINTA, .3], ['#7b4bd6', .22], ['#dcf045', .07 + brilho * .05]]) { c.strokeStyle = cor; c.lineWidth = Math.max(1, u * larg); arco(1); c.stroke(); }
    for (let i = 0; i < 9; i++) { // faíscas que correm pelo arco
      const a = Math.PI * (1 + ((i / 9 + (this.calmo ? 0 : this.t * .12)) % 1));
      forma(c, i % 2 ? '#fff' : '#7fe0ff', elipse(x + Math.cos(a) * L, y - alto + Math.sin(a) * L, Math.max(.8, u * .05)));
    }
    c.restore();
  }
}
