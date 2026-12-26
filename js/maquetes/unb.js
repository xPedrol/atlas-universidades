// Instituto Central de Ciências, o "Minhocão" (Oscar Niemeyer, 1963-1971), modelado sobre a planta real do OpenStreetMap.
// Duas alas curvas de quase 700 m, pilares-lâmina a cada 3 m, vigas que passam da cobertura e viram pérgola sobre o jardim.
import * as THREE from 'three';
import { lin } from './cena.js';
import { Malha, Caixas, TIPO as T, corre, plantas, sorte, VERDES } from './kit.js';
import { campus } from './campus.js';
const EIXO = [[-177.4, 236.4], [-173.3, 221.1], [-165.6, 193.4], [-156.7, 161.8], [-148.3, 131], [-141, 104.9], [-133.3, 77.2], [-125.6, 49.8], [-118.6, 24.4], [-110.5, -3.1], [-100.6, -29.7], [-90.1, -53.7], [-79.2, -75], [-68, -94.4], [-54.4, -115.3], [-42.1, -132.1], [-29.5, -147.8], [-16.1, -163], [-.6, -178.7], [15.5, -193.7], [31.5, -207.2], [48.2, -219.7], [84.6, -245.9], [127.7, -276.6], [157.3, -297.8], [194.2, -324.4], [235.1, -353.4]].map(([x, y]) => [x - 32.1, y + 55.5]);
const LARG = 74, ALA = 26, PERG = 31.6, H = 9.4, P = 3;
const CON = lin('#D8D0C5'), CON2 = lin('#E2DBD0'), COB = lin('#E8E2D8'), CLARO = lin('#F1E9DC'), BARRO = lin('#DDB59B'), GRAMA = lin('#C3D1A2'), VIDRO = lin('#A9B6B8'), PORTA = lin('#B8CEC2'), BUGA = ['#D9759F', '#E08DB0', '#CF5F8E'].map(lin);

