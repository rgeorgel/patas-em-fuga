// Casinha dos bichos: um quarto para decorar com petiscos, onde todos passeiam, usam os móveis e gostam de carinho.
// COMO ADICIONAR UM MÓVEL: copie uma ficha de MOVEIS. lugar: onde fica, um por vez; sem preço: já vem com a casa.
// Comprado, fica em s.itens como "casa:<id>". O que está em uso fica em s.casa = { lugar: id }, com null para deixar vazio.
// Medidas: um bicho tem uns 110 de altura. (0, 0) é o meio do móvel, no chão; na janela e no quadro, o centro; no teto, onde ele pende.
// x, no teto: para pender de outro ponto que não o de sempre, ao lado da janela.
// frente: desenhada por cima do bicho que usa o móvel. Parede: recebe w e h em pixels e u, o tamanho de 1 medida. Chão: w, h e o quadro já no chão.
const LUGARES = {
  parede: { nome: 'Parede', fixo: true }, chao: { nome: 'Chão', fixo: true }, janela: { nome: 'Janela', fixo: true, mini: 190 },
  // x: 0 a 1 na largura; p: 0 no fundo do quarto, 1 na frente. uso: o que o bicho faz ali, e para onde vai (em medidas).
  cama: { nome: 'Cama', mini: 225, x: .17, p: .1, uso: 'dorme', alto: 14 }, sofa: { nome: 'Centro', mini: 215, x: .5, p: 0, uso: 'senta', alto: 34 }, canto: { nome: 'Canto', mini: 220, x: .87, p: .02 },
  tapete: { nome: 'Tapete', mini: 330, x: .5, p: .52 }, brinquedo: { nome: 'Brinquedo', mini: 130, x: .2, p: .72, uso: 'brinca', dx: 62 }, comida: { nome: 'Comida', mini: 145, x: .82, p: .68, uso: 'come', dx: -58 },
  teto: { nome: 'Teto', mini: 300 }
};
const pata = (c, cor, x, y, r) => { forma(c, cor, elipse(x, y, r, r * .8)); for (const [a, b] of [[-1.05, -.7], [-.38, -1.25], [.38, -1.25], [1.05, -.7]]) forma(c, cor, elipse(x + a * r, y + b * r, r * .32, r * .36)); };
// Repete um desenho em grade na parede: l e a são o tamanho de cada casa.
const papel = (w, h, l, a, desenho) => { for (let y = 0, j = 0; y < h + a; y += a, j++) for (let x = w / 2 - Math.ceil(w / 2 / l) * l + (j % 2) * l / 2; x < w + l; x += l) desenho(x, y, j); };
const vidro = (c, cor, l, a, dentro) => {
  forma(c, cor, caixa(-l / 2 - 8, -a / 2 - 8, l + 16, a + 16, 8), true); c.save(); c.beginPath(); caixa(-l / 2, -a / 2, l, a, 4)(c); c.clip(); dentro(); c.restore();
  forma(c, cor, caixa(-l / 2 - 14, a / 2 + 4, l + 28, 9, 4));
};
const MOVEIS = [
  { id: 'creme', lugar: 'parede', nome: 'Creme', parede(c, w, h) { forma(c, '#fbe3c0', caixa(0, 0, w, h, 0)); } },
  { id: 'ceu', lugar: 'parede', nome: 'Nuvens', preco: 300, parede(c, w, h, u) {
    forma(c, '#9fdcf5', caixa(0, 0, w, h, 0)); papel(w, h, 150 * u, 74 * u, (x, y) => { for (const [a, b, r] of [[-18, 0, 12], [0, -7, 17], [19, 0, 12]]) forma(c, '#e4f7ff', elipse(x + a * u, y + b * u, r * u, r * .8 * u)); });
  } },
  { id: 'listrada', lugar: 'parede', nome: 'Listras', preco: 600, parede(c, w, h, u) { forma(c, '#ffb9c9', caixa(0, 0, w, h, 0)); papel(w, 0, 64 * u, h + 1, (x, y, j) => { if (!j) forma(c, '#ffd3dd', caixa(x, 0, 32 * u, h, 0)); }); } },
  { id: 'patinhas', lugar: 'parede', nome: 'Patinhas', preco: 900, parede(c, w, h, u) { forma(c, '#bfe3b4', caixa(0, 0, w, h, 0)); papel(w, h, 92 * u, 62 * u, (x, y) => pata(c, '#a4d197', x, y, 11 * u)); } },
  { id: 'estrelada', lugar: 'parede', nome: 'Noite estrelada', preco: 1800, parede(c, w, h, u) { forma(c, '#372c78', caixa(0, 0, w, h, 0)); papel(w, h, 88 * u, 54 * u, (x, y, j) => j % 3 ? forma(c, '#8d80d8', elipse(x, y, 2.6 * u)) : estrela(c, x, y, 9 * u)); } },

  { id: 'madeira', lugar: 'chao', nome: 'Madeira', cores: ['#c98a56', '#b9794a'] },
  { id: 'xadrez', lugar: 'chao', nome: 'Xadrez', preco: 500, cores: ['#f4f0fb', '#9d8fd0'], xadrez: true },
  { id: 'grama', lugar: 'chao', nome: 'Grama', preco: 900, cores: ['#7fce62', '#70c053'] },
  { id: 'nuvem', lugar: 'chao', nome: 'Algodão-doce', preco: 1500, cores: ['#ffc4dd', '#c4e3ff'], xadrez: true },

  { id: 'jardim', lugar: 'janela', nome: 'Jardim', desenho(c) { vidro(c, '#fff', 120, 84, () => { forma(c, '#8fd8f5', caixa(-60, -42, 120, 84, 0)); forma(c, '#fff3b0', elipse(34, -18, 13)); forma(c, '#8ed08a', elipse(-24, 48, 62, 30)); forma(c, '#6fbd70', elipse(44, 50, 52, 26)); }); forma(c, '#fff', caixa(-2.5, -42, 5, 84, 0)); } },
  { id: 'aquario', lugar: 'janela', nome: 'Aquário', preco: 1200, desenho(c, t) {
    vidro(c, '#2b6a94', 150, 88, () => {
      forma(c, '#4fc0e0', caixa(-75, -44, 150, 88, 0)); forma(c, '#f6d998', elipse(0, 50, 100, 17)); for (const x of [-52, -40, 56]) membro(c, '#2f9e6d', 6, x, 42, x + Math.sin(t * 1.4 + x) * 9, 20, x, 2 + Math.abs(x) * .2);
      for (const [v, y, k] of [[14, -18, '#ff8a1f'], [-10, 8, '#ffd23f'], [20, 22, '#ff6fa5']]) { const x = (((t * v + y * 9) % 190) + 190) % 190 - 95, s = Math.sign(v); forma(c, k, poligono(x - s * 8, y, x - s * 19, y - 8, x - s * 19, y + 8)); forma(c, k, elipse(x, y, 12, 7.5)); forma(c, TINTA, elipse(x + s * 6, y - 1.5, 1.6)); }
      for (let i = 0; i < 4; i++) forma(c, 'rgba(255,255,255,.6)', elipse(-20 + i * 19, 40 - ((t * 16 + i * 29) % 88), 3));
    });
  } },
  { id: 'foguete', lugar: 'janela', nome: 'Vista do espaço', preco: 2600, desenho(c, t) {
    forma(c, '#c3cade', elipse(0, 0, 62), true); forma(c, '#141036', elipse(0, 0, 50)); c.save(); c.beginPath(); elipse(0, 0, 50)(c); c.clip();
    for (let i = 0; i < 16; i++) forma(c, `rgba(255,255,255,${.6 + Math.sin(t * 2 + i) * .35})`, elipse((i * 37) % 96 - 48, (i * 53) % 92 - 46, 1.3 + i % 3 * .5)); forma(c, '#ff9f5a', elipse(16, 14, 19), true); c.save(); c.translate(16, 14); c.rotate(-.35); c.strokeStyle = '#ffe0a8'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 31, 7, 0, 0, TAU); c.stroke(); c.restore(); c.restore();
    for (let i = 0; i < 8; i++) forma(c, '#8f9ab8', elipse(Math.cos(i * TAU / 8) * 56, Math.sin(i * TAU / 8) * 56, 2.6));
  } },

  { id: 'papelao', lugar: 'cama', nome: 'Caixa de papelão', desenho(c) { forma(c, '#9c6a3c', caixa(-58, -46, 116, 46, 3)); forma(c, '#d9a468', poligono(-58, -46, -78, -60, -70, -66, -46, -50)); forma(c, '#d9a468', poligono(58, -46, 78, -60, 70, -66, 46, -50)); },
    frente(c) { forma(c, '#cf9657', caixa(-60, -30, 120, 32, 3), true); pata(c, '#a9743f', 0, -11, 7); } },
  { id: 'almofadao', lugar: 'cama', nome: 'Almofadão', preco: 600, desenho(c) { forma(c, '#5a3fb0', elipse(0, -18, 72, 27)); forma(c, '#c9b8ff', elipse(0, -22, 54, 17)); },
    frente(c) { forma(c, '#7b4bd6', c => { c.moveTo(-72, -20); c.quadraticCurveTo(0, 12, 72, -20); c.quadraticCurveTo(76, 10, 0, 11); c.quadraticCurveTo(-76, 10, -72, -20); }, true); } },
  { id: 'casinha', lugar: 'cama', nome: 'Casinha de madeira', preco: 1800, desenho(c) {
    forma(c, '#e5733c', caixa(-62, -112, 124, 112, 4), true); forma(c, '#3f2030', c => { c.moveTo(-42, 0); c.lineTo(-42, -58); c.arc(0, -58, 42, Math.PI, 0); c.lineTo(42, 0); c.closePath(); });
    forma(c, '#b3202a', poligono(-82, -104, 0, -168, 82, -104), true); forma(c, '#fff', elipse(0, -127, 11)); pata(c, '#b3202a', 0, -125, 4.5);
  }, frente(c) { forma(c, '#fff3d6', caixa(-44, -13, 88, 15, 6), true); } },
  { id: 'castelo', lugar: 'cama', nome: 'Castelinho', preco: 4200, desenho(c, t) {
    for (const s of [-1, 1]) { forma(c, '#b9a7f0', caixa(s * 58 - 19, -138, 38, 138, 3), true); forma(c, '#ff6fa5', poligono(s * 58 - 27, -136, s * 58, -188, s * 58 + 27, -136), true); forma(c, '#ffe45c', caixa(s * 58 - 6, -112, 12, 20, 6)); membro(c, TINTA, 2.5, s * 58, -188, s * 58, -206); forma(c, '#ffd23f', poligono(s * 58, -206, s * 58 + 18 + Math.sin(t * 4) * 3, -199, s * 58, -192)); }
    forma(c, '#cdbdfa', caixa(-46, -108, 92, 108, 2)); for (const x of [-46, -15, 16]) forma(c, '#cdbdfa', caixa(x, -121, 30, 16, 2)); forma(c, '#3b2a78', c => { c.moveTo(-36, 0); c.lineTo(-36, -52); c.arc(0, -52, 36, Math.PI, 0); c.lineTo(36, 0); c.closePath(); });
  }, frente(c) { forma(c, '#ff9ccf', caixa(-39, -14, 78, 16, 7), true); } },

  { id: 'pufe', lugar: 'sofa', nome: 'Banquinho', preco: 350, desenho(c) { for (const x of [-34, 34]) membro(c, '#6b3d22', 9, x * .9, -22, x, -4); forma(c, '#ffb52e', caixa(-50, -40, 100, 24, 11), true); } },
  { id: 'sofa', lugar: 'sofa', nome: 'Sofá', preco: 1400, desenho(c) { forma(c, '#12a594', caixa(-92, -100, 184, 92, 20), true); for (const x of [-38, 38]) forma(c, '#2fc4b2', caixa(x - 38, -50, 76, 32, 9)); for (const s of [-1, 1]) forma(c, '#0d8276', caixa(s * 92 - 17, -66, 34, 64, 14), true); } },
  { id: 'lareira', lugar: 'sofa', nome: 'Lareira', preco: 2800, dx: 112, alto: 0, desenho(c, t) {
    forma(c, '#b0563f', caixa(-72, -118, 144, 118, 4), true); for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) forma(c, '#c76a50', caixa(-68 + x * 35 + (y % 2) * 8, -96 + y * 20, 27, 14, 2)); forma(c, '#7a4b2e', caixa(-84, -128, 168, 16, 4), true);
    forma(c, '#26122a', c => { c.moveTo(-40, 0); c.lineTo(-40, -44); c.quadraticCurveTo(0, -90, 40, -44); c.lineTo(40, 0); c.closePath(); });
    for (const [k, l, a] of [['#ff6a2b', 25, 52], ['#ffb52e', 17, 36], ['#fff0a0', 9, 20]]) { const s = Math.sin(t * 9 + l) * 4; forma(c, k, c => { c.moveTo(-l, -8); c.quadraticCurveTo(-l, -a * .6, s, -a - 6 + s); c.quadraticCurveTo(l, -a * .6, l, -8); c.closePath(); }); } for (const s of [-1, 1]) membro(c, '#6b3d22', 9, -24, -6 - (s > 0 ? 5 : 0), 24, -6 - (s > 0 ? 0 : 5));
    forma(c, '#ffd23f', elipse(-52, -140, 9)); forma(c, '#3d9be0', caixa(40, -152, 20, 24, 3));
  } },
  { id: 'piscina', lugar: 'sofa', nome: 'Piscina de bolinhas', preco: 3800, alto: 12, desenho(c) { forma(c, '#2a7fc0', caixa(-88, -56, 176, 54, 24)); bolinhas(c, -50, 9); }, frente(c) { bolinhas(c, -36, 8); forma(c, '#3d9be0', caixa(-92, -30, 184, 34, 16), true); for (let i = 0; i < 7; i++) forma(c, '#fff', elipse(-72 + i * 24, -13, 5)); } },

  { id: 'vaso', lugar: 'canto', nome: 'Vaso de planta', preco: 300, desenho(c, t) { for (const r of [-.8, -.35, .05, .45, .85]) { c.save(); c.translate(0, -44); c.rotate(r + Math.sin(t + r * 4) * .03); forma(c, r > 0 ? '#2f9e5b' : '#3fb56c', elipse(0, -46, 11, 46)); c.restore(); } forma(c, '#e07a4b', poligono(-30, -48, 30, -48, 21, 0, -21, 0), true); forma(c, '#ef8f60', caixa(-34, -56, 68, 13, 4)); } },
  { id: 'arranhador', lugar: 'canto', nome: 'Arranhador', preco: 1000, desenho(c, t) { forma(c, '#8f64e3', caixa(-46, -12, 92, 12, 5), true); membro(c, '#e3c08e', 19, 0, -14, 0, -150); for (let y = -24; y > -148; y -= 11) membro(c, '#c99d63', 3, -9, y, 9, y - 4); forma(c, '#8f64e3', caixa(-44, -166, 88, 16, 8), true); const b = Math.sin(t * 2) * 8; membro(c, TINTA, 2, 34, -152, 34 + b, -116); forma(c, '#ff6f7d', elipse(34 + b, -108, 9)); } },
  { id: 'estante', lugar: 'canto', nome: 'Estante', preco: 1600, desenho(c) { forma(c, '#8a5433', caixa(-48, -184, 96, 184, 4), true); [-176, -118, -60].forEach((y, i) => { forma(c, '#5b331d', caixa(-41, y, 82, 50, 2)); if (i === 1) { forma(c, '#ffc928', poligono(-12, y + 14, 12, y + 14, 7, y + 36, -7, y + 36)); forma(c, '#ffc928', caixa(-11, y + 40, 22, 8, 2)); membro(c, '#ffc928', 4, 0, y + 30, 0, y + 42); } else ['#e5383b', '#ffd23f', '#12a594', '#3d5af1', '#ff9ccf'].forEach((k, n) => forma(c, k, caixa(-37 + n * 15, y + 9 + (n * 7 + i) % 12, 12, 41 - (n * 7 + i) % 12, 1))); }); } },
  { id: 'arvore', lugar: 'canto', nome: 'Árvore de petiscos', preco: 3200, desenho(c, t) { membro(c, '#7a4b2e', 19, 0, -6, -5, -60, 0, -110); for (const [x, y, r] of [[-30, -126, 34], [30, -130, 34], [0, -160, 40]]) forma(c, '#3fae66', elipse(x, y, r), true); Object.values(PETISCOS).slice(0, 6).forEach((f, i) => { c.save(); c.translate([-38, 0, 38, -20, 22, -2][i], [-112, -116, -116, -150, -152, -184][i]); c.rotate(Math.sin(t * 1.5 + i) * .12); c.scale(.62, .62); f(c); c.restore(); }); } },

  { id: 'redondo', lugar: 'tapete', nome: 'Tapete redondo', preco: 400, desenho(c) { [['#e5383b', 1], ['#fff3d6', .78], ['#e5383b', .54], ['#fff3d6', .3]].forEach(([k, r]) => forma(c, k, elipse(0, 0, 150 * r, 42 * r))); } },
  { id: 'patona', lugar: 'tapete', nome: 'Tapete de pata', preco: 1000, desenho(c) { c.scale(1, .34); forma(c, '#ff9ccf', elipse(0, 0, 148, 138)); pata(c, '#fff', 0, 38, 62); } },
  { id: 'arcoiris', lugar: 'tapete', nome: 'Tapete arco-íris', preco: 2000, desenho(c) { ['#ff5a6e', '#ff9a2e', '#ffe45c', '#5fce7a', '#4fb0f0', '#9a6ff0'].forEach((k, i) => forma(c, k, elipse(0, 0, 158 - i * 24, 46 - i * 7))); } },

  { id: 'bola', lugar: 'brinquedo', nome: 'Bola', preco: 250, desenho(c, t, uso) { const y = uso ? Math.abs(Math.sin(t * 5)) * 34 : 0; c.translate(0, -20 - y); c.rotate(uso ? t * 4 : .3); forma(c, '#ff5a6e', elipse(0, 0, 20), true); forma(c, '#fff', elipse(0, 0, 7, 20)); forma(c, '#3d9be0', elipse(0, 0, 3, 20)); } },
  { id: 'novelo', lugar: 'brinquedo', nome: 'Novelo', preco: 450, desenho(c, t, uso) { const x = uso ? Math.sin(t * 4) * 16 : 0; membro(c, '#ff9f1c', 4, x, -4, x - 30, 6, -56, -2); c.translate(x, -22); c.rotate(x * .06); forma(c, '#ff9f1c', elipse(0, 0, 23), true); for (const r of [-.7, 0, .7, 1.5]) { c.strokeStyle = '#ffe0a8'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 20, 8, r, 0, TAU); c.stroke(); } } },
  { id: 'trenzinho', lugar: 'brinquedo', nome: 'Trenzinho', preco: 1700, desenho(c, t, uso) {
    const a = t * (uso ? 2.4 : .7); c.strokeStyle = '#8a5433'; c.lineWidth = 7; c.beginPath(); c.ellipse(0, -4, 48, 16, 0, 0, TAU); c.stroke(); c.strokeStyle = '#d9d5e6'; c.lineWidth = 2.5; c.stroke();
    [['#e5383b', 0], ['#ffd23f', -.62], ['#3d9be0', -1.24]].map(([k, d]) => [k, Math.cos(a + d) * 48, Math.sin(a + d) * 16 - 6, d]).sort((m, n) => m[2] - n[2]).forEach(([k, x, y, d]) => { forma(c, k, caixa(x - 12, y - 19, 24, 17, 4), true); if (!d) forma(c, TINTA, caixa(x - 4, y - 28, 8, 11, 2)); for (const s of [-7, 7]) forma(c, TINTA, elipse(x + s, y - 2, 4.5)); });
  } },

  { id: 'pote', lugar: 'comida', nome: 'Pote de petiscos', preco: 250, desenho(c) { for (const x of [-15, 0, 15]) forma(c, '#c98a56', elipse(x, -25 - (x ? 0 : 5), 11, 9)); forma(c, '#3d5af1', poligono(-28, -25, 28, -25, 37, 0, -37, 0), true); forma(c, '#fff', elipse(0, -11, 7, 5)); } },
  { id: 'piquenique', lugar: 'comida', nome: 'Piquenique', preco: 900, desenho(c) { forma(c, '#fff', poligono(-48, -14, 48, -14, 64, 8, -64, 8)); for (const x of [-32, 0, 32]) forma(c, '#ff8a9a', poligono(x - 7, -14, x + 7, -14, x * 1.33 + 9, 8, x * 1.33 - 9, 8)); forma(c, '#c98f56', caixa(-26, -36, 52, 32, 6), true); c.strokeStyle = '#a06a38'; c.lineWidth = 5; c.beginPath(); c.arc(0, -36, 21, Math.PI, 0); c.stroke(); c.save(); c.translate(40, -12); c.scale(.55, .55); PETISCOS.morango(c); c.restore(); } },
  { id: 'fonte', lugar: 'comida', nome: 'Fonte de petiscos', preco: 2400, desenho(c, t) {
    forma(c, '#8fd3e8', elipse(0, -8, 48, 14), true); forma(c, '#4fb0e0', elipse(0, -12, 39, 9)); forma(c, '#8fd3e8', caixa(-7, -62, 14, 52, 4), true); forma(c, '#8fd3e8', elipse(0, -60, 27, 9), true); forma(c, '#4fb0e0', elipse(0, -63, 21, 5));
    const l = Object.values(PETISCOS); for (let i = 0; i < 6; i++) { const u = (t * .5 + i / 6) % 1, s = i % 2 ? 1 : -1; c.save(); c.translate(s * u * 38, -66 - Math.sin(u * Math.PI) * 42 + u * 50); c.rotate(u * 5 * s); c.scale(.4, .4); l[i](c); c.restore(); }
  } },

  { id: 'lampada', lugar: 'teto', nome: 'Luminária', preco: 400, desenho(c) { forma(c, 'rgba(255,240,170,.28)', poligono(-32, 54, 32, 54, 92, 190, -92, 190)); membro(c, TINTA, 3, 0, 0, 0, 30); forma(c, '#fff0a0', elipse(0, 53, 12, 9)); forma(c, '#e5383b', poligono(-14, 28, 14, 28, 36, 54, -36, 54), true); } },
  { id: 'bandeirinhas', lugar: 'teto', nome: 'Bandeirinhas', preco: 700, x: .5, desenho(c, t) { membro(c, '#fff', 3, -190, 6, 0, 52, 190, 6); for (let i = 0; i < 9; i++) { const x = -168 + i * 42, y = 29 - (x / 190) ** 2 * 23 + Math.sin(t * 2 + i) * 1.5; forma(c, ['#e5383b', '#ffd23f', '#12a594', '#3d5af1', '#ff6fa5'][i % 5], poligono(x - 13, y, x + 13, y, x + 13, y + 31, x, y + 21, x - 13, y + 31)); } } },
  { id: 'globo', lugar: 'teto', nome: 'Globo de festa', preco: 3400, desenho(c, t) {
    for (let i = 0; i < 6; i++) { const a = Math.sin(t * .6 + i * 1.05) * 1.1; forma(c, ['rgba(255,111,165,.2)', 'rgba(127,224,255,.2)', 'rgba(255,228,92,.2)'][i % 3], poligono(0, 62, Math.sin(a - .09) * 420, 62 + Math.cos(a - .09) * 420, Math.sin(a + .09) * 420, 62 + Math.cos(a + .09) * 420)); }
    membro(c, TINTA, 3, 0, 0, 0, 34); forma(c, '#aab4d6', elipse(0, 62, 30), true); c.save(); c.beginPath(); elipse(0, 62, 30)(c); c.clip(); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) if ((x + y + Math.floor(t * 3)) % 3) forma(c, (x + y) % 2 ? '#fff' : '#7fe0ff', caixa(-32 + ((x * 12 + t * 9) % 72) - 6, 35 + y * 12, 9, 9, 1)); c.restore();
  } }
];
function bolinhas(c, y, n) { for (let i = 0; i < n; i++) forma(c, ['#ff5a6e', '#ffe45c', '#5fce7a', '#ff9ccf', '#9a6ff0'][i % 5], elipse((i - (n - 1) / 2) * 148 / (n - 1), y - (i % 2) * 7, 13), true); }

