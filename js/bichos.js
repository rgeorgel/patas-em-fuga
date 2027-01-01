/*
  COMO ADICIONAR UM BICHO
  1. Copie uma ficha da lista BICHOS e troque id, nome, cores e números.
  2. Escolha orelha, rabo e marca entre as peças abaixo, ou crie uma peça nova.
  3. Em skins, cada item troca só o que muda: cores e, se quiser, marca, orelha, rabo etc. O preço é em petiscos.
  4. Em poder, escolha um id que exista em PODERES (js/corrida.js) e quantos petiscos ele custa.
  A tela de escolha, o jogo e os acessórios passam a usar o bicho sozinhos.
*/
const { forma, caixa, elipse, poligono, membro } = Desenho;

// Cada peça recebe: c (canvas), k (cores), frente (true quando olha para nós), t (balanço de -1 a 1).
function orelhasRedondas(c, k, frente, t) {
  for (const s of [-1, 1]) forma(c, k.escuro, elipse(s * 20, -25 - Math.abs(t) * 2, 6, 7.5, s * .5));
}
const ORELHAS = {
  nenhuma: {},
  pontuda: { atras(c, k, frente, t) {
    for (const s of [-1, 1]) {
      forma(c, k.corpo, poligono(s * 8, -18, s * (25 + t), -40, s * 27, -8));
      if (frente) forma(c, '#ffb3a1', poligono(s * 14, -20, s * (22 + t), -32, s * 23, -14));
    }
  } },
  caida: { frente(c, k, frente, t) {
    for (const s of [-1, 1]) forma(c, k.escuro, elipse(s * (27 + Math.abs(t) * 2), 3 - Math.abs(t) * 3, 9, 19, -s * (.2 + Math.abs(t) * .35)));
  } },
  longa: { atras(c, k, frente, t) {
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 11, -16); c.rotate(s * (.14 + t * .1));
      forma(c, k.corpo, elipse(0, -28, 9.5, 31), true);
      if (frente) forma(c, '#ffb3c4', elipse(0, -27, 5, 23));
      c.restore();
    }
  } },
  morcego: { atras(c, k, frente, t) {
    for (const s of [-1, 1]) {
      forma(c, k.corpo, poligono(s * 5, -16, s * (39 + t * 2), -44, s * 28, 5), true);
      if (frente) forma(c, '#f2a08f', poligono(s * 14, -16, s * (34 + t * 2), -37, s * 26, -2));
    }
  } },
  redonda: { atras: orelhasRedondas },
  // Da skin Banho termal: uma laranja equilibrada na cabeça.
  laranja: { atras: orelhasRedondas, frente(c, k, frente, t) {
    forma(c, '#ff9a2e', elipse(t * 1.5, -33, 12, 11), true); forma(c, '#3fae66', elipse(t * 1.5 + 6, -45, 7, 3.5, -.4)); membro(c, '#7a4b2e', 3, t * 1.5, -43, t * 1.5 + 1, -47);
  } },
  crista: { atras(c, k, frente, t) {
    for (const [x, y, r] of [[-9, -29, -.45], [9, -29, .45], [0, -33, 0]]) forma(c, x ? k.escuro : k.claro, elipse(x + t * 2, y, 5.5, 13, r + t * .12));
  } }
};
const RABOS = {
  longo: (c, k, t) => membro(c, k.escuro, 10, 0, -34, t * 34, -44, t * -22, -78, 14 + t * 16, -104),
  curto: (c, k, t) => membro(c, k.escuro, 11, 0, -28, t * 8, -34, t * 17, -47),
  pompom: (c, k, t) => forma(c, k.rabo || k.claro, elipse(t * 2.5, -30, 13, 12), true),
  peludo(c, k, t) {
    const x = 30 + t * 12;
    membro(c, k.escuro, 21, 2, -28, 26, -26, 40 + t * 8, -52, x, -74);
    forma(c, k.claro, c => { c.moveTo(x - 10.5, -72); c.quadraticCurveTo(x - 9, -92, x + 2 + t * 4, -100); c.quadraticCurveTo(x + 13, -88, x + 10.5, -72); c.closePath(); });
  },
  nadadeira: (c, k, t) => { for (const s of [-1, 1]) forma(c, k.escuro, elipse(s * 11 + t * 3, -13, 7, 16, -s * .8), true); },
  toco: (c, k, t) => forma(c, k.corpo, poligono(-7, -20, 7, -20, t * 5, -2)),
  rato: (c, k, t) => membro(c, k.escuro, 5, 0, -34, t * 34, -44, t * -22, -78, 14 + t * 16, -98),
  penas(c, k, t) { for (const [i, cor] of [[-1, k.asa], [1, k.asa], [0, k.escuro]]) membro(c, cor, 9, i * 3, -30, i * 10 + t * 4, -7); }
};
const MARCAS = {
  listras(c, k) { for (const x of [-9, 0, 9]) membro(c, k.escuro, 5, x, -20, x, x ? -11 : -8); },
  mancha(c, k, frente) { forma(c, k.claro, frente ? elipse(0, -13, 5, 10) : elipse(0, -8, 6, 9)); },
  bochechas(c, k, frente) { if (frente) for (const s of [-1, 1]) forma(c, k.claro, elipse(s * 13, 10, 13, 10, -s * .35)); },
  rosto(c, k, frente) { if (frente) for (const s of [-1, 1]) forma(c, k.rosto || '#fff', elipse(s * 13, 0, 12, 13)); },
  rugas(c, k, frente) {
    for (const y of [-20, -15.5, -11]) membro(c, k.escuro, 1.8, -12 - y * -.2, y + 1, 0, y - 4, 12 + y * -.2, y + 1);
    if (frente) for (const s of [-1, 1]) for (const r of [9, 12]) membro(c, k.escuro, 1.6, s * 5, r - 1, s * 12, r + 4, s * 19, r - 2);
  },
  costura(c, k) {
    membro(c, '#4a2536', 2.5, -20, -13, 2, -17); for (const x of [-16, -10, -4]) membro(c, '#4a2536', 2, x, -18, x + 1, -10);
    forma(c, k.escuro, elipse(17, 10, 5, 4)); forma(c, k.escuro, elipse(-19, 8, 3.5));
  },
  caveira(c, k, frente) {
    if (frente) { forma(c, '#f7f3e6', elipse(0, -2, 24, 18)); forma(c, '#f7f3e6', caixa(-12, 8, 24, 12, 4)); for (const x of [-6, 0, 6]) membro(c, k.corpo, 1.8, x, 13, x, 19); }
    else { membro(c, '#f7f3e6', 6, 0, -14, 0, 14); for (const y of [-10, 0, 10]) membro(c, '#f7f3e6', 5, -6, y, 6, y); }
  },
  faixas(c, k) { for (const [a, b] of [[-17, -11], [-9, -13], [12, 8], [19, 17]]) membro(c, k.escuro, 2.2, -24 + Math.abs(a) * .5, a, 24 - Math.abs(b) * .5, b); },
  marujo() {}, // só no corpo
  mascara(c, k, frente) { if (frente) forma(c, k.escuro, elipse(0, 3, 21, 15)); },
  pintas(c, k) { for (const [x, y, r] of [[-15, -13, 5], [13, -15, 6], [-3, -19, 3], [18, 8, 4], [-19, 8, 3.5]]) forma(c, k.escuro, elipse(x, y, r)); },
  estrelas(c) { for (const [x, y, r] of [[-15, -13, 5], [12, -16, 6], [19, 7, 4]]) estrela(c, x, y, r); }
};
// Versão da marca nas costas e na barriga, para as que cobrem o corpo todo.
const MARCAS_CORPO = {
  listras(c, k, frente) { if (!frente) for (const s of [-1, 1]) for (const y of [-54, -44, -34]) membro(c, k.escuro, 4, s * 20, y, s * 12, y + 2); },
  marujo(c, k) {
    c.save(); c.beginPath(); elipse(0, -42, 28, 26)(c); c.clip(); forma(c, '#ffffff', caixa(-32, -70, 64, 46, 0));
    for (const y of [-59, -48, -37, -26]) forma(c, '#2f5fd0', caixa(-32, y, 64, 5, 0)); c.restore();
  },
  costura(c) { membro(c, '#4a2536', 2.5, 8, -58, 16, -38); for (const y of [-54, -48, -42]) membro(c, '#4a2536', 2, 6 - (y + 48) * -.4, y + 1, 17 - (y + 48) * -.4, y - 2); },
  caveira(c) { membro(c, '#f7f3e6', 5, 0, -58, 0, -26); for (const [y, l] of [[-54, 15], [-45, 17], [-36, 13]]) membro(c, '#f7f3e6', 4, -l, y + 3, 0, y - 2, l, y + 3); },
  faixas(c, k) { for (const [a, b] of [[-58, -53], [-49, -52], [-41, -36], [-29, -32]]) membro(c, k.escuro, 2.2, -21, a, 21, b); },
  rugas(c, k) { for (const y of [-55, -49, -43]) for (const s of [-1, 1]) membro(c, k.escuro, 1.8, s * 19, y, s * 13, y + 3, s * 7, y); },
  pintas(c, k) { for (const [x, y, r] of [[-17, -52, 5], [16, -44, 5.5], [-15, -31, 4], [17, -28, 3.5]]) forma(c, k.escuro, elipse(x, y, r)); },
  estrelas(c) { for (const [x, y, r] of [[-17, -50, 5], [16, -42, 6], [-15, -29, 4]]) estrela(c, x, y, r); }
};
function estrela(c, x, y, r) {
  const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, m = i % 2 ? r * .45 : r; p.push(x + Math.cos(a) * m, y + Math.sin(a) * m); }
  forma(c, '#ffe45c', poligono(...p));
}
// Itens da pista (as regras ficam em BONUS, no js/corrida.js). Centro em 0, 0.
const DESENHO_BONUS = {
  escudo(c) { forma(c, '#3d9be0', c => { c.moveTo(0, -23); c.quadraticCurveTo(12, -15, 22, -16); c.bezierCurveTo(23, 6, 14, 18, 0, 25); c.bezierCurveTo(-14, 18, -23, 6, -22, -16); c.quadraticCurveTo(-12, -15, 0, -23); }, true); membro(c, '#fff', 6, -9, 0, -2, 8); membro(c, '#fff', 6, -2, 8, 10, -7); },
  dobro(c) { forma(c, '#ffb52e', elipse(0, 0, 24), true); forma(c, '#ffe45c', elipse(0, 0, 18)); membro(c, TINTA, 5, -13, -4, -4, 6); membro(c, TINTA, 5, -4, -4, -13, 6); c.lineJoin = 'round'; c.beginPath(); c.moveTo(3, -5); c.quadraticCurveTo(8, -13, 12, -5); c.lineTo(3, 8); c.lineTo(13, 8); c.stroke(); },
  ima(c) { c.save(); c.rotate(.35); c.lineCap = 'butt'; c.lineWidth = 13; for (const [k, a, b] of [['#e5383b', 22, 6], ['#fff', 22, 14]]) { c.strokeStyle = k; c.beginPath(); if (k === '#fff') for (const s of [-1, 1]) { c.moveTo(s * 14, a); c.lineTo(s * 14, b); } else { c.moveTo(-14, a); c.lineTo(-14, -4); c.arc(0, -4, 14, Math.PI, 0); c.lineTo(14, a); } c.stroke(); } c.restore(); }
};
const PETISCOS = {
  peixe(c) {
    forma(c, '#ffd23f', poligono(-10, 0, -27, -12, -27, 12));
    forma(c, '#ffd23f', elipse(4, 0, 18, 11), true);
    forma(c, TINTA, elipse(13, -2, 2.4));
  },
  osso(c) {
    c.save(); c.rotate(-.35);
    forma(c, '#fff3d6', c => { caixa(-16, -5, 32, 10, 3)(c); for (const s of [-1, 1]) for (const y of [-6, 6]) elipse(s * 17, y, 7.5)(c); });
    c.restore();
  },
  cenoura(c) {
    c.save(); c.rotate(.6);
    for (const x of [-6, 0, 6]) membro(c, '#3fae66', 5, 0, -12, x, -25);
    forma(c, '#ff8a1f', c => { c.moveTo(-9, -12); c.quadraticCurveTo(0, -18, 9, -12); c.quadraticCurveTo(8, 6, 0, 22); c.quadraticCurveTo(-8, 6, -9, -12); }, true);
    c.restore();
  },
  semente(c) {
    c.save(); c.rotate(.4);
    forma(c, '#fff3d6', c => { c.moveTo(0, -21); c.quadraticCurveTo(20, 6, 0, 17); c.quadraticCurveTo(-20, 6, 0, -21); });
    for (const x of [-5, 0, 5]) membro(c, TINTA, 2.6, 0, -13, x * 1.5, 0, x * .6, 12);
    c.restore();
  },
  uva(c) {
    membro(c, '#7a4b2e', 4, 0, -14, 3, -25); forma(c, '#3fae66', elipse(9, -20, 9, 5, -.3));
    for (const [x, y] of [[-11, -9], [0, -10], [11, -9], [-6, 1], [6, 1], [0, 11]]) forma(c, '#a94be0', elipse(x, y, 7.5), true);
  },
  concha(c) {
    forma(c, '#ff9f8c', caixa(-8, 9, 16, 8, 3));
    forma(c, '#ffb8a8', c => { c.moveTo(-5, 14); c.lineTo(-22, -4); for (let i = 0; i < 4; i++) c.quadraticCurveTo(-19 + i * 12.5, -24 + (i % 3 ? -5 : 4), -11 + i * 11, i === 3 ? -4 : -14); c.lineTo(5, 14); c.closePath(); }, true);
    for (const x of [-11, 0, 11]) membro(c, '#e8705c', 2.4, x * .25, 9, x, -11);
  },
  milho(c) {
    c.save(); c.rotate(.45);
    forma(c, '#ffd23f', elipse(0, -3, 11, 21), true);
    for (const y of [-15, -8, -1, 6]) for (const x of [-5, 0, 5]) forma(c, '#f2a91c', elipse(x, y, 1.9));
    for (const s of [-1, 1]) forma(c, '#3fae66', c => { c.moveTo(0, 24); c.quadraticCurveTo(s * 20, 14, s * 14, -8); c.quadraticCurveTo(s * 6, 8, 0, 12); c.closePath(); });
    c.restore();
  },
  morango(c) {
    forma(c, '#f0324b', c => { c.moveTo(0, 20); c.bezierCurveTo(-26, 2, -20, -16, 0, -11); c.bezierCurveTo(20, -16, 26, 2, 0, 20); }, true);
    for (const [x, y] of [[-9, -3], [0, -2], [9, -3], [-5, 6], [5, 6]]) forma(c, '#ffe45c', elipse(x, y, 1.4, 2.1));
    forma(c, '#3fae66', poligono(-14, -15, -4, -13, 0, -24, 4, -13, 14, -15, 6, -6, 0, -10, -6, -6));
  }
};

