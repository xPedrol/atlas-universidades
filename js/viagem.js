// Rota e câmera da viagem. Funções puras: o site e os geradores em tools/ usam o mesmo arquivo.
// Mundo em "km de Mercator": x para leste, y para norte, z para cima.
// A origem coincide com o canto de um bloco z8, então todo nível de zoom fica alinhado a ela.

export const TERRA = 40075.017;
export const REF = { z: 8, x: 90, y: 138 };
const K8 = TERRA / 2 ** REF.z;

export const mundo = (lon, lat) => {
  const r = lat * Math.PI / 180;
  const X = (lon + 180) / 360, Y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
  return [X * TERRA - REF.x * K8, REF.y * K8 - Y * TERRA];
};
export const ladoBloco = z => TERRA / 2 ** z;
// posição no mundo → coordenada contínua de bloco, relativa à origem (y cresce para o sul)
export const emBlocos = (x, y, z) => [x / ladoBloco(z), -y / ladoBloco(z)];
export const origemBloco = z => [REF.x * 2 ** (z - REF.z), REF.y * 2 ** (z - REF.z)];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
export const suave = t => t * t * (3 - 2 * t);
export const suave5 = t => t * t * t * (t * (t * 6 - 15) + 10);

export const FOV = 40;

// Exagero vertical: 57x no país inteiro, cerca de 7x perto do chão. Em km de altura por metro.
export const exagero = D => 6.7 * (Math.max(D, 30) / 90) ** 0.48 / 1000;

// Zoom suave de van Wijk e Nuij: afasta, atravessa e aproxima num gesto só.
export function voo(d, w0, w1, rho = 1.25) {
  const r2 = rho * rho, r4 = r2 * r2;
  if (d < 1e-6) {
    const k = w1 < w0 ? -1 : 1, S = Math.abs(Math.log(w1 / w0)) / rho;
    return { S, em: s => [0, w0 * Math.exp(k * rho * s)] };
  }
  const b0 = (w1 * w1 - w0 * w0 + r4 * d * d) / (2 * w0 * r2 * d);
  const b1 = (w1 * w1 - w0 * w0 - r4 * d * d) / (2 * w1 * r2 * d);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (r1 - r0) / rho;
  return {
    S,
    em: s => {
      const c = Math.cosh(r0);
      const u = w0 / (r2 * d) * (c * Math.tanh(rho * s + r0) - Math.sinh(r0));
      return [clamp(u, 0, 1), w0 * c / Math.cosh(rho * s + r0)];
    }
  };
}

// Trecho da rota entre duas paradas: arco leve, sempre para o mesmo lado, para não virar régua.
export function trecho(a, b, t) {
  const dx = b.x - a.x, dy = b.y - a.y, h = Math.sin(Math.PI * t) * 0.07;
  return [a.x + dx * t - dy * h, a.y + dy * t + dx * h];
}

// Vistas fixas: abertura, escala (quase a pino) e chegada
const vista = (lon, lat, o) => { const [x, y] = mundo(lon, lat); return { x, y, ...o }; };
export const VISTAS = {
  abertura: { largo: vista(-42.6, -20.2, { D: 6250, az: -17, inc: 47, ox: 0, oy: 0 }), alto: vista(-51.8, -9, { D: 12700, az: -10, inc: 52, ox: 0, oy: 0.16 }) },
  escala: { largo: vista(-45, -14.5, { D: 6900, az: -4, inc: 74, ox: -0.13, oy: 0 }), alto: vista(-53, -13.5, { D: 12600, az: 0, inc: 74, ox: 0, oy: 0.12 }) },
  geral: { largo: vista(-52.6, -18, { D: 7300, az: -9, inc: 56, ox: -0.03, oy: 0.02 }), alto: vista(-50.6, -14.5, { D: 12900, az: -6, inc: 60, ox: 0, oy: 0.06 }) },
  chegada: { largo: vista(-41, -18.5, { D: 6500, az: -22, inc: 45, ox: 0, oy: 0 }), alto: vista(-51.4, -11, { D: 12700, az: -14, inc: 52, ox: 0, oy: 0.14 }) }
};

/**
 * Monta a linha do tempo. As unidades de comprimento são "telas" de rolagem.
 * paradas: [{x, y, longa, viz}] na ordem da rota; viz = distância (km) à vizinha mais próxima.
 */
