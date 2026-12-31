const { test, assert, CENARIOS } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { TEMAS, FORMA, ESCALAS, notasDoPasso } = require('../js/musica.js');

test('todo cenário tem a sua música, bem formada', () => {
  assert.deepEqual(Object.keys(TEMAS).sort(), Object.keys(CENARIOS).sort());
  for (const [id, t] of Object.entries(TEMAS)) {
    assert.ok(ESCALAS[t.escala], id); for (const l of ['baixo', 'arpejo']) assert.match(t[l], /^[0-4.]{8}$/, `${id} ${l}`);
    for (const l of ['bumbo', 'caixa', 'prato']) assert.match(t[l], /^([x.]{8})?$/, `${id} ${l}`);
    for (const p of [t.A, t.B]) {
      assert.equal(p.acordes.length, 4); assert.equal(p.melodia.length, 4);
      p.melodia.forEach((m, i) => { assert.match(m, /^[0-9a-e.]{8}$/, `${id} ${m}`); assert.ok([0, 2, 4].includes((parseInt(m[0], 36) - p.acordes[i] + 14) % 7), `${id}: ${m} começa fora do acorde`); });
    }
  }
});
test('as notas ficam numa altura que o celular toca', () => {
  for (const [id, t] of Object.entries(TEMAS)) for (let p = 0; p < FORMA.length * 32; p++) for (const n of notasDoPasso(t, p))
    if (n.midi !== undefined) assert.ok(n.midi >= 28 && n.midi <= 96, `${id} passo ${p}: ${n.midi}`);
});
// Áudio de mentira: conta as notas marcadas e recusa horários e volumes inválidos.
function palco() {
  const inicios = [], par = () => new Proxy({}, { get: (_, p) => p === 'value' ? 0 : (...a) => { a.forEach(v => assert.ok(Number.isFinite(v))); if (p === 'exponentialRampToValueAtTime') assert.ok(a[0] > 0); }, set: () => true });
  const no = () => ({ gain: par(), frequency: par(), connect: x => x, disconnect() {}, start: t => inicios.push(t), stop: t => assert.ok(t > inicios.at(-1)) });
  const ctx = { state: 'running', currentTime: 0, sampleRate: 8000, destination: {}, createGain: no, createOscillator: no, createBufferSource: no, createBiquadFilter: no, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  const Som = { ctx, mudo: false }, Musica = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/musica.js'), 'utf8') + ';Musica', { Som, setTimeout: f => f() });
  return { ctx, Som, Musica, inicios };
}
test('toca sem buracos, para, volta de onde parou e respeita o botão de som', () => {
  const { ctx, Som, Musica, inicios } = palco();
  for (const id of Object.keys(TEMAS)) for (let i = 0; i < 300; i++) { ctx.currentTime += 1 / 60; Musica.tocar(id, 1.2); assert.ok(Musica.proximo > ctx.currentTime); }
  assert.ok(inicios.length > 300);
  const p = Musica.passo; Musica.parar(); assert.equal(Musica.saida, null); Musica.tocar('espaco'); assert.ok(Musica.passo >= p);
  Musica.recomecar(); assert.equal(Musica.passo, 0);
  const n = inicios.length; Som.mudo = true; Musica.tocar('rua'); Som.mudo = false; Musica.ligada = false; Musica.tocar('rua'); assert.equal(inicios.length, n);
  ctx.currentTime += 60; Musica.ligada = true; Musica.tocar('rua'); assert.ok(inicios.length - n < 12, 'depois de uma parada não despeja notas atrasadas');
});
