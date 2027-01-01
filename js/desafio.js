// Desafiar um amigo: uma imagem da corrida e um link "bata minha marca".
// O link leva só cenário, bicho e metros. Sem apelido: não diz quem mandou nem deixa escrever nada a quem recebe.
const Desafio = {
  site: 'https://patas.georgel.ca/',
  // No aplicativo o endereço da página é localhost, que não serve para o amigo.
  get base() { return Nativo.app ? this.site : location.origin + location.pathname; },
  link(d) { return `${this.base}?desafio=${d.cenario}-${d.bicho}-${d.metros}`; },
  // O desafio que veio no endereço, ou null se não há ou não faz sentido.
  ler(busca) {
    const [, cenario, bicho, metros] = /^([a-z]+)-([a-z]+)-([1-9]\d{0,5})$/.exec(new URLSearchParams(busca).get('desafio') || '') || [];
    return metros <= 100000 && cenarioDe(cenario) && (bicho === Revezamento.id || BICHOS.some(b => b.id === bicho)) ? { cenario, bicho, metros: +metros } : null;
  },
  // Bicho "trio": a marca é de um revezamento.
  quem: d => d.bicho === Revezamento.id ? 'no revezamento,' : `com ${BICHOS.find(b => b.id === d.bicho).nome}`,
  marca: d => `${d.metros} m ${Desafio.quem(d)} ${noCenario(d.cenario)}`,
  texto(d) { return `Corri ${this.marca(d)} em Patas em Fuga. Bata minha marca! ${this.link(d)}`; },
  // Retrato do bicho vestido na pista, em 1080 x 1350.
  desenhar(cv, d, { bicho, acessorio, roupa }) {
    cv.width = 1080; cv.height = 1350;
    const w = 540, h = 675, t = Object.assign(new Tela(cv), { w, h, d: 2, t: 1.2 }), c = t.c; // t: um instante de olhos abertos
    t.desenhar(new Corrida(bicho), 0, { cenario: cenarioDe(d.cenario), menu: true, portal: portalDoMenu(d.cenario), painel: h * .85, acessorio, roupa });
    c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    // Encolhe o texto que não couber na largura.
    const escrever = (texto, y, tam, cor, contorno, fonte = '400 {}px "Lilita One", sans-serif') => {
      c.font = fonte.replace('{}', tam); const cabe = Math.min(1, (w - 48) / c.measureText(texto).width); c.font = fonte.replace('{}', tam * cabe);
      if (contorno) { c.strokeStyle = TINTA; c.lineWidth = contorno; c.strokeText(texto, w / 2, y); }
      c.fillStyle = cor; c.fillText(texto, w / 2, y);
    };
    escrever('Patas em Fuga', 50, 32, '#fff', 8);
    escrever(`${d.metros} m`, 142, 98, '#dcf045', 16);
    escrever(d.bicho === Revezamento.id ? 'no revezamento' : `com ${bicho.nome}`, 184, 28, '#fff', 8);
    c.fillStyle = TINTA; c.fillRect(0, h - 104, w, 104);
    escrever('Você bate essa marca?', h - 57, 36, '#dcf045', 0);
    escrever(`${cenarioDe(d.cenario).nome}  •  ${new URL(this.site).host}`, h - 23, 20, '#fff', 0, '800 {}px Nunito, sans-serif');
  },
  imagem: cv => new Promise(ok => cv.toBlob(b => ok(b && new File([b], 'patas-em-fuga.png', { type: 'image/png' })), 'image/png')),
  // Com que dá para compartilhar aqui: 'app', 'imagem', 'texto' ou null.
  jeito(imagem) {
    if (Nativo.app) return Nativo.plugin('Compartilhar') && imagem ? 'app' : null;
    try { if (imagem && navigator.canShare?.({ files: [imagem] })) return 'imagem'; } catch { /* navegador antigo */ }
    return navigator.share ? 'texto' : null;
  },
  async enviar(d, imagem) {
    const text = this.texto(d), jeito = this.jeito(imagem);
    if (jeito === 'app') return Nativo.plugin('Compartilhar').enviar({ texto: text, imagem: await this.base64(imagem) });
    return navigator.share(jeito === 'imagem' ? { text, files: [imagem] } : { text });
  },
  base64: arquivo => new Promise((ok, erro) => { const l = new FileReader(); l.onload = () => ok(l.result.split(',')[1]); l.onerror = erro; l.readAsDataURL(arquivo); })
};
