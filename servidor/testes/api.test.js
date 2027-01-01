// Testa a API de verdade, com o banco. Use ./testes/rodar.sh, que sobe um ambiente separado e o apaga no fim.
const test = require('node:test'), assert = require('node:assert'), { execFileSync } = require('node:child_process');
const URL = process.env.API_URL, ORIGEM = 'https://patas.surge.sh';
const sql = c => execFileSync('docker', ['exec', 'patas-teste-postgres-1', 'psql', '-U', 'patas', '-d', 'patas', '-tAc', c], { encoding: 'utf8' }).trim();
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

// Cada conta de teste vem de um IP: criar e entrar têm limite por minuto.
let ips = 0;
const comToken = async (caminho, corpo, token) => {
  const r = await fetch(URL + caminho, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '7.7.7.7', ...(token && { Authorization: 'Bearer ' + token }) }, body: JSON.stringify(corpo) });
  return { codigo: r.status, dados: await r.json().catch(() => null) };
};
const criar = (nome, mais) => pedir('/conta/criar', { nome, email: `${nome}@teste.com`, senha: 'senha-boa-1', ...mais }, `10.0.0.${++ips}`);
const entrar = (quem, senha) => pedir('/conta/entrar', { quem, senha }, `10.0.1.${++ips}`);
const vazio = mais => ({ aparelho: crypto.randomUUID(), ganhos: 0, itens: {}, marcas: {}, ...mais });

