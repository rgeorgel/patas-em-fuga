// Liga regras, desenho, telas e controles.
{
const $ = id => document.getElementById(id);
const CHAVE = 'corrida-dos-bichos';
// compras é da conta do Google do aparelho, não da conta do jogo: sair não apaga.
const salvo = { ...Conta.vazio(), terror: false, mudo: false, semMusica: false, viuAula: false, compras: [], ocultos: [] };
try { Object.assign(salvo, JSON.parse(localStorage.getItem(CHAVE)) || {}); } catch { /* começa do zero */ }
Conta.migrar(salvo); salvo.equipe = Revezamento.limpar(salvo.equipe);
// Recordes antigos eram só por bicho; passam a valer para a rua.
for (const b of BICHOS) if (salvo.recordes[b.id]) { salvo.recordes[`${b.id}:rua`] ??= salvo.recordes[b.id]; delete salvo.recordes[b.id]; }
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(salvo)); } catch { /* sem armazenamento */ } };

const tela = new Tela($('tela'));
const idCenario = () => salvo.terror ? 'castelo' : cenarioDe(salvo.cenario) && !cenarioDe(salvo.cenario).terror ? salvo.cenario : 'rua';
const cenario = () => cenarioDe(idCenario());
// Onde o bicho está agora: na viagem, muda a cada portal.
const aqui = () => corrida instanceof Viagem ? corrida.cenario : idCenario();
const portal = () => corrida instanceof Viagem ? corrida.portal && { z: corrida.portal.z, cenario: CENARIOS[corrida.proximoCenario] } : NO_MENU.includes(estado) ? portalDoMenu(idCenario()) : null;
const chaveRecorde = () => `${salvo.trio ? Revezamento.id : salvo.bicho}:${idCenario()}`;
const vezes = n => '×' + String(n).replace('.', ',');
const ficha = () => BICHOS.find(b => b.id === salvo.bicho) || BICHOS[0];
// Bicho com a skin em uso aplicada por cima da ficha original.
const vestir = (b, skin) => ({ ...b, ...skin, id: b.id, nome: b.nome });
const bicho = (b = ficha()) => vestir(b, skinsDe(b).find(s => s.id === salvo.skins[b.id]));
const fichasDe = ids => ids.map(id => bicho(BICHOS.find(b => b.id === id)));
const nomes = ids => new Intl.ListFormat('pt-BR').format(ids.map(id => BICHOS.find(b => b.id === id).nome));
const acessorio = () => ACESSORIOS.find(a => a.id === salvo.usando);
const roupa = () => ROUPAS.find(r => r.id === salvo.roupa);
let estado = 'menu', corrida = new Corrida(bicho()), ultimo = 0, sobra = 0, guardados = 0;

// Telas em que o bicho fica parado, fora de uma corrida.
const NO_MENU = ['menu', 'casinha', 'missoes', 'album', 'convite', 'loja', 'ranking', 'conta', 'instalacao', 'adulto'];
const cena = () => ({ cenario: cenarioDe(aqui()), portal: portal(), menu: NO_MENU.includes(estado), painel: $(estado)?.offsetTop, acessorio: acessorio(), roupa: roupa() });

const toque = matchMedia('(pointer: coarse)').matches;
// Primeira corrida guiada (js/aula.js). Quem já tem recorde não precisa dela.
const ensinando = () => corrida instanceof Aula;
const precisaAula = () => !salvo.viuAula && !salvo.viuAjuda && !Object.keys(salvo.recordes).length;
// No iPhone vibrate não existe, e o jogo segue igual.
const TREMIDAS = { batida: 90, fim: [90, 60, 180], poder: 30, quebra: 25, pisada: 40, portal: 40, escudo: 60, chefe: [60, 60, 60], troca: [40, 40, 90], pronto: [20, 50, 20] };
const vibrar = tipo => { if (toque && TREMIDAS[tipo]) try { navigator.vibrate?.(TREMIDAS[tipo]); } catch { /* sem vibração */ } };

// A corrida em andamento também fica no aparelho: se o aplicativo fechar, ela volta pausada.
const CHAVE_CORRIDA = CHAVE + ':corrida';
const esquecerCorrida = () => { try { localStorage.removeItem(CHAVE_CORRIDA); } catch { /* sem armazenamento */ } };
function guardarCorrida() {
  if (!partida || corrida.fim) return;
  try { localStorage.setItem(CHAVE_CORRIDA, JSON.stringify({ bicho: partida.bicho, equipe: partida.equipe, cenario: partida.cenario, partida: partida.numero, bonus: corrida.nivel.bonus, corrida: corrida.guardar() })); } catch { /* sem armazenamento */ }
}
const equipeInteira = g => Revezamento.limpar(g.equipe).length === Revezamento.tamanho && g.equipe.length === Revezamento.tamanho && !!g.equipe[g.corrida?.vez];
function lerCorrida() {
  try { const g = JSON.parse(localStorage.getItem(CHAVE_CORRIDA)); return g && cenarioDe(g.cenario) && (g.bicho === Revezamento.id ? equipeInteira(g) : BICHOS.some(b => b.id === g.bicho)) ? g : null; } catch { return null; }
}
function retomarCorrida(g) {
  salvo.trio = g.bicho === Revezamento.id; if (salvo.trio) salvo.equipe = g.equipe;
  const correndo = salvo.trio ? g.equipe[g.corrida.vez] : g.bicho; salvo.terror = !!cenarioDe(g.cenario).terror; if (!salvo.terror) salvo.cenario = g.cenario;
  montarCenarios(); escolher(correndo);
  const volta = g.cenario === VIAGEM.id ? Viagem.retomar(bicho(), g.corrida) : Corrida.retomar(bicho(), { ...cenario().nivel, bonus: g.bonus }, g.corrida); if (!volta) return;
  partida = { id: Promise.resolve(g.partida), numero: g.partida, ...quemCorre(g.cenario) };
  corrida = volta; if (salvo.trio) corrida.reservas = fichasDe(g.equipe.slice(corrida.vez + 1)); sobra = 0; guardados = corrida.ganhos; contado = Missoes.foto(corrida); cumpridas = []; ganhas = []; passou = false; mostrarVidas(); placar();
  tela.perto = tela.giro = 0; // câmera já atrás do bicho, sem a virada do menu
  guardarCorrida(); mostrar('pausa'); $('continuar').focus({ preventScroll: true });
}

