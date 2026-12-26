// Decodifica um bloco: altitude, inclinação e distância da água em ponto flutuante; cidade, estrada e divisa em 8 bits.
const TERRA = 40075.017;
const f32 = new Float32Array(1), i32 = new Int32Array(f32.buffer);
function meio(v) { // float32 → float16
  f32[0] = v; const x = i32[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112, m = x & 0x7fffff;
  if (e <= 0) return e < -10 ? s : s | ((m | 0x800000) >> (14 - e));
  return e >= 31 ? s | 0x7bff : s | (e << 10) | (m >> 13);
}
// distância da costa em resolução menor, só para água larga (oceano e grandes baías)
function mar(d, W, H, px) {
  const F = 4, w = W / F, h = H / F, f = new Float32Array(w * h), INF = 1e9;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f[y * w + x] = d[((y * F + 2) * W + x * F + 2) * 4 + 2] > 134 ? INF : 0;
  const n = Math.max(w, h), g = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  const um = (o, p, L) => { let k = 0; for (let q = 0; q < L; q++) g[q] = f[o + q * p]; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < L; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < L; q++) { while (z[k + 1] < q) k++; const r = v[k]; f[o + q * p] = (q - r) * (q - r) + g[r]; } };
  for (let x = 0; x < w; x++) um(x, w, h); for (let y = 0; y < h; y++) um(y * w, 1, w);
  let a = f.map(q => Math.min(1500, Math.sqrt(q) * px * F)); // suaviza para as linhas arredondarem ao se afastar da costa
  for (const p of [1, w]) { const b = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { let s = 0, c = 0; for (let k = -5; k <= 5; k++) { const j = i + k * p; if (j >= 0 && j < w * h) { const e = Math.exp(-k * k / 12); s += a[j] * e; c += e; } } b[i] = s / c; } a = b; }
  return (x, y) => { const X = Math.min(w - 1.001, Math.max(0, (x - 1.5) / F)), Y = Math.min(h - 1.001, Math.max(0, (y - 1.5) / F)), i = X | 0, j = Y | 0, s = X - i, t = Y - j, k = j * w + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + w] * (1 - s) + a[k + w + 1] * s) * t; };
}
async function pixels(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url);
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(b, 0, 0); b.close();
  return { d: g.getImageData(0, 0, c.width, c.height).data, W: c.width, H: c.height };
}
self.onmessage = async ({ data: { id, url, z, base } }) => {
  try {
    const { d, W, H } = await pixels(url), HH = H / 2, B = base ? 0 : 2, w = W - 2 * B, h = HH - 2 * B;
    const px = TERRA / 2 ** z / 256; // km por pixel
    const a = new Float32Array(W * HH), fator = 2, zero = 4096;
    for (let i = 0; i < W * HH; i++) a[i] = ((d[i * 4] << 8 | d[i * 4 + 1]) - zero) * fator;
    const s = new Float32Array(W * HH); // alisa de leve para esconder os degraus da quantização
    for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
      const x0 = x ? x - 1 : 0, x1 = x < W - 1 ? x + 1 : x, y0 = (y ? y - 1 : 0) * W, y1 = (y < HH - 1 ? y + 1 : y) * W, y2 = y * W;
      s[y2 + x] = (a[y2 + x] * 4 + (a[y2 + x0] + a[y2 + x1] + a[y0 + x] + a[y1 + x]) * 2 + a[y0 + x0] + a[y0 + x1] + a[y1 + x0] + a[y1 + x1]) / 16;
    }
    const longe = base ? mar(d, W, HH, px) : null; // distância da costa até onde o oceano alcança
    const A = new Uint16Array(w * h * 4), M = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x + B, Y = y + B, k = Y * W + X, o = (y * w + x) * 4;
      const e = Math.min(W - 1, X + 1), q = Math.max(0, X - 1), n = Math.max(0, Y - 1) * W + X, u = Math.min(HH - 1, Y + 1) * W + X;
      A[o] = meio(s[k]); A[o + 1] = meio((s[Y * W + e] - s[Y * W + q]) / (2 * px)); A[o + 2] = meio((s[n] - s[u]) / (2 * px));
      let ag = (d[k * 4 + 2] - 128) / 4 * px;
      if (longe && ag > 30) { const f = Math.min(1, (ag - 30) / 35), v = longe(x, y); ag = ag * (1 - f) + Math.max(ag, v) * f; }
      A[o + 3] = meio(ag);
      const m = (W * HH + k) * 4; M[o] = d[m]; M[o + 1] = d[m + 1]; M[o + 2] = d[m + 2]; M[o + 3] = 255;
    }
    self.postMessage({ id, w, h, A, M }, [A.buffer, M.buffer]);
  } catch (e) { self.postMessage({ id, erro: String(e) }); }
};
