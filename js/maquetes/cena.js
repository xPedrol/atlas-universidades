// Palco 3D: luz, materiais, sombra e câmera das maquetes. Um só material pinta campus e prédios modelados à mão.
import * as THREE from 'three';
export const PAPEL = 0xFDFBF7, SOL = new THREE.Vector3(-.60, .62, -.50).normalize();
export const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const V = (e, n, y = 0) => new THREE.Vector3(e, y, -n); // leste, norte, altura -> mundo
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), eio = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

const RUIDO = /* glsl */`
float hs(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float rd(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const VERT_P = /* glsl */`
uniform float uSobe, uRaio; varying vec3 vPm; varying vec4 vA; varying float vT;
#ifdef OBRA
uniform vec4 uSel; varying float vS;
#endif
#if defined(OBRA) || defined(CHAO)
attribute vec4 aA; attribute vec3 aB;
#else
attribute float aTr; attribute vec2 aFo; varying vec2 vFo;
#endif
float sobe(vec2 c){ float a=length(c)/uRaio, t=clamp(uSobe*1.75-a*.75,0.,1.); t=1.-pow(1.-t,4.); return t*smoothstep(1.,.90,a); }`;
const VERT_POS = /* glsl */`
vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
#if defined(OBRA)
wp.y*=max(sobe(aB.xy),.0001); vA=aA; vT=aB.z; vS=uSel.w*step(abs(aB.x-uSel.x)+abs(aB.y-uSel.y),.06);
#elif defined(CHAO)
vA=aA; vT=aB.z;
#elif defined(USE_INSTANCING)
{ vec2 c=instanceMatrix[3].xz; float k=sobe(c); wp.xyz=vec3(c.x,0.,c.y)+(wp.xyz-vec3(c.x,0.,c.y))*max(k,.0001); }
#endif
vPm=wp.xyz;
#ifdef PLANTA
vFo=aFo;
#endif
#ifdef FOLHA
vT=aTr; if(aTr>.5) vColor.rgb=color*vec3(.30,.205,.145);
#endif`;
const FRAG_P = /* glsl */`
uniform sampler2D uAlt; uniform float uRaio, uSobe, uBruma; uniform vec3 uPapel, uOlho; varying vec3 vPm; varying vec4 vA; varying float vT;
#ifdef PLANTA
varying vec2 vFo;
#endif
#ifdef OBRA
varying float vS;
#endif
float rugoso=.9, metal=0.;
${RUIDO}
float alt(vec2 p){ return texture2D(uAlt,vec2(p.x+uRaio,uRaio-p.y)/(2.*uRaio)).r; }
// quanto de céu cada ponto enxerga, olhando o mapa de alturas em volta
float ceu(vec3 p,vec3 n){ float s=0.,t=0.; bool chao=n.y>.6; vec2 q=p.xz+n.xz*.7; float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.28;
 for(int i=0;i<DIRS;i++){ float a=(float(i)+g)*6.28318/float(DIRS); vec2 d=vec2(cos(a),sin(a)); float w=chao?1.:max(dot(d,n.xz),0.); if(w<.05) continue; float m=0.; float r=1.1;
  for(int k=0;k<PASSOS;k++){ float h=alt(q+d*r)-p.y-.15; m=max(m,h/r); r*=RAZAO; } s+=w/(1.+m*m*1.15); t+=w; }
 float o=t>0.?s/t:1.; return chao?o:o*(.80+.20*smoothstep(0.,5.,p.y)); }
float cx(float d,float w){ return smoothstep(-w,w,d); }`;
const FRAG_COR = /* glsl */`
#ifdef OBRA
{ vec3 c=diffuseColor.rgb; float topo=smoothstep(.6,.8,abs(normalize(cross(dFdx(vPm),dFdy(vPm))).y)); float u=vA.x,L=vA.y,H=vA.z,sd=vA.w,y=vPm.y; int T=int(vT+.5);
 if(T==0){ // parede de prédio do campus: pavimentos, janelas e brises conforme o tamanho
  float n=max(1.,floor((H-.5)/3.1)),fh=(H-.7)/n,fy=clamp(y/fh,0.,n-.001),fi=floor(fy),v=(fy-fi)*fh,bw=sd<.36?3.4:sd<.72?2.4:1.25,nb=max(1.,floor((L-1.)/bw)),b=max(L-1.,.5)/nb,x=(u-.5)/b,bi=floor(x),qx=(fract(x)-.5)*b; float wx=fwidth(u)*.75+.01,wy=fwidth(y)*.75+.01;
  float hx=sd<.36?b*.31:sd<.72?b*.47:b*.36, m=cx(hx-abs(qx),wx)*cx(v-.95,wy)*cx(min(2.65,fh-.45)-v,wy)*step(.5,u)*step(u,L-.5)*step(y,H-.8)*step(3.,L);
  vec3 vd=mix(vec3(.30,.40,.44),vec3(.46,.56,.58),hs(vec3(bi,fi,sd*91.)))*(.82+.3*smoothstep(.95,2.6,v)); float mx=cx(.05-abs(qx),wx)*step(.36,sd)*step(sd,.72); vd=mix(vd,c*.8,mx);
  c*=.965+.07*rd(vec3(vPm.xz*.25,y*.12)); c*=1.-.10*cx(.10-abs(v-.06),wy)*step(.5,fi); c*=mix(.90,1.,smoothstep(0.,1.4,y));
  c=mix(c,vd,m); rugoso=mix(.88,.16,m); metal=.12*m; }
 else if(T==1){ float k=fract((sd<.5?vPm.x:vPm.z)/1.1),w=fwidth((sd<.5?vPm.x:vPm.z)/1.1); c*=1.-.07*(1.-smoothstep(.0,.16+w,abs(k-.5)))*(1.-smoothstep(.3,.9,w)); c*=.95+.09*rd(vec3(vPm.xz*.14,3.)); }
 else if(T==2){ c*=.985+.03*rd(vec3(vPm.xz*.1,1.)); }
 else if(T==4){ // concreto aparente: fôrma, manchas de chuva e tempo
  float e=rd(vec3(vPm.xz*1.7,y*.10+sd*7.)),f=rd(vPm*.55+sd*3.),g=rd(vPm*3.1); c*=.92+.10*f+.05*g*(1.-topo); float tp=smoothstep(H-4.2,H,y)*(1.-topo); c*=1.-.15*tp*smoothstep(.35,.95,e); c*=1.-.10*smoothstep(.55,.9,rd(vec3(vPm.xz*.8,y*.05))); float jy=abs(fract(y/1.25)-.5)*1.25,wj=fwidth(y)+.012; c*=1.-.05*(1.-smoothstep(.0,wj,.625-jy))*(1.-smoothstep(.2,.6,wj)); c*=mix(.86,1.,smoothstep(0.,.9,y)); rugoso=.92; }
 else if(T==5){ // vidro com caixilho
  float px=abs(fract(u/1.5)-.5)*1.5,py=abs(fract(y/2.1)-.5)*2.1,w=fwidth(u)+.01,m=max(1.-smoothstep(.045,.045+w,.75-px),1.-smoothstep(.05,.05+w,1.05-py)); vec3 vd=mix(vec3(.18,.25,.27),vec3(.36,.45,.46),hs(vec3(floor(u/1.5),floor(y/2.1),sd))); c=mix(vd,c*.55,m); rugoso=mix(.10,.6,m); metal=.15; }
 else if(T==6){ float a=rd(vec3(vPm.xz*.9,0.)),b=rd(vec3(vPm.xz*.16,4.)); c*=.88+.14*a+.12*b; rugoso=1.; }
 else if(T==7){ vec2 k=abs(fract(vPm.xz/.9)-.5); float w=fwidth(vPm.x)+fwidth(vPm.z); c*=1.-.08*(1.-smoothstep(.0,.03+w,.5-max(k.x,k.y)))*(1.-smoothstep(.2,.7,w)); c*=.95+.09*rd(vec3(vPm.xz*.4,2.)); }
 diffuseColor.rgb=c; }
#endif
#ifdef OBRA
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.02,.60,.55)+vec3(.07,.02,.02),vS*.62);
#endif
#ifdef PLANTA
if(vFo.x>0.){ float s=abs(vFo.y),k=vFo.x*20.-s*1.1,w=fwidth(k); if(s>.09&&w<.6&&fract(k)>.60) discard; diffuseColor.rgb*=mix(1.12,.92,smoothstep(.0,.12,s)); }
if(vT<.5){ float a=rd(vPm*1.5),b=rd(vPm*4.2+7.); diffuseColor.rgb*=.80+.26*a+.16*b; }
#endif
#ifdef CHAO
{ int T=int(vT+.5); float a=rd(vec3(vPm.xz*.055,0.)),b=rd(vec3(vPm.xz*.6,0.)); vec3 c=diffuseColor.rgb;
 if(T==2){ c*=.93+.11*a+.05*b; } else if(T==1){ rugoso=.12; metal=.0; c*=.97+.06*a; } else if(T==3){ float q=fract(dot(vPm.xz,vec2(.707))/7.); c*=1.+.035*smoothstep(.48,.52,q)-.0175; } else if(T==4){ vec2 q=vPm.xz*mat2(.866,.5,-.5,.866)/6., w=fwidth(q), l=1.-smoothstep(vec2(.012)+w*.3,vec2(.03)+w,abs(fract(q)-.5)); float n=1.-smoothstep(.12,.5,max(w.x,w.y)); c*=.975+.03*a+.03*n*mod(floor(q.x+.5)+floor(q.y+.5),2.); c*=1.-.06*n*max(l.x,l.y); } else c*=.985+.03*a; diffuseColor.rgb=c; }
#endif`;
const FRAG_FIM = /* glsl */`
{ float r=length(vPm.xz)/uRaio, a=1.-smoothstep(.80,.985,r+.035*(rd(vec3(vPm.xz*.02,9.))-.5)); vec3 c=gl_FragColor.rgb; float d=distance(vPm,uOlho); c=mix(c,uPapel,clamp((1.-exp(-d*uBruma))*.55+smoothstep(.62,.9,r)*.45,0.,1.)); a*=smoothstep(0.,.10,uSobe); if(a<.003) discard; gl_FragColor=vec4(c*a,a); }`;

