// Campus gerado a partir da planta do OpenStreetMap: ruas, gramados, prédios com pavimentos e janelas, árvores.
import * as THREE from 'three';
import { lin } from './cena.js';
import { Malha, Caixas, TIPO, plantas, sorte, IPES } from './kit.js';
const abre = L => { const o = []; let a = 0, b = 0; for (let i = 0; i < L.length; i += 2) { a += L[i]; b += L[i + 1]; o.push([a / 2, b / 2]); } return o; };
const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
const COR = { papel: '#FBF7EF', campus: '#E3DFD0', 3: '#CFD1BC', 2: '#BFC7AF', 1: '#BBD2D6', 4: '#CDD2B4', 5: '#F3E9DA', 6: '#EDE3D4', 7: '#F1E4C8', borda: '#E2D3BE', rua: '#FFFCF6', passeio: '#F6EBDB', agua: '#BFD8DC' };
const PREDIO = ['#F6F0E6', '#F1E7D8', '#EFE9DF', '#E9DCCB', '#F4E6D2', '#E3B9A0', '#DDAA90', '#EAD3BC', '#E8E3DA'].map(lin), TETO = ['#EFE8DD', '#E6DDD0', '#DDD5CA', '#E9DDCD', '#D9C6B4'].map(lin), CIDADE = ['#F7EFE3', '#F4EADB', '#F6EDE0'].map(lin);

