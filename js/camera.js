// Câmera em diagonal: transforma o estado da viagem em posição, base e projeção.
import * as THREE from 'three';
import { FOV } from './viagem.js';
export class Camera {
  constructor() {
    this.c = new THREE.PerspectiveCamera(FOV, 1, 1, 1e5); this.c.matrixAutoUpdate = false;
    this.O = new THREE.Vector3(); this.L = new THREE.Vector3(); this.R = new THREE.Vector3(); this.U = new THREE.Vector3();
    this.tan = Math.tan(FOV * Math.PI / 360); this.pv = new THREE.Matrix4(); this.aspecto = 1; this.w = this.h = 1;
  }
  tamanho(w, h) { this.w = w; this.h = h; this.aspecto = w / h; }
  aplica(e, z) {
    const a = e.az * Math.PI / 180, f = e.inc * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), sf = Math.sin(f), cf = Math.cos(f);
    this.L.set(sa * cf, ca * cf, -sf); this.R.set(ca, -sa, 0); this.U.set(sa * sf, ca * sf, cf);
    this.O.set(e.x, e.y, z).addScaledVector(this.L, -e.D); this.ox = e.ox; this.oy = e.oy;
    const c = this.c, n = e.D * .02, l = e.D * 8, P = c.projectionMatrix.elements;
    P.fill(0); P[0] = 1 / (this.tan * this.aspecto); P[5] = 1 / this.tan; P[8] = 2 * e.ox; P[9] = -2 * e.oy; P[10] = -(l + n) / (l - n); P[11] = -1; P[14] = -2 * l * n / (l - n);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const { L, R, U, O } = this; c.matrixWorld.set(R.x, U.x, -L.x, O.x, R.y, U.y, -L.y, O.y, R.z, U.z, -L.z, O.z, 0, 0, 0, 1);
    c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.matrixWorldAutoUpdate = false;
    this.pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
  // mundo → tela em px; devolve false quando está atrás da câmera
  tela(x, y, z, s) {
    const m = this.pv.elements, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0) return false;
    s.x = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * this.w; s.y = (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * this.h; s.w = w; return true;
  }
}