function mostrar(novo) {
  estado = novo; gestos.limpar(); if (novo !== 'jogando') Musica.parar(); if (novo !== 'menu') Nativo.vigiar();
  for (const id of [...NO_MENU, 'pausa', 'fim', 'desafiar']) $(id).hidden = id !== novo;
  $('placar').hidden = ensinando() || (novo !== 'jogando' && novo !== 'pausa');
  $('poder').hidden = $('ativos').hidden = novo !== 'jogando'; if (novo !== 'jogando') $('chefe').hidden = true; if (novo !== 'jogando') $('cumprida').textContent = '';
  $('pausar').hidden = novo !== 'jogando';
  $('ajuda').hidden = $('ja-sei').hidden = novo !== 'jogando' || !ensinando(); mostrarAula();
  $('titulo').hidden = novo !== 'menu'; $('instalar').hidden = novo !== 'menu' || !Instalar.pode;
  $('saldo').hidden = !['menu', 'loja', 'casinha'].includes(novo);
  $('abrir-conta').hidden = novo !== 'menu'; $('abrir-conta').textContent = salvo.conta?.nome || 'Entrar';
  mostrarSaldo(); if (novo === 'menu') contarNoMenu();
}
const mostrarSaldo = () => document.querySelectorAll('.quanto').forEach(e => e.textContent = Conta.saldo(salvo));
function miniatura(cv, b, a, soCabeca, r) {
  const c = cv.getContext('2d'), l = cv.width;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, l, l);
  c.translate(l / 2, l * (soCabeca ? 1.28 : .95)); c.scale(l / (soCabeca ? 118 : 165), l / (soCabeca ? 118 : 165));
  desenharBicho(c, b, { rabo: .6 }, true, a, r);
}
function escolher(id, reagir) {
  salvo.bicho = id; salvar();
  const b = bicho(); corrida = new Corrida(b);
  $('nome').textContent = b.nome; $('especie').textContent = b.especie; $('frase').textContent = b.frase;
  $('m-poder').textContent = b.poder.nome; $('m-frase').textContent = b.poder.frase;
  const barra = (id, v, chave) => { const t = BICHOS.map(b => b[chave]), m = Math.max(...t); $(id).style.width = Math.round(100 - (m - v) / m * 300) + '%'; };
  barra('b-pulo', b.pulo, 'pulo'); barra('b-vel', b.velocidade, 'velocidade');
  mostrarRecorde();
  document.querySelectorAll('#bichos button').forEach(e => e.setAttribute('aria-pressed', salvo.trio ? salvo.equipe.includes(e.dataset.id) : e.dataset.id === b.id));
  mostrarEquipe();
  if (reagir) { tela.pulinho = 1; Som.ligar(); Som.tocar(b.id); }
}
// Revezamento (js/revezamento.js): os bichos marcados, na ordem em que vão correr.
const falta = () => salvo.trio ? Revezamento.tamanho - salvo.equipe.length : 0;
function mostrarEquipe() {
  document.body.classList.toggle('trio', salvo.trio); $('revezar').setAttribute('aria-pressed', salvo.trio); $('equipe').hidden = !salvo.trio;
  $('equipe').textContent = !salvo.trio ? '' : falta() ? `Toque nos bichos na ordem em que vão correr. Falta${falta() > 1 ? 'm' : ''} ${falta()}.` : 'Quem fica sem vidas passa a vez.';
  $('jogar').disabled = falta() > 0;
  for (const e of $('bichos').children) {
    const n = salvo.trio ? salvo.equipe.indexOf(e.dataset.id) + 1 : 0, b = BICHOS.find(b => b.id === e.dataset.id);
    e.dataset.ordem = n || ''; e.setAttribute('aria-label', `${b.nome}, ${b.especie}${n ? `, ${n}º a correr` : ''}`);
  }
}
function revezar(sim) { salvo.trio = sim; if (sim) salvo.equipe = Revezamento.completar(salvo.equipe, salvo.bicho); }
function montarBichos() {
  $('bichos').innerHTML = BICHOS.map(b => `<button data-id="${b.id}" aria-label="${b.nome}, ${b.especie}"><canvas width="144" height="144"></canvas></button>`).join('');
  for (const e of $('bichos').children) {
    miniatura(e.firstChild, bicho(BICHOS.find(b => b.id === e.dataset.id)), null, true);
    e.onclick = () => { if (salvo.trio) salvo.equipe = Revezamento.alternar(salvo.equipe, e.dataset.id); escolher(e.dataset.id, true); };
  }
}
function mostrarRecorde() {
  const m = salvo.recordes[chaveRecorde()];
  $('recorde').textContent = m ? `Recorde aqui: ${m} m` : 'Ainda sem recorde aqui';
}
function montarCenarios() {
  const k = cenario();
  document.body.classList.toggle('noite', !!k.noite); document.body.classList.toggle('terror', salvo.terror);
  $('terror').textContent = salvo.terror ? 'Sair do modo terror' : 'Modo terror'; $('terror').setAttribute('aria-pressed', salvo.terror);
  $('abrir-loja').textContent = salvo.terror ? 'Skins de terror' : 'Loja';
  $('cenarios').hidden = salvo.terror; $('castelo').hidden = !salvo.terror;
  $('castelo').textContent = `${k.nome}: ${k.nivel.nome.toLowerCase()}, petiscos ${vezes(k.nivel.bonus)}`;
  $('cenarios').innerHTML = `<button data-id="${VIAGEM.id}" aria-pressed="${k === VIAGEM}">${VIAGEM.nome}<span>${VIAGEM.nivel.nome}</span></button>` + Object.entries(CENARIOS).filter(e => !e[1].terror).sort((a, b) => a[1].nivel.bonus - b[1].nivel.bonus).map(([id, k]) => `<button data-id="${id}" aria-pressed="${k === cenario()}">${k.nome}<span>${k.nivel.nome}, petiscos&nbsp;${vezes(k.nivel.bonus)}</span></button>`).join('');
  $('desafio').textContent = cenario().nivel.desafio; mostrarRecorde();
  verEscolhido();
  for (const e of $('cenarios').children) e.onclick = () => {
    salvo.cenario = e.dataset.id; salvar(); montarCenarios(); $('cenarios').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  };
}
// Em telas estreitas os cenários rolam de lado: deixa o escolhido à vista.
const verEscolhido = () => aVista($('cenarios'));
function aVista(l) {
  const e = l.querySelector('[aria-pressed=true]');
  if (e) l.scrollLeft = e.offsetLeft - l.offsetLeft - (l.clientWidth - e.offsetWidth) / 2;
}
// Acessório do álbum: só com a figurinha. O resto é grátis, trocado por petiscos ou vem num pacote.
const meu = i => i.conquista ? Conta.tem(salvo, Conquistas.chave({ id: i.conquista })) : !i.preco || Conta.tem(salvo, i.chave) || Compras.tem(salvo, i.chave);
// Compra reembolsada ou de outra conta: o bicho não continua vestido com ela.
function tirarSemDono() {
  for (const b of BICHOS) { const s = skinsDe(b).find(s => s.id === salvo.skins[b.id]); if (s && (s === SKIN_OURO ? !Compras.tem(salvo, `${b.id}:ouro`) : !meu({ preco: s.preco, chave: `${b.id}:${s.id}` }))) salvo.skins[b.id] = null; }
  if (acessorio() && !meu({ preco: 1, chave: salvo.usando, conquista: acessorio().conquista })) salvo.usando = null;
  if (roupa() && !meu({ preco: 1, chave: salvo.roupa })) salvo.roupa = null;
}
// Pacotes pagos. Só aparecem quando a Play Store respondeu com os preços.
function montarPacotes(aviso = '') {
  const lista = PRODUTOS.filter(p => Compras.precos[p.id]), b = ficha();
  $('pacotes').hidden = !lista.length; $('p-aviso').textContent = aviso;
  $('produtos').innerHTML = lista.map(p => `<button ${Compras.comprou(salvo, p.id) ? 'disabled' : ''}><canvas width="160" height="160"></canvas><span><b>${p.nome}</b>${p.frase}</span><i></i></button>`).join('');
  [...$('produtos').children].forEach((e, n) => {
    const p = lista[n]; e.lastChild.textContent = Compras.comprou(salvo, p.id) ? 'É seu' : Compras.precos[p.id];
    miniatura(e.firstChild, vestir(b, skinsDe(b).find(s => s.id === p.skin)), null, false, ROUPAS.find(r => r.id === p.roupa));
    e.onclick = () => chamarAdulto(async () => {
      abrirLoja(); montarPacotes('Abrindo a Play Store...'); $('produtos').inert = true;
      let texto; try { texto = await Compras.comprar(salvo, p.id); } finally { $('produtos').inert = false; }
      salvar(); if (Compras.comprou(salvo, p.id)) { Som.ligar(); Som.tocar('comprar'); }
      if (estado === 'loja') { montarLoja(); montarPacotes(texto); }
    }, abrirLoja);
  });
}
// Antes de pagar ou de dar o email, uma conta que criança pequena não faz. Quem confere a idade de verdade é a Play Store.
let respostaAdulto = 0, aoAcertar = null, aoDesistir = null;
function chamarAdulto(acertou, desistiu) {
  aoAcertar = acertou; aoDesistir = desistiu; mostrar('adulto'); perguntar(''); $('a-conta').focus({ preventScroll: true });
}
function perguntar(aviso) {
  const [x, y] = [12, 6].map(m => m + Math.floor(Math.random() * 4)); respostaAdulto = x * y;
  $('a-pergunta').textContent = `Para continuar, responda: quanto é ${x} × ${y}?`; $('a-conta').value = ''; $('a-aviso').textContent = aviso;
}
$('a-form').onsubmit = e => { e.preventDefault(); if (+$('a-conta').value === respostaAdulto) aoAcertar(); else { perguntar('Não é isso. Tente esta.'); $('a-conta').focus(); } };
$('a-voltar').onclick = () => aoDesistir();
// Ao abrir, ao entrar na conta e quando a Play Store avisa que algo mudou.
let conferindo = null;
const conferirCompras = () => conferindo ??= (async () => {
  try { await Compras.atualizar(salvo); tirarSemDono(); salvar(); if (estado === 'menu') menu(); else if (estado === 'loja') montarLoja(); }
  catch { /* sem Play Store agora: fica como estava */ } finally { conferindo = null; }
})();
function montarLoja() {
  montarPacotes();
  const b = ficha(); $('l-conta').hidden = !!salvo.conta;
  // chave: o que fica guardado em salvo.itens. A skin original é sempre sua.
  const paraLoja = l => l.map(s => ({
    chave: `${b.id}:${s.id}`, nome: s.nome, preco: s.preco, ver: [vestir(b, s.id && s), null],
    usa: (salvo.skins[b.id] || null) === s.id, usar() { salvo.skins[b.id] = s.id; }, fixo: true
  }));
  const skins = paraLoja([{ id: null, nome: 'Original', preco: 0 }, ...b.skins, ...(Compras.tem(salvo, `${b.id}:ouro`) ? [SKIN_OURO] : [])]), terror = paraLoja(SKINS_TERROR);
  $('loja').classList.toggle('assombrada', salvo.terror);
  $('t-terror').textContent = `Skins de terror de ${b.nome}`;
  const extras = ACESSORIOS.map(a => ({
    chave: a.id, nome: a.nome, preco: a.preco || 0, conquista: a.conquista, ver: [bicho(), a],
    usa: salvo.usando === a.id, usar() {
      salvo.usando = salvo.usando === a.id ? null : a.id;
      if (salvo.usando && a.cabeca && roupa()?.fechada) salvo.roupa = null; // chapéu não cabe com capacete fechado
    }
  }));
  const roupas = ROUPAS.map(r => ({
    chave: r.id, nome: r.nome, preco: r.preco, ver: [bicho(), null, false, r],
    usa: salvo.roupa === r.id, usar() {
      salvo.roupa = salvo.roupa === r.id ? null : r.id;
      if (salvo.roupa && r.fechada && acessorio()?.cabeca) salvo.usando = null;
    }
  }));
  $('t-skins').textContent = `Skins de ${b.nome}`;
  for (const [onde, lista] of [['skins', skins], ['s-terror', terror], ['roupas', roupas], ['itens', extras]]) {
    $(onde).innerHTML = lista.map(i => {
      const tem = meu(i), falta = i.preco - Conta.saldo(salvo);
      const texto = i.usa ? (i.fixo ? 'Em uso' : 'Tirar') : tem ? 'Usar' : i.conquista ? 'Prêmio do álbum' : falta > 0 ? `${i.preco} petiscos, faltam ${falta}` : `Trocar por ${i.preco}`;
      return `<button data-chave="${i.chave}" aria-pressed="${i.usa}" ${!tem && falta > 0 ? 'aria-disabled="true"' : ''}><canvas width="200" height="200"></canvas><b>${i.nome}</b><span>${texto}</span></button>`;
    }).join('');
    [...$(onde).children].forEach((e, n) => {
      const i = lista[n]; miniatura(e.firstChild, ...i.ver);
      e.onclick = () => {
        if (!meu(i)) {
          if (i.conquista) return abrirAlbum();
          if (Conta.saldo(salvo) < i.preco) return;
          salvo.itens[i.chave] = i.preco; Som.ligar(); Som.tocar('comprar');
        }
        i.usar(); salvar(); corrida = new Corrida(bicho()); tela.pulinho = 1;
        mostrar('loja'); montarLoja(); $(onde).children[n].focus({ preventScroll: true }); sincronizar();
      };
    });
  }
}
// Missões do dia. As regras ficam em js/missoes.js. contado: medidas da corrida já somadas; cumpridas: as desta corrida.
let contado = null, cumpridas = [], ganhas = [], tCumprida = 0; // ganhas: figurinhas desta corrida
const contarNoMenu = () => { Missoes.renovar(salvo); $('abrir-missoes').textContent = `Missões ${Missoes.ver(salvo).filter(m => m.cumprida).length}/3`; };
function contarMissoes() {
  const agora = Missoes.foto(corrida), novas = Missoes.contar(salvo, contado, agora, { ...partida, bicho: corrida.bicho.id }), figurinhas = Conquistas.conferir(salvo, corrida, partida); contado = agora;
  if (!novas.length && !figurinhas.length) return;
  cumpridas.push(...novas); ganhas.push(...figurinhas); salvar(); Som.tocar('comprar');
  $('cumprida').textContent = [...novas.map(m => `Missão cumprida! +${m.premio} petiscos.`), ...figurinhas.map(q => `Figurinha nova: ${q.nome}!`)].join(' ');
  apagarAviso();
}
const apagarAviso = () => { clearTimeout(tCumprida); tCumprida = setTimeout(() => { $('cumprida').textContent = ''; }, 3500); };
// Álbum de conquistas (js/conquistas.js). A figurinha que falta aparece só como sombra.
const contarNoAlbum = () => { $('abrir-album').textContent = `Álbum ${CONQUISTAS.filter(q => Conquistas.tem(salvo, q)).length}/${CONQUISTAS.length}`; };
function figurinha(cv, q) {
  const c = cv.getContext('2d'), l = cv.width, b = BICHOS.find(b => b.id === (q.rosto || q.bicho));
  if (b) miniatura(cv, b, Conquistas.premio(q), !!q.rosto);
  else { c.setTransform(l / 165, 0, 0, l / 165, l / 2, l * .95); q.desenho(c); }
  if (!q.tem) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-in'; c.fillStyle = '#a79fc4'; c.fillRect(0, 0, l, l); }
}
function abrirAlbum() {
  corrida = new Corrida(bicho()); mostrar('album'); const l = Conquistas.ver(salvo);
  $('al-total').textContent = `${l.filter(q => q.tem).length} de ${l.length}`;
  $('al-lista').innerHTML = l.map(q => `<li class="${q.tem ? 'tem' : ''}"><canvas width="184" height="184"></canvas><b>${q.nome}</b><span>${q.texto}</span>` +
    (Conquistas.premio(q) ? `<span class="premio">${q.tem ? 'Na loja' : 'Prêmio'}: ${Conquistas.premio(q).nome}</span>` : '') +
    (q.tem ? '<span>Conquistada!</span>' : q.feito === null ? '' : `<div class="andamento"><i style="width:${q.feito / q.alvo * 100}%"></i></div><span>${q.feito} de ${q.alvo}${q.unidade || ''}</span>`) + '</li>').join('');
  [...$('al-lista').children].forEach((e, n) => figurinha(e.firstChild, l[n]));
  $('al-voltar').focus({ preventScroll: true }); $('album').scrollTop = 0;
}
function abrirMissoes() {
  Missoes.renovar(salvo); corrida = new Corrida(bicho()); mostrar('missoes');
  $('m-lista').innerHTML = Missoes.ver(salvo).map(m => `<li class="${m.cumprida ? 'cumprida' : ''}"><b>${Missoes.texto(m)}</b><span class="premio">+${m.premio} petiscos</span>` +
    (m.cumprida ? '<span>Cumprida!</span>' : `<div class="andamento"><i style="width:${m.feito / m.alvo * 100}%"></i></div><span>${m.feito} de ${m.alvo}</span>`) +
    (!m.cumprida && ((m.bicho && m.bicho !== ficha().id) || (m.cenario && m.cenario !== idCenario())) ? `<button data-bicho="${m.bicho || ''}" data-cenario="${m.cenario || ''}">${m.bicho ? 'Escolher este bicho' : 'Ir para este cenário'}</button>` : '') + '</li>').join('');
  for (const e of $('m-lista').querySelectorAll('button')) e.onclick = () => {
    if (e.dataset.bicho) { salvo.bicho = e.dataset.bicho; salvo.trio = false; }
    if (e.dataset.cenario) { salvo.cenario = e.dataset.cenario; salvo.terror = false; }
    salvar(); menu(); tela.pulinho = 1; $('jogar').focus({ preventScroll: true });
  };
  $('m-voltar').focus({ preventScroll: true });
}
// Casinha (js/casinha.js): os bichos à solta num quarto que se decora com petiscos.
let quarto = null, telaCasa = null, lugar = 'cama';
const cenaCasa = () => ({ moveis: Casa.quarto(salvo), fichas: quarto.fichas, painel: $('casinha').offsetTop - 12, vestido: salvo.bicho, acessorio: acessorio(), roupa: roupa() });
const pintar = d => { if (estado === 'casinha') telaCasa.desenhar(quarto, d, cenaCasa()); else tela.desenhar(corrida, d, cena()); };
const DICA_CASA = 'Toque em um bicho para fazer carinho.';
function abrirCasinha() {
  corrida = new Corrida(bicho()); quarto = new Quarto(BICHOS.map(b => b.id)); quarto.fichas = Object.fromEntries(BICHOS.map(b => [b.id, bicho(b)])); telaCasa = new TelaCasa(tela);
  mostrar('casinha'); decorar(false); $('ca-aviso').textContent = DICA_CASA; $('ca-voltar').focus({ preventScroll: true });
}
function decorar(sim) { $('ca-moveis').hidden = !sim; $('ca-aviso').hidden = sim; $('ca-decorar').setAttribute('aria-expanded', sim); if (sim) montarMoveis(); }
function montarMoveis() {
  $('ca-lugares').innerHTML = Object.entries(LUGARES).map(([id, l]) => `<button data-id="${id}" aria-pressed="${id === lugar}">${l.nome}</button>`).join('');
  for (const e of $('ca-lugares').children) e.onclick = () => { lugar = e.dataset.id; montarMoveis(); $('casinha').scrollTop = 0; $('ca-lugares').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
  aVista($('ca-lugares'));
  const lista = MOVEIS.filter(m => m.lugar === lugar), usado = Casa.movel(salvo, lugar), saldo = Conta.saldo(salvo);
  $('ca-lista').innerHTML = lista.map(m => {
    const tem = Casa.tem(salvo, m), falta = m.preco - saldo;
    const texto = m === usado ? (LUGARES[lugar].fixo ? 'Em uso' : 'Tirar') : tem ? 'Usar' : falta > 0 ? `${m.preco} petiscos, faltam ${falta}` : `Trocar por ${m.preco}`;
    return `<button data-id="${m.id}" aria-pressed="${m === usado}" ${!tem && falta > 0 ? 'aria-disabled="true"' : ''}><canvas width="168" height="168"></canvas><b>${m.nome}</b><span>${texto}</span></button>`;
  }).join('');
  [...$('ca-lista').children].forEach((e, n) => {
    Casa.miniatura(e.firstChild, lista[n]);
    e.onclick = () => {
      const fez = Casa.usar(salvo, lista[n]); if (fez === 'falta' || fez === 'fica') return;
      Som.ligar(); Som.tocar(fez === 'comprou' ? 'comprar' : 'lado'); salvar(); mostrarSaldo(); montarMoveis(); $('ca-lista').children[n].focus({ preventScroll: true }); sincronizar();
    };
  });
}
function carinho(x, y) {
  const b = telaCasa.achar(quarto, x, y); if (!b) return;
  quarto.carinho(b); telaCasa.amar(b); Som.ligar(); Som.tocar(b.id); if (toque) try { navigator.vibrate?.(15); } catch { /* sem vibração */ }
  $('ca-aviso').textContent = `${nomes([b.id])} adorou o carinho!`;
}
$('abrir-casinha').onclick = abrirCasinha; $('ca-voltar').onclick = () => menu(); $('ca-decorar').onclick = () => decorar($('ca-moveis').hidden);
$('tela').addEventListener('click', e => { if (estado === 'casinha') carinho(e.clientX, e.clientY); });
// Ranking: um top 10 por cenário. Sem conexão, mostra os recordes deste aparelho.
// partida: { id (promessa), cenario, bicho, capitao, equipe, ranking }, com bicho "trio" no revezamento; visto: ranking aberto na tela
let partida = null, visto = null, vistoTrio = false;
const idRanking = (cenario, trio) => trio ? Revezamento.ranking(cenario) : cenario;
const quemCorre = cenario => ({ cenario, bicho: salvo.trio ? Revezamento.id : salvo.bicho, capitao: salvo.trio ? salvo.equipe[0] : salvo.bicho, equipe: salvo.trio ? [...salvo.equipe] : null, ranking: idRanking(cenario, salvo.trio) });
function linhasRanking(lista, ehMinha, cenario) {
  $('r-lista').replaceChildren(...lista.map((l, i) => {
    const li = document.createElement('li'), cv = document.createElement('canvas'), nome = document.createElement('span'), m = document.createElement('b'), n = document.createElement('i');
    cv.width = cv.height = 88; miniatura(cv, BICHOS.find(b => b.id === l.bicho) || BICHOS[0], null, true);
    n.textContent = l.lugar || i + 1; nome.textContent = l.apelido; m.textContent = l.metros + ' m'; li.classList.toggle('eu', ehMinha(l));
    li.append(n, cv, nome, m);
    if (cenario && !ehMinha(l)) li.append(botaoDenunciar(l.apelido, cenario));
    return li;
  }));
}
// Dois toques: o primeiro pergunta, o segundo envia. Quem denunciou deixa de ver o apelido na hora.
function botaoDenunciar(apelido, cenario) {
  const b = document.createElement('button'); b.className = 'denunciar'; b.textContent = '⚑'; b.setAttribute('aria-label', `Denunciar o apelido ${apelido}`);
  b.onclick = async () => {
    if (!b.classList.contains('certeza')) { b.classList.add('certeza'); b.textContent = 'Denunciar?'; return; }
    b.disabled = true; if (!salvo.jogador) { salvo.jogador = Ranking.novoJogador(); salvar(); }
    try { await Ranking.denunciar(cenario, apelido, salvo.jogador); salvo.ocultos.push(apelido); salvar(); b.closest('li').remove(); $('r-aviso').textContent = 'Obrigado. Vamos olhar esse apelido.'; }
    catch { b.disabled = false; $('r-aviso').textContent = 'Não deu para enviar. Tente de novo.'; }
  };
  return b;
}
async function verRanking(cenario) {
  const id = idRanking(cenario, vistoTrio); visto = id;
  $('r-trio').setAttribute('aria-pressed', vistoTrio); $('r-trio').onclick = () => { vistoTrio = !vistoTrio; verRanking(cenario); };
  $('r-cenarios').innerHTML = [[VIAGEM.id, VIAGEM], ...Object.entries(CENARIOS).sort((a, b) => a[1].nivel.bonus - b[1].nivel.bonus)].map(([c, k]) => `<button data-id="${c}" aria-pressed="${c === cenario}">${k.nome}</button>`).join('');
  for (const e of $('r-cenarios').children) e.onclick = () => { verRanking(e.dataset.id); $('r-cenarios').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
  aVista($('r-cenarios'));
  $('r-aviso').textContent = 'Buscando...'; $('r-lista').replaceChildren();
  let top = null;
  try { top = await Ranking.top(id); } catch { /* mostra os do aparelho */ }
  if (visto !== id || estado !== 'ranking') return; // trocou de cenário ou saiu enquanto buscava
  if (top) {
    $('r-aviso').textContent = top.length ? '' : 'Ninguém correu aqui ainda. O primeiro lugar está livre!';
    linhasRanking(top.map((l, i) => ({ ...l, lugar: i + 1 })).filter(l => !salvo.ocultos.includes(l.apelido)), l => l.apelido === salvo.apelido && l.metros === salvo.enviados[id], id);
  } else {
    const meus = (vistoTrio ? [{ id: Revezamento.id, nome: 'Seu revezamento' }] : BICHOS).map(b => ({ apelido: b.nome, bicho: b.id, metros: salvo.recordes[`${b.id}:${cenario}`] || 0 })).filter(l => l.metros).sort((a, b) => b.metros - a.metros);
    $('r-aviso').textContent = 'Ranking online fora do ar. ' + (meus.length ? 'Estes são os recordes deste aparelho.' : 'E ainda não há recordes neste aparelho.');
    linhasRanking(meus.map(l => l.bicho === Revezamento.id ? { ...l, bicho: salvo.equipe[0] } : l), () => false);
  }
}
const abrirRanking = (id, trio = salvo.trio) => { vistoTrio = trio; corrida = new Corrida(bicho()); mostrar('ranking'); $('r-voltar').focus({ preventScroll: true }); verRanking(id); };
// Fim de corrida: se a marca cabe no top 10, pede o apelido. Quem tem conta entra direto, com o seu usuário.
async function oferecerRanking(p, metros) {
  $('f-ranking').hidden = $('f-tentar').hidden = true; $('f-lugar').textContent = ''; $('f-ranking').onsubmit = e => e.preventDefault();
  if (!Ranking.entra([], metros, salvo.enviados[p.ranking])) return; // não passa a marca que já está lá
  const id = await Promise.race([p.id, new Promise(ok => setTimeout(ok, 3000))]); let top = null; // entre uma tentativa e outra, o aviso não espera
  try { top = await Ranking.top(p.ranking); } catch { /* avisa abaixo */ }
  if (partida !== p || !noFim() || top && !Ranking.entra(top, metros, salvo.enviados[p.ranking])) return;
  if (!id) { $('f-lugar').textContent = 'Sem conexão com o ranking no começo da corrida. Esta marca ficou só neste aparelho.'; return; }
  if (!top) {
    $('f-lugar').textContent = 'Sem conexão com o ranking.'; $('f-tentar').hidden = false;
    $('f-tentar').onclick = () => { $('denovo').focus({ preventScroll: true }); oferecerRanking(p, metros); };
    return;
  }
  $('apelido').value = salvo.conta?.nome || salvo.apelido; $('apelido').readOnly = !!salvo.conta;
  const enviar = async () => {
    if ($('f-enviar').disabled) return;
    const apelido = $('apelido').value.trim().replace(/\s+/g, ' '); let texto, resolvido = true;
    $('f-enviar').disabled = true;
    if (!salvo.jogador) { salvo.jogador = Ranking.novoJogador(); salvar(); }
    try {
      const r = await Ranking.enviar(p.ranking, { partida: id, jogador: salvo.jogador, apelido, bicho: p.capitao, metros });
      salvo.apelido = apelido; salvo.enviados[p.ranking] = r.metros; salvar();
      texto = `${r.posicao}º lugar ${p.equipe ? 'no revezamento, ' : ''}${emCenario(p.cenario)}!`;
      if (partida === p) Som.tocar('comprar');
    } catch (erro) {
      resolvido = erro.codigo === 409 || erro.codigo === 422;
      texto = erro.codigo === 422 && p.tarde ? 'A conexão falhou no começo e não deu para conferir o tempo desta corrida.' : erro.codigo ? erro.message : 'Sem conexão com o ranking. Tente de novo.';
    }
    $('f-enviar').disabled = false;
    if (partida !== p || !noFim()) return;
    $('f-ranking').hidden = resolvido; $('f-lugar').textContent = texto;
    if (resolvido) $('denovo').focus({ preventScroll: true });
  };
  $('f-ranking').onsubmit = e => { e.preventDefault(); enviar(); };
  if (salvo.conta) return enviar();
  $('f-ranking').hidden = false;
  if (!toque) $('apelido').select(); // no celular o teclado cobriria o resultado
}
// Conta: entrar, criar e manter o progresso igual no servidor. As contas ficam em js/conta.js.
let enviando = null, outraVez = false, modo = 'entrar';
// Os quatro formulários da conta: que campos aparecem e o que cada botão diz.
const MODOS = {
  entrar: { titulo: 'Entrar', campos: ['quem', 'senha'], enviar: 'Entrar', trocar: 'Criar uma conta', esqueci: 'Esqueci minha senha' },
  criar: { titulo: 'Criar conta', campos: ['quem', 'email', 'senha'], enviar: 'Criar conta', trocar: 'Já tenho conta' },
  esqueci: { titulo: 'Esqueci minha senha', campos: ['email'], enviar: 'Receber código', trocar: 'Voltar para entrar', texto: 'Digite o email da sua conta. Mandamos um código para você criar outra senha.' },
  nova: { titulo: 'Criar outra senha', campos: ['codigo', 'senha'], enviar: 'Trocar senha', trocar: 'Voltar para entrar', esqueci: 'Pedir outro código' }
};
const TEXTO_CONTA = $('c-texto').textContent;
// Devolve true quando tudo daqui já está salvo na conta.
function sincronizar() {
  if (!salvo.conta) return Promise.resolve(false);
  if (enviando) { outraVez = true; return enviando; }
  return enviando = (async () => {
    try {
      do {
        outraVez = false; const resumo = () => JSON.stringify([Conta.uso(salvo), salvo.itens, salvo.recordes, salvo.comprasConta]), antes = resumo();
        await Conta.sincronizar(salvo, () => NO_MENU.includes(estado)); salvar(); mostrarSaldo();
        if (antes !== resumo()) { if (estado === 'menu') menu(); else if (estado === 'loja') montarLoja(); else if (estado === 'casinha' && !$('ca-moveis').hidden) montarMoveis(); }
      } while (outraVez);
      return true;
    } catch (e) {
      // Sessão vencida: o progresso fica aqui e volta a ser salvo quando a pessoa entrar de novo.
      if (e.codigo === 401) { salvo.conta = null; salvar(); if (estado === 'menu') mostrar('menu'); if (estado === 'conta') montarConta(); }
      return false;
    } finally { enviando = null; }
  })();
}
function montarConta() {
  const c = salvo.conta, m = MODOS[modo], nova = modo === 'criar';
  $('c-titulo').textContent = c ? c.nome : m.titulo;
  $('c-form').hidden = !!c; $('c-dentro').hidden = !c; $('c-email-atual').textContent = c ? c.email : '';
  $('c-texto').textContent = modo === 'nova' ? `Se houver uma conta com ${$('c-email').value.trim()}, o código chega em instantes. Olhe também no spam. Ele vale por 15 minutos.` : m.texto || TEXTO_CONTA;
  for (const campo of ['quem', 'email', 'codigo', 'senha']) { const usa = m.campos.includes(campo); $(`c-l-${campo}`).hidden = !usa; $(`c-${campo}`).required = usa; $(`c-${campo}`).disabled = !usa; }
  $('c-privado').hidden = $('c-adulto').hidden = !nova;
  $('c-rotulo').textContent = nova ? 'Usuário (3 a 12 letras ou números)' : 'Usuário ou email';
  $('c-quem').minLength = nova ? 3 : 0; $('c-quem').maxLength = nova ? 12 : 254;
  $('c-r-senha').textContent = modo === 'nova' ? 'Nova senha (8 caracteres ou mais)' : nova ? 'Senha (8 caracteres ou mais)' : 'Senha';
  $('c-senha').autocomplete = modo === 'entrar' ? 'current-password' : 'new-password';
  $('c-enviar').textContent = m.enviar; $('c-trocar').textContent = m.trocar; $('c-esqueci').hidden = !m.esqueci; $('c-esqueci').textContent = m.esqueci || '';
  $('c-f-excluir').hidden = true; $('c-excluir').hidden = $('c-sair').hidden = false; $('c-f-excluir').reset();
  $('c-aviso').textContent = '';
}
const irPara = novo => {
  if (novo === 'esqueci' && modo === 'entrar' && $('c-quem').value.includes('@')) $('c-email').value = $('c-quem').value.trim();
  $('c-senha').value = $('c-codigo').value = ''; modo = novo; montarConta(); $(`c-${MODOS[modo].campos[0]}`).focus();
};
const abrirConta = () => { corrida = new Corrida(bicho()); modo = 'entrar'; mostrar('conta'); montarConta(); $('c-voltar').focus({ preventScroll: true }); };
$('abrir-conta').onclick = $('l-conta').onclick = abrirConta;
$('c-trocar').onclick = () => {
  if (modo !== 'entrar') return irPara('entrar');
  const criar = () => { mostrar('conta'); irPara('criar'); };
  if (Nativo.app) chamarAdulto(criar, abrirConta); else criar(); // as lojas pedem um adulto antes de a criança dar o email
}; $('c-esqueci').onclick = () => irPara('esqueci');
$('c-form').onsubmit = async e => {
  e.preventDefault(); if ($('c-enviar').disabled) return;
  const botoes = ['c-enviar', 'c-trocar', 'c-esqueci', 'c-voltar'], travar = sim => botoes.forEach(b => $(b).disabled = sim);
  const quem = $('c-quem').value.trim(), email = $('c-email').value.trim(), senha = $('c-senha').value, fez = modo;
  travar(true); $('c-aviso').textContent = 'Um instante...';
  let aviso = '', depois = null;
  try {
    if (fez === 'esqueci') { await Conta.pedirCodigo(email); depois = 'nova'; }
    else {
      await Conta.abrir(salvo, fez === 'nova' ? 'nova-senha' : fez, { entrar: { quem, senha }, criar: { nome: quem, email, senha }, nova: { email, codigo: $('c-codigo').value, senha } }[fez]);
      $('c-form').reset(); salvar();
      aviso = await sincronizar() ? { entrar: 'Tudo salvo na sua conta!', criar: 'Conta criada. Tudo salvo!', nova: 'Senha trocada. Você já entrou!' }[fez] : 'Você entrou, mas a conexão caiu. O progresso será salvo na próxima corrida.';
      conferirCompras(); montarBichos(); montarCenarios(); escolher(salvo.bicho); montarConta(); tela.pulinho = 1; Som.ligar(); Som.tocar('comprar');
    }
  } catch (erro) { aviso = erro.codigo ? erro.message : 'Sem conexão. Tente de novo.'; }
  travar(false);
  if (depois) irPara(depois); else $('c-aviso').textContent = aviso;
  if (salvo.conta) $('c-voltar').focus({ preventScroll: true });
};
// Sair só depois de salvar: o aparelho volta ao começo, para a próxima pessoa não herdar nada.
$('c-sair').onclick = async () => {
  $('c-sair').disabled = $('c-voltar').disabled = true; $('c-aviso').textContent = 'Salvando...';
  const ok = await sincronizar(), sessao = salvo.conta?.token;
  $('c-sair').disabled = $('c-voltar').disabled = false;
  if (!sessao) { $('c-aviso').textContent = 'Sua sessão venceu. Entre de novo para salvar o que está neste aparelho.'; return; }
  if (!ok) { $('c-aviso').textContent = 'Sem conexão. Saia quando estiver online, para não perder nada.'; return; }
  chamarApi('conta/sair', 'POST', null, sessao).catch(() => { /* a sessão vence sozinha */ });
  Object.assign(salvo, Conta.vazio()); salvar(); menu();
};
const abrirExcluir = sim => { $('c-f-excluir').hidden = !sim; $('c-excluir').hidden = $('c-sair').hidden = sim; $('c-aviso').textContent = ''; $('c-f-excluir').reset(); $(sim ? 'c-x-senha' : 'c-excluir').focus(); };
$('c-excluir').onclick = () => abrirExcluir(true); $('c-x-nao').onclick = () => abrirExcluir(false);
$('c-f-excluir').onsubmit = async e => {
  e.preventDefault(); if ($('c-x-sim').disabled) return;
  const travar = sim => ['c-x-sim', 'c-x-nao', 'c-voltar'].forEach(b => $(b).disabled = sim);
  travar(true); $('c-aviso').textContent = 'Um instante...';
  try {
    await Conta.excluir(salvo.conta.nome, $('c-x-senha').value);
    Object.assign(salvo, Conta.vazio()); salvar(); travar(false); abrirConta(); $('c-aviso').textContent = 'Conta excluída.';
  } catch (erro) { travar(false); $('c-aviso').textContent = erro.codigo === 401 ? 'A senha não confere.' : erro.codigo ? erro.message : 'Sem conexão. Tente de novo.'; }
};
$('c-voltar').onclick = () => { $('c-form').reset(); menu(); }; addEventListener('online', sincronizar);

const jogar = () => falta() ? null : precisaAula() ? ensinar() : comecar();
function ensinar() {
  esquecerCorrida(); partida = null; corrida = new Aula(bicho(), cenario().nivel); sobra = 0; tela.particulas = []; Musica.recomecar(); Som.ligar(); Som.tocar('comecar');
  mostrar('jogando'); placar(); document.activeElement?.blur();
}
function mostrarAula() {
  if (estado !== 'jogando' || !ensinando()) return;
  const t = corrida.texto(toque); if ($('ajuda').textContent !== t) $('ajuda').textContent = t;
  $('poder').hidden = LICOES[corrida.licao].id !== 'poder';
}
// Emenda na corrida de verdade, na mesma pista.
function fimDaAula() {
  const { pista, x, passo } = corrida; salvo.viuAula = true; salvar();
  comecar(); Object.assign(corrida, { pista, x, passo }); $('cumprida').textContent = 'Agora é para valer!'; apagarAviso();
}
function comecar() {
  if (salvo.trio) salvo.bicho = salvo.equipe[0];
  const quem = quemCorre(idCenario()), p = partida = { ...quem }, inicio = performance.now();
  p.id = Ranking.comecar(quem.ranking, () => partida === p && !corrida.fim);
  p.id.then(n => { p.numero = n; p.tarde = performance.now() - inicio > 3000; }); // 3 s: a folga que o servidor dá
  const fator = Compras.dobro(salvo) ? 2 : 1, { nivel } = cenario();
  corrida = p.cenario === VIAGEM.id ? new Viagem(bicho(), Math.random, fator) : new Corrida(bicho(), Math.random, { ...nivel, bonus: nivel.bonus * fator }); if (p.equipe) corrida.reservas = fichasDe(p.equipe.slice(1)); sobra = 0; guardados = 0; Missoes.renovar(salvo); contado = Missoes.foto(corrida); cumpridas = []; ganhas = []; passou = false; tela.particulas = []; Musica.recomecar(); Som.ligar(); Som.tocar('comecar');
  mostrarVidas(); guardarCorrida();
  mostrar('jogando'); placar(); document.activeElement?.blur();
}
// E quem ainda vai entrar, no revezamento.
function mostrarVidas() {
  $('vidas').innerHTML = '<i></i>'.repeat(Math.max(REGRAS.vidas, corrida.vidas));
  const r = corrida.reservas, e = $('reservas'); e.hidden = !r.length; e.setAttribute('aria-label', r.length ? `Depois: ${nomes(r.map(b => b.id))}` : '');
  e.replaceChildren(...r.map(b => { const cv = document.createElement('canvas'); cv.width = cv.height = 72; miniatura(cv, b, null, true); return cv; }));
}
// Itens ligados, combo e chefe. A barra de fundo mostra o tempo que falta.
function mostrarAtivos() {
  const barra = (id, parte, texto) => {
    const e = $(id); e.hidden = !parte; if (!parte) return;
    e.style.setProperty('--p', Math.round(parte * 100) + '%'); if (texto && e.textContent !== texto) e.textContent = texto;
  };
  const j = corrida, k = j.chefe, m = j.multiplicador;
  $('a-escudo').hidden = !j.escudo; barra('a-dobro', j.tDobro / BONUS.dobro.dura); barra('a-ima', j.tIma / BONUS.ima.dura);
  barra('a-combo', j.combo >= 10 && j.tCombo / COMBO.dura, `Combo ${j.combo}${m > 1 ? ' ' + vezes(m) : ''}`); $('a-combo').classList.toggle('nivel', m > 1);
  barra('chefe', k && k.fase !== 'sai' && !j.fim && 1 - k.onda / k.ondas, CENARIOS[aqui()].chefe.nome);
}
function placar() {
  mostrarAtivos();
  $('metros').textContent = Math.floor(corrida.dist) + (alvo() ? ` m de ${alvo().metros}` : ' m'); $('pegos').textContent = corrida.ganhos;
  const p = corrida.bicho.poder, ligado = corrida.tPoder > 0, b = $('poder');
  b.style.setProperty('--p', (ligado ? corrida.tPoder / p.dura : corrida.energia / p.custo) * 100 + '%');
  b.classList.toggle('pronto', corrida.podeUsar); b.classList.toggle('ligado', ligado);
  b.setAttribute('aria-disabled', !corrida.podeUsar);
  const falta = p.custo - corrida.energia, dica = ligado ? 'Ativo' : corrida.podeUsar ? (toque ? 'Dê 2 toques' : 'Usar (E)') : falta > 0 ? (falta === 1 ? 'Falta 1 petisco' : `Faltam ${falta} petiscos`) : 'Vidas no máximo';
  if ($('p-dica').textContent !== dica) $('p-dica').textContent = dica;
  if ($('p-nome').textContent !== p.nome) $('p-nome').textContent = p.nome;
  while ($('vidas').children.length < corrida.vidas) $('vidas').append(document.createElement('i'));
  $('vidas').setAttribute('aria-label', corrida.vidas === 1 ? '1 vida' : `${corrida.vidas} vidas`);
  [...$('vidas').children].forEach((e, i) => e.classList.toggle('foi', i >= corrida.vidas));
}
// Desafio entre amigos (js/desafio.js). desafio: o que foi aceito; vale no cenário dele, com qualquer bicho, até ser batido ou o jogo fechar.
let desafio = null, passou = false, minhaMarca = null, retrato = null;
// Marca de um bicho só e marca de revezamento não se comparam.
const alvo = () => desafio && partida?.cenario === desafio.cenario && !!partida.equipe === (desafio.bicho === Revezamento.id) ? desafio : null;
const noFim = () => estado === 'fim' || estado === 'desafiar';
function verSePassou() {
  if (passou || !alvo() || Math.floor(corrida.dist) <= alvo().metros) return;
  passou = true; $('cumprida').textContent = 'Você passou a marca do seu amigo!'; apagarAviso(); Som.tocar('comprar');
}
// A corrida interrompida continua guardada enquanto a pessoa decide.
function convidar(d, interrompida) {
  history.replaceState(history.state, '', location.pathname); // recarregar a página não convida de novo
  if (interrompida) try { localStorage.setItem(CHAVE_CORRIDA, JSON.stringify(interrompida)); } catch { /* sem armazenamento */ }
  const trio = d.bicho === Revezamento.id; miniatura($('cv-bicho'), trio ? ficha() : BICHOS.find(b => b.id === d.bicho));
  $('cv-metros').textContent = d.metros + ' m'; $('cv-onde').textContent = `${Desafio.quem(d)} ${noCenario(d.cenario)}. Você passa essa marca?`;
  $('cv-aceitar').onclick = () => {
    desafio = d; salvo.terror = !!cenarioDe(d.cenario).terror; if (!salvo.terror) salvo.cenario = d.cenario;
    revezar(trio); montarCenarios(); escolher(trio ? salvo.equipe[0] : d.bicho); jogar();
  };
  $('cv-nao').onclick = () => { menu(); if (interrompida) retomarCorrida(interrompida); };
  mostrar('convite'); $('cv-aceitar').focus({ preventScroll: true });
}
async function desafiar() {
  const d = minhaMarca; retrato = null; mostrar('desafiar'); $('d-aviso').textContent = '';
  const jeito = () => { const j = Desafio.jeito(retrato); $('d-enviar').hidden = !j; $('d-baixar').hidden = Nativo.app || j === 'imagem'; $('d-copiar').classList.toggle('forte', !j); };
  $('d-imagem').setAttribute('aria-label', Desafio.marca(d)); $('d-voltar').focus({ preventScroll: true });
  try { await Promise.all(['400 40px "Lilita One"', '800 20px Nunito'].map(f => document.fonts.load(f))); } catch { /* usa a letra do sistema */ }
  Desafio.desenhar($('d-imagem'), d, { bicho: bicho(), acessorio: acessorio(), roupa: roupa() });
  jeito(); retrato = await Desafio.imagem($('d-imagem')); jeito();
}
$('desafiar-amigo').onclick = desafiar; $('d-voltar').onclick = () => { mostrar('fim'); $('denovo').focus({ preventScroll: true }); };
$('d-enviar').onclick = async () => {
  try { await Desafio.enviar(minhaMarca, retrato); $('d-aviso').textContent = ''; }
  catch (e) { if (e.name !== 'AbortError') $('d-aviso').textContent = 'Não deu para compartilhar. Copie o convite.'; }
};
$('d-copiar').onclick = async () => {
  try { await navigator.clipboard.writeText(Desafio.texto(minhaMarca)); $('d-aviso').textContent = 'Convite copiado. É só colar na conversa!'; }
  catch { $('d-aviso').textContent = Desafio.link(minhaMarca); }
};
$('d-baixar').onclick = () => {
  if (!retrato) return; const a = document.createElement('a'), u = URL.createObjectURL(retrato);
  a.href = u; a.download = retrato.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
};
// Na última batida, antes da tela de fim: fechar o aplicativo nesse instante não perde o recorde nem devolve a vida.
let recordeAntes = 0;
function registrarFim() {
  const m = Math.floor(corrida.dist); recordeAntes = salvo.recordes[chaveRecorde()] || 0;
  if (m > recordeAntes) salvo.recordes[chaveRecorde()] = m; salvar(); esquecerCorrida();
}
function terminar() {
  const m = Math.floor(corrida.dist), antes = recordeAntes, viajou = corrida instanceof Viagem, bonus = viajou ? 1 : corrida.nivel.bonus;
  $('f-metros').textContent = m + ' m';
  $('f-texto').textContent = m > antes ? (antes ? `Novo recorde! O anterior era ${antes} m.` : `Primeiro recorde ${partida.equipe ? 'no revezamento, ' : ''}${emCenario(idCenario())}!`) : `Seu recorde ${partida.equipe ? 'no revezamento,' : `com ${bicho().nome}`} ${emCenario(idCenario())} é ${antes} m.`;
  const { petiscos, extra } = corrida;
  $('f-petiscos').textContent = `+${corrida.ganhos} petiscos${extra || ((bonus > 1 || viajou) && petiscos) ? ` (${petiscos} ${petiscos === 1 ? 'pego' : 'pegos'}${bonus > 1 ? `, ${vezes(bonus)} do cenário` : viajou ? ', com o bônus de cada cenário' : ''}${extra ? ', mais combo e extras' : ''})` : ''}, ${Conta.saldo(salvo)} no total`;
  const marcos = [0, ...corrida.trechos, corrida.dist].map(Math.floor);
  $('f-feitos').textContent = [partida.equipe && partida.equipe.map((id, i) => `${nomes([id])}: ${marcos[i + 1] - marcos[i]} m`).join(', '), viajou && corrida.etapa && `Portais atravessados: ${corrida.etapa}`, corrida.melhorCombo >= 10 && `Melhor combo: ${corrida.melhorCombo}`, corrida.chefes && `Chefes vencidos: ${corrida.chefes}`].filter(Boolean).join('. ');
  $('f-missoes').textContent = cumpridas.map(m => `Missão cumprida: ${Missoes.texto(m)}. +${m.premio}`).join(' ');
  $('f-album').textContent = ganhas.map(q => `Figurinha nova: ${q.nome}.${Conquistas.premio(q) ? ` ${Conquistas.premio(q).nome} liberado na loja!` : ''}`).join(' ');
  const d = alvo(); $('f-desafio').textContent = !d ? '' : m > d.metros ? `Você bateu a marca do seu amigo, de ${d.metros} m! Desafie de volta.` : `Seu amigo fez ${d.metros} m. ${m === d.metros ? 'Empate! Falta 1 m para passar.' : `Faltaram ${d.metros - m} m para empatar.`}`;
  if (d && m > d.metros) desafio = null;
  minhaMarca = { cenario: partida.cenario, bicho: partida.bicho, metros: m }; $('desafiar-amigo').hidden = !m;
  mostrar('fim'); $('denovo').focus({ preventScroll: true }); oferecerRanking(partida, m); sincronizar();
}
const menu = () => { esquecerCorrida(); if (Conquistas.conferir(salvo).length) salvar(); contarNoAlbum(); mostrar('menu'); montarBichos(); montarCenarios(); escolher(salvo.bicho); };
const pausar = () => { if (estado === 'jogando' && !corrida.fim) { guardarCorrida(); salvar(); mostrar('pausa'); $('continuar').focus(); } };
const continuar = () => { sobra = 0; Som.ligar(); mostrar('jogando'); document.activeElement?.blur(); };
const som = () => { $('som').textContent = salvo.mudo ? 'Som desligado' : salvo.semMusica ? 'Som: só efeitos' : 'Som ligado'; Som.mudo = salvo.mudo; Musica.ligada = !salvo.semMusica; };

$('jogar').onclick = jogar; $('denovo').onclick = comecar; $('recomecar').onclick = () => ensinando() ? ensinar() : comecar();
$('revezar').onclick = () => { revezar(!salvo.trio); escolher(salvo.trio ? salvo.equipe[0] : salvo.bicho, true); };
$('como').onclick = ensinar; $('ja-sei').onclick = fimDaAula;
$('pausar').onclick = pausar; $('continuar').onclick = continuar; $('sair').onclick = $('trocar').onclick = $('voltar').onclick = menu;
const abrirLoja = () => { corrida = new Corrida(bicho()); mostrar('loja'); montarLoja(); $('voltar').focus({ preventScroll: true }); $('loja').scrollTop = 0; };
$('abrir-album').onclick = abrirAlbum; $('al-voltar').onclick = menu;
$('abrir-missoes').onclick = abrirMissoes; $('m-voltar').onclick = menu;
$('abrir-loja').onclick = $('f-loja').onclick = abrirLoja;
$('abrir-ranking').onclick = () => abrirRanking(idCenario()); $('f-ver').onclick = () => abrirRanking(partida.cenario, !!partida.equipe); $('r-voltar').onclick = menu;
$('instalar').onclick = () => { if (!Instalar.pedir()) { mostrar('instalacao'); $('i-voltar').focus({ preventScroll: true }); } };
$('i-voltar').onclick = menu; Instalar.mudou = () => { $('instalar').hidden = estado !== 'menu' || !Instalar.pode; };
$('terror').onclick = () => {
  salvo.terror = !salvo.terror; salvar(); montarCenarios(); tela.pulinho = 1; Som.ligar(); Som.tocar(salvo.terror ? 'apagou' : 'pronto');
  if (salvo.terror) Som.tocar('fantasma');
};
$('poder').onclick = () => { if (!deslizou) corrida.acao('poder'); $('poder').blur(); };
// Três estados: tudo, só efeitos, nada.
$('som').onclick = () => { if (salvo.mudo) salvo.mudo = salvo.semMusica = false; else if (salvo.semMusica) salvo.mudo = true; else salvo.semMusica = true; salvar(); som(); };

// Escape no teclado e o botão voltar do Android. Devolve false quando não há para onde voltar.
function voltar() {
  if (estado === 'menu') return false;
  if (estado === 'jogando') pausar();
  else if (estado === 'pausa') return true; // outro gesto sem querer não pode jogar a corrida fora
  else if (estado === 'adulto') aoDesistir();
  else if (estado === 'desafiar') $('d-voltar').onclick();
  else if (estado === 'convite') $('cv-nao').onclick();
  else if (!$('c-voltar').disabled) { $('c-form').reset(); menu(); }
  return true;
}
Nativo.aoVoltar(voltar);
const TECLAS = { ArrowLeft: 'esquerda', a: 'esquerda', ArrowRight: 'direita', d: 'direita', ArrowUp: 'pular', w: 'pular', ' ': 'pular', ArrowDown: 'abaixar', s: 'abaixar', e: 'poder', Shift: 'poder', Enter: 'poder' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, acao = TECLAS[k];
  if (estado === 'jogando') {
    if (e.target.id === 'ja-sei' && (k === 'Enter' || k === ' ')) return; // deixa o botão agir
    if (acao) { e.preventDefault(); if (!e.repeat) corrida.acao(acao); }
    if (k === 'Escape' || k === 'p') pausar();
  } else if (estado === 'pausa' && !e.repeat && (k === 'Escape' || k === 'p')) continuar();
  else if (k === 'Escape' && estado !== 'menu' && estado !== 'fim') voltar();
  else if (estado === 'menu') {
    if (acao === 'esquerda' || acao === 'direita') {
      const i = BICHOS.indexOf(ficha()), n = BICHOS.length;
      escolher(BICHOS[(i + (acao === 'direita' ? 1 : -1) + n) % n].id, true);
    } else if (!e.repeat && (k === 'Enter' || k === ' ') && !e.target.closest('button')) { e.preventDefault(); jogar(); }
  }
});
// Toque: vale na tela toda, até em cima do botão do poder. As regras ficam em js/gestos.js.
const gestos = new Gestos();
let deslizou = false; // evita que um deslize solto em cima do botão conte como clique
addEventListener('pointerdown', e => {
  deslizou = false;
  if (estado === 'jogando' && !e.target.closest?.('#pausar, #ja-sei')) gestos.desce(e.pointerId, e.clientX, e.clientY, e.timeStamp);
});
addEventListener('pointermove', e => {
  const a = estado === 'jogando' && gestos.move(e.pointerId, e.clientX, e.clientY, e.timeStamp);
  if (a) { deslizou = true; corrida.acao(a); }
});
addEventListener('pointerup', e => {
  const a = gestos.sobe(e.pointerId, e.clientX, e.clientY, e.timeStamp);
  if (a && estado === 'jogando') corrida.acao(a);
});
addEventListener('pointercancel', e => gestos.dedos.delete(e.pointerId));
addEventListener('click', () => { if (estado !== 'menu') Nativo.vigiar(); });
addEventListener('blur', pausar); addEventListener('pagehide', pausar);
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); else if (estado === 'menu') contarNoMenu(); });