test('cria conta, entra por usuário ou email e guarda só hashes', async () => {
  const r = await criar('Bidu', { email: 'Bidu@Teste.com' });
  assert.equal(r.codigo, 200); assert.equal(r.dados.nome, 'Bidu');
  for (const quem of ['bidu', ' BIDU ', 'bidu@TESTE.com']) assert.equal((await entrar(quem, 'senha-boa-1')).dados.jogador, r.dados.jogador, quem);
  const errada = await entrar('bidu', 'senha-errada'), ninguem = await entrar('fantasma9', 'senha-errada');
  assert.deepEqual([errada.codigo, errada.dados], [401, ninguem.dados], 'não conta se o usuário existe');
  const banco = sql("select senha from contas where chave = 'bidu'") + sql('select token from sessoes');
  assert.ok(!banco.includes('senha-boa-1') && !banco.toLowerCase().includes(r.dados.token.toLowerCase()));
});
test('recusa usuário ou email repetido e dados ruins', async () => {
  await criar('Rex');
  assert.match((await criar('rEX', { email: 'a@b.co' })).dados.erro, /usuário já existe/);
  assert.match((await criar('Rex2', { email: 'REX@teste.com' })).dados.erro, /email já tem/);
  for (const ruim of [{ nome: 'ab' }, { nome: 'a b c' }, { nome: '<b>x' }, { nome: null }, { email: 'x' }, { email: 'a@b' }, { email: null }, { senha: 'curta' }, { senha: null }, { senha: 'x'.repeat(101) }])
    assert.equal((await criar('Novo', ruim)).codigo, 400, JSON.stringify(ruim));
});
test('junta o progresso de dois aparelhos sem contar duas vezes', async () => {
  const { token } = (await criar('Mimi')).dados, a = vazio({ ganhos: 5000, itens: { 'gato:tigre': 4500 }, marcas: { 'gato:rua': 700, 'dragao:lua': 9 } });
  const uso = { bicho: 'gato', cenario: 'mar', usando: null, roupa: null, skins: { gato: 'tigre' }, casa: { sofa: 'lareira', tapete: null } };
  await comToken('/conta/progresso', { ...a, uso }, token);
  let r = await comToken('/conta/progresso', a, token);
  assert.deepEqual(r.dados, { outros: 0, itens: { 'gato:tigre': 4500 }, marcas: { 'gato:rua': 700 }, enviados: {}, uso, compras: [] });
  // O outro aparelho comprou o mesmo item por outro preço e correu menos.
  const b = vazio({ ganhos: 300, itens: { 'gato:tigre': 9, laco: 400 }, marcas: { 'gato:rua': 200, 'gato:mar': 50 } });
  r = await comToken('/conta/progresso', b, token);
  assert.deepEqual([r.dados.outros, r.dados.itens, r.dados.marcas], [5000, { 'gato:tigre': 4500, laco: 400 }, { 'gato:rua': 700, 'gato:mar': 50 }]);
  assert.equal((await comToken('/conta/progresso', { ...a, ganhos: 10 }, token)).dados.outros, 300);
  assert.equal((await comToken('/conta/progresso', { ...b }, token)).dados.outros, 5000, 'um envio atrasado não apaga ganhos');
});
test('progresso só com sessão válida, e só dados que fazem sentido', async () => {
  const { token } = (await criar('Tobi')).dados;
  for (const t of [undefined, 'x', 'A'.repeat(64)]) assert.equal((await comToken('/conta/progresso', vazio(), t)).codigo, 401);
  for (const ruim of [{ ganhos: -1 }, { ganhos: 2e8 }, { itens: { 'A;': 1 } }, { itens: { laco: -5 } }, { uso: { bicho: '<b>' } }, { uso: { skins: { gato: 'X X' } } }, { uso: { casa: { sofa: '<b>' } } }])
    assert.equal((await comToken('/conta/progresso', vazio(ruim), token)).codigo, 400, JSON.stringify(ruim));
  assert.equal((await comToken('/conta/sair', {}, token)).codigo, 200);
  assert.equal((await comToken('/conta/progresso', vazio(), token)).codigo, 401);
});
test('o revezamento tem ranking e recorde só dele', async () => {
  const p = await antiga('mar-trio'), jogador = crypto.randomUUID();
  assert.equal((await pedir('/ranking/mar', marca(p, { jogador, apelido: 'Trio' }))).codigo, 409, 'partida de um não vale no outro');
  assert.equal((await pedir('/ranking/mar-trio', marca(p, { jogador, apelido: 'Trio', metros: 700 }))).codigo, 200);
  assert.deepEqual((await pedir('/ranking/mar-trio')).dados.map(l => l.apelido), ['Trio']);
  assert.ok(!(await pedir('/ranking/mar')).dados.some(l => l.apelido === 'Trio'));
  for (const ruim of ['lua-trio', '-trio', 'trio', 'mar-trio-trio', 'mar-dupla']) assert.equal((await pedir('/ranking/' + ruim)).codigo, 404, ruim);
  const { token } = (await criar('Trinca')).dados, r = await comToken('/conta/progresso', vazio({ marcas: { 'trio:mar': 700, 'trio:lua': 5 } }), token);
  assert.deepEqual(r.dados.marcas, { 'trio:mar': 700 });
});
test('a conta leva as marcas do aparelho, e ninguém mais usa o nome dela no ranking', async () => {
  const jogador = crypto.randomUUID();
  await pedir('/ranking/espaco', marca(await antiga('espaco'), { jogador, apelido: 'Antes', metros: 900 }));
  const c = (await criar('Luna', { jogador })).dados; assert.equal(c.jogador, jogador);
  assert.equal((await pedir('/ranking/espaco')).dados[0].apelido, 'Luna');
  assert.deepEqual((await comToken('/conta/progresso', vazio(), c.token)).dados.enviados, { espaco: 900 });
  const p = await antiga('espaco'), r = await pedir('/ranking/espaco', marca(p, { apelido: 'LUNA' }));
  assert.equal(r.codigo, 400); assert.match(r.dados.erro, /é de uma conta/);
  assert.equal((await pedir('/ranking/espaco', marca(p, { apelido: 'Luna', jogador }))).codigo, 200);
  assert.notEqual((await criar('Lino', { jogador })).dados.jogador, jogador, 'número já usado por outra conta');
});
test('freia quem tenta adivinhar a senha', async () => {
  await criar('Alvo');
  const codigos = []; for (let i = 0; i < 11; i++) codigos.push((await entrar('alvo', 'tentativa-' + i)).codigo);
  assert.deepEqual([codigos[9], codigos[10]], [401, 429]);
  const doMesmo = (await Promise.all(Array.from({ length: 12 }, (_, i) => pedir('/conta/entrar', { quem: 'q' + i, senha: 'x' }, '6.6.6.6')))).map(r => r.codigo);
  assert.ok(doMesmo.includes(429));
});
test('o navegador pode mandar a sessão', async () => {
  const r = await fetch(URL + '/conta/progresso', { method: 'OPTIONS', headers: { Origin: ORIGEM, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
  assert.match(r.headers.get('access-control-allow-headers') || '', /authorization/i);
});

// Lê o código na caixa de email falsa (Mailpit).
const emails = async para => (await (await fetch(`${process.env.MAILPIT_URL}/api/v1/search?query=${encodeURIComponent('to:' + para)}`)).json()).messages;
async function codigoDe(para, quantos = 1) {
  for (let i = 0; i < 50; i++) {
    const l = await emails(para);
    if (l.length >= quantos) return (await (await fetch(`${process.env.MAILPIT_URL}/api/v1/message/${l[0].ID}`)).json()).Text.match(/^(\d{4} \d{4})\s*$/m)[1];
    await new Promise(r => setTimeout(r, 100));
  }
  assert.fail('o email não chegou');
}
const esqueci = email => pedir('/conta/esqueci', { email }, `10.0.2.${++ips}`);
const trocar = (email, codigo, senha = 'senha-nova-2') => pedir('/conta/nova-senha', { email, codigo, senha }, `10.0.3.${++ips}`);

test('troca a senha com o código do email, uma vez só, e encerra as sessões antigas', async () => {
  const antes = (await criar('Nina')).dados, email = 'nina@teste.com';
  assert.equal((await esqueci(' NINA@teste.com')).codigo, 200);
  const codigo = await codigoDe(email);
  assert.ok(!sql('select codigo from codigos').includes(codigo.replace(' ', '')));
  assert.equal((await trocar(email, codigo, 'curta')).codigo, 400, 'senha ruim não gasta o código');
  const r = await trocar(email, codigo);
  assert.deepEqual([r.codigo, r.dados.nome, r.dados.jogador], [200, 'Nina', antes.jogador]);
  assert.equal((await comToken('/conta/progresso', vazio(), antes.token)).codigo, 401);
  assert.equal((await comToken('/conta/progresso', vazio(), r.dados.token)).codigo, 200);
  assert.deepEqual([(await entrar('nina', 'senha-boa-1')).codigo, (await entrar('nina', 'senha-nova-2')).codigo], [401, 200]);
  assert.equal((await trocar(email, codigo)).codigo, 401, 'código repetido');
});
test('código errado, vencido ou trocado por outro não serve', async () => {
  const email = 'olga@teste.com'; await criar('Olga'); await esqueci(email);
  const primeiro = await codigoDe(email); await esqueci(email); const codigo = await codigoDe(email, 2);
  if (primeiro !== codigo) assert.equal((await trocar(email, primeiro)).codigo, 401, 'só vale o último');
  sql("update codigos set criado = now() - interval '16 minutes' where conta = (select id from contas where chave = 'olga')");
  assert.equal((await trocar(email, codigo)).codigo, 401, 'vencido');
  sql("update codigos set criado = now(), tentativas = 0 where conta = (select id from contas where chave = 'olga')");
  const errado = codigo === '0000 0000' ? '11111111' : '00000000';
  const codigos = (await Promise.all(Array.from({ length: 5 }, () => trocar(email, errado)))).map(r => r.codigo);
  assert.deepEqual(codigos, [401, 401, 401, 401, 401]);
  assert.equal((await trocar(email, codigo)).codigo, 401, 'depois de cinco erros, nem o certo');
});
test('pedir código não revela quem tem conta, e tem limite por email', async () => {
  await criar('Pipo');
  const a = await esqueci('pipo@teste.com'), b = await esqueci('ninguem@teste.com');
  assert.deepEqual([a.codigo, a.dados], [b.codigo, b.dados]);
  await codigoDe('pipo@teste.com'); assert.equal((await emails('ninguem@teste.com')).length, 0);
  assert.equal((await esqueci('x')).codigo, 400);
  const codigos = []; for (let i = 0; i < 5; i++) codigos.push((await esqueci('pipo@teste.com')).codigo);
  assert.deepEqual(codigos, [200, 200, 200, 200, 429]);
});

test('excluir a conta pede a senha e não deixa nada dela', async () => {
  const jogador = crypto.randomUUID(), { token } = (await criar('Saiu', { jogador })).dados;
  await comToken('/conta/progresso', vazio({ ganhos: 50, itens: { laco: 400 }, marcas: { 'gato:rua': 7 } }), token);
  await pedir('/ranking/sala', marca(await antiga('sala'), { jogador, apelido: 'Saiu' }));
  const excluir = (quem, senha) => pedir('/conta/excluir', { quem, senha }, `10.0.4.${++ips}`);
  for (const [q, s] of [['saiu', 'senha-errada'], ['ninguem9', 'senha-boa-1'], ['saiu', null], [null, 'senha-boa-1']]) assert.equal((await excluir(q, s)).codigo, 401);
  assert.equal((await comToken('/conta/progresso', vazio(), token)).codigo, 200, 'senha errada não apaga');
  assert.equal((await excluir('SAIU@teste.com', 'senha-boa-1')).codigo, 200);
  assert.equal((await comToken('/conta/progresso', vazio(), token)).codigo, 401);
  assert.equal((await entrar('saiu', 'senha-boa-1')).codigo, 401);
  assert.ok(!(await pedir('/ranking/sala')).dados.some(l => l.apelido === 'Saiu'));
  for (const t of ['sessoes', 'aparelhos', 'itens', 'marcas']) assert.equal(sql(`select count(*) from ${t} where conta not in (select id from contas)`), '0', t);
  assert.equal((await criar('Saiu')).codigo, 200, 'usuário e email ficam livres');
});
test('apelido com palavrão não entra, e nome inocente entra', async () => {
  const p = await comecar('rua');
  for (const apelido of ['merda', 'M3RDA', 'Mérdaaa', 'm e r d a', 'puta', 'PUUUTA', 'porrra', 'xCaralhox']) assert.match((await pedir('/ranking/rua', marca(p, { apelido }))).dados.erro, /não pode/, apelido);
  assert.match((await criar('Merda1')).dados.erro, /não pode/);
  for (const apelido of ['Computador', 'Enviado', 'Nazira', 'Cuca', 'Ana 2015', 'Pica-Pau']) assert.equal((await pedir('/ranking/rua', marca(await comecar('rua'), { apelido }))).codigo, 200, apelido);
});
test('denúncia de apelido conta uma vez por jogador e avisa por email só na primeira', async () => {
  await pedir('/ranking/gigante', marca(await antiga('gigante'), { apelido: 'Chato Demais' }));
  const denunciar = (apelido, jogador) => pedir('/ranking/gigante/denuncias', { apelido, jogador }), eu = crypto.randomUUID();
  for (const j of [eu, eu, crypto.randomUUID()]) assert.equal((await denunciar('chato demais', j)).codigo, 200);
  assert.equal((await denunciar('Nao Existe', eu)).codigo, 200);
  assert.equal((await denunciar('<b>', eu)).codigo, 400);
  assert.equal(sql("select string_agg(chave, ',') from denuncias"), 'chato demais,chato demais');
  for (let i = 0; i < 50 && !(await emails('denuncias@exemplo.com')).length; i++) await new Promise(r => setTimeout(r, 100));
  assert.equal((await emails('denuncias@exemplo.com')).length, 1);
});
test('o aplicativo Android pode usar a API', async () => {
  const r = await fetch(URL + '/ranking/rua', { headers: { Origin: 'https://localhost' } });
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://localhost');
});

// O "Google" dos testes: o começo do token diz como está a compra.
test('compra só vale se o Google confirmar, e acompanha a conta', async t => {
  const pedidos = [], confirmadas = new Set(); let fora = false;
  const google = require('node:http').createServer((q, r) => {
    let corpo = ''; q.on('data', d => corpo += d); q.on('end', () => {
      pedidos.push(q.method + ' ' + q.url);
      const responde = (c, j) => { r.writeHead(c, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(j)); };
      if (fora) return responde(500, {});
      if (q.url === '/token') return responde(new URLSearchParams(corpo).get('assertion')?.split('.').length === 3 ? 200 : 400, { access_token: 'acesso', expires_in: 3600 });
      const [, produto, token, confirma] = q.url.match(/^\/androidpublisher\/v3\/applications\/ca\.georgel\.patas\/purchases\/products\/(\w+)\/tokens\/([\w-]+)(:acknowledge)?$/) || [];
      if (q.headers.authorization !== 'Bearer acesso' || !token) return responde(401, {});
      if (confirma) { confirmadas.add(token); return responde(200, {}); }
      if (token.startsWith('falsa') || !token.endsWith(produto)) return responde(404, {});
      responde(200, { purchaseState: { cancelada: 1, pendente: 2 }[token.split('-')[0]] ?? 0, acknowledgementState: +confirmadas.has(token) });
    });
  });
  await new Promise(ok => google.listen(6797, ok)); t.after(() => { google.closeAllConnections(); google.close(); });
  const comprar = (produto, tipo, sessao) => comToken('/compras', { produto, token: `${tipo}-compra-${produto}` }, sessao);
  assert.equal((await comprar('apoiador', 'falsa')).codigo, 422);
  assert.equal((await comprar('apoiador', 'cancelada')).codigo, 422);
  assert.equal((await comprar('apoiador', 'pendente')).codigo, 409);
  assert.equal((await comprar('milhao_de_petiscos', 'boa')).codigo, 400);
  assert.equal((await comToken('/compras', { produto: 'apoiador', token: '../../x/y/z/w' })).codigo, 400);
  assert.equal(sql('select count(*) from compras'), '0');

  assert.equal((await comprar('apoiador', 'boa')).codigo, 200, 'sem conta também vale');
  assert.ok(confirmadas.has('boa-compra-apoiador'));
  const { token } = (await criar('Paga')).dados, outro = (await criar('Outro')).dados.token;
  const daConta = async s => (await comToken('/conta/progresso', vazio(), s)).dados.compras;
  assert.deepEqual(await daConta(token), []);
  await comprar('apoiador', 'boa', token); await comprar('apoiador', 'boa', outro);
  assert.deepEqual([await daConta(token), await daConta(outro)], [['apoiador'], []], 'fica com a primeira conta');
  assert.equal(pedidos.filter(p => p.endsWith(':acknowledge')).length, 1); assert.equal(pedidos.filter(p => p === 'POST /token').length, 1);
  assert.ok(!sql('select token from compras').includes('boa-compra'));
  fora = true; assert.equal((await comprar('pacote_terror', 'boa', token)).codigo, 502); fora = false;
  assert.deepEqual(await daConta(token), ['apoiador']);
  assert.equal((await pedir('/conta/excluir', { quem: 'paga', senha: 'senha-boa-1' }, `10.0.4.${++ips}`)).codigo, 200);
  assert.equal((await comprar('apoiador', 'boa', outro)).codigo, 200); assert.deepEqual(await daConta(outro), ['apoiador'], 'conta excluída solta a compra');
});
