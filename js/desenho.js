// Ferramentas de desenho compartilhadas. Tudo usa uma grade em que 100 = largura de uma pista.
const TAU = Math.PI * 2;
const TINTA = '#1f1838';

const Desenho = {
  // Forma chapada, com sombra suave opcional embaixo à direita.
  forma(c, cor, caminho, sombra) {
    c.beginPath(); caminho(c); c.fillStyle = cor; c.fill();
    if (!sombra) return;
    c.save();
    c.beginPath(); caminho(c); c.clip();
    c.beginPath(); c.rect(-500, -500, 1000, 1000);
    c.translate(-7, -6); caminho(c);
    c.fillStyle = 'rgba(40,10,70,.2)'; c.fill('evenodd');
    c.restore();
  },
  caixa: (x, y, w, h, r = 4) => c => c.roundRect(x, y, w, h, r),
  elipse: (x, y, a, b = a, r = 0) => c => {
    c.moveTo(x + a * Math.cos(r), y + a * Math.sin(r));
    c.ellipse(x, y, a, b, r, 0, TAU);
  },
  poligono: (...p) => c => {
    for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]);
    c.closePath();
  },
  // Linha grossa: reta com 2 pontos, curva com 3, curva dupla com 4.
  membro(c, cor, largura, ...p) {
    c.beginPath(); c.moveTo(p[0], p[1]);
    if (p.length === 8) c.bezierCurveTo(...p.slice(2));
    else if (p.length === 6) c.quadraticCurveTo(...p.slice(2));
    else c.lineTo(p[2], p[3]);
    c.lineCap = 'round'; c.strokeStyle = cor; c.lineWidth = largura; c.stroke();
  }
};