export default async M => {
  const curva = new THREE.CatmullRomCurve3(EIXO.map(([x, n]) => new THREE.Vector3(x, n, 0)), false, 'centripetal'); curva.arcLengthDivisions = 900; const S = curva.getLength(), N = Math.round(S / P), passo = S / N, est = Array.from({ length: N * 2 + 1 }, (_, k) => { const t = k / (2 * N), p = curva.getPointAt(t), d = curva.getTangentAt(t); return [p.x, p.y, -d.y, d.x]; });
  const lugar = (s, d) => { const f = Math.min(2 * N - 1e-6, Math.max(0, s / S * 2 * N)), i = f | 0, t = f - i, a = est[i], b = est[i + 1], nx = a[2] + (b[2] - a[2]) * t, ny = a[3] + (b[3] - a[3]) * t; return [a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d]; };
  const giro = s => { const a = lugar(s, 0), b = lugar(s, 1); return Math.atan2(b[1] - a[1], b[0] - a[0]); };

  const meio = lugar(S * .60, 37), fach = lugar(S * .30, 2), frente = s => { const a = lugar(s + 4, 37), b = lugar(s - 4, 37); return Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI; };
  const C = await campus(M, 'data/campus/unb.json', { semente: 12, perto: [[...lugar(S * .30, -55), 95]], limpo: [[...lugar(S * .30, -95), 62]], arvores: { ipe: .11, palma: .05, soltas: 2600 }, ocupa(q, traca) { traca([...Array(60)].map((_, i) => lugar(S * i / 59, -7)).concat([...Array(60)].map((_, i) => lugar(S * (1 - i / 59), LARG + 7))), true); q.fill(); q.lineWidth = 6; q.stroke(); } });
  const m = new Malha(), g = new Malha(), x = new Caixas(), R = sorte(4), F = [];

  for (const lado of [0, 1]) {
    const D = p => lado ? LARG - p : p, L = (s, p) => lugar(s, D(p)), PF = pf => { const q = pf.map(([p, y]) => [D(p), y]); return lado ? q.reverse() : q; }, C1 = (pf, s0, s1, cor, tipo, alt = H, tampa = false) => corre(m, lugar, PF(pf), s0, s1, passo, cor, tipo, alt, tampa);
    // corpo: parede externa atrás dos pilares, parede recuada da galeria e testeiras de vidro
    C1([[1.25, 5.3], [1.25, 0]], 2.4, S - 2.4, CON2, T.concreto, 5.3); C1([[1.32, 7.75], [1.32, 5.3]], 2.4, S - 2.4, VIDRO, T.vidro); C1([[1.12, 8.3], [1.12, 7.75], [1.32, 7.75]], 2.4, S - 2.4, CON, T.concreto); C1([[1.32, 5.3], [1.05, 5.3], [1.05, 5.0], [1.25, 5.0]], 2.4, S - 2.4, CON, T.concreto);
    corre(m, lugar, PF([[1.3, 0], [22, 0], [22, 8.3], [1.3, 8.3]]), 2.6, S - 2.6, passo, VIDRO, T.vidro, H, 'so');
    // galeria: térreo com portas, mezanino com guarda-corpo de concreto
    C1([[22, 0], [22, 3.7]], 2.4, S - 2.4, CLARO, T.liso); C1([[22.02, 4.2], [22.02, 8.3]], 2.4, S - 2.4, VIDRO, T.vidro); C1([[25.4, 3.7], [25.4, 5.15], [25.15, 5.15], [25.15, 4.2], [22, 4.2]], 1.6, S - 1.6, CON2, T.concreto, 5.2); C1([[22, 3.7], [25.4, 3.7]].reverse(), 1.6, S - 1.6, CON, T.liso);
    C1([[28.6, 0], [28.6, .16], [21.9, .16]], .5, S - .5, BARRO, T.piso);
    // cobertura: laje e borda; as vigas passam por cima
    C1([[.5, 8.3], [ALA, 8.3], [ALA, 8.82], [.5, 8.82], [.5, 8.3]], 0, S, COB, T.concreto, 99, true);
    // viga que amarra a ponta da pérgola
    C1([[PERG - .2, 8.1], [PERG + .2, 8.1], [PERG + .2, 8.6], [PERG - .2, 8.6], [PERG - .2, 8.1]], 0, S, CON, T.concreto);
    for (let k = 0; k <= N; k++) {
      const s = Math.min(S - .2, Math.max(.2, k * passo)), a = giro(s) + (lado ? Math.PI : 0), cx = (p, y, lp, ly, ls, cor, t = T.concreto, h = H) => { const [e, n] = L(s, p); x.poe(e, y, -n, lp, ly, ls, a, cor, t, h); };
      cx(.62, 0, 1.25, H, .42, CON);                       // pilar-lâmina da fachada
      cx((PERG + .3) / 2, 8.12, PERG + .3, 1.28, .30, CON); // viga: da fachada até o jardim
      cx(PERG, 0, .95, 8.12, .40, CON);                    // pilar da pérgola
      cx(ALA - .5, .16, .55, 8.1, .32, CON);               // pilar da galeria
      if (k < N && k % 2) { const s2 = s + passo / 2, [e, n] = L(s2, 21.92); x.poe(e, .16, -n, .12, 2.5, 1.7, giro(s2), R() < .6 ? PORTA : VIDRO, T.liso); }
    }
    // entradas com escadaria na fachada externa
    for (const f of [.16, .5, .84]) { const c = S * f; for (let d = 0; d < 5; d++) C1([[1, .15 + (4 - d) * .16], [-1.6 - d * .5, .15 + (4 - d) * .16], [-1.6 - d * .5, 0]], c - 13 - d * .5, c + 13 + d * .5, CLARO, T.piso, H, true); C1([[1.1, 5.0], [1.1, .8]], c - 12, c + 12, VIDRO, T.vidro); }
    for (const [s, n] of [[1.4, 1], [S - 1.4, 1]]) for (let p = 3.6; p < 22; p += 3.05) { const [e, q] = L(s, p); x.poe(e, 0, -q, .42, 8.2, 1.1, giro(s), CON, T.concreto, H); }
  }
  // jardim central: canteiros com cantos vivos, travessias e buganvílias
  const mod = 26; for (let s = 4; s < S - 12; s += mod) { const f = Math.min(S - 3, s + mod - 4.5); corre(m, lugar, [[45.4, 0], [45.4, .42], [28.6, .42], [28.6, 0]], s, f, passo, CLARO, T.liso, 1, true); corre(m, lugar, [[45.1, .46], [28.9, .46]], s + .3, f - .3, passo, GRAMA, T.verde, 1);
    for (let k = 0; k < 24; k++) { const b = R(), d = b < .1 ? (R() < .5 ? 30 + R() * 2.4 : 41.6 + R() * 2.4) : 30 + R() * 14, sp = s + 1.4 + R() * (f - s - 2.8), p = lugar(sp, d); if (b < .1 && sp > S * .60 - 84 && sp < S * .60 - 8) continue; F.push([...p, b < .1 ? 6 + R() * 4 : .8 + R() * R() * 1.9, b < .1 ? 'palma' : 'arbusto', b < .1 ? undefined : b < .45 ? BUGA[R() * 3 | 0] : VERDES[R() * 6 | 0], .4]); } }
  corre(m, lugar, [[45.6, .1], [28.4, .1]], .5, S - .5, passo, BARRO, T.piso, 1);
  // calçada em volta
  corre(g, lugar, [[LARG + 6, .02], [-6, .02]], -.01, S, passo, lin('#F3E9DA'), 0, 0);

  const corpo = M.malha(m.geo(), 'obra'), cx = x.malha(M), cal = M.malha(g.geo(), 'chao'); corpo.userData.alto = true; cal.renderOrder = -4; C.obj.add(cal, corpo, cx, plantas(M, F, 9, [[...meio, 75]]));
  const volta = [...[...Array(60)].map((_, i) => lugar(S * i / 59, 0)), ...[...Array(60)].map((_, i) => lugar(S * (1 - i / 59), LARG))]; { let s = 0; volta.forEach((a, i) => { const b = volta[(i + 1) % 120]; s += a[0] * b[1] - b[0] * a[1]; }); if (s < 0) volta.reverse(); }
  const xs = volta.map(p => p[0]), ys = volta.map(p => p[1]), icc = { r: volta, H: H + .6, c: lugar(S * .5, 37), A: S * LARG, cp: 1, cx: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] };
  return { ...C, perto: 45, predios: C.predios.concat(icc), nomes: [{ t: 'Instituto Central de Ciências', p: icc }, ...C.nomes], vistas: [...(C.masc ? [C.vistas[0]] : []),
    { p: [6, -78], az: -41, inc: 29, D: 700, alto: 1.35 },
    { p: [...meio, 3.4], az: frente(S * .60) + 180, inc: 7, D: 54, bal: 3, alto: 1 },
    { p: [...fach, 5], az: 62, inc: 15, D: 130, giro: .7, alto: 1.1 } ] };
};
