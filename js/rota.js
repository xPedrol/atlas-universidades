// A linha que liga as 116: geometria única, desenhada até onde a viagem chegou.
import * as THREE from 'three';
import { trecho } from './viagem.js';
import { vertRota, fragRota } from './sombreado.js';
export function criaRota(paradas, relevo) {
  const pos = [], tan = [], info = [], idx = []; let km = 0, n = 0;
  for (let i = 0; i < paradas.length - 1; i++) {
    const a = paradas[i], b = paradas[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), m = Math.min(220, Math.max(16, Math.ceil(d / 2.4)));
    let ant = null;
    for (let k = 0; k <= m; k++) {
      const t = k / m, p = trecho(a, b, t), q = trecho(a, b, Math.min(1, t + .002)), r = trecho(a, b, Math.max(0, t - .002)), l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
      if (ant) km += Math.hypot(p[0] - ant[0], p[1] - ant[1]); ant = p;
      for (const s of [-1, 1]) { pos.push(p[0], p[1], 0); tan.push((q[0] - r[0]) / l, (q[1] - r[1]) / l); info.push(s, i + t, km); }
      if (k) idx.push(n - 2, n - 1, n, n, n - 1, n + 1); n += 2;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tang', new THREE.Float32BufferAttribute(tan, 2)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3)); g.setIndex(idx);
  const u = { ...relevo.u, uLarg: { value: 4 }, uFio: { value: 1.5 }, uDpr: { value: 1 }, uRota: { value: 0 }, uLivre: { value: 0 } };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: vertRota, fragmentShader: fragRota, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  const malha = new THREE.Mesh(g, m); malha.frustumCulled = false; malha.matrixAutoUpdate = false; malha.renderOrder = 2;
  return { malha, u };
}