const BICHOS = [
  {
    id: 'gato', nome: 'Paçoca', especie: 'Gato', frase: 'Pula mais alto e flutua mais tempo.',
    pulo: 5.8, velocidade: 1, petisco: 'peixe',
    poder: { id: 'vida', nome: 'Sete vidas', frase: 'Ganha uma vida extra, até chegar a sete.', custo: 35, dura: 0 },
    orelha: 'pontuda', rabo: 'longo', marca: 'listras', nariz: 3, focinho: [12, 8], lingua: false,
    cores: { corpo: '#f78b2d', escuro: '#d9691a', claro: '#ffe6c4', coleira: '#12a594' },
    skins: [
      { id: 'cinza', nome: 'Cinza', preco: 500, cores: { corpo: '#9aa3b8', escuro: '#6d7690', claro: '#f1f3f9', coleira: '#ff4f8b' } },
      { id: 'pelado', nome: 'Sem pelo', preco: 1200, marca: 'rugas', orelha: 'morcego', rabo: 'rato', magro: true, olho: 1.3, palpebra: true, dente: true,
        cores: { corpo: '#efb9a6', escuro: '#c98873', claro: '#f8d3c5', coleira: '#7b4bd6' } },
      { id: 'fraque', nome: 'De fraque', preco: 1500, marca: null, cores: { corpo: '#3a3450', escuro: '#272238', claro: '#ffffff', coleira: '#e5383b' } },
      { id: 'siames', nome: 'Siamês', preco: 2800, marca: 'mascara', cores: { corpo: '#f4e3c8', escuro: '#7a5646', claro: '#e9cda8', coleira: '#3d5af1' } },
      { id: 'tigre', nome: 'Tigre', preco: 4500, cores: { corpo: '#ffae1f', escuro: '#2a2038', claro: '#ffffff', coleira: '#e5383b' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#6a4be0', escuro: '#4630ab', claro: '#ffc9f0', coleira: '#ffd23f' } }
    ]
  },
  {
    id: 'cachorro', nome: 'Feijão', especie: 'Cachorro', frase: 'Corre mais e chega mais longe.',
    pulo: 5.1, velocidade: 1.12, petisco: 'osso',
    poder: { id: 'ima', nome: 'Faro fino', frase: 'Puxa os petiscos de todas as pistas por 8 segundos.', custo: 25, dura: 8 },
    orelha: 'caida', rabo: 'curto', marca: 'mancha', nariz: 5, focinho: [15, 12], lingua: true,
    cores: { corpo: '#8c5a40', escuro: '#5f3a2a', claro: '#f3dcc0', coleira: '#e5383b' },
    skins: [
      { id: 'caramelo', nome: 'Caramelo', preco: 500, marca: null, cores: { corpo: '#dc9a4e', escuro: '#b87530', claro: '#ffe9c7', coleira: '#12a594' } },
      { id: 'dalmata', nome: 'Dálmata', preco: 1500, marca: 'pintas', cores: { corpo: '#ffffff', escuro: '#37324a', claro: '#f0edf7', coleira: '#e5383b' } },
      { id: 'husky', nome: 'Husky', preco: 2800, cores: { corpo: '#7285a3', escuro: '#4b5b78', claro: '#ffffff', coleira: '#ff8a1f' } },
      { id: 'algodao', nome: 'Algodão-doce', preco: 3600, rabo: 'pompom', marca: null, cores: { corpo: '#ff9ccf', escuro: '#8fd3ff', claro: '#fff0f8', coleira: '#7b4bd6' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#2458c9', escuro: '#183c92', claro: '#c9f0ff', coleira: '#ffd23f' } }
    ]
  },
  {
    id: 'coelho', nome: 'Tapioca', especie: 'Coelho', frase: 'O maior pulo de todos, mas corre um pouco menos.',
    pulo: 6.3, velocidade: .95, petisco: 'cenoura',
    poder: { id: 'duplo', nome: 'Pulo duplo', frase: 'Pula de novo no ar e passa por cima de tudo por 10 segundos.', custo: 25, dura: 10 },
    orelha: 'longa', rabo: 'pompom', marca: null, nariz: 3, focinho: [12, 9], lingua: false, dente: true,
    cores: { corpo: '#cdc3dc', escuro: '#a093b8', claro: '#ffffff', coleira: '#ff8a1f' },
    skins: [
      { id: 'neve', nome: 'Neve', preco: 500, cores: { corpo: '#ffffff', escuro: '#d5dcec', claro: '#fbe9ef', coleira: '#e5383b' } },
      { id: 'chocolate', nome: 'Chocolate', preco: 1500, cores: { corpo: '#7a4a35', escuro: '#573223', claro: '#f0d3b4', coleira: '#ffd23f' } },
      { id: 'malhado', nome: 'Malhado', preco: 2800, marca: 'pintas', cores: { corpo: '#fff6e8', escuro: '#b06d3c', claro: '#ffffff', coleira: '#12a594' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#d8408f', escuro: '#a02a6b', claro: '#ffd6ec', coleira: '#ffd23f' } }
    ]
  },
  {
    id: 'papagaio', nome: 'Louro', especie: 'Papagaio', frase: 'Abre as asas e plana na descida.',
    pulo: 5, velocidade: 1.03, planar: .45, petisco: 'semente', corpo: 'ave',
    poder: { id: 'voo', nome: 'Voo livre', frase: 'Voa acima dos obstáculos por 5 segundos, com petiscos no céu.', custo: 30, dura: 5 },
    orelha: 'crista', rabo: 'penas', marca: 'rosto',
    cores: { corpo: '#35b85a', escuro: '#1f8a41', claro: '#ffe14d', coleira: '#e5383b', asa: '#2f6fe0', bico: '#ffb52e' },
    skins: [
      { id: 'calopsita', nome: 'Calopsita', preco: 500, cores: { corpo: '#a9b0c0', escuro: '#7d8598', claro: '#ffe678', coleira: '#12a594', asa: '#eef0f6', bico: '#d9a08a', rosto: '#ffe678' } },
      { id: 'arara', nome: 'Arara-azul', preco: 1500, cores: { corpo: '#2650d8', escuro: '#1b3aa3', claro: '#ffd23f', coleira: '#ff8a1f', asa: '#173291', bico: '#3a3450', rosto: '#ffd23f' } },
      { id: 'vermelha', nome: 'Arara-vermelha', preco: 2800, cores: { corpo: '#e5383b', escuro: '#b3242c', claro: '#ffd23f', coleira: '#12a594', asa: '#2f6fe0', bico: '#f3e3cf' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#0f8f94', escuro: '#0a666e', claro: '#c8fff4', coleira: '#ffd23f', asa: '#7b4bd6', bico: '#ffb52e' } }
    ]
  },
  {
    id: 'raposa', nome: 'Pitanga', especie: 'Raposa', frase: 'Equilibrada: pula bem e corre bastante.',
    pulo: 5.5, velocidade: 1.07, petisco: 'uva',
    poder: { id: 'arrancada', nome: 'Arrancada', frase: 'Dispara e derruba tudo pela frente por 4 segundos.', custo: 30, dura: 4 },
    orelha: 'pontuda', rabo: 'peludo', marca: 'bochechas', nariz: 4, focinho: [10, 9], lingua: false,
    cores: { corpo: '#ea5a24', escuro: '#b83f14', claro: '#ffffff', coleira: '#3d5af1', pata: '#3a2433' },
    skins: [
      { id: 'artica', nome: 'Ártica', preco: 500, cores: { corpo: '#f4f8ff', escuro: '#c5d3ea', claro: '#ffffff', coleira: '#e5383b', pata: '#c5d3ea' } },
      { id: 'feneco', nome: 'Feneco', preco: 1500, orelha: 'morcego', cores: { corpo: '#f0cd94', escuro: '#d3a562', claro: '#fff8ea', coleira: '#12a594', pata: '#fff8ea' } },
      { id: 'prateada', nome: 'Prateada', preco: 2800, cores: { corpo: '#5b6178', escuro: '#3a3e52', claro: '#e9ecf5', coleira: '#ff4f8b', pata: '#272a3a' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#8a2fc2', escuro: '#5f1c8c', claro: '#ffc9f0', coleira: '#ffd23f', pata: '#41106a' } }
    ]
  },
  {
    id: 'morsa', nome: 'Bigode', especie: 'Morsa', frase: 'Pesada, mas pega embalo e corre bem.', corpo: 'morsa',
    pulo: 5, velocidade: 1.05, petisco: 'concha',
    poder: { id: 'urro', nome: 'Urro', frase: 'Limpa de uma vez tudo o que está no caminho.', custo: 30, dura: .8 },
    orelha: 'nenhuma', rabo: 'nadadeira', marca: null, nariz: 5.5, focinho: [12, 9], lingua: false,
    cores: { corpo: '#a8694f', escuro: '#7b4636', claro: '#efc9a8', coleira: '#2f9fd8', pata: '#7b4636' },
    skins: [
      { id: 'polar', nome: 'Polar', preco: 500, cores: { corpo: '#8fa9c4', escuro: '#62809f', claro: '#edf5fc', coleira: '#ff7a3d', pata: '#62809f' } },
      { id: 'rosada', nome: 'Rosada', preco: 1500, cores: { corpo: '#f0a0a8', escuro: '#cf7380', claro: '#ffe3e0', coleira: '#7b4bd6', pata: '#cf7380' } },
      { id: 'marujo', nome: 'Marujo', preco: 2800, marca: 'marujo', cores: { corpo: '#8d7468', escuro: '#64504a', claro: '#ecd9c9', coleira: '#e5383b', pata: '#64504a' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#2d6fd6', escuro: '#1d4a9c', claro: '#c9f1ff', coleira: '#ffd23f', pata: '#1d4a9c' } }
    ]
  },
  {
    id: 'tartaruga', nome: 'Jujuba', especie: 'Tartaruga', frase: 'Vai com calma, mas aguenta o tranco.', corpo: 'tartaruga',
    pulo: 5.4, velocidade: .93, petisco: 'morango',
    poder: { id: 'casco', nome: 'Casco duro', frase: 'Nenhuma batida tira vida por 7 segundos.', custo: 30, dura: 7 },
    orelha: 'nenhuma', rabo: 'toco', marca: null, nariz: 0, focinho: [16, 10], lingua: false,
    cores: { corpo: '#7ccf5c', escuro: '#4f9c45', claro: '#e9f3b0', coleira: '#ff5d73', pata: '#5fb34a', casco: '#a8643a', borda: '#e0a75e' },
    skins: [
      { id: 'marinha', nome: 'Marinha', preco: 500, cores: { corpo: '#5cc6c9', escuro: '#33959d', claro: '#e4f8ee', coleira: '#ff8a1f', pata: '#3faab0', casco: '#2b6a94', borda: '#8fd3e8' } },
      { id: 'jabuti', nome: 'Jabuti', preco: 1500, marca: 'pintas', cores: { corpo: '#b99a5b', escuro: '#e2572e', claro: '#f3dfaa', coleira: '#12a594', pata: '#8c7040', casco: '#3d2f2c', borda: '#e8b23c' } },
      { id: 'melancia', nome: 'Melancia', preco: 3600, estampa: 'melancia', cores: { corpo: '#ff7180', escuro: '#d9485c', claro: '#ffd9d6', coleira: '#1f7a45', pata: '#e85a6c', casco: '#3fae58', borda: '#e6f7c4' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#b18cf5', escuro: '#7e57cf', claro: '#f3e6ff', coleira: '#ffd23f', pata: '#7e57cf', casco: '#35257c', borda: '#ff9ccf' } }
    ]
  },
  {
    id: 'capivara', nome: 'Caju', especie: 'Capivara', frase: 'Tranquila: nada tira a calma dela.', corpo: 'capivara',
    pulo: 5.3, velocidade: 1.02, petisco: 'milho',
    poder: { id: 'calma', nome: 'Calmaria', frase: 'Tudo fica mais lento e os monstros dormem por 7 segundos.', custo: 30, dura: 7 },
    orelha: 'redonda', rabo: 'toco', marca: null, nariz: 0, focinho: [18, 13], lingua: false, palpebra: true,
    cores: { corpo: '#b5794a', escuro: '#85532f', claro: '#dcae7c', coleira: '#3d9be0', pata: '#6b4126' },
    skins: [
      { id: 'mel', nome: 'Mel', preco: 500, cores: { corpo: '#e3ab55', escuro: '#b97c2d', claro: '#fbe0a8', coleira: '#12a594', pata: '#96611f' } },
      { id: 'cacau', nome: 'Cacau', preco: 1500, cores: { corpo: '#6d4638', escuro: '#472b24', claro: '#b98d74', coleira: '#ff8a1f', pata: '#35201b' } },
      { id: 'termal', nome: 'Banho termal', preco: 3600, orelha: 'laranja', cores: { corpo: '#a9825f', escuro: '#775639', claro: '#e6cba6', coleira: '#e5383b', pata: '#5d4129' } },
      { id: 'estelar', nome: 'Estelar', preco: 6500, marca: 'estrelas', cores: { corpo: '#2f9e6d', escuro: '#1d7150', claro: '#c9ffe0', coleira: '#ffd23f', pata: '#14523a' } }
    ]
  }
];

// Skins de terror: servem em todos os bichos, por isso trazem também as cores de asa, bico e pata.
const SKINS_TERROR = [
  { id: 'fantasma', nome: 'Fantasma', preco: 0, marca: null, veu: true, olhos: '#7fe0ff',
    cores: { corpo: '#eef2ff', escuro: '#bcc7ee', claro: '#ffffff', coleira: '#8ea0dc', asa: '#d3dcfa', bico: '#aab6e2', pata: '#eef2ff' } },
  { id: 'zumbi', nome: 'Zumbi', preco: 1200, marca: 'costura', palpebra: true, dente: true, olho: 1.15,
    cores: { corpo: '#8fbf6a', escuro: '#5b7f4a', claro: '#d9e8b8', coleira: '#7b4bd6', asa: '#6a5a86', bico: '#c9b458', pata: '#b9d49a' } },
  { id: 'mumia', nome: 'Múmia', preco: 2400, marca: 'faixas', olhos: '#ffd23f',
    cores: { corpo: '#e9dcb8', escuro: '#b5a273', claro: '#f7efd6', coleira: '#c9a53a', asa: '#cdbd8e', bico: '#a08c5a', pata: '#f7efd6' } },
  { id: 'esqueleto', nome: 'Esqueleto', preco: 3600, marca: 'caveira', olhos: '#ff5a4a',
    cores: { corpo: '#37304f', escuro: '#251f3a', claro: '#f7f3e6', coleira: '#7b4bd6', asa: '#f7f3e6', bico: '#e0d8bf', pata: '#f7f3e6' } },
  { id: 'vampiro', nome: 'Vampiro', preco: 5400, marca: null, capa: '#a3122b', dente: 'presas', iris: '#d3122a',
    cores: { corpo: '#b9afd0', escuro: '#2c2440', claro: '#efeaf8', coleira: '#e5383b', asa: '#2c2440', bico: '#5a4d72', pata: '#efeaf8' } }
];
// Skin de quem apoia o jogo (js/compras.js): não se troca por petiscos.
const SKIN_OURO = { id: 'ouro', nome: 'Ouro', marca: 'estrelas',
  cores: { corpo: '#ffc933', escuro: '#d18f0a', claro: '#fff3c4', coleira: '#7b4bd6', asa: '#e8a817', bico: '#fff3c4', pata: '#d18f0a', casco: '#b87708', borda: '#fff3c4' } };
const skinsDe = b => [...b.skins, ...SKINS_TERROR, SKIN_OURO];

function desenharCapa(c, frente, t, cor) {
  const l = frente ? 34 : 27;
  forma(c, cor, c => { c.moveTo(-17, -62); c.lineTo(17, -62); c.quadraticCurveTo(l + 4, -36, l + t * 7, -12); c.quadraticCurveTo(t * 8, -20, -l + t * 7, -12); c.quadraticCurveTo(-l - 4, -36, -17, -62); }, true);
}

// Acessórios. (0,0) é o centro da cabeça; "corpo" é desenhado nas costas.
const ACESSORIOS = [
  { id: 'laco', nome: 'Laço', preco: 400, cabeca(c) {
    for (const s of [-1, 1]) forma(c, '#ff4f8b', poligono(0, -24, s * 22, -38, s * 22, -12), true);
    forma(c, '#d92e6a', elipse(0, -25, 6));
  } },
  { id: 'bone', nome: 'Boné', preco: 900, cabeca(c, frente) {
    forma(c, '#3d5af1', c => { c.moveTo(-23, -14); c.bezierCurveTo(-22, -46, 22, -46, 23, -14); c.closePath(); }, true);
    if (frente) forma(c, '#2a41c4', elipse(0, -14, 27, 6));
    else forma(c, '#2a41c4', caixa(-12, -19, 24, 6, 3));
    forma(c, '#dcf045', elipse(0, -37, 3.5));
  } },
  { id: 'capacete', nome: 'Capacete', preco: 1200, cabeca(c, frente) {
    if (frente) for (const s of [-1, 1]) membro(c, '#3a3450', 3.5, s * 28, -4, s * 25, 12, s * 15, 21);
    const y = frente ? -17 : 14, casco = c => { c.moveTo(-31, -4); c.bezierCurveTo(-33, -44, 33, -44, 31, -4); c.quadraticCurveTo(0, y, -31, -4); c.closePath(); };
    forma(c, '#e5383b', casco, true);
    c.save(); c.beginPath(); casco(c); c.clip(); forma(c, '#fff', caixa(-6, -40, 12, 60, 0)); c.restore();
    for (const s of [-1, 1]) for (const [x, r] of [[13, .5], [21, .75]]) forma(c, '#8f1d2c', elipse(s * x, -22 + (x - 13) * .6, 2.6, 6.5, -s * r));
  } },
  { id: 'snorquel', nome: 'Snorquel', preco: 1500, cabeca(c, frente) {
    const s = frente ? 1 : -1; // o tubo fica do mesmo lado do bicho, visto de frente ou de costas
    membro(c, '#ff7a3d', 7, s * 33, 8, s * 35, -46); membro(c, '#fff', 7, s * 34.7, -34, s * 34.8, -39); forma(c, '#2a2038', elipse(s * 35, -49, 4.5, 2.5));
    if (!frente) { membro(c, '#2a2038', 6, -27, -5, 0, 1, 27, -5); return; }
    membro(c, '#ff7a3d', 6, 33, 8, 30, 20, 15, 17);
    for (const l of [-1, 1]) membro(c, '#2a2038', 6, l * 24, -6, l * 28, -7);
    forma(c, 'rgba(120,220,255,.34)', caixa(-24, -16, 48, 21, 10)); c.strokeStyle = '#ff7a3d'; c.lineWidth = 4.5; c.beginPath(); caixa(-24, -16, 48, 21, 10)(c); c.stroke();
    membro(c, 'rgba(255,255,255,.85)', 3, -18, -7, -13, -12);
  } },
  { id: 'palha', nome: 'Chapéu de palha', preco: 2000, cabeca(c) {
    forma(c, '#e8b84a', elipse(0, -17, 40, 9), true);
    forma(c, '#f6cf6d', c => { c.moveTo(-21, -18); c.bezierCurveTo(-20, -46, 20, -46, 21, -18); c.closePath(); }, true);
    forma(c, '#e5383b', caixa(-21, -25, 42, 7, 2));
  } },
  { id: 'capa', nome: 'Capa de herói', preco: 3600, corpo: (c, frente, t) => desenharCapa(c, frente, t, '#e5383b') },
  { id: 'coroa', nome: 'Coroa', preco: 6500, cabeca(c) {
    forma(c, '#ffc928', poligono(-20, -16, -24, -42, -11, -31, 0, -48, 11, -31, 24, -42, 20, -16), true);
    for (const x of [-11, 0, 11]) forma(c, x ? '#3d5af1' : '#e5383b', elipse(x, -22, 3.2));
  } },
  // Prêmios do álbum (js/conquistas.js): não têm preço nem vêm em pacote. conquista: a figurinha que libera.
  { id: 'explorador', nome: 'Chapéu de explorador', conquista: 'volta', cabeca(c) {
    forma(c, '#a9793f', elipse(0, -16, 36, 9), true);
    forma(c, '#cf9d5a', c => { c.moveTo(-23, -17); c.bezierCurveTo(-24, -50, -8, -48, 0, -42); c.bezierCurveTo(8, -48, 24, -50, 23, -17); c.closePath(); }, true);
    forma(c, '#5b3a24', caixa(-23, -25, 46, 7, 2)); membro(c, '#12a594', 5, 17, -24, 25, -36, 24, -52);
  } },
  { id: 'louros', nome: 'Coroa de louros', conquista: 'maratona', cabeca(c) {
    membro(c, '#2f7d3f', 4, -27, -4, 0, -36, 27, -4);
    for (const s of [-1, 1]) for (const [x, y, r] of [[28, -8, .2], [23, -18, .6], [15, -26, 1], [5, -30, 1.35]]) { forma(c, '#4fbf5f', elipse(s * x, y - 3, 4.6, 10, s * r)); forma(c, '#2f9e4b', elipse(s * (x - 3), y + 3, 3.6, 7, s * (r + .5))); }
    forma(c, '#ffd23f', elipse(0, -30, 5.5));
  } },
  { id: 'bruxo', nome: 'Chapéu de bruxo', conquista: 'coragem', cabeca(c) {
    forma(c, '#3b2a78', elipse(0, -17, 39, 9), true);
    forma(c, '#5a3fb0', c => { c.moveTo(-22, -18); c.quadraticCurveTo(-10, -48, 4, -76); c.quadraticCurveTo(12, -80, 24, -66); c.quadraticCurveTo(10, -62, 22, -18); c.closePath(); }, true);
    forma(c, '#a5e65f', caixa(-21, -26, 42, 7, 2)); for (const [x, y, r] of [[-5, -38, 3.4], [7, -52, 2.8]]) forma(c, '#ffd23f', elipse(x, y, r));
  } },
  { id: 'faixa', nome: 'Faixa ninja', conquista: 'intocavel', cabeca(c, frente) {
    const s = frente ? 1 : -1;
    membro(c, '#b3202a', 6, s * 25, -13, s * 40, -14, s * 46, 2); membro(c, '#e5383b', 6, s * 25, -14, s * 40, -24, s * 50, -14);
    membro(c, '#e5383b', 9, -25, -13, 0, -20, 25, -13); if (frente) { forma(c, '#e6e9f5', caixa(-10, -22, 20, 9, 3)); forma(c, '#8f9ab8', elipse(0, -17.5, 2.6)); }
  } }
];

// Roupas trocam as cores do corpo (a cabeça continua a do bicho) e podem ser usadas junto com um acessório.
// detalhe: por cima do corpo. cabeca: por cima da cabeça. fechada: não cabe chapéu junto.
const ROUPAS = [
  { id: 'mergulhador', nome: 'Mergulhador', preco: 4500, pe: 14,
    cores: { corpo: '#2b3a5c', escuro: '#1d2843', claro: '#3d5180', pata: '#ffd23f', asa: '#1d2843', bico: '#ffd23f', coleira: '#ffd23f' },
    detalhe(c, frente, b) {
      if (frente) { for (const s of [-1, 1]) membro(c, '#ffd23f', 4, s * 15, -58, s * 12, -34); forma(c, '#ffd23f', caixa(-20, -36, 40, 6, 2)); forma(c, '#c8ccda', caixa(-5, -38, 10, 10, 2)); return; }
      if (b.corpo === 'tartaruga') return; // o casco já ocupa as costas
      forma(c, '#1a2238', caixa(-20, -42, 40, 6, 2));
      for (const s of [-1, 1]) { forma(c, '#ffb52e', caixa(s * 9 - 8, -58, 16, 38, 8), true); forma(c, '#fff', caixa(s * 9 - 8, -46, 16, 5, 0)); }
      forma(c, '#c8ccda', caixa(-13, -63, 26, 5, 2));
    } },
  { id: 'astronauta', nome: 'Astronauta', preco: 8000, pe: 11, fechada: true,
    cores: { corpo: '#f3f5fb', escuro: '#c3cade', claro: '#ffffff', pata: '#8f9ab8', asa: '#dfe4f1', bico: '#8f9ab8', coleira: '#ff7a3d' },
    detalhe(c, frente, b) {
      if (frente) { forma(c, '#c3cade', caixa(-15, -49, 30, 17, 4)); forma(c, '#e5383b', elipse(-9, -44, 2.8)); forma(c, '#3fae66', elipse(-1, -44, 2.8)); forma(c, '#3d5af1', caixa(5, -47, 7, 6, 1)); forma(c, '#8f9ab8', caixa(-11, -38, 22, 3, 1)); return; }
      if (b.corpo === 'tartaruga') return;
      forma(c, '#dfe4f1', caixa(-20, -61, 40, 38, 7), true); forma(c, '#ff7a3d', caixa(-20, -45, 40, 5, 0)); for (const s of [-1, 1]) forma(c, '#8f9ab8', elipse(s * 9, -33, 4)); forma(c, '#3d5af1', caixa(-6, -56, 12, 7, 2));
    },
    cabeca(c, frente, b) {
      // O vidro cresce para caber a orelha de cada bicho.
      const [y, rx, ry] = { longa: [-25, 44, 57], morcego: [-14, 56, 48] }[b.orelha] || [-12, 42, 45];
      forma(c, 'rgba(190,230,255,.2)', elipse(0, y, rx, ry)); c.strokeStyle = '#fff'; c.lineWidth = 4.5; c.beginPath(); c.ellipse(0, y, rx, ry, 0, 0, TAU); c.stroke();
      const s = frente ? -1 : 1; membro(c, 'rgba(255,255,255,.85)', 5, s * rx * .74, y - ry * .2, s * rx * .68, y - ry * .55, s * rx * .38, y - ry * .74);
      forma(c, '#dfe4f1', caixa(-28, 21, 56, 11, 5), true); forma(c, '#ff7a3d', caixa(-28, 25, 56, 3.5, 0));
    } }
];

/*
  Esqueleto único para todos os bichos.
  pose: passo (fase da corrida), correndo, rabo, abaixado 0..1, estica, noAr, pisca, tonto
*/
// Casco da tartaruga: atrás do corpo quando ela está de frente, por cima quando está de costas.
function desenharCasco(c, b, frente, sobe) {
  const k = b.cores, casco = k.casco || k.escuro, borda = k.borda || k.claro;
  c.save(); c.translate(0, -43 - sobe);
  forma(c, borda, elipse(0, 0, 37, 34), true);
  if (!frente) {
    forma(c, casco, elipse(0, -1, 31, 28), true);
    if (b.estampa === 'melancia') for (const x of [-20, -7, 7, 20]) membro(c, '#1f7a45', 5, x * .5, -24, x * 1.25, -1, x * .5, 22);
    else {
      const p = []; for (let i = 0; i < 6; i++) p.push(Math.cos(i * TAU / 6) * 14, Math.sin(i * TAU / 6) * 13 - 1);
      for (let i = 0; i < 6; i++) membro(c, borda, 2.6, p[i * 2], p[i * 2 + 1], p[i * 2] * 1.95, (p[i * 2 + 1] + 1) * 1.95 - 1);
      c.beginPath(); poligono(...p)(c); c.lineJoin = 'round'; c.stroke();
    }
  }
  c.restore();
}
// Focinho da morsa, por cima da coleira porque as presas passam dela.
function desenharBigode(c, b, p) {
  const k = b.cores;
  if (p.tonto) forma(c, '#ff6f7d', elipse(0, 21, 6, 7));
  for (const s of [-1, 1]) forma(c, '#fffaf0', c => { c.moveTo(s * 4, 14); c.lineTo(s * 13, 14); c.quadraticCurveTo(s * 14, 34, s * 8, 45); c.quadraticCurveTo(s * 4, 32, s * 4, 14); });
  for (const s of [-1, 1]) {
    for (const [y, dy] of [[8, -3], [13, 1], [18, 5]]) membro(c, k.escuro, 1.8, s * 17, y, s * 32, y + dy);
    forma(c, k.claro, elipse(s * 9.5, 12, 12.5, 10));
    for (const [x, y] of [[8, 10], [14, 9], [11, 15]]) forma(c, k.escuro, elipse(s * x, y, 1.4));
  }
  forma(c, TINTA, elipse(0, 4, b.nariz, b.nariz * .75));
}

function desenharBicho(c, b, pose, frente, acessorio, roupa) {
  const k = b.cores, r = roupa ? { ...k, ...roupa.cores } : k, // k: cabeça e rabo; r: corpo vestido
    p = pose, a = p.abaixado || 0, q = p.estica || 0;
  const corre = p.correndo ? 1 : 0;
  const sobe = b.veu ? 9 + (p.rabo || 0) * 3 : corre ? Math.abs(Math.sin(p.passo)) * 4 : 0;
  c.save();
  if (b.veu) c.globalAlpha *= .94;
  c.scale((1 + a * .2) * (1 - q * .5), (1 - a * .5) * (1 + q));

  const ave = b.corpo === 'ave', morsa = b.corpo === 'morsa', tarta = b.corpo === 'tartaruga', capi = b.corpo === 'capivara', grossa = b.magro ? 9 : 13;
  const perna = (x, fase, cor, pata) => {
    if (b.veu) return; // fantasma flutua
    const u = p.noAr ? 11 : corre ? Math.max(0, Math.sin(p.passo + fase)) * 15 : 0;
    membro(c, cor, ave ? 6 : grossa, x, -30 - sobe, x * 1.12, -6 - u);
    forma(c, pata, elipse(x * 1.14, -5 - u, roupa?.pe || 9, 6));
  };
  const rabo = () => { c.save(); c.translate(0, -sobe); RABOS[b.rabo](c, k, p.rabo || 0); c.restore(); };
  const capa = () => { if (b.capa) desenharCapa(c, frente, p.rabo || 0, b.capa); return acessorio?.corpo?.(c, frente, p.rabo || 0); };

  // As asas batem na corrida e abrem inteiras no ar.
  const asas = () => {
    const abre = p.noAr ? 1.75 + Math.sin(p.passo * 1.5) * .3 : corre ? .5 + Math.sin(p.passo) * .22 : .2;
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 19, -58 - sobe); c.rotate(-s * abre);
      forma(c, r.asa, elipse(s * 2, 19, 10, 24), true); forma(c, r.corpo, elipse(s * 2, 9, 9, 13));
      c.restore();
    }
  };

  const nadadeiras = () => { // braços da morsa, que balançam na corrida
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 25, -56 - sobe); c.rotate(-s * (p.noAr ? 1.3 : corre ? .5 + Math.sin(p.passo) * .25 : .3));
      forma(c, r.escuro, elipse(s * 2, 15, 9, 19), true); c.restore();
    }
  };

  if (frente) { rabo(); capa(); if (tarta) desenharCasco(c, b, true, sobe); }
  if (ave) { perna(-10, 0, r.bico, r.bico); perna(10, Math.PI, r.bico, r.bico); if (frente) asas(); }
  else { perna(-21, Math.PI, r.escuro, r.pata || r.escuro); perna(21, 0, r.escuro, r.pata || r.escuro); }
  if (b.veu) forma(c, r.corpo, c => { // lençol com a barra ondulando
    const y = -sobe, t = (p.rabo || 0) * 4;
    c.moveTo(-20, -62 + y); c.quadraticCurveTo(-29, -36 + y, -31, -8 + y + t);
    for (let i = 0; i < 4; i++) c.quadraticCurveTo(-23.5 + i * 15.5, (i % 2 ? 6 : -22) + y - t, -15.5 + i * 15.5, -8 + y + (i % 2 ? t : -t));
    c.quadraticCurveTo(29, -36 + y, 20, -62 + y); c.closePath();
  }, true);
  else forma(c, r.corpo, elipse(0, -42 - sobe, morsa ? 32 : capi ? 29 : b.magro ? 21 : 25, 27), true);
  if (frente) forma(c, r.claro, elipse(0, -38 - sobe, morsa ? 20 : tarta ? 18 : 14, tarta ? 20 : 17));
  if (frente && tarta) for (const y of [-48, -38, -28]) membro(c, r.escuro, 1.8, -13, y - sobe, 13, y - sobe);
  const daFrente = () => { perna(-12, 0, r.corpo, r.pata || r.claro); perna(12, Math.PI, r.corpo, r.pata || r.claro); };
  if (!frente && tarta) { daFrente(); desenharCasco(c, b, false, sobe); }
  if (!roupa) MARCAS_CORPO[b.marca]?.(c, k, frente);
  if (!ave) { if (frente || !tarta) daFrente(); }
  else if (!frente) asas();
  if (morsa) nadadeiras();
  if (roupa) { c.save(); c.translate(0, -sobe); roupa.detalhe(c, frente, b); c.restore(); }
  if (!frente) capa();

  c.save();
  c.translate(0, -80 - sobe * 1.5); c.rotate(p.cabeca || 0);
  const bal = corre ? Math.sin(p.passo * 2) : (p.orelha || 0), o = ORELHAS[b.orelha];
  o.atras?.(c, k, frente, bal);
  forma(c, k.corpo, capi ? caixa(-28, -27, 56, 51, 19) : elipse(0, 0, 28, 24), true);
  MARCAS[b.marca]?.(c, k, frente);
  o.frente?.(c, k, frente, bal);
  if (frente) {
    const z = b.olho || 1;
    if (!ave && !morsa && !capi) forma(c, k.claro, elipse(0, 9, ...b.focinho));
    for (const s of [-1, 1]) {
      c.save(); if (capi) c.translate(s * 6, -7); // olhos altos e afastados, por causa do focinho
      if (p.tonto) { membro(c, TINTA, 3.5, s * 11 - 5, -8, s * 11 + 5, 2); membro(c, TINTA, 3.5, s * 11 + 5, -8, s * 11 - 5, 2); }
      else if (b.olhos) { forma(c, '#17102b', elipse(s * 11, -3, 8, p.pisca ? 2 : 9)); if (!p.pisca) forma(c, b.olhos, elipse(s * 10.5, -2, 2.8)); }
      else if (p.pisca) membro(c, TINTA, 3.5, s * 11 - 6, -2, s * 11, 1, s * 11 + 6, -2);
      else { 
        forma(c, '#fff', elipse(s * 11, -3, 7 * z, 8 * z)); forma(c, b.iris || TINTA, elipse(s * 10, -2, 4.2, 5.6)); if (b.iris) forma(c, TINTA, elipse(s * 10, -2, 1.8, 4)); forma(c, '#fff', elipse(s * 10 + 1.6, -4.2, 1.5));
        if (b.palpebra) forma(c, k.escuro, c => { c.ellipse(s * 11, -3, 7.4 * z, 8.4 * z, s * .22, Math.PI, TAU); c.closePath(); });
      }
      c.restore();
    }
    if (ave) {
      if (p.tonto) forma(c, '#ff6f7d', elipse(0, 19, 4, 6));
      forma(c, k.bico, c => { c.moveTo(-9, 3); c.quadraticCurveTo(0, -7, 9, 3); c.quadraticCurveTo(8, 14, 0, 20); c.quadraticCurveTo(-8, 14, -9, 3); }, true);
      for (const s of [-1, 1]) forma(c, TINTA, elipse(s * 3, 2, 1.2));
    } else if (capi) { // focinho quadradão, com as narinas lá em cima
      forma(c, k.claro, caixa(-20, -5, 40, 29, 12), true); for (const s of [-1, 1]) forma(c, TINTA, elipse(s * 9, 2, 3.4, 2.4, s * .5));
    } else if (tarta) for (const s of [-1, 1]) forma(c, TINTA, elipse(s * 3, 5, 1.3));
    else if (!morsa) forma(c, TINTA, elipse(0, 5, b.nariz, b.nariz * .8));
    if (morsa) { /* o focinho vem depois da coleira */ }
    else if (b.dente === 'presas') { if (!p.tonto && !ave) for (const s of [-1, 1]) forma(c, '#fff', poligono(s * 7, 11, s * 3, 11, s * 5, 19)); }
    else if (b.dente && !p.tonto && !ave) forma(c, '#fff', b.id === 'coelho' ? caixa(-3.5, 11, 7, 7, 1.5) : poligono(3, 11, 8, 11, 5.5, 17));
    if (ave || morsa) { /* o bico e o bigode já são a boca */ }
    else if (b.lingua || p.tonto) forma(c, '#ff6f7d', caixa(-4, 13, 8, 12, 4));
    else if (tarta) membro(c, TINTA, 2.2, -9, 10, 0, 16, 9, 10);
    else if (capi) membro(c, TINTA, 2.2, -8, 12, 0, 17, 8, 12);
    else { membro(c, TINTA, 2, 0, 7, -2, 12, -6, 10); membro(c, TINTA, 2, 0, 7, 2, 12, 6, 10); }
  }
  if (b.capa) for (const s of [-1, 1]) forma(c, b.capa, poligono(s * 12, 26, s * 33, 4, s * 27, 30));
  forma(c, r.coleira, caixa(-19, 20, 38, 8, 4));
  if (frente && !roupa) forma(c, '#ffd23f', elipse(0, 30, 5));
  if (morsa && frente) desenharBigode(c, b, p);
  acessorio?.cabeca?.(c, frente);
  roupa?.cabeca?.(c, frente, b);
  c.restore();
  if (!frente) rabo();
  c.restore();
}
