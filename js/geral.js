// Mapa inteiro: a qualquer momento da viagem a câmera sobe, o país aparece e dá para arrastar, aproximar e abrir um ponto.
import { mundo } from './viagem.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D_MIN = 46;
const FORA = '.guia,.busca,#indice,#painel,#palco,.topo,.lupa,.tipos,dialog,.pino';
const [X0, Y1] = mundo(-73, 5), [X1, Y0] = mundo(-34.6, -33.5);

export class MapaInteiro {
  constructor(cam) {
    this.cam = cam; this.e = null; this.a = null; this.dedos = new Map(); this.andou = 0;
    addEventListener('wheel', e => { if (!this.vivo || e.target.closest?.('.folha,#achados,dialog')) return; e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * .0021), e.clientX, e.clientY); }, { passive: false });
    addEventListener('pointerdown', e => { if (!this.vivo || e.button || e.target.closest?.(FORA)) return; this.dedos.set(e.pointerId, [e.clientX, e.clientY]); this.andou = 0; document.body.classList.add('arrasta'); });
    addEventListener('pointermove', e => {
      const p = this.dedos.get(e.pointerId); if (!p || !this.vivo) return; const n = [e.clientX, e.clientY];
      if (this.dedos.size === 1) this.arrasta(n[0] - p[0], n[1] - p[1]);
      else { const o = [...this.dedos].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(n[0] - o[0], n[1] - o[1]); if (d1 > 8) this.zoom(d0 / d1, (n[0] + o[0]) / 2, (n[1] + o[1]) / 2); this.arrasta((n[0] - p[0]) / 2, (n[1] - p[1]) / 2); }
      this.dedos.set(e.pointerId, n);
    });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { this.dedos.delete(e.pointerId); if (!this.dedos.size) document.body.classList.remove('arrasta'); });
  }
  get vivo() { return !!this.a && !this.pausa; }
  entra(vista, rota) { this.base = vista; this.a = { ...vista, rota, tipo: 'geral', i: -1 }; this.e = { ...this.a }; }
  sai() { this.a = this.e = null; this.dedos.clear(); document.body.classList.remove('arrasta'); }
  // com a tela girada ou redimensionada, a vista larga continua mostrando o país inteiro
  refaz(vista) { if (!this.a) return; const cheio = this.a.D > this.base.D * .97; this.base = vista; if (cheio) Object.assign(this.a, { x: vista.x, y: vista.y, D: vista.D }); this.#limita(); }
  arrasta(dx, dy) {
    const { a, cam } = this, k = 2 * a.D * cam.tan / cam.h, z = a.az * Math.PI / 180, s = Math.sin(a.inc * Math.PI / 180), v = dy * k / s, u = dx * k;
    this.andou += Math.abs(dx) + Math.abs(dy); a.x += -Math.cos(z) * u + Math.sin(z) * v; a.y += Math.sin(z) * u + Math.cos(z) * v; this.#limita();
  }
  zoom(f, sx = this.cam.w / 2, sy = this.cam.h / 2) {
    const a = this.a, D = clamp(a.D * f, D_MIN, this.base.D), k = D / a.D, p = this.#chao(sx, sy); if (k === 1) return;
    if (p) { a.x = p[0] + (a.x - p[0]) * k; a.y = p[1] + (a.y - p[1]) * k; } a.D = D; this.#limita();
  }
  #chao(sx, sy) { // ponto do terreno sob o cursor
    const { cam } = this, qx = (sx / cam.w * 2 - 1 + cam.ox * 2) * cam.tan * cam.aspecto, qy = (1 - sy / cam.h * 2 - cam.oy * 2) * cam.tan, { L, R, U, O } = cam;
    const dz = L.z + qx * R.z + qy * U.z; if (dz > -.05) return null; const t = -O.z / dz; return [O.x + (L.x + qx * R.x + qy * U.x) * t, O.y + (L.y + qx * R.y + qy * U.y) * t];
  }
  #limita() {
    const { a, base: b } = this, f = Math.sqrt(clamp(1.02 - a.D / b.D, 0, 1)), k = clamp(Math.log(b.D / a.D) / Math.log(b.D / 300), 0, 1);
    a.x = clamp(a.x, b.x + (X0 - b.x) * f, b.x + (X1 - b.x) * f); a.y = clamp(a.y, b.y + (Y0 - b.y) * f, b.y + (Y1 - b.y) * f);
    a.inc = b.inc + (46 - b.inc) * k; a.az = b.az * (1 - k * .7); a.ox = b.ox * (1 - k); a.oy = b.oy * (1 - k); // de perto, a mesma diagonal da viagem
  }
  passo(dt) {
    const { a, e } = this, k = 1 - Math.exp(-(this.dedos.size ? 22 : 9) * dt); for (const c of ['x', 'y', 'az', 'inc', 'ox', 'oy']) e[c] += (a[c] - e[c]) * k;
    e.D *= (a.D / e.D) ** k; e.rota = a.rota; return e;
  }
}
