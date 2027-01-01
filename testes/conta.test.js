const { test, assert } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ler = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const { Conta } = vm.runInNewContext(ler('nativo.js') + ler('ranking.js') + ler('conta.js') + ';({ Conta })', { location: { hostname: 'x' }, crypto });
const novo = mais => ({ ...Conta.vazio(), ...mais }), resposta = mais => ({ outros: 0, itens: {}, marcas: {}, enviados: {}, uso: null, ...mais });

test('progresso antigo continua com o mesmo saldo e os mesmos itens', () => {
  const s = Conta.migrar(novo({ petiscos: 370, meus: ['gato:tigre', 'laco'] }));
  assert.equal(Conta.saldo(s), 370); assert.ok(Conta.tem(s, 'laco') && !Conta.tem(s, 'coroa') && !Conta.tem(s, 'toString'));
  assert.equal(Conta.saldo(Conta.migrar(s)), 370, 'migrar de novo não muda nada');
});
test('comprar desconta, e o mesmo item em dois aparelhos custa uma vez', () => {
  const s = novo({ ganhos: 1000, itens: { laco: 400 } }); assert.equal(Conta.saldo(s), 600);
  for (let i = 0; i < 2; i++) Conta.unir(s, resposta({ outros: 700, itens: { laco: 400, bone: 900 } }), false, true);
  assert.equal(Conta.saldo(s), 400);
  s.itens.coroa = 6500; assert.equal(Conta.saldo(s), 0, 'nunca fica negativo');
});
test('recordes ficam com o maior dos dois lados', () => {
  const s = novo({ recordes: { 'gato:rua': 500, 'gato:mar': 90 } });
  Conta.unir(s, resposta({ marcas: { 'gato:rua': 300, 'gato:mar': 800 } }), false, true);
  assert.deepEqual({ ...s.recordes }, { 'gato:rua': 500, 'gato:mar': 800 });
});
test('a roupa de outro aparelho chega, mas não desfaz uma troca feita aqui nem muda no meio da corrida', () => {
  const la = resposta({ uso: { bicho: 'raposa', cenario: 'mar', usando: null, roupa: 'astronauta', skins: { raposa: 'artica' } } });
  const igual = mais => { const s = novo(mais); s.usoEnviado = JSON.stringify(Conta.uso(s)); return s; };
  let s = igual({ usando: 'laco' }); Conta.unir(s, la, false, true);
  assert.deepEqual([s.bicho, s.cenario, s.usando, s.roupa, s.skins.raposa], ['raposa', 'mar', null, 'astronauta', 'artica']);
  s = igual(); Conta.unir(s, la, false, false); assert.equal(s.bicho, 'gato');
  s = igual(); s.bicho = 'morsa'; Conta.unir(s, la, false, true); assert.equal(s.bicho, 'morsa');
});
test('quem já tinha conta antes da casinha não desfaz a escolha de outro aparelho', () => {
  const antes = novo({ usoEnviado: JSON.stringify({ bicho: 'gato', cenario: 'rua', usando: null, roupa: null, skins: {} }) }), s = Conta.migrar(antes);
  assert.equal(s.usoEnviado, JSON.stringify(Conta.uso(s)));
  Conta.unir(s, resposta({ uso: { bicho: 'morsa', cenario: 'mar', usando: null, roupa: null, skins: {}, casa: { sofa: 'lareira' } } }), false, true);
  assert.equal(s.bicho, 'morsa'); assert.equal(s.casa.sofa, 'lareira');
  Conta.unir(s, resposta({ uso: { bicho: 'gato', cenario: 'rua', usando: null, roupa: null, skins: {}, casa: null } }), false, true); // enviado por uma versão antiga
  assert.equal(s.casa.sofa, 'lareira');
});