const Casa = {
  chave: m => `casa:${m.id}`,
  tem: (s, m) => !m.preco || Conta.tem(s, Casa.chave(m)),
  // O móvel em uso num lugar: o escolhido, se é da pessoa; senão, o que já vem com a casa. null: a pessoa deixou vazio.
  movel(s, lugar) {
    const daqui = MOVEIS.filter(m => m.lugar === lugar), id = s.casa?.[lugar], m = daqui.find(m => m.id === id);
    if (m && this.tem(s, m)) return m;
    return id === null && !LUGARES[lugar].fixo ? null : daqui.find(m => !m.preco) || null;
  },
  // Retrato do móvel para a lista. mini: quantas medidas cabem na figura.
  miniatura(cv, m) {
    const c = cv.getContext('2d'), l = cv.width, k = l / (LUGARES[m.lugar].mini || 1);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, l, l); c.save(); c.beginPath(); caixa(0, 0, l, l, l * .12)(c); c.clip();
    if (m.parede) m.parede(c, l, l, l / 180);
    else if (m.cores) for (let i = 0; i < 16; i++) forma(c, m.cores[m.xadrez ? (i + (i >> 2)) % 2 : i % 2], caixa(i % 4 * l / 4, (i >> 2) * l / 4, l / 4 + 1, l / 4 + 1, 0));
    else { c.translate(l / 2, { janela: l / 2, tapete: l / 2, teto: 0 }[m.lugar] ?? l * .93); c.scale(k, k); m.desenho(c, 1); m.frente?.(c, 1); }
    c.restore();
  },
  quarto: s => Object.fromEntries(Object.keys(LUGARES).map(l => [l, Casa.movel(s, l)])),
  // Troca por petiscos se ainda não é da pessoa, e põe no lugar. Tocar no que já está em uso tira, menos parede, chão e janela.
  // Devolve 'falta', 'comprou', 'pos', 'tirou' ou 'fica'.
  usar(s, m) {
    const tinha = this.tem(s, m);
    if (!tinha) { if (Conta.saldo(s) < m.preco) return 'falta'; s.itens[this.chave(m)] = m.preco; }
    else if (this.movel(s, m.lugar) === m) { if (LUGARES[m.lugar].fixo) return 'fica'; s.casa = { ...s.casa, [m.lugar]: null }; return 'tirou'; }
    s.casa = { ...s.casa, [m.lugar]: m.id }; return tinha ? 'pos' : 'comprou';
  }
};