let espera = 0, desdeGuardar = 0;
function quadro(agora) {
  const d = Math.min(.05, (agora - ultimo) / 1000 || 0); ultimo = agora;
  requestAnimationFrame(quadro); // pede o próximo já aqui: um erro num quadro não para o jogo
  if (estado === 'jogando') {
    // Passo fixo: o jogo se comporta igual em qualquer tela.
    for (sobra += d; sobra >= 1 / 120; sobra -= 1 / 120) corrida.passoDe(1 / 120);
    if (!ensinando()) { contarMissoes(); verSePassou(); } // antes dos eventos: a última batida já salva tudo
    for (const e of corrida.eventos.splice(0)) {
      Som.tocar(e.tipo); vibrar(e.tipo);
      if (e.tipo === 'chao') tela.soltar('poeira', corrida.x, .05);
      if (!ensinando() && (e.tipo === 'petisco' || e.tipo === 'venceu')) { salvo.ganhos += corrida.ganhos - guardados; guardados = corrida.ganhos; salvar(); }
      if (e.tipo === 'petisco') tela.soltar('brilho', e.x, e.y + .3);
      if (e.tipo === 'poder' && corrida.bicho.poder.id === 'urro') Som.tocar('morsa');
      if (e.tipo === 'poder' && corrida.bicho.poder.id === 'vida') tela.soltar('vida', corrida.x, corrida.y + .7);
      if (e.tipo === 'quebra') { tela.soltar('estrela', corrida.x, .5); tela.tremor = .5; }
      if (e.tipo === 'escudo') { tela.soltar('estrela', corrida.x, .6); tela.tremor = .5; }
      if (e.tipo === 'bonus') tela.soltar('brilho', corrida.x, corrida.y + .6);
      if (e.tipo === 'ataque') tela.tremor = Math.max(tela.tremor, .3);
      if (e.tipo === 'venceu') { $('cumprida').textContent = `${CENARIOS[aqui()].chefe.nome} foi embora! +${Math.floor(CHEFE.premio * corrida.nivel.bonus)} petiscos`; apagarAviso(); tela.soltar('vida', corrida.x, corrida.y + .7); }
      if (e.tipo === 'portal') { tela.clarao = 1; $('cumprida').textContent = CENARIOS[e.cenario].nome; apagarAviso(); }
      if (e.tipo === 'pisada') tela.tremor = Math.max(tela.tremor, .6);
      if (e.tipo === 'batida') { tela.soltar('estrela', corrida.x, .7); tela.tremor = 1; }
      if (e.tipo === 'troca') { tela.trocar(e.saiu, corrida); mostrarVidas(); $('cumprida').textContent = `Agora é a vez de ${corrida.bicho.nome}!`; apagarAviso(); guardarCorrida(); }
      if (e.tipo === 'fim') { espera = 1.1; registrarFim(); }
    }
    placar(); mostrarAula();
    if (corrida.fim) Musica.parar(); else Musica.tocar(aqui(), 1 + Math.min(.15, corrida.dist / 8000));
    if (corrida.completa) fimDaAula();
    if ((desdeGuardar += d) >= 1) { desdeGuardar = 0; guardarCorrida(); salvar(); } // para quando o aparelho fecha sem avisar
    if (corrida.fim && (espera -= d) <= 0) terminar();
  }
  if (estado !== 'pausa') pintar(d);
}
new ResizeObserver(() => { tela.ajustar(); pintar(0); }).observe($('tela'));
tela.ajustar(); som();
const interrompida = lerCorrida(), convite = Desafio.ler(location.search); menu();
if (convite) convidar(convite, interrompida); else if (interrompida) retomarCorrida(interrompida);
sincronizar().then(conferirCompras);
Compras.loja?.addListener('transactionUpdated', conferirCompras); // pagamento pendente aprovado, por exemplo
Compras.buscarPrecos().then(() => { if (estado === 'loja') montarLoja(); }, () => { /* loja fora do ar: os pacotes não aparecem */ }); requestAnimationFrame(quadro);
}
