const { test, assert } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path');
const raiz = path.join(__dirname, '..'), ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const html = ler('200.html'), sw = ler('sw.js'), docker = ler('servidor/jogo.Dockerfile');
const guardados = eval(sw.match(/ARQUIVOS = (\[[^\]]+\])/)[1]);

test('tudo o que a página carrega abre sem internet', () => {
  const usados = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(usados.length > 8);
  for (const u of usados) assert.ok(guardados.includes(u), `${u} falta em sw.js`);
  for (const g of guardados) assert.ok(fs.existsSync(path.join(raiz, g)), `${g} não existe`);
});
test('ícones do manifesto existem e têm o tamanho declarado', () => {
  const m = JSON.parse(ler('manifest.json'));
  assert.ok(m.icons.some(i => i.purpose === 'maskable') && m.icons.some(i => i.sizes === '192x192'));
  for (const i of [...m.icons, { src: 'icones/apple-180.png', sizes: '180x180' }]) {
    const b = fs.readFileSync(path.join(raiz, i.src));
    assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes, i.src);
  }
});
test('o servidor entrega os arquivos do aplicativo', () => {
  for (const f of new Set([...guardados, 'sw.js', 'icones/x'].map(g => g.split('/')[0]))) assert.match(docker, new RegExp(`COPY [^\\n]*\\b${f.replace('.', '\\.')}`), f);
});
