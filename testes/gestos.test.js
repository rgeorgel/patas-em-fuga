const test = require('node:test'), assert = require('node:assert');
const { Gestos } = require('../js/gestos.js');
// Percorre pontos [x, y, pausa opcional em ms], com um evento a cada 8 ms e 8 px.
function deslizar(pontos, soltar = true) {
  const g = new Gestos(), acoes = []; let [x, y] = pontos[0], t = 0; g.desce(1, x, y, t);
  for (const [ax, ay, pausa] of pontos.slice(1)) {
    const n = Math.ceil(Math.hypot(ax - x, ay - y) / 8), bx = x, by = y;
    for (let i = 1; i <= n; i++) { x = bx + (ax - bx) * i / n; y = by + (ay - by) * i / n; const a = g.move(1, x, y, t += 8); if (a) acoes.push(a); }
    t += pausa || 0;
  }
  if (soltar) { const a = g.sobe(1, x, y, t + 8); if (a) acoes.push(a); }
  return acoes;
}
test('cada direção vale uma ação, mesmo num deslize longo', () => {
  assert.deepEqual(deslizar([[100, 300], [340, 310]]), ['direita']);
  assert.deepEqual(deslizar([[340, 300], [60, 280]]), ['esquerda']);
  assert.deepEqual(deslizar([[200, 500], [210, 200]]), ['pular']);
  assert.deepEqual(deslizar([[200, 200], [190, 480]]), ['abaixar']);
});
test('emenda ações sem soltar o dedo', () => {
  assert.deepEqual(deslizar([[100, 400], [170, 400], [175, 320]]), ['direita', 'pular']);
  assert.deepEqual(deslizar([[200, 400], [200, 320], [120, 320], [120, 400]]), ['pular', 'esquerda', 'abaixar']);
  assert.deepEqual(deslizar([[100, 400], [180, 400], [100, 400]]), ['direita', 'esquerda']);
});
test('o recuo natural do polegar não vira ação', () => {
  assert.deepEqual(deslizar([[200, 400], [200, 320], [202, 356]]), ['pular']);
  assert.deepEqual(deslizar([[100, 400], [180, 402], [145, 404]]), ['direita']);
});
test('parar o dedo libera repetir a mesma direção', () => {
  assert.deepEqual(deslizar([[100, 400], [150, 400, 160], [200, 400]]), ['direita', 'direita']);
});
test('dois toques usam o poder; um toque, toques lentos ou distantes, não', () => {
  const tocar = (...l) => { const g = new Gestos(); return l.map(([x, t], i) => { g.desce(i, x, 100, t); return g.sobe(i, x + 3, 100, t + 60); }); };
  assert.deepEqual(tocar([100, 0]), [null]);
  assert.deepEqual(tocar([100, 0], [110, 200]), [null, 'poder']);
  assert.deepEqual(tocar([100, 0], [110, 600]), [null, null]);
  assert.deepEqual(tocar([100, 0], [300, 200]), [null, null]);
  assert.deepEqual(tocar([100, 0], [100, 150], [100, 300]), [null, 'poder', null]);
});
test('dois dedos ao mesmo tempo não se atrapalham', () => {
  const g = new Gestos(); g.desce(1, 100, 400, 0); g.desce(2, 300, 400, 5);
  assert.equal(g.move(1, 140, 400, 20), 'direita'); assert.equal(g.move(2, 300, 360, 25), 'pular');
});
