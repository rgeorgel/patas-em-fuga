// Primeira corrida guiada: um movimento por vez, sem perder vida. Não conta metros, petiscos nem missões.
// O obstáculo chega devagar e espera a "para" metros do bicho até a pessoa fazer o movimento certo.
if (typeof module !== 'undefined') ({ Corrida: globalThis.Corrida } = require('./corrida.js'));
const AULA = { velocidade: 8.5, longe: 20, para: 2.5, freia: 3, petiscos: 5, mostra: 3 };
// texto[0] é para teclado, texto[1] para toque.
const LICOES = [
  { id: 'desviar', texto: ['Aperte ← ou → para desviar', 'Deslize o dedo para o lado e desvie'] },
  { id: 'pular', texto: ['Aperte ↑ para pular', 'Deslize o dedo para cima e pule'] },
  { id: 'abaixar', texto: ['Aperte ↓ para se abaixar', 'Deslize o dedo para baixo e se abaixe'] },
  { id: 'poder', texto: ['Pegue os petiscos: eles carregam o poder', 'Pegue os petiscos: eles carregam o poder'], pronto: ['Poder pronto! Aperte E para usar', 'Poder pronto! Dê dois toques na tela'] }
];
class Aula extends Corrida {
  constructor(bicho, nivel = {}) {
    super(bicho, Math.random, { tempo: [1, 1], bonus: 1, buracos: 0, rolantes: 0, gravidade: nivel.gravidade });
    Object.assign(this, { licao: 0, errou: false, tUsou: 0, completa: false }); this.montar();
  }
  get cruzeiro() { return AULA.velocidade; }
  // Metros até o obstáculo que ainda pede o movimento; Infinity se já dá para passar.
  get falta() {
    const o = this.itens.find(o => o.licao && !o.voa && o.z > .34 && Math.abs(o.pista - this.pista) < .5);
    if (!o) return Infinity;
    const fez = { pular: this.y > 0 || this.vy > 0 || this.tPulo > 0, abaixar: this.y === 0 && this.tAbaixado > 0 }[o.tipo];
    return fez ? Infinity : o.z;
  }
  get velocidade() { return super.velocidade * Math.max(0, Math.min(1, (this.falta - AULA.para) / AULA.freia)); }
  texto(toque) {
    const l = LICOES[this.licao], i = toque ? 1 : 0;
    if (this.tUsou) return this.bicho.poder.frase;
    if (l.pronto && this.podeUsar) return l.pronto[i];
    return (this.errou ? 'Quase! ' : '') + l.texto[i];
  }
  encher() { /* na aula não há linhas sorteadas */ }
  montar() {
    const { id } = LICOES[this.licao], z = AULA.longe;
    if (id === 'poder') for (let i = 0; i < AULA.petiscos; i++) this.itens.push({ tipo: 'petisco', pista: this.pista, z: z * .6 + i * 1.4, y: .25 });
    else for (const pista of id === 'desviar' ? [this.pista] : [-1, 0, 1]) this.itens.push({ tipo: id, pista, z, y: 0, variante: 0, licao: true });
  }
  passoDe(d) {
    if (this.completa) return;
    super.passoDe(d);
    if (LICOES[this.licao].id === 'poder') {
      if (this.poderes) {
        this.tUsou += d;
        if (this.tUsou >= AULA.mostra && !this.ativo('voo') && this.y === 0) this.completa = true;
      } else if (!this.podeUsar && !this.itens.some(o => o.tipo === 'petisco' && o.z > -.5)) this.montar(); // perdeu a trilha: vem outra
      return;
    }
    const vindo = this.itens.filter(o => o.licao);
    if (vindo.some(o => !o.voa && o.z > -.5)) return;
    const certo = vindo.some(o => !o.voa);
    for (const o of vindo) o.licao = false;
    if (certo) { this.licao++; this.avisar('acertou'); }
    this.errou = !certo; this.montar();
  }
  carregar() {
    const c = this.bicho.poder.custo;
    if (this.poderes || this.energia >= c) return;
    this.energia = Math.min(c, this.energia + Math.ceil(c / AULA.petiscos));
    if (this.energia === c) this.avisar('pronto');
  }
  // Errar não custa nada: a fileira voa longe e a lição vem de novo.
  bater() {
    for (const o of this.itens) if (o.licao && !o.voa) o.voa = { t: 0, lado: o.pista >= this.x ? 1 : -1 };
    this.vEstica = -4; this.avisar('quebra');
  }
}
if (typeof module !== 'undefined') module.exports = { Aula, AULA, LICOES };