export function montaViagem(paradas, { alto = false, aspecto = 0.46 } = {}) {
  // em telas em pé, a vista geral recua conforme a largura disponível
  const kV = alto ? clamp((0.46 / aspecto) ** 0.7, 0.88, 1.15) : clamp((1.6 / Math.max(aspecto, 1.2)) ** 0.8, 1, 1.25);
  const V = k => { const o = VISTAS[k][alto ? 'alto' : 'largo']; return alto || aspecto > 1 ? { ...o, D: o.D * kV, ox: o.ox + (!alto && aspecto > 1.95 && (k === 'abertura' || k === 'chegada') ? 0.07 : 0) } : o; };
  const n = paradas.length, seg = [];
  const kD = alto ? 1.35 : 1;
  const P = paradas.map((p, i) => {
    const a = paradas[Math.max(0, i - 1)], b = paradas[Math.min(n - 1, i + 1)];
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // perto o bastante para a universidade ter o próprio lugar; mais perto ainda onde há vizinhas
    const D = clamp((p.viz || 40) / 0.045, 44, p.longa ? 66 : 92) * kD;
    return { x: p.x, y: p.y, D, az: -10 + 12 * (b.x - a.x) / L + (p.longa ? 5 : 0), inc: p.longa ? 41 : 45, ox: alto ? 0 : 0.11, oy: alto ? 0.17 : 0.06 };
  });
  let s = 0;
  const add = (tipo, len, o) => { seg.push({ tipo, ini: s, fim: s + len, len, ...o }); s += len; };
  const vooEntre = (a, b, i) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return { a, b, i, d, v: voo(d, a.D * 1.29, b.D * 1.29) };
  };
  add('abertura', 0.35, { a: V('abertura') });
  add('voo', 1.15, { ...vooEntre(V('abertura'), V('escala'), -1), nome: 'ida' });
  add('escala', 1.25, { a: V('escala') });
  add('voo', 1.7, { ...vooEntre(V('escala'), P[0], -1), nome: 'descida' });
  P.forEach((p, i) => {
    add('parada', paradas[i].longa ? 0.8 : 0.22, { a: p, i });
    if (i < n - 1) { const f = vooEntre(p, P[i + 1], i); add('voo', clamp(0.10 + 0.095 * f.v.S, 0.13, 0.6), f); }
  });
  add('voo', 1.9, { ...vooEntre(P[n - 1], V('chegada'), n - 1), nome: 'subida' });
  add('chegada', 0.9, { a: V('chegada') });

  const inicioParada = [], fimParada = [];
  for (const g of seg) if (g.tipo === 'parada') { inicioParada[g.i] = g.ini; fimParada[g.i] = g.fim; }

  let ult = 0;
  const acha = q => {
    if (seg[ult] && q >= seg[ult].ini && q <= seg[ult].fim) return seg[ult];
    let a = 0, b = seg.length - 1;
    while (a < b) { const m = (a + b) >> 1; if (q > seg[m].fim) a = m + 1; else b = m; }
    ult = a; return seg[a];
  };

  // estado da câmera e da rota num ponto q (em telas)
  function em(q) {
    q = clamp(q, 0, s);
    const g = acha(q), t = g.len ? (q - g.ini) / g.len : 0;
    if (g.tipo !== 'voo') {
      const a = g.a, giro = g.tipo === 'parada' ? (t - 0.5) * (paradas[g.i].longa ? 9 : 2.5) : 0;
      const rota = g.tipo === 'parada' ? g.i : g.tipo === 'chegada' ? n - 1 : 0;
      return { ...a, az: a.az + giro, rota, i: g.tipo === 'parada' ? g.i : -1, t, tipo: g.tipo, g };
    }
    const e = suave(t), [u, w] = g.v.em(e * g.v.S), a = g.a, b = g.b;
    const giroA = a.i === undefined && g.i >= 0 && !g.nome ? (paradas[g.i].longa ? 4.5 : 1.25) : 0;
    const giroB = !g.nome ? (paradas[g.i + 1].longa ? 4.5 : 1.25) : g.nome === 'descida' ? (paradas[0].longa ? 4.5 : 1.25) : 0;
    let x, y;
    if (!g.nome) [x, y] = trecho(paradas[g.i], paradas[g.i + 1], u);
    else { x = lerp(a.x, b.x, u); y = lerp(a.y, b.y, u); }
    const D = w / 1.29;
    const meio = !g.nome ? Math.sin(Math.PI * t) * clamp(D / 260 - 0.3, 0, 1) * 6 : 0;
    return {
      x, y, D, az: lerp(a.az + giroA, b.az - giroB, e), inc: lerp(a.inc, b.inc, e) + meio,
      ox: lerp(a.ox, b.ox, e), oy: lerp(a.oy, b.oy, e),
      rota: !g.nome ? g.i + u : g.nome === 'subida' ? n - 1 : 0, i: -1, t, tipo: 'voo', nome: g.nome, g
    };
  }
  return { total: s, seg, em, P, geral: V('geral'), inicioParada, fimParada, meioParada: i => lerp(inicioParada[i], fimParada[i], 0.5) };
}

// Centro da área visível: um pouco à frente do alvo, porque a câmera olha em diagonal.
export function focoDe(e) {
  const a = e.az * Math.PI / 180, f = e.D * 0.30 * Math.cos(e.inc * Math.PI / 180) / 0.7;
  return [e.x + Math.sin(a) * f, e.y + Math.cos(a) * f];
}
export function preparaParadas(lista) {
  return lista.map(u => { const [x, y] = mundo(u.lon, u.lat); return { x, y, longa: u.longa, viz: u.viz }; });
}
