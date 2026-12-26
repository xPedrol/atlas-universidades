// Nomes escritos no mapa: cidades, estados e águas. Cada nome vira uma imagem uma vez só e depois acompanha o relevo.
import { mundo } from './viagem.js';
const TETO = { 1: 1100, 2: 1100, 3: 900, 4: 700, 5: 620, 6: 420, 7: 240, 8: 150 };
export class Nomes {
  constructor(tela, dados, relevo) {
    this.tela = tela; this.g = tela.getContext('2d'); this.rel = relevo; this.t = 0;
    const p = (lon, lat, o) => { const [x, y] = mundo(lon, lat); return { x, y, h: relevo.altitude(x, y), v: 0, alvo: 0, ...o }; };
    this.L = [
      ...dados.aguas.map(([n, lon, lat, a, b, r, k]) => p(lon, lat, { n, tipo: 'agua', pts: b > 9000 ? [[0, 0], [1.5, 2.6], [2.5, 5]].map(([i, j]) => p(lon + i, lat + j, { h: 0 })) : null, min: a, max: b, rot: r * Math.PI / 180, k, pr: 0, h: 0 })),
      ...dados.estados.map(([n, uf, E, m]) => p(...E[0], { pts: E.map(q => p(...q)), n: n.toUpperCase(), tipo: 'estado', min: 190, max: 260 + m * 620, pr: 2, k: 1 })),
      ...dados.cidades.map(([n, lon, lat, r, cap]) => p(lon, lat, { n, tipo: 'cidade', min: 0, max: cap ? 1200 : TETO[r] || 96, pr: cap ? 3 : 3 + r, k: r <= 4 ? 1.12 : r <= 7 ? 1 : .92, r }))
    ];
    this.cache = new Map();
  }
  tamanho(w, h, dpr, base) { this.w = w; this.hh = h; this.dpr = dpr; this.b = base; this.tela.width = Math.round(w * dpr); this.tela.height = Math.round(h * dpr); this.cache.clear(); this.t = 0; }
  #img(l) {
    let c = this.cache.get(l); if (c) return c;
    const s = this.b * l.k, d = this.dpr, F = l.tipo === 'agua' ? `italic 400 ${s * 1.12}px "Libre Caslon Text"` : l.tipo === 'estado' ? `400 ${s * 1.22}px Marcellus` : `500 ${s}px Commissioner`;
    const esp = l.tipo === 'agua' ? s * .16 : l.tipo === 'estado' ? s * .34 : 0, k = document.createElement('canvas'), g = k.getContext('2d');
    g.font = F; g.letterSpacing = esp + 'px'; const w = g.measureText(l.n).width - esp, m = 5, H = s * 1.7;
    k.width = Math.ceil((w + m * 2) * d); k.height = Math.ceil((H + m) * d); g.scale(d, d); g.font = F; g.letterSpacing = esp + 'px'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = l.tipo === 'agua' ? 'rgba(240,247,246,.75)' : 'rgba(253,250,244,.86)'; g.lineWidth = l.tipo === 'estado' ? 4 : 3.4; g.strokeText(l.n, m, (H + m) / 2);
    g.fillStyle = l.tipo === 'agua' ? '#5b8a99' : l.tipo === 'estado' ? 'rgba(94,72,54,.82)' : l.r <= 6 ? '#5b4838' : '#6e5642'; g.fillText(l.n, m, (H + m) / 2);
    c = { k, w: w + m * 2, h: H + m }; this.cache.set(l, c); return c;
  }
  // escolhe quem aparece: águas, estados e cidades por importância, sem encostar em pinos nem nos textos da página
  #bate(s, c, rot, pagina) { for (let i = -6; i <= 6; i++) { const x = s.x + Math.cos(rot) * c.w * i / 12, y = s.y + Math.sin(rot) * c.w * i / 12, f = c.h * .5; if (pagina.some(r => x > r[0] - f && x < r[2] + f && y > r[1] - f && y < r[3] + f)) return true; } return false; }
  #arruma(cam, D, foco, ocupado, pagina = []) {
    const R = ocupado.slice(), s = this.s ??= {}, livre = (x, y, w, h) => R.every(r => x > r[2] || x + w < r[0] || y > r[3] || y + h < r[1]); let n = 0;
    const al = D * 1.5;
    for (const l of this.L) {
      l.alvo = 0; if (D < l.min || D > l.max || n > 46) continue;
      // enquanto o nome está visível ele não troca de lugar; escondido, procura o primeiro lugar livre
      const op = l.pts ? (l.v > 0 ? [l] : l.pts) : l.tipo === 'cidade' ? (l.v > 0 ? [l.esq] : [0, 1]) : [l];
      for (const q of op) {
        const P = l.tipo === 'cidade' ? l : q, esq = l.tipo === 'cidade' ? q : 0;
        if (Math.abs(P.x - foco[0]) > al * 1.6 || Math.abs(P.y - foco[1]) > al * 1.4) continue;
        if (!cam.tela(P.x, P.y, this.rel.altura(P.h, D), s) || s.w > D * 1.5) continue;
        if (s.x < -60 || s.y < -10 || s.x > this.w + 60 || s.y > this.hh + 10) continue;
        const c = this.#img(l), m = l.tipo === 'cidade' ? 7 : 12, X = l.tipo === 'cidade' ? (esq ? s.x - 5 - c.w : s.x + 5) : s.x - c.w / 2, Y = s.y - c.h / 2;
        const cr = Math.abs(Math.cos(l.rot || 0)), sr = Math.abs(Math.sin(l.rot || 0)), bw = c.w * cr + c.h * sr, bh = c.w * sr + c.h * cr;
        const bx = l.rot ? s.x - bw / 2 : X, by = l.rot ? s.y - bh / 2 : Y;
        if (l.tipo !== 'cidade' && (bx < 6 || by < 6 || bx + bw > this.w - 6 || by + bh > this.hh - 6)) continue; if (l.max >= 9000 && (this.hh < 520 || this.#bate(s, c, l.rot, pagina))) continue; if (l.max < 9000 && !livre(bx - m, by - 1, bw + m * 2, bh + 2)) continue;
        R.push([bx - m, by - 1, bx + bw + m, by + bh + 1]); l.alvo = 1; l.esq = esq; if (l.pts) { l.x = P.x; l.y = P.y; l.h = P.h; } n++; break;
      }
    }
  }
  desenha(cam, D, foco, ocupado, dt, alfa) {
    const g = this.g, s = this.s ??= {}; this.t -= dt; if (this.t <= 0) { this.t = .16; this.#arruma(cam, D, foco, ocupado(), this.pagina); }
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.hh); let vivo = false;
    if (alfa <= .003) return false;
    for (const l of this.L) {
      if (!l.v && !l.alvo) continue; const v = l.v + Math.sign(l.alvo - l.v) * dt * 4.5; l.v = l.alvo ? Math.min(1, v) : Math.max(0, v); if (l.v !== l.alvo) vivo = true; if (!l.v) continue;
      if (!cam.tela(l.x, l.y, this.rel.altura(l.h, D), s)) continue; const c = this.#img(l); g.globalAlpha = l.v * alfa * Math.min(1, Math.max(0, (D * 1.6 - s.w) / (D * .3)));
      if (l.rot) { g.save(); g.translate(s.x, s.y); g.rotate(l.rot); g.drawImage(c.k, -c.w / 2, -c.h / 2, c.w, c.h); g.restore(); }
      else if (l.tipo === 'cidade') { g.fillStyle = '#6e5642'; g.beginPath(); g.arc(s.x, s.y, l.r <= 6 ? 2.6 : 2, 0, 7); g.fill(); g.drawImage(c.k, l.esq ? s.x - 3 - c.w : s.x + 3, s.y - c.h / 2, c.w, c.h); }
      else g.drawImage(c.k, s.x - c.w / 2, s.y - c.h / 2, c.w, c.h);
    }
    g.globalAlpha = 1; return vivo;
  }
}