export async function campus(M, url, op = {}) {
  const D = await fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.json(); }), R = D.r, g = new THREE.Group(), al = sorte(op.semente || 31);
  // máscara do que está ocupado, para as árvores não nascerem em cima de nada
  const K = document.createElement('canvas'), n = 700, e = n / (2 * R), q = (K.width = K.height = n, K.getContext('2d', { willReadFrequently: true })); q.setTransform(e, 0, 0, -e, n / 2, n / 2); q.fillStyle = q.strokeStyle = '#f00'; q.lineJoin = q.lineCap = 'round';
  const traca = (p, f) => { q.beginPath(); p.forEach((a, i) => i ? q.lineTo(...a) : q.moveTo(...a)); f && q.closePath(); };

  // ---------- chão ----------
  const C = new Malha(), cima = [0, 1, 0], poe = (p, cor, t, hs = []) => { const T = THREE.ShapeUtils.triangulateShape(p.map(a => new THREE.Vector2(...a)), hs.map(h => h.map(a => new THREE.Vector2(...a)))), b = C.k; for (const a of [p, ...hs].flat()) C.v([a[0], 0, -a[1]], cima, cor, [0, 0, 0, 0], [0, 0, t]); T.forEach(t => C.i.push(b + t[0], b + t[1], b + t[2])); };
  const disco = Array.from({ length: 72 }, (_, i) => [Math.cos(i / 72 * 6.2832) * R * 1.02, Math.sin(i / 72 * 6.2832) * R * 1.02]); poe(disco, lin(COR.papel), 0);
  const camp = D.c.map(abre); camp.forEach(p => poe(p, lin(COR.campus), 2)); const A = D.a.map(([k, p]) => [k, abre(p)]);
  A.forEach(([k, p]) => { poe(p, lin(COR[k]), k === 1 ? 1 : k === 4 ? 3 : k === 2 || k === 3 ? 2 : k === 5 ? 4 : 0); if ([1, 4, 5, 6].includes(k)) { traca(p, 1); q.fill(); } });
  const VIA = { 6: 12, 5: 9, 4: 7, 3: 5.2, 2: 5, 1: 2.1, 8: 3.5, 9: 13 }, vias = D.v.map(([k, p]) => [k, abre(p)]);
  const fita = (p, w, cor) => { const c = lin(cor), h = w / 2; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; const nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h; C.quad([[a[0] - nx, 0, -(a[1] - ny)], [b[0] - nx, 0, -(b[1] - ny)], [b[0] + nx, 0, -(b[1] + ny)], [a[0] + nx, 0, -(a[1] + ny)]], cima, c, [[0, 0, 0, 0]], [0, 0, 0]); }
    const m = w > 4 ? 12 : 7; for (const a of p) { const o = C.v([a[0], 0, -a[1]], cima, c, [0, 0, 0, 0], [0, 0, 0]); for (let j = 0; j < m; j++) { const t = j / m * 6.2832; C.v([a[0] + Math.cos(t) * h, 0, -(a[1] + Math.sin(t) * h)], cima, c, [0, 0, 0, 0], [0, 0, 0]); } for (let j = 0; j < m; j++) C.i.push(o, o + 1 + j, o + 1 + (j + 1) % m); } };
  for (const [k, p] of vias) if (k > 7) fita(p, VIA[k], COR.agua); for (const [k, p] of vias) if (k === 1) fita(p, VIA[1], COR.passeio); for (const [k, p] of vias) if (k > 1 && k < 8) fita(p, VIA[k] + 1.5, COR.borda); for (const k of [2, 3, 4, 5, 6]) for (const [j, p] of vias) if (j === k) fita(p, VIA[k], COR.rua);
  for (const [k, p] of vias) { q.lineWidth = VIA[k] + 4; traca(p); q.stroke(); }

  // ---------- prédios ----------
  const P = new Malha(), X = new Caixas(), predios = []; let area0 = 0;
  D.b.forEach(([fl, h2, ...rs], bi) => {
    const an = rs.map(abre), a = an[0], cp = fl & 1, H = h2 / 2, A0 = area(a), c = [0, 0]; for (const p of a) { c[0] += p[0] / a.length; c[1] += p[1] / a.length; } const sd = al(), cor = cp ? PREDIO[al() * PREDIO.length | 0] : CIDADE[al() * 3 | 0], tet = cp ? TETO[al() * TETO.length | 0] : cor, ct = [c[0], -c[1]]; if (cp) area0 += A0; { const xs = a.map(p => p[0]), ys = a.map(p => p[1]); predios.push({ r: a, H, c: [c[0], c[1]], A: A0, cp, cx: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] }); }
    q.lineWidth = 7; for (const r of an) { traca(r, 1); q.fill(); q.stroke(); }
    // platibanda: contorno recuado; se a forma for pequena ou aguda demais, cobertura simples
    const rec = r => { const o = [], m = r.length; for (let i = 0; i < m; i++) { const a = r[(i + m - 1) % m], b = r[i], c = r[(i + 1) % m], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); if (lu < 1.1 || lv < 1.1) return null; const n1 = [-u[1] / lu, u[0] / lu], n2 = [-v[1] / lv, v[0] / lv], k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; if (k < .35) return null; o.push([b[0] + (n1[0] + n2[0]) / k * .4, b[1] + (n1[1] + n2[1]) / k * .4]); } return o; };
    const dn = cp && A0 > 90 && !(fl & 2) ? an.map(rec) : [null], pl = dn.every(Boolean), hT = pl ? H - .75 : H;
    an.forEach((r, ri) => { for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const nx = (b[1] - a[1]) / L, nn = -(b[0] - a[0]) / L, t = cp && !(fl & 2) ? TIPO.parede : TIPO.cidade; P.quad([[a[0], 0, -a[1]], [b[0], 0, -b[1]], [b[0], H, -b[1]], [a[0], H, -a[1]]], [nx, 0, -nn], cor, [[0, L, H, sd], [L, L, H, sd], [L, L, H, sd], [0, L, H, sd]], [...ct, t]);
      if (pl) { const d = dn[ri], e = d[i], f = d[(i + 1) % r.length]; P.quad([[a[0], H, -a[1]], [b[0], H, -b[1]], [f[0], H, -f[1]], [e[0], H, -e[1]]], cima, cor, [[0, 0, H, sd]], [...ct, TIPO.liso]); P.quad([[f[0], hT, -f[1]], [e[0], hT, -e[1]], [e[0], H, -e[1]], [f[0], H, -f[1]]], [-nx, 0, nn], cor, [[0, 0, H, sd]], [...ct, TIPO.liso]); } } });
    const tp = pl ? dn : an, T = THREE.ShapeUtils.triangulateShape(tp[0].map(p => new THREE.Vector2(...p)), tp.slice(1).map(h => h.map(p => new THREE.Vector2(...p)))), b0 = P.k; for (const p of tp.flat()) P.v([p[0], hT, -p[1]], cima, tet, [0, 0, H, sd], [...ct, cp ? TIPO.telhado : TIPO.cidade]); T.forEach(t => P.i.push(b0 + t[0], b0 + t[1], b0 + t[2]));
    if (pl && A0 > 420) { // casas de máquina e claraboias
      const den = (p, r) => { let d = false; for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const a = r[i], b = r[k]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }; let l = 0, gi = 0; for (let i = 0; i < a.length; i++) { const b = a[(i + 1) % a.length], d = Math.hypot(b[0] - a[i][0], b[1] - a[i][1]); if (d > l) { l = d; gi = Math.atan2(b[1] - a[i][1], b[0] - a[i][0]); } }
      for (let k = 0, m = Math.min(7, 1 + A0 / 520 | 0); k < m; k++) for (let t = 0; t < 8; t++) { const p = [c[0] + (al() - .5) * l, c[1] + (al() - .5) * l], w = 2 + al() * 4, d = 1.6 + al() * 2.6; if (![[-w, -d], [w, -d], [w, d], [-w, d], [0, 0]].every(o => den([p[0] + o[0] * Math.cos(gi) - o[1] * Math.sin(gi), p[1] + o[0] * Math.sin(gi) + o[1] * Math.cos(gi)], tp[0]) && !tp.slice(1).some(h => den(p, h)))) continue; X.poe(p[0], hT, -p[1], w, .9 + al() * 1.5, d, gi, tet, TIPO.liso); X.b[X.b.length - 3] = ct[0]; X.b[X.b.length - 2] = ct[1]; break; }
    }
  });
  // carros parados nos estacionamentos mapeados
  { const est = A.filter(a => a[0] === 6).map(a => a[1]), CC = ['#F7F3EC', '#E9E4DB', '#C9CDD0', '#8D9499', '#C98B82', '#A9BAC4', '#DAD3C6'].map(lin), VD = lin('#A3AEB2'); let nc = 0; const dn = (p, r) => { let d = false; for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const a = r[i], b = r[k]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
    for (const [k, p] of vias) if (k === 3) for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dn2 = (b[1] - a[1]) / l; for (let s = 4; s < l - 4; s += 2.75) for (const d of [-1, 1]) { const x = a[0] + dx * s - dn2 * d * 5.4, y = a[1] + dn2 * s + dx * d * 5.4; if (al() < .42 || nc > (M.leve ? 160 : 460) || !est.some(e => dn([x, y], e))) continue; nc++; const g = Math.atan2(dx * d, -dn2 * d), c = CC[al() * CC.length | 0]; X.poe(x, .28, -y, 4.2, .72, 1.75, g, c, TIPO.liso); X.poe(x - Math.cos(g) * .15, 1, -(y - Math.sin(g) * .15), 2.3, .55, 1.55, g, VD, TIPO.liso); } } }
  op.ocupa?.(q, traca);

  // ---------- árvores ----------
  const px = q.getImageData(0, 0, n, n).data, livre = (x, y) => { const i = Math.round(x * e + n / 2), j = Math.round(-y * e + n / 2); return i > 0 && j > 0 && i < n && j < n && !px[(j * n + i) * 4]; }, dentro = (p, r) => { let d = false; for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const a = r[i], b = r[k]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
  const ar = op.arvores || {}, L = [], gd = new Map(), planta = (x, y, h, t, c) => { if (Math.hypot(x, y) > R * .93 || op.limpo?.some(c => Math.hypot(x - c[0], y - c[1]) < c[2])) return; const k = (x / 5 | 0) + '_' + (y / 5 | 0); if ((gd.get(k) || 0) > 0) return; gd.set(k, 1); const ip = al() < (ar.ipe ?? .035); L.push([x, y, h, t || (al() < (ar.palma ?? .05) ? 'palma' : 'arvore'), c || (ip ? IPES[al() * IPES.length | 0] : undefined)]); };
  { let a = 0, b = 0; for (let i = 0; i < D.t.length; i += 2) { a += D.t[i]; b += D.t[i + 1]; planta(a / 2, b / 2, 6 + al() * 5); } }
  const mata = A.filter(a => a[0] === 2).map(a => a[1]), verde = A.filter(a => a[0] === 3).map(a => a[1]), lim = M.leve ? 520 : 1150;
  for (const m of mata) { const xs = m.map(p => p[0]), ys = m.map(p => p[1]), x0 = Math.max(-R, Math.min(...xs)), x1 = Math.min(R, Math.max(...xs)), y0 = Math.max(-R, Math.min(...ys)), y1 = Math.min(R, Math.max(...ys)); for (let k = (x1 - x0) * (y1 - y0) / 52; k > 0 && L.length < lim; k--) { const p = [x0 + al() * (x1 - x0), y0 + al() * (y1 - y0)]; if (dentro(p, m) && livre(...p)) planta(...p, 7 + al() * 5); } }
  for (const [k, p] of vias) if (k > 2 && k < 7) for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = al() * 9; s < l; s += 9.5 + al() * 4) for (const d of [-1, 1]) { if (al() > .55) continue; const x = a[0] + (b[0] - a[0]) * s / l - (b[1] - a[1]) / l * d * (VIA[k] / 2 + 3.4), y = a[1] + (b[1] - a[1]) * s / l + (b[0] - a[0]) / l * d * (VIA[k] / 2 + 3.4); if (L.length < lim && livre(x, y) && camp.some(c => dentro([x, y], c))) planta(x, y, 5.5 + al() * 4); } }
  for (let k = 0, m = (ar.soltas ?? 900); k < m && L.length < lim; k++) { const t = al() * 6.2832, r = Math.sqrt(al()) * R, p = [Math.cos(t) * r, Math.sin(t) * r], gr = verde.some(v => dentro(p, v)), cm = camp.some(c => dentro(p, c)); if (!livre(...p) || !(gr || cm)) continue; const den = .5 + .5 * Math.sin(p[0] * .021 + 1.3) * Math.sin(p[1] * .017 + .4) + (gr ? .1 : 0); if (al() < den) planta(...p, 5 + al() * 6); }

  const ch = M.malha(C.geo(), 'chao'), pr = M.malha(P.geo(), 'obra'); pr.userData.alto = true; g.add(ch, pr); if (X.m.length) { const x = X.malha(M); x.userData.alto = true; g.add(x); } g.add(plantas(M, L.concat(op.plantas || []), 5, op.perto));
  D.n.forEach(([t, i]) => predios[i].nome = t); for (const i in D.m || {}) predios[i].nome = D.m[i];
  return { obj: g, raio: R, nomes: D.n.map(([t, i]) => ({ t, p: predios[i] })), leg: D.leg, vistas: [{ p: [D.o[0], D.o[1]], az: D.o[2], inc: 36, D: D.o[3], alto: 1.25 }], perto: 70, dados: D, predios };
}
