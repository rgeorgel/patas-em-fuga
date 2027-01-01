const { test, assert, CENARIOS, BICHOS, jogar } = require('./ajuda.js');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const regras = fs.readFileSync(path.join(__dirname, '../servidor/Regras.cs'), 'utf8');
const lista = nome => JSON.parse(regras.match(new RegExp(nome + ' = (\\[.*?\\])'))[1]).sort();
const ordenado = l => [...l].sort();

test('o servidor conhece todos os cenários e bichos', () => {
  assert.deepEqual(lista('Cenarios'), ordenado([...Object.keys(CENARIOS), 'viagem']));
  assert.deepEqual(lista('Bichos'), ordenado(BICHOS.map(b => b.id)));
});

test('corrida honesta nunca é mais rápida do que o servidor aceita', () => {
  const rapido = +regras.match(/MaisRapido = ([\d.]+)/)[1];
  const minimo = m => { let s = 0; for (let d = 0; d < m; d += 10) { const p = Math.min(10, m - d); let v = 9.5 + (d + p) / 75; if (v > 20) v = Math.min(26, 20 + (v - 20) * .15); s += p / (v * rapido); } return s; };
  for (const b of BICHOS) for (const metros of [60, 700, 2500]) {
    const j = jogar(b, 11, metros, true, CENARIOS.rua.nivel);
    assert.ok(j.tempo >= minimo(Math.floor(j.dist)), `${b.id} em ${metros} m`);
  }
});

const Ranking = (() => { const c = { location: { hostname: 'x' }, crypto, setTimeout }; return vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/nativo.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '../js/ranking.js'), 'utf8').replace(/RANKING_NO_AR = '.*'/, "RANKING_NO_AR = ''") + ';Ranking', c); })();
test('quem entra no top 10', () => {
  const cheio = Array.from({ length: 10 }, (_, i) => ({ metros: 1000 - i * 100 })); // último: 100
  assert.ok(Ranking.entra([], 5)); assert.ok(!Ranking.entra([], 0));
  assert.ok(Ranking.entra(cheio, 101)); assert.ok(!Ranking.entra(cheio, 100));
  assert.ok(!Ranking.entra(cheio, 400, 400), 'não supera a própria marca');
});
test('sem endereço, o jogo segue sem ranking', async () => {
  assert.equal(await Ranking.comecar('rua', undefined, []), null);
  await assert.rejects(Ranking.top('rua'));
  assert.match(Ranking.novoJogador(), /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
});
test('começo da corrida: insiste se a conexão falha, e para quando não adianta', async () => {
  const pedir = Ranking.pedir, falha = codigo => Object.assign(new Error('falhou'), { codigo });
  const tentar = async (respostas, vale) => {
    let vezes = 0;
    Ranking.pedir = async () => { const r = respostas[Math.min(vezes++, respostas.length - 1)]; if (r instanceof Error) throw r; return { partida: r }; };
    return [await Ranking.comecar('rua', vale, [0, 0, 0]), vezes];
  };
  try {
    assert.deepEqual(await tentar(['n1']), ['n1', 1]);
    assert.deepEqual(await tentar([falha(), falha(503), falha(429), 'n2']), ['n2', 4]);
    assert.deepEqual(await tentar([falha()]), [null, 4], 'desiste depois da última espera');
    assert.deepEqual(await tentar([falha(404), 'n3']), [null, 1], 'recusa do servidor não muda tentando de novo');
    assert.deepEqual(await tentar([falha(), 'n4'], () => false), [null, 1], 'a corrida já acabou');
  } finally { Ranking.pedir = pedir; }
});
