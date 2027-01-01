// Viagem: uma corrida só que atravessa portais de um cenário para o outro. Tem recorde e ranking próprios.
// Passa por todos os cenários de js/cenarios.js, do mais fácil ao mais difícil, e recomeça. O castelo fica de fora: o modo terror é escolha de cada um.
if (typeof module !== 'undefined') ({ Corrida: globalThis.Corrida, CHEFE: globalThis.CHEFE } = require('./corrida.js'));
// cada: metros de um portal ao seguinte. respiro: segundos livres depois dele, porque o que vem do outro lado só aparece ao atravessar.
// antesDoChefe: se o portal cairia a menos metros que isto do chefe, ele espera o chefe ir embora.
const PORTAL = { cada: 300, respiro: 1.6, antesDoChefe: 60 };
const ROTA = Object.keys(CENARIOS).filter(c => !CENARIOS[c].terror).sort((a, b) => CENARIOS[a].nivel.bonus - CENARIOS[b].nivel.bonus);
// Ficha para menus e imagens: o visual é o do primeiro cenário.
const VIAGEM = {
  ...CENARIOS[ROTA[0]], id: 'viagem', nome: 'Viagem',
  nivel: { nome: 'Todos em uma corrida', desafio: 'Atravesse portais de um cenário para o outro sem parar. Os petiscos valem o bônus de onde você está.' }
};
// Como CENARIOS[id], mas conhece também a viagem.
const cenarioDe = id => id === VIAGEM.id ? VIAGEM : Object.hasOwn(CENARIOS, id) ? CENARIOS[id] : undefined;
const noCenario = id => id === VIAGEM.id ? 'na Viagem' : `no cenário ${cenarioDe(id).nome}`;
const emCenario = id => id === VIAGEM.id ? 'na Viagem' : `em ${cenarioDe(id).nome}`;

// No menu e na imagem do desafio, um portal atrás do bicho mostra o que é a viagem.
const portalDoMenu = id => id === VIAGEM.id ? { z: 5, cenario: CENARIOS[ROTA.at(-1)] } : null;

class Viagem extends Corrida {
  // fator: multiplica o bônus de todos os cenários (petiscos em dobro de quem apoia).
  constructor(bicho, sorteio = Math.random, fator = 1) {
    super(bicho, sorteio, Viagem.nivel(0, fator));
    // portal: { z } até ser atravessado. guardado: petiscos já pagos nos cenários anteriores; contados: quantos eram, sem o bônus.
    Object.assign(this, { fator, etapa: 0, portal: null, proxPortal: PORTAL.cada, guardado: 0, contados: 0 });
  }
  static nivel(etapa, fator) { const n = CENARIOS[ROTA[etapa % ROTA.length]].nivel; return { ...n, bonus: n.bonus * fator }; }
  static retomar(bicho, dados) {
    if (!Number.isInteger(dados?.etapa) || dados.etapa < 0 || !(dados.fator > 0)) return null;
    const j = Corrida.retomar(bicho, Viagem.nivel(dados.etapa, dados.fator), dados);
    return j && Object.assign(new Viagem(bicho, Math.random, dados.fator), j);
  }
  get cenario() { return ROTA[this.etapa % ROTA.length]; }
  get proximoCenario() { return ROTA[(this.etapa + 1) % ROTA.length]; }
  // O que foi pego antes do portal continua valendo o bônus de lá.
  get ganhos() { return Math.floor(this.guardado + (this.petiscos + this.extra - this.contados) * this.nivel.bonus); }

  // Chamada também pelo construtor de Corrida, antes de haver portal: aí vale só a linha comum.
  novaLinha() {
    const m = this.dist + this.proxima;
    if (!this.portal && !this.chefe && m >= this.proxPortal && m < this.proxChefe - PORTAL.antesDoChefe) { this.novoPortal(); return; }
    // Depois do portal, as linhas já são do próximo cenário.
    const daqui = this.nivel; if (this.portal) this.nivel = Viagem.nivel(this.etapa + 1, this.fator);
    super.novaLinha(); this.nivel = daqui;
  }
  novoPortal() {
    const z = this.proxima, c = this.cruzeiro, pista = Math.floor(this.sorteio() * 3) - 1;
    this.portal = { z };
    for (let i = 0; i < 6; i++) this.itens.push({ tipo: 'petisco', pista, z: z + c * (.45 + i * .1), y: .25 });
    this.proxima = z + c * PORTAL.respiro; this.avisar('surgiu');
  }
  passoDe(d) {
    const p = this.portal, antes = this.dist;
    super.passoDe(d);
    if (p && (p.z -= this.dist - antes) <= 0) this.atravessar(p.z);
  }
  atravessar(z) {
    const total = this.petiscos + this.extra;
    this.guardado += (total - this.contados) * this.nivel.bonus; this.contados = total;
    this.etapa++; this.portal = null; this.proxPortal = this.dist + PORTAL.cada; this.nivel = Viagem.nivel(this.etapa, this.fator);
    // O que ficou para trás é do outro cenário, que o novo não sabe desenhar.
    this.itens = this.itens.filter(o => o.z > z || ['petisco', 'bonus'].includes(o.tipo));
    this.avisar('portal', { cenario: this.cenario });
  }
}
if (typeof module !== 'undefined') module.exports = { Viagem, VIAGEM, PORTAL, ROTA, cenarioDe, portalDoMenu, noCenario, emCenario };