// Os bichos dentro do quarto. x: 0 a 1 na largura; p: 0 no fundo, 1 na frente. Sem nada de tela: as medidas chegam em passo.
class Quarto {
  constructor(ids, sorteio = Math.random) {
    this.sorteio = sorteio;
    this.bichos = ids.map((id, i) => ({ id, x: .1 + .8 * (i + .5) / ids.length, p: i % 2 ? .88 : .42, alvo: null, uso: null, espera: 1 + sorteio() * 4, passo: 0, pulo: 0, lado: 0, t: sorteio() * 9 }));
  }
  ocupado(lugar) { return this.bichos.some(b => b.uso === lugar || b.alvo?.uso === lugar); }
  // Onde o bicho fica para usar um móvel. larg: largura do quarto em medidas.
  posto(lugar, larg, movel) {
    const l = LUGARES[lugar], dx = movel.dx ?? l.dx ?? 0;
    return { x: Math.max(.06, Math.min(.94, l.x + dx / larg)), p: l.p + (movel.dx ? .12 : l.dx ? 0 : .01), uso: lugar };
  }
  passo(d, moveis, larg) {
    for (const b of this.bichos) {
      b.t += d; b.pulo = Math.max(0, b.pulo - d * 1.8);
      if (b.uso && !moveis[b.uso]) this.levantar(b); // tiraram o móvel
      if (b.alvo?.uso && !moveis[b.alvo.uso]) b.alvo = null;
      if (b.alvo) {
        const dx = (b.alvo.x - b.x) * larg, dp = (b.alvo.p - b.p) * 190, falta = Math.hypot(dx, dp), anda = 95 * d;
        b.lado += (Math.sign(dx) * Math.min(1, Math.abs(dx) / 40) - b.lado) * Math.min(1, d * 8); b.passo += d * 11;
        if (falta <= anda) { b.x = b.alvo.x; b.p = b.alvo.p; b.uso = b.alvo.uso || null; b.alvo = null; b.espera = b.uso ? 6 + this.sorteio() * 7 : 1.5 + this.sorteio() * 4; }
        else { b.x += dx / falta * anda / larg; b.p += dp / falta * anda / 190; }
        continue;
      }
      b.lado += -b.lado * Math.min(1, d * 8);
      if ((b.espera -= d) <= 0) this.decidir(b, moveis, larg);
    }
  }
  levantar(b) { b.uso = null; b.espera = .6; b.p = Math.max(b.p, .3); }
  decidir(b, moveis, larg) {
    const livres = Object.keys(LUGARES).filter(l => LUGARES[l].uso && moveis[l] && l !== b.uso && !this.ocupado(l));
    if (b.uso) b.p = Math.max(b.p, .3); // sai da cama ou do sofá para a frente deles
    b.uso = null;
    if (livres.length && this.sorteio() < .45) { const l = livres[Math.floor(this.sorteio() * livres.length)]; b.alvo = this.posto(l, larg, moveis[l]); return; }
    // Dos lugares sorteados, o mais longe dos outros: assim não se amontoam.
    let melhor = null;
    for (let i = 0; i < 6; i++) {
      const x = .07 + this.sorteio() * .86, p = .3 + this.sorteio() * .68;
      const perto = Math.min(...this.bichos.filter(o => o !== b).map(o => Math.hypot(((o.alvo || o).x - x) * larg, ((o.alvo || o).p - p) * 190)));
      if (!melhor || perto > melhor.perto) melhor = { x, p, perto };
    }
    b.alvo = { x: melhor.x, p: melhor.p };
  }
  // Carinho: dá um pulinho e fica ali mais um pouco. Quem dormia acorda.
  carinho(b) { b.pulo = 1; if (b.uso && LUGARES[b.uso].uso === 'dorme') this.levantar(b); b.alvo = null; b.espera = 2.5; }
}

