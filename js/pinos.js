// Os 116 pontos: botões de verdade, para clique, teclado e leitor de tela.
import { mundo } from './viagem.js';
export const TIPO = { f: 'Federal', e: 'Estadual', m: 'Municipal' };
export class Pinos {
  constructor(pai, U, relevo, abrir) {
    this.rel = relevo; this.t = 0; this.ativa = -1; this.pai = pai;
    this.P = U.map((u, i) => {
      const [x, y] = mundo(u.lon, u.lat), b = document.createElement('button'); b.type = 'button'; b.className = 'pino ' + u.t; b.tabIndex = -1; b.style.visibility = 'hidden';
      b.setAttribute('aria-label', `${u.s}, ${u.n}, ${u.m}, ${u.uf}`); b.innerHTML = `<i class="haste"></i><i class="cab"></i><span class="sig">${u.s}</span>`; b.addEventListener('click', () => abrir(i));
      pai.append(b); return { i, x, y, h: u.alt ?? relevo.altitude(x, y), b, u, vis: false, lado: '', w: 0, sx: 0, sy: 0 };
    });
    // vizinhas no mesmo lugar recebem hastes de alturas diferentes, para não esconder uma à outra
    this.P.forEach(p => { const usados = this.P.filter(q => q.i < p.i && Math.hypot(q.x - p.x, q.y - p.y) < 4.5).map(q => q.n); let n = 0; while (usados.includes(n)) n++; p.n = n; p.b.style.setProperty('--n', n); });
  }
  mede() { for (const p of this.P) p.w = p.b.lastChild.offsetWidth; this.t = 0; }
  marca(i) { if (this.ativa === i) return; this.P[this.ativa]?.b.classList.remove('ativa'); this.P[i]?.b.classList.add('ativa'); this.ativa = i; this.t = 0; }
  desenha(cam, D, rota, dt, { livre, siglas, acende = 2 }) {
    const s = this.s ??= {}, W = cam.w, H = cam.h, perto = D < 1500; this.t -= dt; const arruma = this.t <= 0; if (arruma) this.t = .16;
    const esc = Math.min(1, Math.max(W > 820 ? .64 : .5, .5 + .5 * (1 - (Math.log(D) - 4.6) / 4))); if (Math.abs(esc - (this.esc || 0)) > .004) { this.esc = esc; this.pai.style.setProperty('--e', esc.toFixed(3)); }
    const caixas = [];
    for (const p of this.P) {
      let v = !(this.fora?.has(p.u.t) && p.i !== this.ativa) && cam.tela(p.x, p.y, this.rel.altura(p.h, D), s) && s.w < D * 1.75 && s.x > -30 && s.x < W + 30 && s.y > -10 && s.y < H + 130 && acende * 1.0 > (p.ordem ?? 0);
      if (v && p.i !== this.ativa && livre.some(r => s.x > r[0] && s.x < r[2] && s.y - 20 > r[1] && s.y - 20 < r[3])) v = false;
      if (v !== p.vis) { p.vis = v; p.b.style.visibility = v ? 'visible' : 'hidden'; p.b.tabIndex = v ? 0 : -1; if (!v) { p.lado = ''; p.b.lastChild.className = 'sig'; } }
      if (!v) continue; p.sx = s.x; p.sy = s.y;
      p.b.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0)`;
      const f = p.i <= rota + .001; if (f !== p.f) { p.f = f; p.b.classList.toggle('feita', f); }
    }
    if (arruma) this.#siglas(D, siglas, livre, perto, W, H);
  }
  #siglas(D, liga, livre, perto, W, H) {
    const R = livre.slice(), bate = (x, y, w, h) => R.some(r => x < r[2] && x + w > r[0] && y < r[3] && y + h > r[1]), e = this.esc, V = this.P.filter(p => p.vis).sort((a, b) => (b.i === this.ativa) - (a.i === this.ativa) || b.u.longa - a.u.longa || b.u.mat - a.u.mat);
    this.caixas = livre.slice(); const topo = p => p.sy - (p.i === this.ativa ? 78 : (24 + p.n * 21) * e);
    for (const p of V) { const y = topo(p); R.push([p.sx - 9 * e, y - 9 * e, p.sx + 9 * e, y + 9 * e]); this.caixas.push([p.sx - 10, y - 12, p.sx + 10, p.sy + 4]); }
    for (const p of V) {
      let lado = ''; if (liga && perto && p.i !== this.ativa) {
        const y = topo(p) - 13, o = 13 * e + 2, D_ = [p.sx + o, y, 'dir'], E_ = [p.sx - o - p.w, y, 'esq'], op = p.lado === 'esq' ? [E_, D_] : [D_, E_];
        for (const [x, yy, l] of op) if (x > 6 && x + p.w < W - 6 && !bate(x, yy, p.w, 26)) { lado = l; R.push([x - 4, yy, x + p.w + 4, yy + 26]); this.caixas.push([x - 4, yy, x + p.w + 4, yy + 26]); break; }
      }
      if (lado !== p.lado) { p.lado = lado; p.b.lastChild.className = 'sig ' + lado; }
    }
  }
}
