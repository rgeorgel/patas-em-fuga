// Testa a API de verdade, com o banco. Use ./testes/rodar.sh, que sobe um ambiente separado e o apaga no fim.
const test = require('node:test'), assert = require('node:assert'), { execFileSync } = require('node:child_process');
const URL = process.env.API_URL, ORIGEM = 'https://patas.surge.sh';
const sql = c => execFileSync('docker', ['compose', '-p', 'patas-teste', 'exec', '-T', 'postgres', 'psql', '-U', 'patas', '-d', 'patas', '-tAc', c], { encoding: 'utf8' }).trim();
const pedir = async (caminho, corpo, ip = '1.1.1.1', metodo = corpo === undefined ? 'GET' : 'POST') => {
  const r = await fetch(URL + caminho, { method: metodo, headers: { Origin: ORIGEM, 'X-Forwarded-For': ip, ...(corpo && { 'Content-Type': 'application/json' }) }, body: corpo ? JSON.stringify(corpo) : undefined });
  return { codigo: r.status, cors: r.headers.get('access-control-allow-origin'), dados: await r.json().catch(() => null) };
};
const comecar = async c => (await pedir(`/ranking/${c}/partidas`, null)).dados.partida;
// Finge que a partida começou há uma hora.
const antiga = async c => { const p = await comecar(c); sql(`update partidas set inicio = now() - interval '1 hour' where id = '${p}'`); return p; };
const marca = (partida, mais) => ({ partida, jogador: crypto.randomUUID(), apelido: 'Zé Ágil', bicho: 'gato', metros: 30, ...mais });

test('saúde e lista vazia', async () => {
  for (const c of ['/health', '/health/live']) assert.equal((await pedir(c)).codigo, 200);
  const r = await pedir('/ranking/rua');
  assert.deepEqual([r.codigo, r.dados, r.cors], [200, [], ORIGEM]);
  assert.equal((await pedir('/ranking/lua')).codigo, 404);
});
test('guarda só a melhor marca de cada jogador', async () => {
  const jogador = crypto.randomUUID();
  let r;
  for (const metros of [500, 900, 300]) r = await pedir('/ranking/rua', marca(await antiga('rua'), { jogador, metros }));
  assert.deepEqual(r.dados, { posicao: 1, metros: 900, top: [{ apelido: 'Zé Ágil', bicho: 'gato', metros: 900 }] });
  assert.deepEqual((await pedir('/ranking/sala')).dados, [], 'cada cenário tem a sua lista');
});
test('mostra dez, em ordem, e o empate fica com quem chegou antes', async () => {
  for (let i = 1; i <= 12; i++) await pedir('/ranking/mar', marca(await antiga('mar'), { metros: i * 100, apelido: 'J' + i }));
  const r = await pedir('/ranking/mar', marca(await antiga('mar'), { metros: 1200, apelido: 'Empate' }));
  assert.equal(r.dados.posicao, 2);
  assert.deepEqual(r.dados.top.map(l => l.apelido), ['J12', 'Empate', 'J11', 'J10', 'J9', 'J8', 'J7', 'J6', 'J5', 'J4']);
});
test('recusa distância impossível, partida repetida, inventada ou de outro cenário', async () => {
  const c = '/ranking/telhado';
  assert.equal((await pedir(c, marca(await comecar('telhado'), { metros: 5000 }))).codigo, 422);
  const p = await comecar('telhado');
  assert.equal((await pedir(c, marca(p))).codigo, 200);
  assert.equal((await pedir(c, marca(p))).codigo, 409);
  assert.equal((await pedir(c, marca(crypto.randomUUID()))).codigo, 409);
  assert.equal((await pedir(c, marca(await comecar('rua')))).codigo, 409);
});
test('recusa dados inválidos sem gastar a partida', async () => {
  const p = await comecar('castelo'), c = '/ranking/castelo';
  for (const ruim of [{ apelido: 'a' }, { apelido: '<b>oi</b>' }, { apelido: 'x'.repeat(13) }, { apelido: null }, { apelido: "a';--" }, { bicho: 'dragao' }, { bicho: null }, { metros: 0 }, { metros: 1e6 }, { metros: 'x' }])
    assert.equal((await pedir(c, marca(p, ruim))).codigo, 400, JSON.stringify(ruim));
  const r = await pedir(c, marca(p, { apelido: '  Ana   Bia ' }));
  assert.equal(r.dados.top[0].apelido, 'Ana Bia');
});
test('só os endereços do jogo podem usar pelo navegador', async () => {
  const r = await fetch(URL + '/ranking/rua', { headers: { Origin: 'https://outro.com' } });
  assert.equal(r.headers.get('access-control-allow-origin'), null);
});
test('limita os pedidos por IP', async () => {
  const codigos = (await Promise.all(Array.from({ length: 130 }, () => pedir('/ranking/rua', undefined, '9.9.9.9')))).map(r => r.codigo);
  assert.ok(codigos.includes(429));
  assert.equal((await pedir('/ranking/rua', undefined, '8.8.8.8')).codigo, 200);
});