export class Maquete {
  constructor(tela, { leve, calmo }) {
    const gl = tela.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL');
    const r = this.r = new THREE.WebGLRenderer({ canvas: tela, context: gl, antialias: true, alpha: true }); r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    this.leve = leve; this.calmo = calmo; this.tela = tela; this.cam = new THREE.PerspectiveCamera(30, 1, 4, 4000); this.cena = new THREE.Scene(); this.grupo = null; this.cache = new Map(); this.corte = 1;
    this.u = { uSel: { value: new THREE.Vector4(1e6, 1e6, 0, 0) }, uAlt: { value: null }, uRaio: { value: 400 }, uSobe: { value: 0 }, uPapel: { value: new THREE.Color().setRGB(.992, .984, .969) }, uOlho: { value: this.cam.position }, uBruma: { value: .0003 } };
    this.cena.environment = this.#ambiente(); this.cena.environmentIntensity = .82;
    const s = this.sol = new THREE.DirectionalLight(0xFFF0DC, 3.0); s.castShadow = true; s.shadow.mapSize.set(leve ? 2048 : 4096, leve ? 2048 : 4096); s.shadow.normalBias = .35; s.shadow.bias = -.0004; this.cena.add(s, s.target);
    this.c = { x: 0, z: 0, y: 0, az: 0, inc: 45, D: 500 }; this.v = { az: 0, inc: 0 }; this.ocioso = 9; this.t = 0; this.dedos = new Map(); this.#gestos();
  }
  #ambiente() { // céu claro de papel, para reflexos e luz indireta
    const c = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 24), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float h=normalize(p).y; vec3 a=mix(vec3(1.,.95,.87),vec3(.86,.91,.95),smoothstep(.02,.75,h)); vec3 b=mix(vec3(.93,.86,.76),vec3(.66,.58,.49),smoothstep(0.,-.6,h)); gl_FragColor=vec4(h>0.?a*1.12:b*.9,1.); }' });
    c.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(this.r), t = p.fromScene(c, .02).texture; p.dispose(); g.dispose(); m.dispose(); return t;
  }
  // material padrão com luz física + pintura procedural, oclusão pelo mapa de alturas e borda que some no papel
  material(tipo, o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: tipo !== 'planta', roughness: .9, ...o }), dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    const def = { [tipo === 'obra' ? 'OBRA' : tipo === 'chao' ? 'CHAO' : 'PLANTA']: 1, DIRS: this.leve ? 5 : 10, PASSOS: this.leve ? 3 : 5, RAZAO: this.leve ? '3.2' : '2.05' }; m.defines = { ...m.defines, ...def }; dep.defines = { ...dep.defines, ...def };
    const vs = s => s.replace('#include <common>', '#include <common>\n' + VERT_P).replace('#include <project_vertex>', VERT_POS + '\nvec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;').replace('#include <worldpos_vertex>', 'vec4 worldPosition=wp;');
    if (tipo === 'planta') m.defines.FOLHA = 1; m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = vs(s.vertexShader);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_P).replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_COR).replace('#include <roughnessmap_fragment>', tipo === 'planta' ? 'float roughnessFactor=1.;' : 'float roughnessFactor=rugoso;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
        .replace('#include <normal_fragment_maps>', tipo === 'planta' ? '#include <normal_fragment_maps>\nif(vT<.5){ vec3 q=vPm*2.3; vec3 g=vec3(rd(q)-rd(q+vec3(.6,0.,0.)),rd(q+9.)-rd(q+vec3(9.,9.6,9.)),rd(q+5.)-rd(q+vec3(5.,5.,5.6))); normal=normalize(normal+(viewMatrix*vec4(g,0.)).xyz*.85); }' : '#include <normal_fragment_maps>')
        .replace('#include <aomap_fragment>', `{ vec3 nW=inverseTransformDirection(normal,viewMatrix); ${tipo === 'planta' ? 'float o=mix(ceu(vPm,vec3(0.,1.,0.)),1.,.35)*(.62+.38*smoothstep(-.5,.7,nW.y));' : 'float o=ceu(vPm,nW);'} reflectedLight.indirectDiffuse*=o; reflectedLight.indirectSpecular*=o*o; reflectedLight.directDiffuse*=mix(1.,o,.22); }`)
        .replace('#include <dithering_fragment>', FRAG_FIM); };
    dep.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = vs(s.vertexShader); }; m.customProgramCacheKey = () => 'm' + tipo + (o.side || 0); dep.customProgramCacheKey = () => 'd' + tipo; return [m, dep];
  }
  malha(geo, tipo, o = {}, n = 0) { this.mats ??= {}; const k = tipo + (o.side || ''), [m, d] = this.mats[k] ??= this.material(tipo, o), x = n ? new THREE.InstancedMesh(geo, m, n) : new THREE.Mesh(geo, m); x.customDepthMaterial = d; x.castShadow = tipo !== 'chao'; x.receiveShadow = true; x.frustumCulled = false; if (tipo === 'chao') { x.renderOrder = -5; m.depthWrite = false; m.depthTest = false; } return x; }
  // guarda a maquete montada: voltar a uma universidade é imediato
  async carrega(id, monta) {
    let g = this.cache.get(id); if (!g) { g = await monta(this); this.cache.set(id, g); if (this.cache.size > 4) { const k = this.cache.keys().next().value; if (k !== id) { this.#joga(this.cache.get(k)); this.cache.delete(k); } } }
    if (this.grupo) this.cena.remove(this.grupo.obj); this.grupo = g; this.cena.add(g.obj); this.u.uRaio.value = g.raio; g.alturas ??= this.#alturas(g); this.u.uAlt.value = g.alturas.texture; this.u.uBruma.value = .16 / g.raio;
    const s = this.sol, R = g.raio * .98; s.position.copy(SOL).multiplyScalar(R * 2.2); Object.assign(s.shadow.camera, { left: -R, right: R, top: R * .82, bottom: -R * .82, near: R * .8, far: R * 3.6 }); s.shadow.camera.updateProjectionMatrix();
    this.u.uSobe.value = this.calmo ? 1 : 0; this.sombra = 3; this.k = 0; this.vis = g.vistas[0]; this.realca(null); this.tr = null; Object.assign(this.c, this.#pose(g.vistas[0])); this.v.az = this.v.inc = 0; this.ocioso = 9; this.t = 0;
    if (this.r.compileAsync) await this.r.compileAsync(this.cena, this.cam); this.desenha(); return g;
  }
  #joga(g) { g.obj.traverse(o => { o.geometry?.dispose(); o.dispose?.(); }); g.alturas?.dispose(); }
  #alturas(g) { // vista de cima com a altura de cada ponto (só prédios), base da oclusão
    const n = this.leve ? 1024 : 2048, R = g.raio, rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), c = new THREE.OrthographicCamera(-R, R, R, -R, 1, 900); c.position.y = 600; c.up.set(0, 0, -1); c.lookAt(0, 0, 0); c.updateMatrixWorld();
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ny=p.y; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(y,0.,0.,1.); }' });
    g.obj.traverse(o => { if (o.isMesh && o.userData.alto) { const x = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, o.count) : new THREE.Mesh(o.geometry, m); if (o.isInstancedMesh) x.instanceMatrix = o.instanceMatrix; x.frustumCulled = false; s.add(x); } });
    const r = this.r, tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.setRenderTarget(null); r.toneMapping = tm; m.dispose(); return rt;
  }
  #pose(v) { const k = this.alto ? v.alto || 1.12 : 1 + Math.max(0, (this.sobe ?? .06) - .06) * 2.4; return { x: v.p[0], z: -v.p[1], y: v.p[2] || 0, az: v.az, inc: v.inc, D: v.D * k }; }
  tamanho(w, h) { this.w = w; this.h = h; this.alto = w / h > 1.25 ? false : w < 600; const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt((this.leve ? 1.1e6 : 3.6e6) / (w * h))) * this.corte; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.1 ? 32 : 28; this.cam.updateProjectionMatrix(); this.sujo = 2; }
  vista(k, dur = 2) { const g = this.grupo; if (!g) return; const alvo = typeof k === 'object' ? k : g.vistas[k]; this.k = typeof k === 'object' ? -1 : k; this.vis = alvo; const b = this.#pose(alvo), a = { ...this.c }; let d = ((b.az - a.az + 540) % 360) - 180; b.az = a.az + d; this.v.az = this.v.inc = 0; this.t = 0; this.ocioso = 9; if (this.calmo || !dur) { this.tr = null; Object.assign(this.c, b); this.sujo = 2; return; } this.tr = { a, b, t: 0, dur }; }
  #gestos() {
    const T = this.tela, D = this.dedos; let ant = 0, toque = null; const local = e => { const r = T.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; const mexe = () => { this.ocioso = 0; this.tr = null; };
    T.addEventListener('pointerdown', e => { if (e.button > 1) return; T.setPointerCapture(e.pointerId); D.set(e.pointerId, [e.clientX, e.clientY]); ant = e.timeStamp; this.v.az = this.v.inc = 0; mexe(); T.classList.add('gira'); toque = D.size === 1 ? [e.clientX, e.clientY, e.timeStamp] : null; });
    T.addEventListener('pointermove', e => { const p = D.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.sobre = local(e); return; } if (toque && Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) < 6) return; if (toque) { toque = null; this.mexeu?.(); } const dx = e.clientX - p[0], dy = e.clientY - p[1]; mexe();
      if (D.size === 1 && !e.shiftKey) { const k = 210 / Math.max(500, this.w); const da = dx * k, di = dy * k * .7, dt = clamp((e.timeStamp - ant) / 1000, .008, .1); ant = e.timeStamp; this.c.az += da; this.c.inc = this.#inc(this.c.inc + di); this.v.az += (clamp(da / dt, -80, 80) - this.v.az) * .5; this.v.inc += (clamp(di / dt, -40, 40) - this.v.inc) * .5; }
      else { if (D.size > 1) { const o = [...D].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (b > 8) this.zoom(a / b); } this.#anda(dx / D.size, dy / D.size); }
      D.set(e.pointerId, [e.clientX, e.clientY]); this.sujo = 2; });
    T.addEventListener('pointerleave', () => { this.sobre = null; this.paira?.(null); });
    for (const t of ['pointerup', 'pointercancel']) T.addEventListener(t, e => { if (toque && t === 'pointerup' && e.timeStamp - toque[2] < 600) this.tocou?.(...local(e)); toque = null; D.delete(e.pointerId); if (e.timeStamp - ant > 90) this.v.az = this.v.inc = 0; if (!D.size) T.classList.remove('gira'); });
    T.addEventListener('wheel', e => { e.preventDefault(); mexe(); this.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -150, 150) * .0016)); this.mexeu?.(); }, { passive: false });
  }
  #inc(v) { return clamp(v, Math.min(9, this.vis?.inc ?? 9), 84); }
  // prédio sob um ponto da tela: cruza o raio com o telhado e as paredes de cada prédio
  acha(sx, sy) {
    const L = this.grupo?.predios; if (!L || this.u.uSobe.value < .98) return null; const v = new THREE.Vector3(sx / this.w * 2 - 1, 1 - sy / this.h * 2, .5).unproject(this.cam), o = this.cam.position, d = v.sub(o).normalize(); let m = null, mt = 1e9; const ox = o.x, oy = -o.z, dx = d.x, dy = -d.z;
    for (const p of L) {
      const q = p.cx, a = (q[0] - ox) / dx, b = (q[1] - ox) / dx, e = (q[2] - oy) / dy, f = (q[3] - oy) / dy, t0 = Math.max(Math.min(a, b), Math.min(e, f)), t1 = Math.min(Math.max(a, b), Math.max(e, f)); if (t1 < Math.max(0, t0) || o.y + d.y * t1 > p.H || t0 > mt) continue;
      const t = (p.H - o.y) / d.y, x = ox + dx * t, y = oy + dy * t; let den = false; for (let i = 0, k = p.r.length - 1; i < p.r.length; k = i++) { const A = p.r[i], B = p.r[k]; if ((A[1] > y) !== (B[1] > y) && x < (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]) + A[0]) den = !den; const ex = B[0] - A[0], ey = B[1] - A[1], D = dx * ey - dy * ex; if (Math.abs(D) > 1e-9) { const s = ((A[0] - ox) * ey - (A[1] - oy) * ex) / D, w = ((A[0] - ox) * dy - (A[1] - oy) * dx) / D, h = o.y + d.y * s; if (s > 0 && s < mt && w >= 0 && w <= 1 && h >= 0 && h <= p.H) { mt = s; m = p; } } }
      if (den && t > 0 && t < mt) { mt = t; m = p; }
    } return m;
  }
  realca(p) { const s = this.u.uSel.value; s.w = p ? 1 : 0; if (p) { s.x = p.c[0]; s.y = -p.c[1]; } this.sujo = 2; }
  // enquadra um prédio: olha para a fachada mais larga que já está voltada para a câmera
  vistaDe(p) {
    let az = this.c.az, l = 0; for (let i = 0; i < p.r.length; i++) { const a = p.r[i], b = p.r[(i + 1) % p.r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI, dif = ((n - this.c.az + 540) % 360) - 180, s = L * Math.max(0, Math.cos(dif * Math.PI / 180)) ** .5; if (s > l) { l = s; az = this.c.az + dif; } }
    const T = Math.hypot(p.cx[1] - p.cx[0], p.cx[3] - p.cx[2]); return { p: [p.c[0], p.c[1], p.H * .4], az: az + 24, inc: 27, D: clamp(T * 1.9 + p.H * 2.2 + 46, 95, 420), alto: 1.2, giro: .6 };
  }
  #anda(dx, dy) { const k = this.c.D * .53 / this.h, a = this.c.az * Math.PI / 180, R = this.grupo.raio * .6; const u = -dx * k, v = dy * k / Math.max(.4, Math.sin(this.c.inc * Math.PI / 180)); this.c.x = clamp(this.c.x + Math.cos(a) * u + Math.sin(a) * v, -R, R); this.c.z = clamp(this.c.z + Math.sin(a) * u - Math.cos(a) * v, -R, R); }
  zoom(f) { const g = this.grupo; this.alvoD = clamp((this.alvoD || this.c.D) * f, g.perto || 70, g.longe || g.raio * 2.6); this.sujo = 2; }
  // az: para onde a câmera olha, em graus a partir do norte
  quadro(dt) {
    const c = this.c, u = this.u; this.t += dt; if (!this.dedos.size) this.ocioso += dt; if (!this.grupo) return;
    if (u.uSobe.value < 1) { u.uSobe.value = Math.min(1, u.uSobe.value + dt / 2.3); this.par = !this.par; if (this.par || u.uSobe.value === 1) this.sombra = 1; this.sujo = 2; }
    if (this.tr) { const T = this.tr; T.t += dt / T.dur; const e = eio(Math.min(1, T.t)); for (const k in T.b) c[k] = T.a[k] + (T.b[k] - T.a[k]) * e; c.D *= 1 + .16 * Math.sin(Math.PI * e) * Math.min(1, Math.hypot(T.b.x - T.a.x, T.b.z - T.a.z) / 200); this.alvoD = 0; if (T.t >= 1) this.tr = null; this.sujo = 2; }
    else if (!this.dedos.size) { const f = Math.exp(-4.2 * dt); if (Math.abs(this.v.az) + Math.abs(this.v.inc) > .2) { this.v.az *= f; this.v.inc *= f; c.az += this.v.az * dt; c.inc = this.#inc(c.inc + this.v.inc * dt); this.sujo = 2; } }
    if (this.alvoD) { const k = 1 - Math.exp(-9 * dt); c.D += (this.alvoD - c.D) * k; if (Math.abs(this.alvoD - c.D) < .05) this.alvoD = 0; this.sujo = 2; }
    if (!this.calmo && this.ocioso > 5) { this.giro = (this.giro || 0) + (1 - (this.giro || 0)) * (1 - Math.exp(-.8 * dt)); const q = this.vis || this.grupo.vistas[0]; if (!this.tr) c.az += dt * this.giro * (q.bal ? Math.cos(this.t * .3) * .3 * q.bal : 1.5 * (q.giro ?? 1)); this.sujo = 2; } else this.giro = 0;
    if (this.sobre && !this.dedos.size && !this.tr) { this.paira?.(this.sobre); if (!this.giro) this.sobre = null; }
    if (this.sujo > 0) { this.sujo--; this.desenha(); }
  }
  desenha() {
    const c = this.c, a = c.az * Math.PI / 180, i = c.inc * Math.PI / 180, ent = this.calmo ? 0 : (1 - this.u.uSobe.value) ** 3, D = c.D * (1 + ent * .55), inc = i + ent * .35;
    this.cam.position.set(c.x - Math.sin(a) * Math.cos(inc) * D, c.y + Math.sin(inc) * D, c.z + Math.cos(a) * Math.cos(inc) * D); this.cam.lookAt(c.x, c.y, c.z); this.cam.near = Math.max(1.5, D * .02); this.cam.far = D + this.grupo.raio * 3; const s = this.sobe ?? .06; this.cam.setViewOffset(this.w, this.h, 0, this.h * s, this.w, this.h); this.cam.updateMatrixWorld();
    if (this.sombra > 0) { this.sombra--; this.r.shadowMap.needsUpdate = true; } this.r.render(this.cena, this.cam); this.pintou?.(this.cam);
  }
}
