/*
  COMO ADICIONAR UM CENÁRIO: copie a ficha "rua" e troque cores, fundo, enfeites e obstáculos.
  A música do cenário fica em js/musica.js, com o mesmo id.
  Em nivel fica a dificuldade: tempo = segundos entre linhas [no começo, no limite], bonus = quanto
  vale cada petisco, buracos e rolantes = chance de a linha ser esse desafio (0 a 1).
  Tipos de obstáculo: pular (baixo), abaixar (vão livre embaixo) e desviar (alto).
  Todo cenário também precisa de um chefe, em js/chefes.js.
*/
const CENARIOS = {
  rua: {
    nome: 'Rua do bairro',
    nivel: { nome: 'Fácil', desafio: 'Acelera sem parar e nunca fica só no mesmo ritmo.', tempo: [1.02, .75], bonus: 1, buracos: 0, rolantes: 0 },
    cores: { lado: '#74c455', lado2: '#69b94b', pista: '#5d6078', pista2: '#575a71', borda: '#d9d5e6', faixa: '#fff' },
    fundo(c, w, h, hor, dist, x) {
      const g = c.createLinearGradient(0, 0, 0, hor);
      g.addColorStop(0, '#4db8f0'); g.addColorStop(1, '#d8f3ff');
      c.fillStyle = g; c.fillRect(0, 0, w, hor + 1);
      forma(c, '#fff3b0', elipse(w * .8, hor * .4, Math.min(hor * .15, w * .1)));
      for (let i = 0; i < 4; i++) {
        const larg = w * 1.5, px = (((i * w * .39 - dist * 1.2) % larg) + larg) % larg - w * .25, py = hor * (.3 + i % 2 * .22), r = Math.min(hor * .07, 26);
        forma(c, '#fff', c => { elipse(px, py, r)(c); elipse(px + r * 1.2, py - r * .4, r * 1.2)(c); elipse(px + r * 2.5, py, r)(c); });
      }
      for (const [cor, y, a, f, par] of [['#a5dcc0', .26, .07, 0, 6], ['#8ed08a', .12, .055, 2, 14]]) {
        c.fillStyle = cor; c.beginPath(); c.moveTo(0, hor + 1);
        for (let i = 0; i <= w + 8; i += 8) c.lineTo(i, hor * (1 - y) - Math.sin((i + x * par) / Math.max(w, 700) * 9 + f) * hor * a);
        c.lineTo(w + 8, hor + 1); c.fill();
      }
    },
    enfeites: [
      c => { membro(c, '#7a4b2e', 16, 0, 0, 0, -70); forma(c, '#2f9e5b', elipse(0, -120, 52, 56), true); forma(c, '#4fbf74', elipse(-16, -138, 22, 20)); },
      c => casa(c, '#ff8f6b'),
      c => { for (const [x, r] of [[-34, 26], [30, 24], [0, 34]]) forma(c, '#3fae66', elipse(x, -r * .8, r), true); for (const [x, y] of [[-30, -28], [4, -40], [28, -20]]) forma(c, '#ff9ec4', elipse(x, y, 5)); },
      c => casa(c, '#ffd166'),
      c => { membro(c, '#4a4d66', 8, 0, 0, 0, -178); membro(c, '#4a4d66', 8, 0, -178, 34, -182); forma(c, '#fff3b0', elipse(36, -174, 14, 8)); },
      c => casa(c, '#c39bf0')
    ],
    obstaculos: {
      pular: [
        c => { for (const x of [-38, -9, 20]) forma(c, '#fff', poligono(x, 0, x, -32, x + 9, -42, x + 18, -32, x + 18, 0)); forma(c, '#d5d0ea', caixa(-46, -26, 92, 8, 3)); },
        c => { forma(c, '#c98f56', caixa(-36, -34, 72, 34, 2), true); forma(c, '#e0aa70', poligono(-36, -34, -48, -44, -8, -44, 0, -34)); forma(c, '#e0aa70', poligono(36, -34, 48, -44, 8, -44, 0, -34)); forma(c, '#f3dcae', caixa(-5, -34, 10, 34, 0)); }
      ],
      abaixar: [
        c => { postes(c, '#7a4b2e'); membro(c, '#fff', 3, -46, -128, 0, -122, 46, -128); forma(c, '#e5383b', poligono(-40, -125, -6, -124, -6, -74, -40, -74), true); forma(c, '#3d5af1', caixa(4, -124, 34, 46, 3), true); },
        c => { postes(c, '#d98a3a'); membro(c, '#fff', 3, -46, -128, 46, -128); ['#e5383b', '#ffd23f', '#12a594', '#3d5af1'].forEach((k, i) => { const x = -44 + i * 22; forma(c, k, poligono(x, -128, x + 21, -128, x + 21, -76, x + 10.5, -90, x, -76)); }); }
      ],
      desviar: [
        c => { forma(c, '#3f8f7a', poligono(-34, -88, 34, -88, 28, 0, -28, 0), true); for (const x of [-15, -2, 11]) forma(c, '#317563', caixa(x, -74, 5, 60, 2)); forma(c, '#57ae97', caixa(-40, -102, 80, 16, 7)); forma(c, '#57ae97', caixa(-11, -111, 22, 9, 4)); },
        c => { // carrinho de pipoca
          for (const x of [-26, 26]) { forma(c, TINTA, elipse(x, -11, 11)); forma(c, '#ffd23f', elipse(x, -11, 5)); }
          forma(c, '#e5383b', caixa(-38, -54, 76, 40, 4), true); forma(c, '#d9f4ff', caixa(-32, -96, 64, 44, 2));
          for (const [x, y, r] of [[-22, -59, 9], [-8, -62, 11], [7, -60, 10], [21, -59, 9], [0, -70, 9]]) forma(c, '#fff3c4', elipse(x, y, r));
          for (let i = 0; i < 6; i++) forma(c, i % 2 ? '#fff' : '#e5383b', c => { const x = -45 + i * 15; c.moveTo(x, -116); c.lineTo(x + 15, -116); c.lineTo(x + 15, -98); c.arc(x + 7.5, -98, 7.5, 0, Math.PI); c.closePath(); });
        }
      ]
    }
  },

  telhado: {
    nome: 'Telhados', noite: true,
    nivel: { nome: 'Difícil', desafio: 'Buracos entre os prédios, que só dá para pular, e menos tempo para reagir.', tempo: [.95, .62], bonus: 2, buracos: .24, rolantes: 0 },
    cores: { lado: '#2a2360', lado2: '#251f57', pista: '#a8475a', pista2: '#9b3d50', borda: '#e8875f', faixa: '#dd8292' },
    fundo(c, w, h, hor, dist, x) {
      const g = c.createLinearGradient(0, 0, 0, hor);
      g.addColorStop(0, '#1b1650'); g.addColorStop(1, '#e06a8c');
      c.fillStyle = g; c.fillRect(0, 0, w, hor + 1);
      for (let i = 0; i < 40; i++) forma(c, 'rgba(255,255,255,.75)', elipse((i * 97.3) % 100 / 100 * w, (i * 37.7) % 62 / 100 * hor, .8 + i % 3 * .5));
      const r = Math.min(hor * .19, w * .13), lx = w * .78, ly = hor * .42;
      forma(c, '#fff4d0', elipse(lx, ly, r));
      for (const [a, b, t] of [[-.35, -.2, .2], [.3, .3, .15], [.1, -.5, .1]]) forma(c, '#eadcae', elipse(lx + a * r, ly + b * r, t * r));
      const bw = Math.max(46, w / 16);
      for (let l = 0; l < 2; l++) for (let i = -1; i < w / bw + 2; i++) {
        const k = i + 20, bx = i * bw - l * bw * .5 - x * (6 + l * 10), bh = hor * (.16 + ((k * 7 + l * 5) % 5) * .055 + (1 - l) * .1);
        c.fillStyle = l ? '#2f2668' : '#5a3a80'; c.fillRect(bx, hor - bh, bw * .93, bh + 1);
        if (l) for (let n = 0; n < 6; n++) if ((n * 3 + k) % 4) { c.fillStyle = '#ffd76b'; c.fillRect(bx + bw * (.18 + n % 2 * .36), hor - bh + bh * (.14 + (n >> 1) * .27), bw * .16, bh * .12); }
      }
    },
    enfeites: [
      c => predio(c, '#3a2f7d', 130),
      c => { membro(c, '#0f0c33', 6, 0, 0, 0, -150); for (const y of [-140, -120, -100]) membro(c, '#0f0c33', 5, -30, y, 30, y); },
      c => predio(c, '#4a3590', 180),
      c => { forma(c, '#8a4358', caixa(-26, -92, 52, 92, 2), true); forma(c, '#c2603f', caixa(-33, -104, 66, 14, 3)); for (const [x, y, r] of [[4, -122, 11], [14, -142, 15], [6, -168, 19]]) forma(c, 'rgba(220,210,255,.35)', elipse(x, y, r)); },
      c => predio(c, '#33286f', 105),
      c => { for (const x of [-30, 30]) membro(c, '#6f6a99', 7, x, 0, x, -58); forma(c, '#4577c7', caixa(-44, -128, 88, 74, 8), true); forma(c, '#86b2f2', poligono(-50, -126, 0, -156, 50, -126)); }
    ],
    obstaculos: {
      pular: [
        c => { forma(c, '#d2694a', caixa(-42, -32, 84, 32, 2), true); for (const [x, y] of [[-34, -26], [-4, -26], [-20, -13], [12, -13]]) forma(c, '#b5533a', caixa(x, y, 22, 8, 1)); forma(c, '#ffb07c', caixa(-47, -42, 94, 12, 3)); },
        c => { membro(c, '#d9d5f0', 6, 0, 0, 0, -14); forma(c, '#6f6a99', caixa(-24, -6, 48, 6, 2)); forma(c, '#f1eefc', elipse(0, -22, 38, 17, -.22), true); membro(c, '#6f6a99', 4, 0, -22, 16, -40); forma(c, '#ff5a6e', elipse(16, -40, 5)); }
      ],
      abaixar: [
        c => { postes(c, '#a9a4d6'); forma(c, '#19c3c9', caixa(-49, -132, 98, 56, 8), true); forma(c, '#fff', elipse(-6, -104, 22, 12)); forma(c, '#fff', poligono(10, -104, 32, -117, 32, -91)); forma(c, TINTA, elipse(-17, -107, 2.6)); },
        c => { postes(c, '#a9a4d6'); membro(c, '#fff', 3, -46, -128, 0, -98, 46, -128); ['#ffd23f', '#ff5a6e', '#7fe0ff', '#dcf045', '#ffd23f'].forEach((k, i) => { const x = -34 + i * 17, y = -121 + (1 - (x / 46) ** 2) * 13; forma(c, k, elipse(x, y + 10, 8, 11)); }); forma(c, '#7b4bd6', caixa(-46, -92, 92, 14, 5), true); }
      ],
      desviar: [
        c => { for (const x of [-26, 26]) membro(c, '#8d88b8', 8, x, -4, x, -40); forma(c, '#5b8fe0', caixa(-38, -100, 76, 68, 8), true); forma(c, '#4577c7', caixa(-38, -74, 76, 7, 0)); forma(c, '#86b2f2', poligono(-42, -98, 0, -126, 42, -98)); },
        c => { forma(c, '#dcd8ee', caixa(-38, -108, 76, 108, 5), true); for (const y of [-34, -22, -10]) membro(c, '#a9a4d6', 5, -25, y, 25, y); forma(c, '#3a2f7d', elipse(0, -72, 28)); c.save(); c.translate(0, -72); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); forma(c, '#8d88b8', elipse(0, -14, 7, 12, .4)); } c.restore(); forma(c, '#ffd23f', elipse(0, -72, 5)); }
      ]
    }
  },

  sala: {
    nome: 'Dentro de casa',
    nivel: { nome: 'Médio', desafio: 'Novelos gigantes rolam de uma pista para outra.', tempo: [1, .7], bonus: 1.5, buracos: 0, rolantes: .28 },
    cores: { lado: '#b9744a', lado2: '#ae6a42', pista: '#2f8f9d', pista2: '#2a8391', borda: '#ffd166', faixa: '#ffe6a6' },
    fundo(c, w, h, hor, dist, x) {
      const R = (k, x, y, a, b) => { c.fillStyle = k; c.fillRect(x, y, a, b); };
      R('#f8c49b', 0, 0, w, hor + 1);
      const l = Math.max(34, w / 26); for (let i = -1; i < w / l / 2 + 1; i++) R('#fbd2ae', i * l * 2 - x * 8, 0, l, hor);
      const a = Math.min(w * .34, hor * .85), b = hor * .52, jx = w * .72 - a / 2 - x * 8, jy = hor * .24;
      R('#fff', jx - 7, jy - 7, a + 14, b + 14); R('#8fd8f5', jx, jy, a, b);
      forma(c, '#fff6c9', elipse(jx + a * .72, jy + b * .32, b * .15)); R('#8ed08a', jx, jy + b * .78, a, b * .22);
      R('#fff', jx + a / 2 - 3, jy, 6, b); R('#fff', jx, jy + b / 2 - 3, a, 6);
      for (const s of [-1, 1]) forma(c, '#e0566f', c => { const m = jx + a / 2 + s * (a / 2 + 12), d = s * a * .24; c.moveTo(m, jy - 16); c.lineTo(m - d, jy - 16); c.quadraticCurveTo(m - d * .9, jy + b * .6, m, jy + b + 16); c.closePath(); });
      R('#7b3b4e', jx - 24, jy - 21, a + 48, 7);
      const q = Math.min(hor * .34, w * .2), px = w * .24 - q / 2 - x * 8, py = hor * .34;
      R('#7b3b4e', px - 6, py - 6, q + 12, q + 12); R('#ffe9c9', px, py, q, q);
      forma(c, '#f78b2d', poligono(px + q * .24, py + q * .46, px + q * .27, py + q * .2, px + q * .46, py + q * .34)); forma(c, '#f78b2d', poligono(px + q * .76, py + q * .46, px + q * .73, py + q * .2, px + q * .54, py + q * .34)); forma(c, '#f78b2d', elipse(px + q / 2, py + q * .56, q * .27, q * .24));
      R('#fff4e2', 0, hor * .92, w, hor * .08 + 1);
    },
    enfeites: [
      c => { forma(c, '#7b4bd6', caixa(-88, -108, 176, 84, 18), true); forma(c, '#8f64e3', caixa(-72, -62, 144, 36, 10)); for (const x of [-102, 72]) forma(c, '#6538bd', caixa(x, -78, 30, 72, 12)); },
      c => { forma(c, '#e07a4b', poligono(-28, -48, 28, -48, 20, 0, -20, 0), true); for (const r of [-.75, -.25, .3, .8]) { c.save(); c.translate(0, -46); c.rotate(r); forma(c, r > 0 ? '#2f9e5b' : '#24834a', elipse(0, -58, 14, 56)); c.restore(); } },
      c => { forma(c, '#7a4b2e', caixa(-62, -190, 124, 190, 4), true); for (const [i, y] of [-182, -124, -66].entries()) { forma(c, '#54301c', caixa(-54, y, 108, 50, 2)); ['#e5383b', '#ffd23f', '#12a594', '#3d5af1', '#ff9ccf'].forEach((k, n) => forma(c, k, caixa(-50 + n * 17, y + 8 + (n * 5 + i * 3) % 11, 14, 42 - (n * 5 + i * 3) % 11, 1))); } },
      c => { membro(c, '#54506b', 7, 0, -4, 0, -140); forma(c, '#54506b', elipse(0, -4, 26, 6)); forma(c, '#ffd97a', poligono(-26, -186, 26, -186, 42, -136, -42, -136), true); },
      c => { forma(c, '#e0566f', caixa(-54, -112, 108, 88, 22), true); forma(c, '#f07a8f', caixa(-40, -58, 80, 34, 10)); for (const x of [-66, 40]) forma(c, '#c2405a', caixa(x, -74, 26, 68, 12)); },
      c => { forma(c, '#3d9be0', caixa(-44, -50, 88, 50, 5), true); forma(c, '#ff5a6e', elipse(-22, -56, 17)); forma(c, '#ffd23f', caixa(-2, -74, 26, 26, 3)); forma(c, '#2f82c2', caixa(-50, -50, 100, 12, 4)); }
    ],
    obstaculos: {
      rolar: [
        (c, giro) => {
          membro(c, '#ff9f1c', 4, 0, -4, 26, 5, 58 * Math.sign(giro || 1), -3);
          c.save(); c.translate(0, -29); c.rotate(giro);
          forma(c, '#ff9f1c', elipse(0, 0, 30)); for (const r of [-.7, 0, .7, 1.5]) { c.strokeStyle = '#ffe0a8'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, 0, 26, 11, r, 0, TAU); c.stroke(); }
          c.restore();
        }
      ],
      pular: [
        c => { forma(c, '#e64980', elipse(-4, -23, 25, 23), true); for (const r of [-.6, .2, 1]) { c.strokeStyle = '#ffc2d6'; c.lineWidth = 3; c.beginPath(); c.ellipse(-4, -23, 21, 9, r, 0, TAU); c.stroke(); } membro(c, '#e64980', 4, 12, -4, 32, 4, 45, -6); },
        c => { forma(c, '#ffd23f', c => { c.moveTo(-44, -4); c.quadraticCurveTo(-50, -42, -18, -42); c.quadraticCurveTo(0, -40, 10, -24); c.lineTo(38, -20); c.quadraticCurveTo(50, -16, 46, -4); c.closePath(); }, true); forma(c, '#7a4b2e', elipse(-22, -33, 17, 7)); forma(c, '#e5a91f', caixa(-46, -7, 93, 7, 3)); forma(c, '#fff', elipse(28, -19, 9, 7)); }
      ],
      abaixar: [
        c => { for (const x of [-41, 41]) membro(c, '#6b3d22', 9, x, -4, x, -100); forma(c, '#fff', poligono(-49, -124, 49, -124, 49, -84, 33, -76, 16, -84, 0, -76, -16, -84, -33, -76, -49, -84), true); for (let i = 0; i < 5; i++) forma(c, '#e5383b', elipse(-36 + i * 18, -101, 4)); forma(c, '#8c5230', caixa(-52, -132, 104, 12, 4)); },
        c => { for (const s of [-1, 1]) [['#3d5af1', 0], ['#ffb100', 1], ['#12a594', 2], ['#e5383b', 3]].forEach(([k, i]) => forma(c, k, caixa(s * 40 - 10 + (i % 2) * 2, -23 - i * 22, 20, 22, 2))); membro(c, '#c98f56', 9, -50, -96, 30, -96); forma(c, '#ffd97a', poligono(16, -108, 50, -118, 50, -74, 16, -84), true); }
      ],
      desviar: [
        c => [['#3d5af1', -38, 70], ['#ffb100', -32, 66], ['#12a594', -40, 74], ['#e5383b', -30, 62], ['#7b4bd6', -36, 68]].forEach(([k, x, w], i) => { forma(c, k, caixa(x, -22 - i * 21, w, 21, 3), true); forma(c, '#fff6e0', caixa(x + w - 14, -18 - i * 21, 12, 13, 1)); }),
        c => { for (const [x, r] of [[-20, -.35], [0, 0], [20, .35]]) { membro(c, '#2f9e5b', 5, 0, -60, x, -100); c.save(); c.translate(x, -106); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); forma(c, r ? '#ff9ccf' : '#ffd23f', elipse(0, -8, 6, 8)); } forma(c, '#fff', elipse(0, 0, 5)); c.restore(); } forma(c, '#3d9be0', c => { c.moveTo(-18, -74); c.lineTo(18, -74); c.quadraticCurveTo(14, -62, 32, -44); c.quadraticCurveTo(44, -14, 22, 0); c.lineTo(-22, 0); c.quadraticCurveTo(-44, -14, -32, -44); c.quadraticCurveTo(-14, -62, -18, -74); }, true); membro(c, '#fff', 5, -34, -30, 0, -22, 34, -30); }
      ]
    }
  },

  castelo: {
    nome: 'Castelo mal-assombrado', noite: true, terror: true,
    nivel: { nome: 'Muito difícil', desafio: 'A luz apaga no caminho. Do fantasma, desvie ou se abaixe. Do zumbi, só desviando no último instante.', tempo: [.98, .66], bonus: 2.5, buracos: 0, rolantes: 0, monstros: .5, tipos: ['fantasma', 'zumbi'], escuro: true },
    cores: { lado: '#1c1a30', lado2: '#191729', pista: '#544d6b', pista2: '#4b4561', borda: '#322c48', faixa: '#6d658a' },
    fundo(c, w, h, hor, dist, x) {
      const g = c.createLinearGradient(0, 0, 0, hor);
      g.addColorStop(0, '#0d0b1f'); g.addColorStop(.6, '#2c1f4d'); g.addColorStop(1, '#4f6b52');
      c.fillStyle = g; c.fillRect(0, 0, w, hor + 1);
      const r = Math.min(hor * .3, w * .2), lx = w * .5 - x * 6, ly = hor * .46;
      forma(c, 'rgba(214,240,170,.14)', elipse(lx, ly, r * 1.35)); forma(c, '#dcecae', elipse(lx, ly, r));
      for (const [a, b, t] of [[-.4, -.3, .17], [.42, .1, .13], [.1, -.55, .1]]) forma(c, '#c3d68f', elipse(lx + a * r, ly + b * r, t * r));
      // Castelo na frente da lua.
      const u = Math.min(hor * .0085, w * .0042), T = (px, larg, alt, bico) => {
        const X = w / 2 + px * u - x * 14, Y = hor + 1, L = larg * u, A = alt * u;
        c.fillStyle = '#15102b'; c.fillRect(X - L / 2, Y - A, L, A);
        if (bico) forma(c, '#0e0a20', poligono(X - L * .68, Y - A, X, Y - A - bico * u, X + L * .68, Y - A));
        else for (let i = 0; i < 4; i++) c.fillRect(X - L / 2 + i * L / 3.5, Y - A - 5 * u, L / 7, 5 * u);
        for (let i = 0; i < alt / 26 - 1; i++) forma(c, (i * 3 + larg) % 4 ? '#ffb52e' : '#2a2148', caixa(X - 2.2 * u, Y - A + (9 + i * 20) * u, 4.4 * u, 8 * u, 2.2 * u));
      };
      T(0, 74, 42); T(-46, 22, 66, 26); T(46, 22, 60, 24); T(-19, 17, 78, 26); T(20, 19, 88, 30); T(-78, 26, 34); T(80, 28, 30);
      for (let i = 0; i < 5; i++) { // morcegos
        const bx = ((i * w * .27 + dist * (3 + i % 2)) % (w * 1.2)) - w * .1, by = hor * (.16 + (i * 37 % 40) / 100) + Math.sin(dist * .3 + i * 2) * 5, e = 5 + i % 3 * 2.5, f = Math.sin(dist * 1.6 + i) * e * .6;
        forma(c, '#0a0718', c => { c.moveTo(bx, by + e * .5); c.quadraticCurveTo(bx - e, by - e * .3, bx - e * 2.2, by - f); c.quadraticCurveTo(bx - e, by - e, bx, by - e * .2); c.quadraticCurveTo(bx + e, by - e, bx + e * 2.2, by - f); c.quadraticCurveTo(bx + e, by - e * .3, bx, by + e * .5); });
      }
    },
    enfeites: [
      (c, t) => { forma(c, '#4a4363', caixa(-20, -120, 40, 120, 2), true); forma(c, '#5d5579', caixa(-27, -130, 54, 14, 2)); const f = Math.sin(t * 13) * 3; forma(c, 'rgba(255,170,50,.2)', elipse(0, -152, 44 + f)); forma(c, '#ff8a1f', c => { c.moveTo(-14, -132); c.quadraticCurveTo(-18, -152, f, -178); c.quadraticCurveTo(18, -152, 14, -132); c.closePath(); }); forma(c, '#ffe45c', c => { c.moveTo(-7, -132); c.quadraticCurveTo(-8, -145, f * .5, -158); c.quadraticCurveTo(8, -145, 7, -132); c.closePath(); }); },
      c => { membro(c, '#0e0b1e', 15, 0, 0, -4, -50, 4, -100); for (const [x0, y0, x, y, l] of [[2, -86, -44, -138, 8], [4, -98, 38, -158, 8], [-1, -60, 42, -96, 7], [-24, -114, -58, -112, 4], [22, -128, 50, -128, 4]]) membro(c, '#0e0b1e', l, x0, y0, x, y); },
      c => { forma(c, '#6f6889', c => { c.moveTo(-28, 0); c.lineTo(-28, -56); c.arc(0, -56, 28, Math.PI, 0); c.lineTo(28, 0); c.closePath(); }, true); membro(c, '#4a4363', 5, 0, -66, 0, -34); membro(c, '#4a4363', 5, -11, -55, 11, -55); forma(c, '#38512f', elipse(-22, -2, 17, 8)); },
      c => { forma(c, '#2b2542', caixa(-66, -210, 132, 210, 2), true); for (let i = 0; i < 4; i++) forma(c, '#2b2542', caixa(-66 + i * 36, -228, 24, 20, 1)); for (const y of [-180, -106]) { forma(c, '#ffb52e', c => { c.moveTo(-17, y + 46); c.lineTo(-17, y + 16); c.arc(0, y + 16, 17, Math.PI, 0); c.lineTo(17, y + 46); c.closePath(); }); membro(c, '#2b2542', 4, 0, y, 0, y + 46); membro(c, '#2b2542', 4, -17, y + 24, 17, y + 24); } },
      c => { forma(c, '#4a4363', caixa(-30, -60, 60, 60, 3), true); forma(c, '#756d92', elipse(0, -88, 24, 30), true); forma(c, '#756d92', elipse(0, -124, 18)); for (const s of [-1, 1]) { forma(c, '#5d5579', poligono(s * 16, -104, s * 58, -140, s * 48, -84, s * 20, -78), true); forma(c, '#756d92', poligono(s * 6, -138, s * 16, -156, s * 17, -130)); forma(c, '#ff5a4a', elipse(s * 7, -126, 3.4)); } },
      c => { for (let i = -2; i <= 2; i++) { membro(c, '#0e0b1e', 6, i * 22, 0, i * 22, -88); forma(c, '#0e0b1e', poligono(i * 22 - 7, -88, i * 22, -106, i * 22 + 7, -88)); } for (const y of [-22, -72]) membro(c, '#0e0b1e', 6, -52, y, 52, y); }
    ],
    obstaculos: {
      fantasma: [(c, o, t, luz) => {
        // Alto o bastante para passar por baixo. Os olhos brilham mesmo no escuro.
        c.translate(0, -66 + Math.sin(t * 4) * 5); const a = c.globalAlpha, w = Math.sin(t * 7) * 4;
        c.globalAlpha = a * luz * .92;
        for (const s of [-1, 1]) membro(c, '#cfe6ff', 13, s * 24, -48, s * 42, -48, s * (44 + w), -30 + w * s);
        forma(c, '#e6f2ff', c => { c.moveTo(-31, -46); c.bezierCurveTo(-31, -96, 31, -96, 31, -46); c.lineTo(34, 0); for (let i = 0; i < 4; i++) c.quadraticCurveTo(25.5 - i * 17, (i % 2 ? 12 : -14) + w, 17 - i * 17, 0); c.closePath(); }, true);
        c.globalAlpha = a;
        const k = o.trava === null ? '#17102b' : '#ff2a3c';
        for (const s of [-1, 1]) { forma(c, luz < .5 && o.trava === null ? '#7fe0ff' : k, elipse(s * 11, -56, 7, 9)); forma(c, '#fff', elipse(s * 11 + 2, -59, 2.2)); }
        c.globalAlpha = a * luz; forma(c, '#17102b', elipse(0, -34, 8, o.trava === null ? 7 : 12));
      }],
      zumbi: [(c, o, t, luz) => {
        const a = c.globalAlpha, w = Math.sin(t * 6); c.globalAlpha = a * luz;
        c.save(); c.beginPath(); c.rect(-90, -200, 180, 200); c.clip(); c.translate(0, (1 - o.sobe) * 122); c.rotate(w * .05);
        for (const s of [-1, 1]) { membro(c, '#3a4468', 17, s * 11, -40, s * 13, -6); forma(c, '#2a2438', elipse(s * 14, -4, 12, 6)); }
        forma(c, '#7a5a8a', poligono(-25, -84, 25, -84, 27, -32, 15, -38, 6, -29, -6, -38, -16, -30, -27, -36), true);
        for (const s of [-1, 1]) { membro(c, '#7a5a8a', 15, s * 24, -76, s * 34, -72 + w * 3 * s); membro(c, '#8fbf6a', 12, s * 34, -72 + w * 3 * s, s * 30, -58 + w * 7 * s); forma(c, '#a5d17e', elipse(s * 29, -54 + w * 7 * s, 9, 8)); }
        forma(c, '#8fbf6a', elipse(0, -102, 25, 24), true); forma(c, '#3a2c44', c => { c.moveTo(-25, -106); c.quadraticCurveTo(-22, -132, 4, -128); c.quadraticCurveTo(25, -126, 25, -106); c.lineTo(14, -115); c.lineTo(6, -107); c.lineTo(-5, -116); c.lineTo(-14, -107); c.closePath(); });
        forma(c, '#2a1424', caixa(-11, -93, 22, 9, 3)); for (const x of [-7, 3]) forma(c, '#fff6d8', caixa(x, -93, 4.5, 5, 1)); membro(c, '#4a2536', 2, 13, -98, 20, -88);
        c.globalAlpha = a; const k = o.trava === null ? '#ffe45c' : '#ff2a3c';
        for (const [x, r] of [[-10, 7.5], [10, 6]]) { forma(c, k, elipse(x, -102, r)); forma(c, '#17102b', elipse(x, -101, r * .36)); }
        c.restore(); c.globalAlpha = a * luz;
        if (o.sobe < 1) for (const x of [-26, -9, 9, 26]) forma(c, '#3a3350', elipse(x, -3, 13, 9)); // terra revirada
      }],
      pular: [
        c => { forma(c, '#8e86ab', c => { c.moveTo(-30, 0); c.lineTo(-30, -24); c.quadraticCurveTo(-28, -43, 0, -43); c.quadraticCurveTo(28, -43, 30, -24); c.lineTo(30, 0); c.closePath(); }, true); for (const [y, l] of [[-28, 14], [-19, 18], [-10, 11]]) membro(c, '#5d5579', 4, -l, y, l, y); forma(c, '#4b6b3c', elipse(-28, -3, 15, 7)); forma(c, '#4b6b3c', elipse(27, -2, 12, 5)); },
        c => { for (const [x, r] of [[-25, 19], [23, 21]]) { membro(c, '#4b6b3c', 5, x, -r * 1.6, x + 4, -r * 2); for (const s of [-1, 1, 0]) forma(c, s ? '#e0701a' : '#ff8f2b', elipse(x + s * r * .42, -r * .85, r * .68, r * .85), !s); for (const s of [-1, 1]) forma(c, '#ffe45c', poligono(x + s * r * .15, -r * .9, x + s * r * .55, -r * .9, x + s * r * .38, -r * 1.3)); forma(c, '#ffe45c', poligono(x - r * .5, -r * .6, x + r * .5, -r * .6, x + r * .2, -r * .25, x, -r * .42, x - r * .2, -r * .25)); } }
      ],
      abaixar: [
        c => { postes(c, '#8e86ab'); for (const [x, y] of [[-46, -80], [-22, -76], [0, -80], [22, -76], [46, -80]]) membro(c, '#e9e4fa', 2, 0, -130, x, y); for (const k of [.4, .7, 1]) for (let i = 0; i < 4; i++) { const p = [-46, -22, 0, 22, 46], q = [-80, -76, -80, -76, -80], f = (a, b) => a + (b - a) * k; membro(c, '#e9e4fa', 2, f(0, p[i]), f(-130, q[i]), (f(0, p[i]) + f(0, p[i + 1])) / 2, f(-130, -82), f(0, p[i + 1]), f(-130, q[i + 1])); } for (const s of [-1, 1]) for (const y of [-6, 0, 6]) membro(c, '#17102b', 2.5, 0, -100, s * 13, -106 + y * 1.6); forma(c, '#17102b', elipse(0, -100, 10, 9)); for (const s of [-1, 1]) forma(c, '#ff5a4a', elipse(s * 3.5, -99, 2)); },
        c => { postes(c, '#6f6889'); forma(c, '#6f6889', caixa(-52, -136, 104, 16, 3), true); for (let i = -2; i <= 2; i++) { membro(c, '#a59dc2', 6, i * 18, -118, i * 18, -88); forma(c, '#a59dc2', poligono(i * 18 - 7, -90, i * 18, -72, i * 18 + 7, -90)); } membro(c, '#a59dc2', 5, -42, -104, 42, -104); }
      ],
      desviar: [
        c => { forma(c, '#6b3f2a', poligono(-22, 0, -36, -84, -20, -122, 20, -122, 36, -84, 22, 0), true); forma(c, '#8a5638', poligono(-15, -8, -27, -82, -14, -113, 14, -113, 27, -82, 15, -8)); membro(c, '#ffd23f', 6, 0, -98, 0, -52); membro(c, '#ffd23f', 6, -12, -84, 12, -84); },
        c => { for (const s of [-1, 1]) { forma(c, '#8f98b5', caixa(s * 12 - 8, -44, 16, 44, 4), true); forma(c, '#717b9b', caixa(s * 13 - 10, -8, 20, 8, 3)); forma(c, '#8f98b5', caixa(s * 31 - 7, -84, 14, 40, 6), true); forma(c, '#b4bdd8', elipse(s * 29, -86, 12, 10)); } forma(c, '#a5aecb', poligono(-24, -92, 24, -92, 18, -42, -18, -42), true); forma(c, '#b4bdd8', caixa(-16, -122, 32, 30, 10), true); forma(c, '#17102b', caixa(-11, -111, 22, 6, 2)); for (const s of [-1, 1]) forma(c, '#ff5a4a', elipse(s * 5, -108, 2)); membro(c, '#e5383b', 8, 0, -122, 10, -138, 20, -126); }
      ]
    }
  },

  gigante: {
    nome: 'Terra de gigantes', escala: .68,
    nivel: { nome: 'Muito difícil', desafio: 'A sombra que segue você é uma bota: saia de baixo! Da formiga gigante, desvie ou pule.', tempo: [.98, .66], bonus: 2.25, buracos: 0, rolantes: .14, monstros: .42, tipos: ['pe', 'formiga'] },
    cores: { lado: '#5fb548', lado2: '#57a942', pista: '#d9b27c', pista2: '#d1a86f', borda: '#a97c48', faixa: '#efd3a4' },
    fundo(c, w, h, hor, dist, x) {
      const g = c.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, '#5cb8f2'); g.addColorStop(1, '#d8f3ff');
      c.fillStyle = g; c.fillRect(0, 0, w, hor + 1);
      forma(c, '#fff3b0', elipse(w * .16 - x * 4, hor * .26, hor * .13));
      // Casa do gigante: tão grande que não cabe na tela.
      const u = Math.min(hor / 72, w / 122), X = w * .68 - x * 10, Q = (k, a, b, l, t) => { c.fillStyle = k; c.fillRect(X + a * u, hor - b * u, l * u, t * u); };
      Q('#f3a86b', -42, 74, 84, 75); forma(c, '#a8465a', poligono(X - 54 * u, hor - 72 * u, X - 26 * u, hor - 118 * u, X + 26 * u, hor - 118 * u, X + 54 * u, hor - 72 * u));
      Q('#7a4b2e', -11, 46, 22, 47); forma(c, '#ffd23f', elipse(X + 7 * u, hor - 22 * u, 1.6 * u));
      for (const a of [-34, 18]) { Q('#fff', a, 58, 17, 24); Q('#8fd8f5', a + 1.6, 56.4, 13.8, 20.8); Q('#fff', a + 7.6, 57, 1.6, 22); }
      // Cerca e mato, altos como prédios.
      const l = Math.max(26, w / 22);
      for (let i = -1; i < w / l + 1; i++) { const px = i * l - x * 14, t = hor * (.3 + (i * 7 % 3) * .02); if (Math.abs(px + l / 2 - X) < 46 * u) continue; forma(c, i % 2 ? '#fdf6e6' : '#f1e6cf', poligono(px + 2, hor + 1, px + 2, hor - t, px + l / 2, hor - t - l * .35, px + l - 2, hor - t, px + l - 2, hor + 1)); }
      for (let i = 0; i < 46; i++) { const px = i / 45 * w - x * 18, t = hor * (.09 + (i * 13 % 7) * .017); forma(c, i % 2 ? '#4a9c3c' : '#5fb548', poligono(px - w * .016, hor + 2, px + (i % 3 - 1) * w * .01, hor - t, px + w * .016, hor + 2)); }
    },
    enfeites: [
      (c, t) => { const v = Math.sin(t * 1.4) * 8; membro(c, '#3f9142', 15, 0, 0, -14, -170, v, -330); forma(c, '#4fae4a', elipse(34, -120, 44, 16, -.5), true); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; forma(c, '#fff', elipse(v + Math.cos(a) * 52, -340 + Math.sin(a) * 52, 34, 17, a)); } forma(c, '#ffc02e', elipse(v, -340, 32), true); },
      (c, t) => { for (const [x, a, k] of [[-50, 210, '#4a9c3c'], [-18, 300, '#5fb548'], [20, 260, '#439336'], [52, 190, '#6cc254']]) { const v = Math.sin(t * 1.6 + x) * 9; forma(c, k, c => { c.moveTo(x - 17, 0); c.quadraticCurveTo(x - 12, -a * .6, x + v + x * .5, -a); c.quadraticCurveTo(x + 16, -a * .5, x + 17, 0); c.closePath(); }, true); } },
      c => { forma(c, '#fbeedd', c => { c.moveTo(-30, 0); c.quadraticCurveTo(-20, -80, -26, -150); c.lineTo(26, -150); c.quadraticCurveTo(20, -80, 30, 0); c.closePath(); }, true); forma(c, '#e8404f', c => { c.moveTo(-106, -140); c.bezierCurveTo(-100, -270, 100, -270, 106, -140); c.quadraticCurveTo(0, -112, -106, -140); }, true); for (const [x, y, r] of [[-52, -178, 17], [6, -208, 21], [58, -172, 15], [-12, -152, 11]]) forma(c, '#fff', elipse(x, y, r, r * .8)); },
      c => { forma(c, '#2f8fd8', poligono(-74, -150, 74, -150, 58, 0, -58, 0), true); forma(c, '#57aeea', caixa(-80, -164, 160, 20, 8)); membro(c, '#2f8fd8', 17, -62, -40, -104, -90, -118, -168); forma(c, '#57aeea', poligono(-146, -160, -96, -190, -90, -166, -132, -142)); c.strokeStyle = '#2672b0'; c.lineWidth = 13; c.beginPath(); c.arc(0, -160, 56, Math.PI, TAU); c.stroke(); },
      c => { for (const [y, l, k] of [[0, 78, '#c95f3c'], [-62, 88, '#de7048']]) forma(c, k, poligono(-l * .8, y, -l, y - 62, l, y - 62, l * .8, y), true); forma(c, '#ef8a62', caixa(-98, -140, 196, 22, 6)); for (const [x, r] of [[-46, -.5], [0, 0], [46, .5]]) forma(c, r ? '#3f9142' : '#55b04f', elipse(x, -190, 26, 66, r), true); },
      c => { membro(c, '#c3cad8', 16, 0, 0, 0, -190); forma(c, '#dbe1ec', elipse(0, -246, 44, 66), true); forma(c, '#b3bccd', elipse(0, -246, 29, 48)); }
    ],
    obstaculos: {
      pe: [(c, o, t) => {
        const perto = Math.max(0, Math.min(1, 1 + (o.z || 0) / 1.4)), a = c.globalAlpha, preso = o.trava !== null, k = 1 - o.alto;
        // Primeiro a sombra, que cresce e escurece; depois a bota inteira.
        c.globalAlpha = a * o.sobe; const s = 34 + 24 * k + (preso ? 0 : Math.sin(t * 9) * 3);
        forma(c, `rgba(50,20,30,${.34 + k * .3})`, elipse(0, 0, s, s * .3));
        if (preso) { c.strokeStyle = '#e5203a'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, s + 4, s * .3 + 4, 0, 0, TAU); c.stroke(); }
        if (!preso) return;
        c.globalAlpha = a * perto; c.translate(0, -o.alto * o.alto * 640);
        forma(c, '#3d5a9e', poligono(-40, -150, 40, -150, 56, -1300, -56, -1300)); membro(c, '#33498a', 5, 18, -160, 24, -1290);
        forma(c, '#e9e2d2', caixa(-44, -168, 88, 26, 10), true);
        forma(c, '#8a4b2c', c => { c.moveTo(-37, -146); c.lineTo(37, -146); c.lineTo(39, -70); c.quadraticCurveTo(54, -52, 52, -16); c.lineTo(-52, -16); c.quadraticCurveTo(-54, -52, -39, -70); c.closePath(); }, true);
        forma(c, '#a35f3a', elipse(0, -42, 42, 27)); for (const y of [-128, -108, -88]) { membro(c, '#ffd23f', 5, -17, y, 17, y + 9); membro(c, '#ffd23f', 5, 17, y, -17, y + 9); }
        forma(c, '#3a2433', caixa(-56, -20, 112, 20, 6)); for (let i = -2; i <= 2; i++) forma(c, '#5a3b4c', caixa(i * 21 - 6, -9, 12, 9, 2));
      }],
      formiga: [(c, o, t) => {
        // De três quartos, para aparecerem as três partes do corpo: cabeça, tórax e abdômen.
        const b = o.trava !== null, k = '#a83c28', e = '#6e2418', w = t * 22; c.globalAlpha *= o.sobe;
        const pata = (x, dx, fase) => { const u = Math.max(0, Math.sin(w + fase)) * 8; membro(c, e, 5, x, -30, x + dx * .55, -38 - u * .5); membro(c, e, 4.5, x + dx * .55, -38 - u * .5, x + dx, -u); };
        for (const [x, dx, f] of [[4, -12, 0], [12, 4, 3.1], [18, 20, 0]]) pata(x + 5, dx + 3, f + 1.5);
        c.translate(0, Math.sin(w * 2) * 1.3);
        forma(c, e, c => { c.moveTo(16, -36); c.bezierCurveTo(16, -72, 48, -78, 57, -50); c.bezierCurveTo(60, -34, 34, -20, 16, -36); }, true);
        for (const [x, y] of [[29, -45], [39, -47]]) membro(c, '#c9583e', 3.5, x, y - 15, x + 6, y, x + 1, y + 14);
        forma(c, k, elipse(9, -36, 13, 11), true);
        for (const [x, dx, f] of [[0, -16, 3.1], [9, 1, 0], [16, 17, 3.1]]) pata(x, dx, f);
        for (const [x, d, f] of [[-24, -1, 0], [-10, 1, 2]]) { const v = Math.sin(t * 9 + f) * 3; membro(c, e, 4, x, -46, x + d * 5, -68 + v); membro(c, e, 4, x + d * 5, -68 + v, x + d * 5 - 14, -76 + v * 1.6); }
        forma(c, k, c => { c.moveTo(-40, -38); c.bezierCurveTo(-38, -58, 2, -58, 4, -38); c.bezierCurveTo(4, -22, -8, -12, -18, -12); c.bezierCurveTo(-28, -12, -40, -22, -40, -38); }, true);
        // Mandíbulas: abrem quando ela escolhe a pista.
        for (const s of [-1, 1]) { c.save(); c.translate(-18 + s * 7, -14); c.rotate(-s * (b ? .6 + Math.sin(t * 24) * .22 : .05)); forma(c, '#2a1020', c => { c.moveTo(-s * 4, -3); c.quadraticCurveTo(s * 13, 2, -s * 5, 14); c.quadraticCurveTo(s * 3, 5, -s * 6, 3); c.closePath(); }); c.restore(); }
        for (const s of [-1, 1]) { forma(c, '#fff', elipse(-18 + s * 11, -36, 7, 8)); forma(c, b ? '#ff2a3c' : TINTA, elipse(-19 + s * 10, -34, 4)); membro(c, e, 3.5, -18 + s * 19, -46, -18 + s * 5, -42); }
      }],
      rolar: [(c, giro) => { c.save(); c.translate(0, -29); c.rotate(giro); forma(c, '#4aa8e8', elipse(0, 0, 29), true); forma(c, '#ffd23f', c => { c.moveTo(-24, -6); c.quadraticCurveTo(0, -30, 24, -6); c.quadraticCurveTo(0, 6, -24, -6); }); forma(c, '#ff5a6e', c => { c.moveTo(-23, 8); c.quadraticCurveTo(0, 28, 23, 8); c.quadraticCurveTo(0, 14, -23, 8); }); c.restore(); forma(c, 'rgba(255,255,255,.75)', elipse(-10, -42, 7, 5, -.6)); }],
      pular: [
        c => { for (const s of [-1, 1]) for (const x of [-22, 0, 22]) membro(c, '#2a2038', 4, x, -12, x + s * 9, 0); forma(c, '#2a2038', elipse(-34, -18, 13, 12)); for (const y of [-30, -34]) membro(c, '#2a2038', 2.5, -38, -26, -50, y - 6); forma(c, '#e5333f', c => { c.moveTo(-34, -8); c.bezierCurveTo(-32, -54, 38, -54, 40, -8); c.closePath(); }, true); membro(c, '#2a2038', 3, 2, -42, 2, -9); for (const [x, y] of [[-15, -24], [18, -31], [25, -16], [-8, -13]]) forma(c, '#2a2038', elipse(x, y, 5)); },
        c => { forma(c, '#ffd23f', caixa(-50, -28, 76, 22, 3), true); forma(c, '#e5a91f', caixa(-50, -20, 76, 6, 0)); forma(c, '#f7dcb4', poligono(26, -28, 48, -17, 26, -6)); forma(c, '#2a2038', poligono(40, -21, 50, -17, 40, -13)); forma(c, '#c8ccda', caixa(-56, -28, 9, 22, 1)); forma(c, '#ff8fa3', caixa(-66, -28, 13, 22, 5)); }
      ],
      abaixar: [
        c => { membro(c, '#3f9142', 9, -46, 0, -52, -92, -34, -128); membro(c, '#3f9142', 9, 46, 0, 52, -92, 34, -128); forma(c, '#55b04f', c => { c.moveTo(-60, -108); c.quadraticCurveTo(0, -164, 60, -108); c.quadraticCurveTo(0, -48, -60, -108); }, true); membro(c, '#3f9142', 4, -50, -108, 50, -108); for (const x of [-24, 0, 24]) membro(c, '#3f9142', 3, x, -108, x + 9, -124); },
        c => { for (const s of [-1, 1]) forma(c, '#e5383b', caixa(s * 44 - 11, -104, 22, 104, 4), true); forma(c, '#c3cad8', caixa(-54, -126, 108, 38, 8), true); for (let i = 0; i < 6; i++) forma(c, '#8d96ab', caixa(-46 + i * 17, -88, 8, 12, 1)); }
      ],
      desviar: [
        c => { forma(c, '#e5383b', caixa(-35, -112, 70, 106, 9), true); forma(c, '#c8ccda', elipse(0, -112, 33, 9)); forma(c, '#8d96ab', elipse(5, -113, 10, 3)); forma(c, '#c8ccda', caixa(-32, -8, 64, 8, 4)); membro(c, '#fff', 12, -28, -44, -8, -76, 8, -36, 28, -68); },
        c => { for (const [y, l, k] of [[0, 43, '#3d5af1'], [-38, 36, '#ffb100'], [-76, 40, '#12a594']]) { for (const x of [-.55, .55]) forma(c, k, caixa(x * l - 9, y - 45, 18, 12, 3)); forma(c, k, caixa(-l, y - 37, l * 2, 37, 4), true); } }
      ]
    }
  },

  mar: {
    nome: 'Fundo do mar', noite: true, agua: true,
    nivel: { nome: 'Muito difícil', desafio: 'Do tubarão, desvie ou pule. A orca vem de lado e engole tudo: só desviando.', tempo: [.98, .66], bonus: 2.5, buracos: 0, rolantes: 0, monstros: .45, tipos: ['tubarao', 'orca'] },
    cores: { lado: '#1f7f9c', lado2: '#1c7793', pista: '#e6cf98', pista2: '#dcc389', borda: '#b99a5e', faixa: '#f7e9c0' },
    fundo(c, w, h, hor, dist, x) {
      const g = c.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, '#0f5c96'); g.addColorStop(1, '#2fa9bd');
      c.fillStyle = g; c.fillRect(0, 0, w, hor + 1);
      for (let i = 0; i < 5; i++) { const a = w * (.06 + i * .22) + Math.sin(dist * .05 + i) * w * .02; forma(c, 'rgba(210,250,255,.1)', poligono(a, 0, a + w * .07, 0, a - w * .02, hor, a - w * .16, hor)); }
      for (const [k, a, m] of [['#1b86a4', .3, 6], ['#176f8d', .17, 12]]) forma(c, k, c => { c.moveTo(-20, hor + 1); for (let i = 0; i <= 12; i++) c.lineTo(i / 12 * (w + 60) - 30 - x * m, hor * (1 - a * (.6 + .4 * Math.sin(i * 2.3 + m)))); c.lineTo(w + 20, hor + 1); c.closePath(); });
      // Navio naufragado.
      const u = Math.min(hor / 100, w / 170); c.save(); c.translate(w * .74 - x * 9, hor + 2); c.rotate(-.14); c.scale(u, u);
      membro(c, '#123f58', 3, -6, -22, -6, -72); membro(c, '#123f58', 3, 20, -20, 20, -56); membro(c, '#123f58', 2, -24, -58, 12, -58); forma(c, '#1a5570', poligono(-22, -56, 10, -56, 2, -32, -8, -38, -20, -30));
      forma(c, '#123f58', c => { c.moveTo(-48, -30); c.quadraticCurveTo(0, -18, 46, -28); c.lineTo(36, 8); c.lineTo(-34, 8); c.closePath(); }); for (const p of [-24, -4, 16]) forma(c, '#2fa9bd', elipse(p, -12, 3.4)); c.restore();
      for (let i = 0; i < 9; i++) { // cardume
        const px = w * 1.1 - ((i * w * .037 + (i % 3) * w * .02 + dist * 5) % (w * 1.25)), py = hor * (.3 + (i % 3) * .075) + Math.sin(dist * .4 + i) * 4, e = Math.max(5, w * .009);
        forma(c, '#ffb52e', elipse(px, py, e, e * .55)); forma(c, '#ffb52e', poligono(px + e * .7, py, px + e * 1.7, py - e * .6, px + e * 1.7, py + e * .6));
      }
    },
    enfeites: [
      (c, t) => { for (const [x, a, k] of [[-34, 190, '#1f9e6b'], [0, 250, '#27b57c'], [32, 160, '#178558']]) { const v = Math.sin(t * 1.8 + x) * 16; membro(c, k, 17, x, 0, x - 24 - v, -a * .35, x + 26 + v, -a * .7, x + v, -a); } },
      c => { for (const [x0, y0, x, y, l] of [[0, 0, 0, -100, 26], [0, -48, -52, -112, 19], [0, -64, 48, -138, 19], [-34, -90, -62, -150, 13], [32, -112, 20, -166, 13]]) { membro(c, '#ff6f7d', l, x0, y0, x, y); forma(c, '#ff9aa4', elipse(x, y, l * .36)); } },
      c => { forma(c, '#4f6f8a', elipse(-26, -38, 74, 48), true); forma(c, '#5f82a0', elipse(48, -26, 50, 34), true); for (const [x, y, r] of [[-56, -76, 15], [-22, -88, 19], [18, -70, 13]]) { forma(c, '#b06be0', elipse(x, y, r)); forma(c, '#7b3fb0', elipse(x, y - 2, r * .45)); } },
      (c, t) => { const y = -170 + Math.sin(t * 1.7) * 14; for (const x of [-32, -11, 11, 32]) membro(c, '#ffb3e0', 6, x, y, x + Math.sin(t * 3 + x) * 14, y + 45, x - Math.sin(t * 3 + x) * 10, y + 92); forma(c, '#ff86c8', c => { c.moveTo(-52, y); c.bezierCurveTo(-50, y - 78, 50, y - 78, 52, y); c.quadraticCurveTo(26, y + 14, 0, y); c.quadraticCurveTo(-26, y + 14, -52, y); }, true); forma(c, 'rgba(255,255,255,.5)', elipse(-20, y - 34, 11, 7, -.5)); },
      c => { forma(c, '#7a4b2e', caixa(-54, -56, 108, 56, 5), true); forma(c, '#ffd23f', elipse(0, -58, 46, 17)); for (const x of [-24, 2, 26]) forma(c, '#ffe88a', elipse(x, -66, 9, 7)); forma(c, '#925c39', c => { c.moveTo(-56, -76); c.quadraticCurveTo(-54, -128, 0, -128); c.quadraticCurveTo(54, -128, 56, -76); c.lineTo(48, -84); c.lineTo(-48, -84); c.closePath(); }, true); for (const x of [-38, 28]) forma(c, '#ffd23f', caixa(x, -56, 10, 56, 0)); },
      (c, t) => { for (const [x, a, r] of [[-22, 150, 24], [20, 104, 19]]) { forma(c, '#e59a3c', poligono(x - r, 0, x - r * .8, -a, x + r * .8, -a, x + r, 0), true); forma(c, '#8a4f1c', elipse(x, -a, r * .8, 7)); for (let i = 0; i < 3; i++) { const u = (t * .5 + i / 3 + x * .01 + 1) % 1; forma(c, `rgba(225,250,255,${.7 * (1 - u)})`, elipse(x + Math.sin(u * 9 + i) * 9, -a - u * 130, 4 + u * 6)); } } }
    ],
    obstaculos: {
      tubarao: [(c, o, t) => {
        // Vem baixo, rente à areia: dá para pular. A boca abre quando ele escolhe a pista.
        const w = Math.sin(t * 8), b = o.trava === null ? 0 : 1; c.globalAlpha *= o.sobe; c.rotate(w * .06);
        forma(c, '#4f6c88', poligono(-9, -46, 6, -84, 15, -46), true); for (const s of [-1, 1]) forma(c, '#4f6c88', poligono(s * 28, -30, s * 60, -8 + w * 4 * s, s * 26, -14), true);
        forma(c, '#64849f', elipse(0, -32, 37, 26), true); forma(c, '#edf5fa', elipse(0, -21, 28, 14));
        if (b) { forma(c, '#8c1530', elipse(0, -20, 25, 14)); forma(c, '#ff6f7d', elipse(0, -12, 13, 5)); for (let i = -3; i <= 3; i++) { const m = Math.sqrt(1 - (i / 4) ** 2) * 13; forma(c, '#fff', poligono(i * 6.4 - 3.4, -20 - m, i * 6.4 + 3.4, -20 - m, i * 6.4, -12 - m)); forma(c, '#fff', poligono(i * 6.4 - 3, -20 + m, i * 6.4 + 3, -20 + m, i * 6.4, -26 + m)); } }
        else { membro(c, '#2a3d55', 3, -18, -20, 0, -12, 18, -20); for (const x of [-9, 0, 9]) forma(c, '#fff', poligono(x - 3, -17, x + 3, -17, x, -11)); }
        for (const s of [-1, 1]) { forma(c, '#fff', elipse(s * 19, -41, 6.5, 6)); forma(c, b ? '#e5203a' : TINTA, elipse(s * 18, -40, 3)); membro(c, '#33485f', 4, s * 26, -48, s * 12, -44); }
      }],
      orca: [(c, o, t) => {
        const w = Math.sin(t * 6), b = o.trava === null ? 0 : 1, k = '#1d2138'; c.globalAlpha *= o.sobe; c.translate(0, w * 3); c.rotate(((o.trava ?? 0) - o.pista) * .16);
        forma(c, k, c => { c.moveTo(-13, -104); c.quadraticCurveTo(-4, -140, 13, -152); c.quadraticCurveTo(9, -124, 15, -104); c.closePath(); }); for (const s of [-1, 1]) forma(c, k, elipse(s * 50, -34 + w * 4 * s, 24, 12, s * .5));
        forma(c, k, elipse(0, -62, 48, 53), true); forma(c, '#fff', elipse(0, -30, 32, 21));
        if (b) { forma(c, '#8c1530', elipse(0, -42, 34, 25)); forma(c, '#ff8fa3', elipse(0, -27, 19, 9)); for (let i = -3; i <= 3; i++) { const m = Math.sqrt(1 - (i / 4) ** 2) * 24; forma(c, '#fff', poligono(i * 8.6 - 4, -42 - m, i * 8.6 + 4, -42 - m, i * 8.6, -33 - m)); forma(c, '#fff', poligono(i * 8.6 - 4, -42 + m, i * 8.6 + 4, -42 + m, i * 8.6, -50 + m)); } }
        else membro(c, '#8d96ab', 3.5, -27, -38, 0, -24, 27, -38);
        for (const s of [-1, 1]) { forma(c, '#fff', elipse(s * 27, -84, 13, 8, s * .5)); forma(c, b ? '#ff2a3c' : '#5a6488', elipse(s * 17, -72, 4.4)); }
      }],
      pular: [
        c => { for (const s of [-1, 1]) { for (const y of [-8, -14, -20]) membro(c, '#d8432f', 5, s * 22, y - 4, s * 42, y - 6, s * 46, y + 7); membro(c, '#d8432f', 7, s * 22, -24, s * 40, -32); forma(c, '#f05a3f', elipse(s * 43, -35, 10, 8)); forma(c, '#e6cf98', poligono(s * 43, -36, s * 56, -46, s * 48, -30)); membro(c, '#d8432f', 4, s * 9, -30, s * 9, -40); forma(c, '#fff', elipse(s * 9, -41, 4.5)); forma(c, TINTA, elipse(s * 8, -41, 2)); } forma(c, '#f05a3f', elipse(0, -20, 30, 18), true); membro(c, '#8c1f1f', 2.5, -8, -14, 0, -9, 8, -14); },
        c => { for (let i = 0; i < 13; i++) { const a = Math.PI + i * Math.PI / 12; membro(c, '#4b2a6e', 4, Math.cos(a) * 20, -8 + Math.sin(a) * 16, Math.cos(a) * 42, -8 + Math.sin(a) * 35); } forma(c, '#7b46b0', c => { c.arc(0, -6, 27, Math.PI, 0); c.lineTo(27, 0); c.lineTo(-27, 0); c.closePath(); }, true); }
      ],
      abaixar: [
        c => { for (const s of [-1, 1]) { membro(c, '#ff6f7d', 11, s * 46, 0, s * 54, -70, s * 40, -122); membro(c, '#ff9aa4', 7, s * 50, -60, s * 62, -84); } membro(c, '#ff6f7d', 13, -42, -118, 0, -142, 42, -118); for (const [x, y] of [[-26, -84], [0, -78], [26, -84]]) { membro(c, '#1f9e6b', 6, x, -124, x + 7, -104, x, y); } },
        (c) => { membro(c, '#8d96ab', 5, 0, -300, 0, -128); c.strokeStyle = '#5f6a86'; c.lineWidth = 7; c.beginPath(); c.arc(0, -136, 9, 0, TAU); c.stroke(); membro(c, '#5f6a86', 11, 0, -128, 0, -84); membro(c, '#5f6a86', 9, -22, -116, 22, -116); membro(c, '#5f6a86', 11, -46, -100, 0, -66, 46, -100); for (const s of [-1, 1]) forma(c, '#5f6a86', poligono(s * 54, -112, s * 32, -100, s * 50, -88)); }
      ],
      desviar: [
        c => { forma(c, '#8a9bb0', caixa(-46, -16, 92, 16, 3), true); forma(c, '#b9c6d6', caixa(-29, -106, 58, 92, 2), true); for (const x of [-18, 0, 18]) membro(c, '#8a9bb0', 5, x, -98, x, -22); forma(c, '#cfdae6', caixa(-42, -120, 84, 17, 4), true); forma(c, '#1f9e6b', elipse(-26, -118, 21, 7)); membro(c, '#1f9e6b', 6, -36, -116, -42, -96, -34, -78); },
        c => { membro(c, '#5f6a86', 5, 0, 0, 0, -30); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39; membro(c, '#2f3a58', 10, Math.cos(a) * 34, -68 + Math.sin(a) * 34, Math.cos(a) * 48, -68 + Math.sin(a) * 48); } forma(c, '#3d4a6e', elipse(0, -68, 39), true); forma(c, '#ff5a4a', elipse(0, -68, 9)); forma(c, 'rgba(255,255,255,.3)', elipse(-14, -86, 9, 6, -.6)); }
      ]
    }
  },

  espaco: {
    nome: 'Espaço', noite: true,
    nivel: { nome: 'Muito difícil', desafio: 'Fuja do raio do disco voador. Do meteoro, desvie ou pule. Aqui a gravidade é menor!', tempo: [.98, .66], bonus: 2.75, buracos: 0, rolantes: 0, monstros: .45, tipos: ['et', 'meteoro'], gravidade: .82 },
    cores: { lado: '#8a83a8', lado2: '#817a9f', pista: '#3b3f6b', pista2: '#353961', borda: '#4de0e6', faixa: '#7f86c9' },
    fundo(c, w, h, hor, dist, x) {
      const g = c.createLinearGradient(0, 0, 0, hor); g.addColorStop(0, '#0b0a26'); g.addColorStop(.65, '#2a1a5e'); g.addColorStop(1, '#6b2f86');
      c.fillStyle = g; c.fillRect(0, 0, w, hor + 1);
      for (let i = 0; i < 70; i++) { const r = .7 + (i * 7 % 5) * .32, b = Math.sin(dist * .25 + i * 2.1); c.fillStyle = `rgba(255,255,255,${.55 + b * .35})`; c.fillRect((i * .7549 % 1) * w - x * 3, (i * .5698 % 1) * hor * .97, r * 2, r * 2); }
      // Terra, vista da Lua.
      const R = Math.min(hor * .3, w * .17), X = w * .25 - x * 6, Y = hor * .5;
      forma(c, 'rgba(120,200,255,.16)', elipse(X, Y, R * 1.16)); c.save(); c.beginPath(); elipse(X, Y, R)(c); c.clip();
      forma(c, '#2f8fe0', elipse(X, Y, R)); for (const [a, b, l, t, r] of [[-.45, -.35, .42, .3, .4], [.3, .1, .36, .5, -.3], [-.4, .55, .3, .2, .2], [.6, -.6, .3, .2, 0]]) forma(c, '#4fbf6a', elipse(X + a * R, Y + b * R, l * R, t * R, r));
      for (const [a, b, l] of [[-.1, -.62, .5], [.35, -.15, .45], [-.35, .2, .5], [.2, .66, .5]]) forma(c, 'rgba(255,255,255,.75)', elipse(X + a * R, Y + b * R, l * R, R * .07));
      forma(c, 'rgba(10,8,40,.35)', c => { elipse(X, Y, R * 1.1)(c); elipse(X - R * .28, Y - R * .2, R * 1.05)(c); }); c.restore();
      // Planeta com anel.
      const q = Math.min(hor * .15, w * .085), A = w * .78 - x * 4, B = hor * .3, anel = (de, ate) => { c.strokeStyle = '#ffd9a0'; c.lineWidth = q * .2; c.beginPath(); c.ellipse(A, B, q * 1.85, q * .5, -.3, de, ate); c.stroke(); };
      anel(Math.PI, TAU); forma(c, '#ff9a5c', elipse(A, B, q), true); membro(c, '#ffbb86', q * .16, A - q * .75, B - q * .15, A + q * .7, B - q * .5); membro(c, '#e57a3f', q * .13, A - q * .7, B + q * .45, A + q * .75, B + q * .1); anel(0, Math.PI);
      // Montes da Lua.
      for (const [k, a, m] of [['#5f5886', .2, 8], ['#746d97', .11, 14]]) forma(c, k, c => { c.moveTo(-20, hor + 1); for (let i = 0; i <= 14; i++) c.lineTo(i / 14 * (w + 60) - 30 - x * m, hor * (1 - a * (.55 + .45 * Math.sin(i * 1.9 + m)))); c.lineTo(w + 20, hor + 1); c.closePath(); });
    },
    enfeites: [
      c => { forma(c, '#a49dc2', elipse(0, -6, 92, 20)); forma(c, '#5f5886', elipse(0, -8, 74, 13)); forma(c, '#746d97', elipse(6, -5, 58, 8)); },
      (c, t) => { for (const [x, a, r] of [[-34, 96, -.3], [32, 112, .28], [0, 176, 0]]) { c.save(); c.translate(x, 0); c.rotate(r); forma(c, '#4de0c8', poligono(-20, 0, -24, -a * .7, 0, -a, 24, -a * .7, 20, 0), true); forma(c, `rgba(255,255,255,${.35 + Math.sin(t * 3 + x) * .2})`, poligono(-12, -8, -14, -a * .68, -2, -a * .86, -4, -8)); c.restore(); } },
      c => { membro(c, '#dfe4f1', 6, 0, 0, 0, -170); forma(c, '#dcf045', c => { c.moveTo(0, -170); c.quadraticCurveTo(38, -188, 90, -166); c.lineTo(90, -112); c.quadraticCurveTo(38, -132, 0, -114); c.closePath(); }, true); forma(c, '#1f1838', elipse(45, -136, 11, 9)); for (const [x, y] of [[31, -152], [40, -160], [51, -160], [60, -151]]) forma(c, '#1f1838', elipse(x, y, 4.6, 5.6)); },
      (c, t) => { for (const s of [-1, 1]) { membro(c, '#8f9ab8', 9, s * 34, -56, s * 72, -5); forma(c, '#c3cade', elipse(s * 74, -4, 18, 6)); } forma(c, '#ffc93d', caixa(-46, -80, 92, 40, 5), true); forma(c, '#dfe4f1', poligono(-42, -80, -52, -122, -28, -158, 28, -158, 52, -122, 42, -80), true); forma(c, '#2a2f55', elipse(0, -122, 19)); forma(c, '#7fd8ff', elipse(0, -122, 14)); membro(c, '#8f9ab8', 4, 0, -158, 0, -192); forma(c, Math.sin(t * 5) > 0 ? '#ff5a4a' : '#7a2433', elipse(0, -195, 6)); },
      c => { membro(c, '#8f9ab8', 12, 0, 0, 0, -92); membro(c, '#8f9ab8', 8, -30, 0, 0, -56); membro(c, '#8f9ab8', 8, 30, 0, 0, -56); c.save(); c.translate(0, -126); c.rotate(-.5); forma(c, '#dfe4f1', elipse(0, 0, 66, 40), true); forma(c, '#b3bcd4', elipse(0, -6, 54, 28)); membro(c, '#8f9ab8', 5, 0, -6, 0, -56); forma(c, '#ff7a3d', elipse(0, -58, 8)); c.restore(); },
      c => { forma(c, '#a49dc2', c => { c.moveTo(-78, 0); c.quadraticCurveTo(-84, -56, -40, -70); c.quadraticCurveTo(-18, -122, 24, -100); c.quadraticCurveTo(76, -80, 80, 0); c.closePath(); }, true); for (const [x, y, r] of [[-38, -34, 14], [22, -64, 17], [40, -22, 9]]) forma(c, '#7f789f', elipse(x, y, r, r * .72)); }
    ],
    obstaculos: {
      et: [(c, o, t) => {
        const a = c.globalAlpha * o.sobe * Math.max(0, Math.min(1, 1 + (o.z || 0) / 1.4)), preso = o.trava !== null, y = -168 + Math.sin(t * 4) * 5;
        // Raio de abdução: fraco enquanto procura, forte quando escolhe a pista.
        c.globalAlpha = a * (preso ? .55 + Math.sin(t * 26) * .12 : .16); forma(c, preso ? '#ff5a7a' : '#a5ff8a', poligono(-20, y + 10, 20, y + 10, 46, 0, -46, 0));
        c.globalAlpha = a; if (preso) for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; c.strokeStyle = '#ffd0da'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, y * u, 44 - 24 * u, 9 - 4 * u, 0, 0, TAU); c.stroke(); }
        c.translate(0, y); c.rotate(Math.sin(t * 3) * .06);
        // O ET dentro da cúpula.
        forma(c, '#7bd957', elipse(0, -30, 17, 19)); for (const s of [-1, 1]) { membro(c, '#7bd957', 3.5, s * 7, -44, s * 13, -58); forma(c, '#dcf045', elipse(s * 13, -59, 4)); forma(c, preso ? '#ff2a3c' : '#17102b', elipse(s * 7, -31, 5, 7.5, s * .35)); forma(c, '#fff', elipse(s * 7 + 1.5, -34, 1.6)); } membro(c, '#2f6b22', 2.5, -5, -19, 0, preso ? -22 : -16, 5, -19);
        forma(c, 'rgba(190,235,255,.3)', c => { c.moveTo(-33, -6); c.bezierCurveTo(-33, -68, 33, -68, 33, -6); c.closePath(); });
        forma(c, '#8f9ab8', elipse(0, 7, 34, 11)); forma(c, '#c9cfe2', elipse(0, 0, 62, 16), true); forma(c, '#e7eaf5', elipse(0, -6, 40, 8));
        for (let i = -2; i <= 2; i++) forma(c, (Math.floor(t * 8) + i) % 2 ? '#ffd23f' : '#ff5a7a', elipse(i * 23, 4 - Math.abs(i) * 2, 4.5));
      }],
      meteoro: [(c, o, t) => {
        const a = c.globalAlpha, preso = o.trava !== null, k = 1 - o.alto, s = 30 + 20 * k + (preso ? 0 : Math.sin(t * 9) * 3);
        c.globalAlpha = a * o.sobe; forma(c, `rgba(255,110,40,${.25 + k * .3})`, elipse(0, 0, s, s * .3));
        c.strokeStyle = preso ? '#ff3b2f' : '#ffb52e'; c.lineWidth = 4.5; c.beginPath(); c.ellipse(0, 0, s + 3, s * .3 + 3, 0, 0, TAU); c.stroke();
        if (!preso) return;
        c.globalAlpha = a; const q = o.alto * o.alto, f = Math.sin(t * 30) * 5;
        c.translate(q * 330, -22 - q * 620);
        // Cauda de fogo durante a queda; depois, só as chamas da rocha quente (baixa, dá para pular).
        const l = 34 + o.alto * 190, dx = l * .5 * Math.min(1, o.alto * 4);
        for (const [cor, r, m] of [['#ff6a2b', 27, 1], ['#ffb52e', 19, .72], ['#fff0a0', 11, .45]]) forma(c, cor, c => { c.moveTo(-r, 2); c.quadraticCurveTo(-r * .7 + dx * .4 * m, -l * .6 * m, dx * m + f * .5, -(l + f) * m * (o.alto ? 1 : .8)); c.quadraticCurveTo(r * .9 + dx * .5 * m, -l * .4 * m, r, 2); c.closePath(); });
        forma(c, '#5a3d4a', poligono(-29, 4, -23, -13, -8, -20, 11, -18, 26, -8, 29, 8, 18, 21, -4, 24, -22, 18), true);
        for (const [x, y, r] of [[-11, -4, 6], [9, 7, 7.5], [12, -9, 4]]) forma(c, '#3a2433', elipse(x, y, r, r * .75)); membro(c, '#ff8a1f', 3, -21, 9, -6, 13, 1, 20); membro(c, '#ff8a1f', 3, 0, -15, 2, -3);
      }],
      pular: [
        c => { for (const [x, a, r, k] of [[-27, 32, -.35, '#ff86c8'], [27, 34, .35, '#c77bff'], [-9, 42, -.08, '#ffaadb'], [12, 38, .1, '#e592ff']]) { c.save(); c.translate(x, 0); c.rotate(r); forma(c, k, poligono(-10, 0, -11, -a * .65, 0, -a, 11, -a * .65, 10, 0), true); c.restore(); } },
        c => { for (const x of [-28, 0, 28]) { forma(c, '#2a2f55', elipse(x, -9, 10)); forma(c, '#8f9ab8', elipse(x, -9, 4.5)); } forma(c, '#dfe4f1', caixa(-42, -29, 84, 15, 5), true); forma(c, '#3d5af1', caixa(-34, -36, 40, 7, 1)); membro(c, '#8f9ab8', 3.5, 26, -28, 26, -39); forma(c, '#ff5a4a', elipse(26, -40, 3.6)); }
      ],
      abaixar: [
        (c, o, t) => { for (const s of [-1, 1]) { forma(c, '#5a628f', caixa(s * 47 - 8, -128, 16, 128, 4), true); for (const y of [-112, -92]) forma(c, '#ffd23f', elipse(s * 47, y, 6)); } for (const y of [-112, -92]) { membro(c, 'rgba(255,60,90,.35)', 14, -40, y, 40, y); membro(c, '#ff4f6d', 6, -40, y, 40, y); membro(c, '#ffe0e6', 2, -40, y, 40, y); } },
        c => { for (const s of [-1, 1]) { forma(c, '#3d5af1', caixa(s * 39 - 19, -122, 38, 36, 2), true); for (const x of [-7, 6]) membro(c, '#a9b8ff', 2, s * 39 + x, -120, s * 39 + x, -88); membro(c, '#a9b8ff', 2, s * 39 - 17, -104, s * 39 + 17, -104); } forma(c, '#ffc93d', caixa(-18, -128, 36, 46, 5), true); forma(c, '#dfe4f1', elipse(0, -84, 13, 6)); membro(c, '#8f9ab8', 3.5, 0, -128, 0, -146); forma(c, '#ff5a4a', elipse(0, -148, 4.5)); }
      ],
      desviar: [
        c => { for (const s of [-1, 1]) forma(c, '#e5383b', poligono(s * 18, -50, s * 42, -8, s * 40, 0, s * 16, -14), true); forma(c, '#f3f5fb', c => { c.moveTo(-24, -10); c.quadraticCurveTo(-34, -78, 0, -128); c.quadraticCurveTo(34, -78, 24, -10); c.closePath(); }, true); forma(c, '#e5383b', c => { c.moveTo(-17, -98); c.quadraticCurveTo(-9, -116, 0, -128); c.quadraticCurveTo(9, -116, 17, -98); c.closePath(); }); forma(c, '#8f9ab8', elipse(0, -70, 14)); forma(c, '#7fd8ff', elipse(0, -70, 10)); forma(c, '#5a628f', caixa(-18, -11, 36, 11, 3)); },
        c => { for (const [y, k] of [[0, '#ff7a3d'], [-56, '#12a594']]) { forma(c, k, caixa(-38, y - 54, 76, 53, 5), true); for (const x of [-22, 0, 22]) membro(c, 'rgba(20,10,50,.25)', 5, x, y - 44, x, y - 11); forma(c, '#fff', caixa(-13, y - 36, 26, 16, 2)); } }
      ]
    }
  }
};
function predio(c, cor, alt) {
  forma(c, cor, caixa(-60, -alt, 120, alt, 2), true); forma(c, '#201a52', caixa(-66, -alt - 8, 132, 12, 2));
  for (let y = -alt + 18, n = 0; y < -30; y += 42) for (const x of [-42, -11, 20]) forma(c, (n++ * 5 + alt) % 4 ? '#ffd76b' : '#1f194d', caixa(x, y, 22, 26, 2));
}
function casa(c, cor) {
  forma(c, cor, caixa(-70, -120, 140, 120, 2), true);
  forma(c, '#7b3b4e', poligono(-86, -116, 0, -186, 86, -116));
  forma(c, '#fff', caixa(-52, -94, 40, 40, 3)); forma(c, '#8fd8f5', caixa(-47, -89, 30, 30, 1));
  forma(c, '#6b3d22', caixa(14, -66, 34, 66, 3)); forma(c, '#ffd23f', elipse(41, -32, 3));
}
function postes(c, cor) { for (const x of [-46, 46]) membro(c, cor, 7, x, -3, x, -132); }
