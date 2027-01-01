const { test, assert, Corrida, CENARIOS, BICHOS } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const montar = mais => vm.runInNewContext(ler('nativo.js') + ler('viagem.js') + ler('revezamento.js') + ler('desafio.js') + ';Desafio', { Corrida, CENARIOS, BICHOS, URLSearchParams, URL, location: { origin: 'https://jogo', pathname: '/' }, navigator: {}, ...mais });
const app = Plugins => ({ Capacitor: { isNativePlatform: () => true, Plugins } });
const D = montar();

test('todo link feito pelo jogo é lido de volta igual', () => {
  for (const cenario of [...Object.keys(CENARIOS), 'viagem']) for (const bicho of [...BICHOS.map(b => b.id), 'trio']) for (const metros of [1, 812, 100000]) {
    const d = { cenario, bicho, metros }, u = new URL(D.link(d)); assert.deepEqual({ ...D.ler(u.search) }, d); assert.equal([...u.searchParams].length, 1);
  }
});
test('link estragado ou inventado é ignorado', () => {
  for (const v of ['', 'rua', 'rua-gato', 'rua-gato-0', 'rua-gato--5', 'rua-gato-1e5', 'rua-gato-100001', 'lua-gato-10', 'rua-dragao-10', 'constructor-gato-10', 'rua-gato-10<b>', 'rua-gato-10-x'])
    assert.equal(D.ler('?desafio=' + encodeURIComponent(v)), null, v);
  assert.equal(D.ler(''), null); assert.equal(D.ler('?outro=1'), null);
});
test('o convite diz a marca, e no aplicativo o link é o do site', () => {
  const d = { cenario: 'mar', bicho: 'morsa', metros: 640 };
  assert.match(D.texto(d), /640 m com Bigode.*https:\/\/jogo\/\?desafio=mar-morsa-640$/);
  assert.match(montar(app({})).link(d), /^https:\/\/patas\.georgel\.ca\/\?desafio=/);
});
test('compartilha do melhor jeito que o aparelho aceita', () => {
  const img = {}, share = () => {};
  assert.equal(D.jeito(img), null); assert.equal(montar({ navigator: { share } }).jeito(img), 'texto');
  assert.equal(montar({ navigator: { share, canShare: () => true } }).jeito(img), 'imagem'); assert.equal(montar({ navigator: { share, canShare: () => true } }).jeito(null), 'texto');
  assert.equal(montar(app({ Compartilhar: {} })).jeito(img), 'app'); assert.equal(montar(app({})).jeito(img), null, 'versão antiga do aplicativo');
});
