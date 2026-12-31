/*
  Chefes: um por cenário (chave = id do cenário). As regras ficam em CHEFE, no js/corrida.js.
  desenho(c, o, t): o chefe de frente, com os pés em y = 0. o.bravo fica verdadeiro enquanto ele prepara o ataque.
  bala(c, t): o que ele joga nas pistas que fecha. cor: a das ondas que ocupam a pista toda.
*/
const olhosBravos = (c, bravo, dx, y, r) => {
  for (const s of [-1, 1]) {
    forma(c, '#fff', elipse(s * dx, y, r, r * 1.05)); forma(c, bravo ? '#e5203a' : TINTA, elipse(s * dx * .92, y + r * .15, r * .48));
    membro(c, TINTA, r * .42, s * (dx + r * 1.1), y - r * 1.5, s * (dx - r * .9), y - r * (bravo ? .7 : 1.15));
  }
};
const coroaDeChefe = (c, y, k = 1) => {
  forma(c, '#ffd23f', poligono(-34 * k, y, -40 * k, y - 38 * k, -18 * k, y - 20 * k, 0, y - 48 * k, 18 * k, y - 20 * k, 40 * k, y - 38 * k, 34 * k, y), true);
  for (const x of [-20, 0, 20]) forma(c, x ? '#ff5a6e' : '#3d9be0', elipse(x * k, y - 8 * k, 4.5 * k));
};
const bocaDeDentes = (c, x, y, larg, alt, n) => {
  forma(c, '#5a1026', caixa(x - larg / 2, y, larg, alt, 9)); const p = larg / n;
  for (let i = 0; i < n; i++) { const a = x - larg / 2 + i * p; forma(c, '#fff', poligono(a + 2, y, a + p - 2, y, a + p / 2, y + alt * .4)); forma(c, '#fff', poligono(a + 2, y + alt, a + p - 2, y + alt, a + p / 2, y + alt * .6)); }
};
const CHEFES = {
  rua: {
    nome: 'Caminhão Comilão', cor: '#b98a4e',
    desenho(c, o, t) {
      const b = Math.sin(t * 24) * 2;
      for (const s of [-1, 1]) { forma(c, TINTA, caixa(s * 78 - 21, -44, 42, 44, 10)); forma(c, '#6b6f86', caixa(s * 78 - 9, -36, 18, 28, 5)); }
      c.translate(0, b);
      forma(c, '#2f7d5b', caixa(-112, -262, 224, 150, 16), true); for (const x of [-72, -24, 24, 72]) forma(c, '#27694c', caixa(x - 7, -252, 14, 70, 4));
      for (const s of [-1, 1]) forma(c, Math.floor(t * 6) % 2 === (s > 0 ? 1 : 0) ? '#ffb52e' : '#a85f12', elipse(s * 86, -268, 14, 11));
      forma(c, '#46b184', caixa(-104, -196, 208, 166, 20), true);
      forma(c, '#d9f4ff', caixa(-88, -184, 176, 66, 14)); olhosBravos(c, o.bravo, 40, -146, 21);
      bocaDeDentes(c, 0, -104, 134, o.bravo ? 58 : 36, 7);
      forma(c, '#c9cfe2', caixa(-112, -42, 224, 18, 7), true); for (const s of [-1, 1]) forma(c, o.bravo ? '#ff5a4a' : '#ffe45c', elipse(s * 87, -78, 14));
    },
    bala(c, t) { c.rotate(Math.sin(t * 9) * .08); forma(c, '#3a3450', c => { c.moveTo(-32, -4); c.bezierCurveTo(-46, -50, -20, -72, 0, -74); c.bezierCurveTo(20, -72, 46, -50, 32, -4); c.closePath(); }, true); forma(c, '#3a3450', poligono(-15, -94, 0, -82, 15, -94, 7, -70, -7, -70)); membro(c, '#ffd23f', 6, -9, -74, 9, -74); membro(c, '#6b6488', 5, -20, -28, -21, -46, -12, -56); }
  },
  sala: {
    nome: 'Aspirador Faminto', cor: '#c9b6a0',
    desenho(c, o, t) {
      const w = Math.sin(t * 5);
      membro(c, '#4a4d66', 24, 70, -170, 150, -250, 160, -120, 112 + w * 6, -34); forma(c, '#ffb52e', caixa(74 + w * 6, -34, 78, 32, 9), true);
      for (const s of [-1, 1]) forma(c, TINTA, elipse(s * 74, -22, 25)); c.translate(0, w * 3);
      forma(c, '#e5383b', c => { c.moveTo(-108, -30); c.bezierCurveTo(-128, -250, 128, -250, 108, -30); c.closePath(); }, true);
      forma(c, '#ff6f61', elipse(-38, -166, 34, 15, -.45)); forma(c, '#4a4d66', caixa(-30, -212, 60, 22, 10), true);
      olhosBravos(c, o.bravo, 38, -138, 22);
      const r = o.bravo ? 46 : 32; forma(c, '#c9cfe2', elipse(0, -66, r + 13, r * .78 + 11), true); forma(c, '#2a1424', elipse(0, -66, r, r * .78));
      for (let i = 0; i < 3; i++) { const u = (t * (o.bravo ? 2.4 : .8) + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${.6 * u})`; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -66, r * (1 - u), r * .78 * (1 - u), 0, 0, TAU); c.stroke(); }
    },
    bala(c, t) { c.translate(0, -42); c.rotate(t * 6); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; forma(c, i % 2 ? '#8d8698' : '#a49db0', elipse(Math.cos(a) * 24, Math.sin(a) * 24, 17)); } forma(c, '#b8b1c4', elipse(0, 0, 29)); c.rotate(-t * 6); olhosBravos(c, false, 11, -4, 7); }
  },
  telhado: {
    nome: 'Pombo Chefão', cor: '#cfc8ff',
    desenho(c, o, t) {
      const f = Math.sin(t * 11) * (o.bravo ? 34 : 18);
      for (const s of [-1, 1]) { membro(c, '#ff8a6b', 11, s * 26, -40, s * 30, -6); for (const d of [-16, 0, 16]) membro(c, '#ff8a6b', 8, s * 30, -6, s * 30 + d, 0); }
      for (const s of [-1, 1]) for (const [i, k] of ['#5b6390', '#7480b3', '#929dcc'].entries()) forma(c, k, c => { c.moveTo(s * 50, -150 + i * 10); c.quadraticCurveTo(s * (150 - i * 22), -196 - f + i * 16, s * (172 - i * 28), -118 - f + i * 14); c.quadraticCurveTo(s * 110, -70, s * 50, -70); c.closePath(); }, !i);
      forma(c, '#8a95c4', elipse(0, -98, 80, 82), true); forma(c, '#c9d0ee', elipse(0, -78, 52, 54));
      forma(c, '#3fa58a', elipse(0, -164, 50, 30)); forma(c, '#9b5fc0', elipse(0, -178, 47, 26)); forma(c, '#8a95c4', elipse(0, -214, 51, 47), true);
      olhosBravos(c, o.bravo, 24, -222, 15); forma(c, '#ffb52e', poligono(-15, -204, 15, -204, 0, o.bravo ? -186 : -172), true); if (o.bravo) forma(c, '#d98a1f', poligono(-11, -186, 11, -186, 0, -166));
      coroaDeChefe(c, -252);
    },
    bala(c, t) { c.translate(0, -44); c.rotate(Math.sin(t * 8) * .25); forma(c, '#fff8e8', c => { c.moveTo(0, -48); c.bezierCurveTo(36, -44, 46, 42, 0, 42); c.bezierCurveTo(-46, 42, -36, -44, 0, -48); }, true); for (const [x, y, r] of [[-12, -8, 6], [12, 10, 7], [6, -24, 4.5], [-14, 18, 4]]) forma(c, '#9b8fd0', elipse(x, y, r)); }
  },
  castelo: {
    nome: 'Rei Fantasma', cor: '#7fe0ff',
    desenho(c, o, t) {
      // O fantasma do cenário, gigante e de coroa.
      c.save(); c.scale(2.5, 2.5); CENARIOS.castelo.obstaculos.fantasma[0](c, { trava: o.bravo ? 0 : null }, t, 1); c.restore();
      c.translate(0, Math.sin(t * 4) * 12); coroaDeChefe(c, -350, 1.35);
    },
    bala(c, t) { const f = Math.sin(t * 17) * 5; for (const [k, r, a] of [['#3d8bff', 34, 100], ['#7fe0ff', 24, 74], ['#fff', 13, 46]]) forma(c, k, c => { c.moveTo(-r, -26); c.quadraticCurveTo(-r, -a * .6, f, -a - f); c.quadraticCurveTo(r, -a * .6, r, -26); c.bezierCurveTo(r, 4, -r, 4, -r, -26); c.closePath(); }); for (const s of [-1, 1]) forma(c, TINTA, elipse(s * 10, -30, 5, 7)); }
  },
  gigante: {
    nome: 'Gigante Rabugento', cor: '#d9a066',
    desenho(c, o, t) {
      const w = Math.sin(t * 3) * 4, m = o.bravo ? 44 : 0;
      forma(c, '#3d5a9e', c => { c.moveTo(-150, 0); c.quadraticCurveTo(-142, -96, -60, -98); c.lineTo(60, -98); c.quadraticCurveTo(142, -96, 150, 0); c.closePath(); }, true);
      c.save(); c.translate(0, w);
      for (const s of [-1, 1]) forma(c, '#e8a47c', elipse(s * 82, -160, 17, 23));
      forma(c, '#f3b58d', elipse(0, -160, 80, 80), true);
      forma(c, '#b5562c', c => { c.moveTo(-80, -154); c.quadraticCurveTo(-88, -50, 0, -34); c.quadraticCurveTo(88, -50, 80, -154); c.quadraticCurveTo(44, -118, 0, -122); c.quadraticCurveTo(-44, -118, -80, -154); }, true);
      forma(c, '#5a1026', elipse(0, -88, 28, o.bravo ? 20 : 8)); if (o.bravo) for (const x of [-12, 4]) forma(c, '#fff', caixa(x, -106, 10, 11, 2));
      forma(c, '#e8906b', elipse(0, -138, 20, 17), true); olhosBravos(c, o.bravo, 34, -168, 17);
      forma(c, '#3f9142', c => { c.moveTo(-88, -200); c.quadraticCurveTo(-60, -290, 34, -318); c.quadraticCurveTo(30, -270, 88, -200); c.closePath(); }, true); forma(c, '#2f6f35', caixa(-96, -212, 192, 24, 11), true); forma(c, '#ffd23f', caixa(-16, -216, 32, 32, 6)); forma(c, '#2f6f35', caixa(-8, -208, 16, 16, 3));
      c.restore();
      for (const s of [-1, 1]) { membro(c, '#3d5a9e', 46, s * 128, -40, s * 160, -90 - m, s * 132, -110 - m * 1.6); forma(c, '#f3b58d', elipse(s * 130, -126 - m * 1.6, 31, 29), true); for (const d of [-14, 0, 14]) membro(c, '#d98f68', 4, s * 130 + d, -140 - m * 1.6, s * 130 + d, -126 - m * 1.6); }
    },
    bala(c, t) { c.translate(0, -44); c.rotate(-t * 5); forma(c, '#8d8478', poligono(-42, 4, -32, -28, -4, -44, 28, -34, 43, -4, 34, 28, 4, 43, -28, 32), true); for (const [x, y, r] of [[-14, -12, 9], [14, 10, 11], [12, -20, 6]]) forma(c, '#6f675d', elipse(x, y, r, r * .8)); }
  },
  mar: {
    nome: 'Rainha Orca', cor: '#8fe6ff',
    desenho(c, o, t) {
      // A orca do cenário, gigante e de coroa.
      c.save(); c.scale(2.15, 2.15); CENARIOS.mar.obstaculos.orca[0](c, { trava: o.bravo ? 0 : null, pista: 0, sobe: 1 }, t); c.restore();
      c.translate(-34, Math.sin(t * 6) * 6); c.rotate(-.12); coroaDeChefe(c, -236, 1.2);
    },
    bala(c, t) { c.translate(0, -48); const k = Math.sin(t * 10) * .07; c.scale(1 + k, 1 - k); forma(c, 'rgba(60,150,230,.85)', elipse(0, 0, 43)); forma(c, 'rgba(160,228,255,.8)', elipse(0, 0, 33)); c.strokeStyle = '#fff'; c.lineWidth = 6; for (const r of [12, 22]) { c.beginPath(); c.arc(0, 0, r, t * 7, t * 7 + 4.2); c.stroke(); } forma(c, 'rgba(255,255,255,.9)', elipse(-17, -22, 9, 6, -.7)); }
  },
  espaco: {
    nome: 'Nave-Mãe', cor: '#a5ff8a',
    desenho(c, o, t) {
      const a = c.globalAlpha, y = -128 + Math.sin(t * 3) * 8;
      c.globalAlpha = a * (o.bravo ? .6 : .22); forma(c, o.bravo ? '#ff5a7a' : '#a5ff8a', poligono(-46, y + 20, 46, y + 20, 96, 0, -96, 0)); c.globalAlpha = a;
      c.translate(0, y); c.rotate(Math.sin(t * 2) * .05);
      forma(c, '#7bd957', elipse(0, -72, 44, 48), true);
      for (const s of [-1, 1]) { membro(c, '#7bd957', 8, s * 18, -112, s * 32, -142); forma(c, '#dcf045', elipse(s * 32, -145, 9)); }
      olhosBravos(c, o.bravo, 19, -76, 14); membro(c, '#2f6b22', 5, -14, -46, 0, o.bravo ? -56 : -40, 14, -46);
      forma(c, 'rgba(190,235,255,.28)', c => { c.moveTo(-82, -18); c.bezierCurveTo(-82, -164, 82, -164, 82, -18); c.closePath(); });
      forma(c, '#6f789c', elipse(0, 20, 92, 28)); forma(c, '#c9cfe2', elipse(0, 0, 160, 38), true); forma(c, '#e7eaf5', elipse(0, -14, 104, 19));
      for (let i = -3; i <= 3; i++) forma(c, (Math.floor(t * (o.bravo ? 16 : 6)) + i) % 2 ? '#ffd23f' : '#ff5a7a', elipse(i * 41, 13 - Math.abs(i) * 4, 9));
    },
    bala(c, t) { c.translate(0, -48); const r = 34 + Math.sin(t * 20) * 4; forma(c, 'rgba(165,255,138,.3)', elipse(0, 0, r + 12)); forma(c, '#5fe06a', elipse(0, 0, r)); forma(c, '#eaffd8', elipse(0, 0, r * .55)); c.strokeStyle = '#dcf045'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, r + 15, 11, t * 4, 0, TAU); c.stroke(); }
  }
};
// Um pedaço de onda por pista; lado a lado, formam uma onda só.
const ONDAS = {
  pular(c, cor, t) {
    const y = i => -30 - Math.sin(t * 14 + i * 2) * 5;
    forma(c, cor, c => { c.moveTo(-52, 0); c.lineTo(-52, y(0)); for (let i = 0; i < 4; i++) c.quadraticCurveTo(-39 + i * 26, y(i) - 15, -26 + i * 26, y(i + 1)); c.lineTo(52, 0); c.closePath(); }, true);
    membro(c, 'rgba(255,255,255,.85)', 7, -46, -27, 0, -44, 46, -27);
  },
  abaixar(c, cor, t) {
    // Alto como os outros obstáculos de se abaixar, com vão livre embaixo.
    const a = c.globalAlpha; c.globalAlpha = a * .5; forma(c, cor, caixa(-52, -136, 104, 62, 0)); c.globalAlpha = a;
    for (const [y, l] of [[-126, 9], [-105, 13], [-84, 9]]) membro(c, y === -105 ? '#fff' : cor, l, -48, y, 0, y + Math.sin(t * 20 + y) * 9, 48, y);
  }
};
for (const [id, chefe] of Object.entries(CHEFES)) CENARIOS[id].chefe = chefe;
