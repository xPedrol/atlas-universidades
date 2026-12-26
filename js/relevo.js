// Relevo em tempo real: mapa-base da América do Sul + janelas de detalhe que acompanham a câmera.
import * as THREE from 'three';
import { TERRA, REF, ladoBloco, origemBloco, FOV, exagero } from './viagem.js';
import { vertRelevo, fragRelevo } from './sombreado.js';

const LADO = 8, PX = 256;                 // cada janela guarda 8x8 blocos de 256 px, reaproveitados em anel
export const NIVEIS = [8, 10, 12];
const BASE = { z: 6, x0: 17, y0: 29, w: 2560, h: 3072 };

export class Relevo {
  constructor(renderer, camera, { leve, indice }) {
    this.r = renderer; this.cam = camera; this.leve = leve; this.gl = renderer.getContext();
    this.existe = NIVEIS.map(z => new Set(indice[z] || []));
    this.janelas = NIVEIS.map(z => this.#janela(z));
    this.fila = []; this.voando = 0; this.pend = new Map(); this.seq = 0;
    this.trab = Array.from({ length: leve ? 2 : 3 }, () => { const w = new Worker(new URL('./bloco.worker.js', import.meta.url)); w.onmessage = e => this.#chegou(e.data); return w; });
    const K = TERRA / 2 ** BASE.z, bx = (BASE.x0 - REF.x * 2 ** (BASE.z - REF.z)) * K, by = -(BASE.y0 - REF.y * 2 ** (BASE.z - REF.z)) * K;
    const [j0, j1, j2] = this.janelas, v2 = () => new THREE.Vector2(), v3 = () => new THREE.Vector3();
    this.u = {
      uBaseA: { value: null }, uBaseM: { value: null }, uBase: { value: new THREE.Vector4(bx, by, BASE.w / PX * K, BASE.h / PX * K) },
      uA0: { value: j0.A }, uA1: { value: j1.A }, uA2: { value: j2.A }, uM0: { value: j0.M }, uM1: { value: j1.M }, uM2: { value: j2.M }, uP0: { value: j0.P }, uP1: { value: j1.P }, uP2: { value: j2.P },
      uLado: { value: new THREE.Vector3(...NIVEIS.map(ladoBloco)) }, uC0: { value: v2() }, uC1: { value: v2() }, uC2: { value: v2() }, uUsa: { value: v3() },
      uEx: { value: 0 }, uD: { value: 1 }, uO: { value: v3() }, uL: { value: v3() }, uR: { value: v3() }, uU: { value: v3() }, uTan: { value: v2() }, uDesl: { value: v2() }, uLonge: { value: 1 },
      uRes: { value: v2() }, uRevela: { value: 0 }, uDourado: { value: 0 }, uVeu: { value: new THREE.Vector4(.8, .1, .5, .5) }, uVeuF: { value: 0 }, uCanto: { value: new THREE.Vector3(.34, .3, 0) }, uSombra: { value: leve ? 0 : 1 }, uPulso: { value: new THREE.Vector4() }, uPulsoT: { value: 0 }, uForaBR: { value: .3 }, uSol: { value: new THREE.Vector3(-.60, .50, .625).normalize() }
    };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, vertexShader: vertRelevo, fragmentShader: fragRelevo(BASE.w, BASE.h), side: THREE.DoubleSide, defines: leve ? { LEVE: 1 } : {} });
    this.malha = new THREE.Mesh(new THREE.BufferGeometry(), m); this.malha.frustumCulled = false; this.malha.matrixAutoUpdate = false;
  }
  #janela(z) {
    const n = LADO * PX, op = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
    const vazia = t => { t.source.dataReady = false; return op(t); }; // só reserva memória; os blocos entram depois
    const A = vazia(new THREE.DataTexture(null, n, n, THREE.RGBAFormat, THREE.HalfFloatType)), M = vazia(new THREE.DataTexture(null, n, n, THREE.RGBAFormat, THREE.UnsignedByteType));
    const pr = new Uint8Array(LADO * LADO), P = op(new THREE.DataTexture(pr, LADO, LADO, THREE.RedFormat, THREE.UnsignedByteType));
    return { z, A, M, P, pr, casa: new Array(LADO * LADO).fill(null), org: origemBloco(z), c: [0, 0], alvo: 0 };
  }
  grade(w, h) { // malha projetada na tela: um vértice a cada poucos pixels, em qualquer escala
    const p = this.leve ? 5.5 : 3.2, nx = Math.min(700, Math.ceil(w * 1.24 / p)), ny = Math.min(520, Math.ceil(h * 1.5 / p));
    if (this.nx === nx && this.ny === ny) return; this.nx = nx; this.ny = ny;
    const v = new Float32Array((nx + 1) * (ny + 1) * 3), id = new Uint32Array(nx * ny * 6); let k = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { v[k++] = -1.12 + 2.24 * i / nx; v[k++] = -1.62 + 2.7 * j / ny; v[k++] = 0; } k = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; id[k++] = a; id[k++] = a + 1; id[k++] = b; id[k++] = b; id[k++] = a + 1; id[k++] = b + 1; }
    this.malha.geometry.dispose(); const g = this.malha.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setIndex(new THREE.BufferAttribute(id, 1));
  }
  base(url) {
    return new Promise((ok, ruim) => {
      const id = ++this.seq; this.pend.set(id, m => {
        if (m.erro) return ruim(new Error(m.erro));
        const A = new THREE.DataTexture(m.A, m.w, m.h, THREE.RGBAFormat, THREE.HalfFloatType), M = new THREE.DataTexture(m.M, m.w, m.h, THREE.RGBAFormat, THREE.UnsignedByteType);
        for (const t of [A, M]) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; this.r.initTexture(t); }
        this.alt = { d: m.A, w: m.w, h: m.h }; this.u.uBaseA.value = A; this.u.uBaseM.value = M; ok();
      });
      this.trab[0].postMessage({ id, url, z: BASE.z, base: true });
    });
  }
  // pede os blocos perto do foco, do centro para fora; quem saiu da janela é descartado
  foco(x, y, D) {
    this.fila.length = 0; const lim = [2600, 178, this.leve ? 50 : 75];
    this.janelas.forEach((J, n) => {
      const L = ladoBloco(J.z), cx = x / L, cy = -y / L; J.c = [cx, cy]; this.u['uC' + n].value.set(cx, cy);
      J.alvo = D < lim[n] ? 1 : 0; if (!J.alvo && this.u.uUsa.value.getComponent(n) <= .001) return;
      const i0 = Math.floor(cx) - 3, j0 = Math.floor(cy) - 3, r = n === 0 ? 3.6 : 3.3;
      for (let j = j0; j < j0 + 7; j++) for (let i = i0; i < i0 + 7; i++) {
        const k = (J.org[0] + i) + '_' + (J.org[1] + j); if (!this.existe[n].has(k)) continue;
        const di = Math.hypot(i + .5 - cx, j + .5 - cy); if (di > r + .6) continue;
        const s = ((j % LADO + LADO) % LADO) * LADO + (i % LADO + LADO) % LADO, q = J.casa[s];
        if (q && q.k === k) continue; this.fila.push({ n, k, s, di: di * L });
      }
    });
    this.fila.sort((a, b) => a.di - b.di); this.#puxa();
  }
  #puxa() {
    const max = this.leve ? 4 : 8;
    while (this.voando < max && this.fila.length) {
      const f = this.fila.shift(), J = this.janelas[f.n], q = J.casa[f.s]; if (q && q.k === f.k) continue;
      J.casa[f.s] = { k: f.k, pronto: false, v: 0 }; J.pr[f.s] = 0; J.P.needsUpdate = true;
      const id = ++this.seq; this.voando++; this.pend.set(id, m => {
        this.voando--; const c = J.casa[f.s];
        if (m.erro) { if (c?.k === f.k) c.falhou = true; } else if (c?.k === f.k) { this.#grava(J, f.s, m); c.pronto = true; }
        this.#puxa();
      });
      this.trab[id % this.trab.length].postMessage({ id, url: new URL(`relevo/${J.z}/${f.k}.webp`, document.baseURI).href, z: J.z });
    }
  }
  #chegou(m) { const f = this.pend.get(m.id); this.pend.delete(m.id); f?.(m); }
  #grava(J, s, m) {
    const gl = this.gl, r = this.r, x = (s % LADO) * PX, y = (s / LADO | 0) * PX;
    for (const [t, d, tipo] of [[J.A, m.A, gl.HALF_FLOAT], [J.M, m.M, gl.UNSIGNED_BYTE]]) {
      let h = r.properties.get(t).__webglTexture; if (!h) { r.initTexture(t); h = r.properties.get(t).__webglTexture; }
      r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, h);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, PX, PX, gl.RGBA, tipo, d);
    }
  }
  // aquece o cache do navegador com os blocos da próxima parada
  adianta(x, y, D) {
    this.aquecidos ??= new Set(); const lim = [2600, 178, this.leve ? 50 : 75], L = [];
    NIVEIS.forEach((z, n) => { if (D > lim[n] || n === 0) return; const l = ladoBloco(z), o = origemBloco(z), i0 = Math.floor(x / l), j0 = Math.floor(-y / l), r = Math.min(3, Math.ceil(D * .8 / l));
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = (o[0] + i0 + i) + '_' + (o[1] + j0 + j), u = z + '/' + k; if (this.existe[n].has(k) && !this.aquecidos.has(u)) { this.aquecidos.add(u); L.push([Math.hypot(i, j), u]); } } });
    L.sort((a, b) => a[0] - b[0]).forEach(([, u]) => fetch(new URL('relevo/' + u + '.webp', document.baseURI), { priority: 'low' }).catch(() => this.aquecidos.delete(u)));
  }
  prontos() { return this.voando === 0 && this.fila.length === 0; }
  // altitude aproximada (mapa-base) para apoiar pinos e rota
  altitude(x, y) {
    if (!this.alt) return 0; const b = this.u.uBase.value, i = Math.floor((x - b.x) / b.z * this.alt.w), j = Math.floor((b.y - y) / b.w * this.alt.h);
    if (i < 0 || j < 0 || i >= this.alt.w || j >= this.alt.h) return 0;
    const v = this.alt.d[(j * this.alt.w + i) * 4], e = v >> 10 & 31, m = v & 1023; return v >> 15 ? 0 : e ? 2 ** (e - 15) * (1 + m / 1024) : 0;
  }
  altura(h, D) { h = Math.max(h, 0); return h / (1 + h / 7000) * exagero(D); }
  atualiza(e, dt, cam) {
    const u = this.u; u.uD.value = e.D; u.uEx.value = exagero(e.D) * (e.sobe ?? 1); u.uO.value.copy(cam.O); u.uL.value.copy(cam.L); u.uR.value.copy(cam.R); u.uU.value.copy(cam.U);
    u.uTan.value.set(cam.tan * cam.aspecto, cam.tan); u.uDesl.value.set(cam.ox * 2, -cam.oy * 2); u.uLonge.value = e.D * 2.6;
    this.movendo = false;
    this.janelas.forEach((J, n) => {
      const a = u.uUsa.value.getComponent(n), v = a + (J.alvo - a) * (1 - Math.exp(-7 * dt)); u.uUsa.value.setComponent(n, Math.abs(v - J.alvo) < .002 ? J.alvo : v);
      let mudou = false; J.casa.forEach((c, s) => { if (c?.pronto && c.v < 1) { c.v = Math.min(1, c.v + dt * 3.2); J.pr[s] = Math.round(c.v * 255); mudou = true; } }); if (mudou) J.P.needsUpdate = true; if (mudou || Math.abs(u.uUsa.value.getComponent(n) - J.alvo) > .001) this.movendo = true;
    });
  }
}