// Desenha o quarto na tela inteira; o que o painel cobre fica de fora das contas.
class TelaCasa {
  constructor(tela) { this.tela = tela; this.t = 0; this.alto = 0; this.coracoes = []; }
  // u: pixels por medida. hor: onde a parede encontra o chão.
  medir(painel) {
    const { w, h } = this.tela, alvo = Math.max(h * .3, painel || h); this.alto = this.alto || alvo;
    const H = this.alto, u = Math.min(H / 480, w / 560); return { w, h, H, u, hor: H * .52, larg: w / u };
  }
  // Pés de quem está em x, p, com a escala de lá.
  onde(m, x, p) { return [x * m.w, m.hor + (m.H - m.hor) * (.1 + p * .84), m.u * (.82 + p * .3)]; }
  altura(moveis, b) { return b.uso && LUGARES[b.uso].alto ? moveis[b.uso]?.alto ?? LUGARES[b.uso].alto : 0; }
  desenhar(quarto, d, { moveis, fichas, painel, vestido, acessorio, roupa }) {
    const c = this.tela.c, calmo = this.tela.calmo, alvo = Math.max(this.tela.h * .3, painel || this.tela.h);
    this.t += calmo ? 0 : d; this.alto = this.alto && d ? this.alto + (alvo - this.alto) * Math.min(1, d * 8) : alvo;
    const m = this.m = this.medir(painel), { w, u, hor } = m, t = this.t; this.moveis = moveis;
    if (!calmo) quarto.passo(d, moveis, m.larg); else for (const b of quarto.bichos) b.pulo = Math.max(0, b.pulo - d * 1.8);
    c.setTransform(this.tela.d, 0, 0, this.tela.d, 0, 0); c.globalAlpha = 1;
    c.save(); c.beginPath(); c.rect(0, 0, w, hor); c.clip(); moveis.parede.parede(c, w, hor, u); c.restore();
    this.chao(moveis.chao, m);
    forma(c, '#fff', caixa(0, hor - 9 * u, w, 11 * u, 0)); forma(c, 'rgba(40,10,70,.14)', caixa(0, hor + 2 * u, w, 7 * u, 0));
    const por = (x, y, e, f) => { c.save(); c.translate(x, y); c.scale(e, e); f(); c.restore(); };
    // A janela fica acima dos móveis do centro; quando a parede é baixa, encolhe para caber.
    const parede = hor / u, j = Math.min(1, Math.max(.45, (parede - 130) / 118)); por(w / 2, hor - u * Math.max(128 + 52 * j, parede * .58), u * j, () => moveis.janela.desenho(c, t));
    if (moveis.tapete) { const [x, y, e] = this.onde(m, LUGARES.tapete.x, LUGARES.tapete.p); por(x, y, e, () => moveis.tapete.desenho(c, t)); }
    const fila = [];
    for (const [l, k] of Object.entries(LUGARES)) {
      const v = moveis[l]; if (!v || k.fixo || l === 'tapete' || l === 'teto') continue;
      fila.push({ x: k.x, p: k.p, sombra: 0, f: () => v.desenho(c, t, quarto.bichos.some(b => b.uso === l)) }); if (v.frente) fila.push({ x: k.x, p: k.p + .02, sombra: 0, f: () => v.frente(c, t) });
    }
    for (const b of quarto.bichos) {
      const faz = b.uso && LUGARES[b.uso].uso, sobe = this.altura(moveis, b), dorme = faz === 'dorme', hop = Math.abs(Math.sin(b.pulo * Math.PI)) * 26 + (faz === 'brinca' ? Math.abs(Math.sin(b.t * 5)) * 16 : 0), seu = b.id === vestido;
      fila.push({ x: b.x, p: b.p, sombra: sobe ? 0 : 34, f: () => {
        c.translate(0, -sobe - hop); c.rotate(b.lado * .09);
        desenharBicho(c, fichas[b.id], { passo: b.passo, correndo: !!b.alvo, noAr: hop > 8, abaixado: dorme ? .55 : faz === 'come' ? .25 + Math.sin(b.t * 9) * .25 : faz === 'senta' ? .2 : 0, estica: Math.sin(b.t * (dorme ? 1.6 : 2.6)) * .018, rabo: Math.sin(b.t * (b.pulo ? 14 : dorme ? 1 : 4)), orelha: Math.max(0, Math.sin(b.t * 1.3) - .85) * 6, cabeca: Math.sin(b.t * 1.1) * .07, pisca: dorme || b.pulo > .05 || b.t % 3.4 < .13 }, true, seu ? acessorio : null, seu ? roupa : null);
        if (dorme) desenharSono(c, 26, -70, b.t);
      } });
    }
    fila.sort((a, b) => a.p - b.p);
    for (const i of fila) { const [x, y, e] = this.onde(m, i.x, i.p); por(x, y, e, () => { if (i.sombra) forma(c, 'rgba(20,10,50,.2)', elipse(0, 0, i.sombra, 9)); i.f(); }); }
    if (moveis.teto) por(w * (moveis.teto.x || .31), 0, u * j, () => moveis.teto.desenho(c, t));
    this.coracoes = this.coracoes.filter(k => (k.t += d) < 1.1);
    for (const k of this.coracoes) por(k.x + Math.sin(k.t * 6 + k.i) * 7, k.y - (calmo ? 20 : k.t * 75 * u), u * (1 - k.t * .4), () => { c.globalAlpha = Math.min(1, (1.1 - k.t) * 3); forma(c, '#ff4f7b', c => { c.moveTo(0, 9); c.bezierCurveTo(-18, -3, -11, -16, 0, -7); c.bezierCurveTo(11, -16, 18, -3, 0, 9); }); });
  }
  // Tábuas ou ladrilhos que abrem na direção de quem olha.
  chao({ cores: [a, b], xadrez }, { w, h, H, u, hor }) {
    const c = this.tela.c, l = 92 * u, n = Math.ceil(w / l / 2) + 1, abre = 1.9, fim = Math.max(h, H), alto = fim - hor, filas = xadrez ? 7 : 1;
    forma(c, a, caixa(0, hor, w, alto + 1, 0));
    const em = i => (i / filas) ** 1.5, x = (k, v) => w / 2 + k * l * (1 + (abre - 1) * v);
    for (let f = 0; f < filas; f++) for (let k = -n; k < n; k++) if ((k + f) & 1) { const v0 = em(f), v1 = em(f + 1); forma(c, b, poligono(x(k, v0), hor + alto * v0, x(k + 1, v0), hor + alto * v0, x(k + 1, v1), hor + alto * v1, x(k, v1), hor + alto * v1)); }
  }
  // O bicho tocado: o que está mais à frente. Folga para dedos.
  achar(quarto, px, py) {
    const m = this.m; if (!m) return null;
    return [...quarto.bichos].sort((a, b) => b.p - a.p).find(b => { const [x, y, e] = this.onde(m, b.x, b.p), s = this.altura(this.moveis, b); return Math.abs(px - x) < Math.max(24, 36 * e) && py < y + 10 - s * e && py > y - (118 + s) * e; }) || null;
  }
  amar(b) { const [x, y, e] = this.onde(this.m, b.x, b.p); for (let i = 0; i < 3; i++) this.coracoes.push({ x: x + (i - 1) * 24 * e, y: y - 112 * e - (i % 2) * 14 * e, t: -i * .12, i }); }
}
