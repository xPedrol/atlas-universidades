// Peças de construção: malhas coloridas, caixas repetidas, perfis que correm por uma curva e árvores.
import * as THREE from 'three';
import { lin } from './cena.js';
export const sorte = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const TIPO = { parede: 0, telhado: 1, cidade: 2, liso: 3, concreto: 4, vidro: 5, verde: 6, piso: 7 };

export class Malha { // junta milhares de faces numa única geometria
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.b = []; this.i = []; this.k = 0; }
  v(p, n, c, a, b) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.a.push(a[0], a[1], a[2], a[3]); this.b.push(b[0], b[1], b[2]); return this.k++; }
  quad(P, n, c, A, b) { const q = P.map((p, j) => this.v(p, Array.isArray(n[0]) ? n[j] : n, c, A[j] || A[0], b)); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  geo() { const g = new THREE.BufferGeometry(), f = (k, d, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(d), n)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aA', this.a, 4); f('aB', this.b, 3); g.setIndex(this.k > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); return g; }
}
export class Caixas { // caixas instanciadas: pilares, vigas, bancos
  constructor() { this.m = []; this.c = []; this.a = []; this.b = []; this.o = new THREE.Object3D(); }
  // centro da base (x, y, z), medidas (largura em x, altura, profundidade em z), giro em radianos
  poe(x, y, z, lx, ly, lz, giro, cor, tipo = TIPO.liso, H = 0, incl = 0) { const o = this.o; o.position.set(x, y + ly / 2, z); o.rotation.set(0, giro, incl, 'YXZ'); o.scale.set(lx, ly, lz); o.updateMatrix(); this.m.push(...o.matrix.elements); this.c.push(...cor); this.a.push(0, lx, H || y + ly, (this.m.length * .137) % 1); this.b.push(x, z, tipo); }
  malha(M) { const n = this.m.length / 16, g = new THREE.BoxGeometry(1, 1, 1); g.deleteAttribute('uv'); const f = (k, d, t) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(d), t)); f('color', this.c, 3); f('aA', this.a, 4); f('aB', this.b, 3); const x = M.malha(g, 'obra', {}, n); x.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(this.m), 16); return x; }
}
// perfil [distância, altura] que acompanha uma curva; `lugar(s, d)` devolve [leste, norte]
export function corre(M, lugar, perfil, s0, s1, passo, cor, tipo, H, tampas = false) {
  const n = Math.max(1, Math.round((s1 - s0) / passo)), E = []; for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, o = lugar(s, 0), q = lugar(s, 1); E.push([s, o, [q[0] - o[0], q[1] - o[1]]]); }
  const P = (e, [d, y]) => [e[1][0] + e[2][0] * d, y, -(e[1][1] + e[2][1] * d)];
  if (tampas !== 'so') for (let j = 0; j < perfil.length - 1; j++) { const a = perfil[j], b = perfil[j + 1], dd = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dd, dy); if (l < .001) continue; const nd = dy / l, ny = -dd / l, hor = Math.abs(ny) > .7;
    for (let k = 0; k < n; k++) { const e = E[k], f = E[k + 1], N = g => [g[2][0] * nd, ny, -g[2][1] * nd], ce = [e[1][0], -e[1][1], tipo], A = (g, q) => [g[0] - s0, s1 - s0, H, .37 + (hor ? .2 : 0)]; M.quad([P(e, a), P(e, b), P(f, b), P(f, a)], [N(e), N(e), N(f), N(f)], cor, [A(e), A(e), A(f), A(f)], ce); } }
  if (tampas) for (const [e, sg] of [[E[0], -1], [E[n], 1]]) { const t = [e[2][1] * sg, 0, e[2][0] * sg], q = THREE.ShapeUtils.triangulateShape(perfil.map(p => new THREE.Vector2(...p)), []), b = M.k; perfil.forEach(p => M.v(P(e, p), t, cor, [p[0], 1e3, H, .5], [e[1][0], -e[1][1], tipo])); q.forEach(t => sg > 0 ? M.i.push(b + t[0], b + t[1], b + t[2]) : M.i.push(b + t[0], b + t[2], b + t[1])); }
}
// copas feitas de volumes macios; a normal parte do centro, o que dá luz de folhagem em vez de pedra
export function copa(tipo, semente, fina) {
  const R = sorte(semente), p = [], n = [], c = [], tr = [], fo = [];
  const bola = (x, y, z, r, ac, det) => { const g = new THREE.IcosahedronGeometry(1, det + (fina ? 1 : 0)), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(a, i), f = 1 + .17 * Math.sin(v.x * 5.1 + semente) * Math.sin(v.y * 4.3 + x * 3) + .11 * Math.sin(v.z * 7.7 + y * 5) + (fina ? .05 * Math.sin(v.x * 17 + x * 9) * Math.sin(v.y * 15) * Math.sin(v.z * 16) : 0), q = v.clone().multiplyScalar(r * f); q.y *= ac; q.x += x; q.y += y; q.z += z; p.push(q.x, q.y, q.z); const m = v.clone().multiplyScalar(.75).add(new THREE.Vector3(x, (y - .62) * 1.1, z).multiplyScalar(1.1)).normalize(); n.push(m.x, m.y, m.z); const s = .72 + .36 * Math.min(1, Math.max(0, (q.y - .3) / .7)); c.push(s, s, s * .97); tr.push(0); } g.dispose(); };
  const tronco = (h, r, cor, curva = 0) => { const g = new THREE.CylinderGeometry(r * .7, r, h, 7, 3, true).toNonIndexed(), a = g.attributes.position, b = g.attributes.normal; for (let i = 0; i < a.count; i++) { const y = a.getY(i) + h / 2; p.push(a.getX(i) + curva * y * y, y, a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); c.push(...cor); tr.push(1); } g.dispose(); };
  const galho = (x, y, z, r) => { const g = new THREE.CylinderGeometry(r * .5, r, 1, 5, 1, true).toNonIndexed(), a = g.attributes.position, b = g.attributes.normal, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y - .34, z).normalize()), l = Math.hypot(x, y - .34, z); for (let i = 0; i < a.count; i++) { const v = new THREE.Vector3(a.getX(i), (a.getY(i) + .5) * l, a.getZ(i)).applyQuaternion(q), m = new THREE.Vector3().fromBufferAttribute(b, i).applyQuaternion(q); p.push(v.x, v.y + .34, v.z); n.push(m.x, m.y, m.z); c.push(1, 1, 1); tr.push(1); } g.dispose(); };
  if (tipo === 'palma') { tronco(.80, .021, [1.5, 1.5, 1.5], .03); const Q = 15, m = 9; for (let f = 0; f < Q; f++) { const a = f / Q * 6.283 + R() * .3, q = .27 + R() * .09, al = R() * .12, dx = Math.cos(a), dz = Math.sin(a); let ant = null; for (let j = 0; j <= m; j++) { const t = j / m, r = q * t, y = .80 + (.10 + al) * Math.sin(t * 2.3) - .26 * t * t, w = .075 * Math.sin(Math.min(1, t * .86 + .14) * 3.05), P = [[dx * r - dz * w + .02, y - w * .5, dz * r + dx * w], [dx * r + .02, y, dz * r], [dx * r + dz * w + .02, y - w * .5, dz * r - dx * w]]; if (ant) for (const [u, v] of [[0, 1], [1, 2]]) for (const [x, i, e] of [[ant[u], j - 1, u], [P[u], j, u], [P[v], j, v], [ant[u], j - 1, u], [P[v], j, v], [ant[v], j - 1, v]]) { fo[p.length / 3] = [i / m + .001, e - 1]; p.push(...x); n.push(dx * .3, .95, dz * .3); const s = .78 + .34 * t; c.push(s, s, s * .85); tr.push(0); } ant = P; } } }
  else if (tipo === 'longe') { for (let j = 0; j < 2; j++) bola((R() - .5) * .3, .62 + j * .17, (R() - .5) * .3, .33 - j * .07, .9, 0); }
  else if (tipo === 'bosque') { const m = fina ? 9 : 4; for (let j = 0; j < m; j++) { const a = j / m * 6.283 + R() * .5, d = j ? .25 + R() * .2 : 0; bola(Math.cos(a) * d, .52 + R() * .2, Math.sin(a) * d, .22 + R() * .08, 1.05, 0); } }
  else if (tipo === 'arbusto') { for (let j = 0; j < 6; j++) bola((R() - .5) * .8, .26 + R() * .34, (R() - .5) * .8, .20 + R() * .16, .85, 1); }
  else { tronco(.5, .032, [1, 1, 1], .02); const m = 6 + (R() * 3 | 0), B = []; for (let j = 0; j < m; j++) { const a = j / m * 6.283 + R(), d = .17 + R() * .13; B.push([Math.cos(a) * d, .57 + R() * .2, Math.sin(a) * d, .16 + R() * .08]); } B.slice(0, 4).forEach(b => galho(b[0] * .9, b[1], b[2] * .9, .014)); bola(0, .72, 0, .28, .82, 1); B.forEach(b => bola(...b, .85, 1)); bola(.03, .92, -.02, .17, .8, 1); }
  const g = new THREE.BufferGeometry(), f = (k, d, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, m)); f('position', p, 3); f('normal', n, 3); f('color', c, 3); f('aTr', tr, 1); f('aFo', tr.flatMap((_, i) => fo[i] || [0, 0]), 2); return g;
}
export const VERDES = ['#8FA878', '#9DB285', '#84A07A', '#A8B98B', '#7E9A72', '#B2BE8F'].map(lin), IPES = ['#E9C65A', '#EBCB6E', '#DDA0B4', '#D58FA8'].map(lin);
// árvores de um campus grande: em quadras, com copa detalhada só perto da câmera. B: maciços de mata [x, n, largura, altura]
export function pomar(M, L, B, semente = 7, perto = [], raio = 1000) {
  const g = new THREE.Group(), R = sorte(semente), o = new THREE.Object3D(), c = new THREE.Color(), T = Math.max(300, raio / 8), Q = new Map(), alc = (M.leve ? 210 : 430) + T * .5, G = {}, geo = t => G[t] ??= copa(t.replace(/\d?f?$/, ''), 11 + (+(t.match(/\d/) || 0)) * 17, t.endsWith('f') && t !== 'f');
  const q = (x, n) => { const k = Math.floor(x / T) + '_' + Math.floor(n / T); return Q.get(k) || Q.set(k, { L: [], B: [], x: (Math.floor(x / T) + .5) * T, z: -(Math.floor(n / T) + .5) * T }).get(k); };
  for (const a of L) { const l = a[2] * (a[3] === 'palma' ? 1 : .95 + R() * .5); q(a[0], a[1]).L.push([...a.slice(0, 5), l, R() * 6.283, a[4] || VERDES[R() * VERDES.length | 0], .9 + R() * .2, a[3] === 'palma' ? 'palma' : 'arvore' + (R() * 3 | 0) + (!M.leve && perto.some(c => Math.hypot(a[0] - c[0], a[1] - c[1]) < c[2]) ? 'f' : '')]); }
  for (const b of B) q(b[0], b[1]).B.push([b[0], b[1], b[3], , , b[2], R() * 6.283, VERDES[R() * 5 | 0], .82 + R() * .16]);
  const faz = (t, X) => { const m = M.malha(geo(t), 'planta', { side: t === 'palma' ? THREE.DoubleSide : THREE.FrontSide, vertexColors: true }, X.length); X.forEach(([x, n, h, , , l, gi, cor, v], i) => { o.position.set(x, 0, -n); o.rotation.set(0, gi, 0); o.scale.set(l, h, l); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(cor[0] * v, cor[1] * v, cor[2] * v)); }); m.computeBoundingSphere(); m.frustumCulled = true; g.add(m); return m; };
  const K = [...Q.values()]; for (const k of K) { k.longe = [k.L.length && faz('longe', k.L), k.B.length && faz('bosque', k.B)].filter(Boolean); k.fino = null; k.v = false; }
  // devolve true quando alguma quadra troca de detalhe
  const lod = p => { let mudou = false; for (const k of K) { const d = Math.hypot(p.x - k.x, p.z - k.z, p.y), v = d < alc * (k.v ? 1.12 : 1); if (v === k.v) continue; k.v = v; mudou = true; if (v && !k.fino) { const H = {}; for (const a of k.L) (H[a[9]] ??= []).push(a); k.fino = Object.entries(H).map(([t, X]) => faz(t, X)); if (k.B.length) k.fino.push(faz('bosquef', k.B)); } k.fino?.forEach(m => m.visible = v); k.longe.forEach(m => m.visible = !v); } return mudou; };
  return { g, lod };
}
// lista de [x(leste), n(norte), altura, tipo, cor?]
// `perto`: [x, n, raio] onde a câmera chega perto e a copa ganha mais detalhe
export function plantas(M, L, semente = 7, perto = []) {
  const g = new THREE.Group(), R = sorte(semente), o = new THREE.Object3D(), gr = {}; for (const a of L) { const t = (a[3] === 'arvore' ? 'arvore' + (R() * 3 | 0) : a[3]) + (a[3] !== 'palma' && !M.leve && perto.some(c => Math.hypot(a[0] - c[0], a[1] - c[1]) < c[2]) ? 'f' : ''); (gr[t] ??= []).push(a); }
  for (const [t, X] of Object.entries(gr)) { const geo = copa(t.replace(/\d?f?$/, ''), 11 + (+(t.match(/\d/) || 0)) * 17, t.endsWith('f') && t !== 'f'), m = M.malha(geo, 'planta', { side: t === 'palma' ? THREE.DoubleSide : THREE.FrontSide, vertexColors: true }, X.length), c = new THREE.Color(); X.forEach(([x, n, h, , cor, y0 = 0], i) => { const l = h * (t.startsWith('arv') ? .95 + R() * .5 : 1); o.position.set(x, y0, -n); o.rotation.set(0, R() * 6.283, 0); o.scale.set(l, h, l); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const q = cor || VERDES[R() * VERDES.length | 0], v = .9 + R() * .2; m.setColorAt(i, c.setRGB(q[0] * v, q[1] * v, q[2] * v)); }); g.add(m); }
  return g;
}
