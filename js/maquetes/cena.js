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
uniform float uSobe, uRaio, uMk; varying vec3 vPm; varying vec4 vA; varying float vT;
#ifdef OBRA
uniform vec4 uSel; varying float vS;
#endif
#if defined(OBRA) || defined(CHAO)
attribute vec4 aA; attribute vec3 aB;
#else
attribute float aTr; attribute vec2 aFo; varying vec2 vFo;
#endif
float sobe(vec2 c){ float a=length(c)/uRaio, t=clamp(uSobe*1.75-a*.75,0.,1.); t=1.-pow(1.-t,4.); return t*mix(smoothstep(1.,.90,a),1.,uMk); }`;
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
uniform sampler2D uAlt, uMasc; uniform float uRaio, uSobe, uBruma, uMk; uniform vec3 uPapel, uOlho, uJan; varying vec3 vPm; varying vec4 vA; varying float vT;
#ifdef PLANTA
varying vec2 vFo;
#endif
#ifdef OBRA
varying float vS;
#endif
float rugoso=.9, metal=0.;
${RUIDO}
// mapa de alturas da janela em volta da câmera
float alt(vec2 p){ vec2 q=(p-uJan.xy)/uJan.z; return texture2D(uAlt,vec2(q.x,-q.y)*.5+.5).r*step(max(abs(q.x),abs(q.y)),1.); }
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
{ float r=length(vPm.xz)/uRaio, ru=rd(vec3(vPm.xz*.02,9.))-.5, mk=texture2D(uMasc,vec2(vPm.x,-vPm.z)/uRaio*.5+.5).r; float a=mix(1.-smoothstep(.80,.985,r+.035*ru),smoothstep(.05,.48,mk+.16*ru),uMk), lg=mix(smoothstep(.62,.9,r),1.-smoothstep(.45,1.,mk),uMk); vec3 c=gl_FragColor.rgb; float d=distance(vPm,uOlho); c=mix(c,uPapel,clamp((1.-exp(-d*uBruma))*.55+lg*.45,0.,1.)); a*=smoothstep(0.,.10,uSobe); if(a<.003) discard; gl_FragColor=vec4(c*a,a); }`;

export class Maquete {
  constructor(tela, { leve, calmo }) {
    const gl = tela.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL');
    const r = this.r = new THREE.WebGLRenderer({ canvas: tela, context: gl, antialias: true, alpha: true }); r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    this.leve = leve; this.calmo = calmo; this.tela = tela; this.cam = new THREE.PerspectiveCamera(30, 1, 4, 4000); this.cena = new THREE.Scene(); this.grupo = null; this.cache = new Map(); this.corte = 1;
    this.u = { uSel: { value: new THREE.Vector4(1e6, 1e6, 0, 0) }, uAlt: { value: null }, uRaio: { value: 400 }, uSobe: { value: 0 }, uJan: { value: new THREE.Vector3(0, 0, 400) }, uMasc: { value: null }, uMk: { value: 0 }, uPapel: { value: new THREE.Color().setRGB(.992, .984, .969) }, uOlho: { value: this.cam.position }, uBruma: { value: .0003 } };
    this.cena.environment = this.#ambiente(); this.cena.environmentIntensity = .82;
    const s = this.sol = new THREE.DirectionalLight(0xFFF0DC, 3.0); s.castShadow = true; s.shadow.mapSize.set(leve ? 2048 : 4096, leve ? 2048 : 4096); s.shadow.normalBias = .35; s.shadow.bias = -.0004; this.cena.add(s, s.target);
    this.c = { x: 0, z: 0, y: 0, az: 0, inc: 45, D: 500 }; this.v = { az: 0, inc: 0, x: 0, z: 0 }; this.ocioso = 9; this.t = 0; this.dedos = new Map(); this.#gestos();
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
    if (this.grupo) this.cena.remove(this.grupo.obj); this.grupo = g; this.cena.add(g.obj); this.u.uRaio.value = g.raio; this.u.uMasc.value = g.masc || null; this.u.uMk.value = g.masc ? 1 : 0; this.jan = null;
    this.u.uSobe.value = this.calmo ? 1 : 0; this.sombra = 3; this.k = 0; this.vis = g.vistas[0]; this.realca(null); this.tr = null; Object.assign(this.c, this.#pose(g.vistas[0])); this.v.az = this.v.inc = this.v.x = this.v.z = 0; this.ancora = null; this.livre = false; this.ocioso = 9; this.t = 0; this.#janela();
    if (this.r.compileAsync) await this.r.compileAsync(this.cena, this.cam); this.desenha(); return g;
  }
  #joga(g) { g.obj.traverse(o => { o.geometry?.dispose(); o.dispose?.(); }); g.masc?.dispose(); }
  // sombra e oclusão cobrem só o trecho que a câmera vê: num campus de quilômetros, o detalhe continua de perto
  #janela() {
    const g = this.grupo, c = this.c, R = g.raio, J = this.jan; let h = R, x = 0, z = 0; if (R > 470) { h = Math.min(R, 340 * 1.42 ** Math.max(0, Math.ceil(Math.log((c.D * .74 + 40) / 340) / Math.log(1.42)))); if (h < R * .92) { const a = c.az * Math.PI / 180, f = h * .42 * Math.cos(c.inc * Math.PI / 180); x = c.x + Math.sin(a) * f; z = c.z - Math.cos(a) * f; } else h = R; }
    if (J && Math.hypot(x - J.x, z - J.z) < J.h * .26 && h <= J.h * 1.01 && h > J.h / (this.tr ? 2.6 : 1.5)) return; this.jan = { x, z, h }; this.u.uJan.value.set(x, z, h); this.u.uAlt.value = this.#alturas(g, x, z, h).texture;
    const s = this.sol, k = h * .98; s.target.position.set(x, 0, z); s.target.updateMatrixWorld(); s.position.copy(SOL).multiplyScalar(k * 2.2).add(s.target.position); Object.assign(s.shadow.camera, { left: -k, right: k, top: k * .82, bottom: -k * .82, near: k * .8, far: k * 3.6 }); s.shadow.camera.updateProjectionMatrix(); s.shadow.normalBias = .35 * Math.max(1, 2 * k / s.shadow.mapSize.x / .25); this.sombra = Math.max(this.sombra || 0, 1);
  }
  #alturas(g, x, z, R) { // vista de cima com a altura de cada ponto (só prédios), base da oclusão
    const n = this.leve ? 1024 : 2048, rt = this.rt ??= new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), c = new THREE.OrthographicCamera(-R, R, R, -R, 1, 900); c.position.set(x, 600, z); c.up.set(0, 0, -1); c.lookAt(x, 0, z); c.updateMatrixWorld();
    const m = this.mAlt ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ny=p.y; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(y,0.,0.,1.); }' });
    const s = g.altas ??= new THREE.Scene(); if (!s.children.length) g.obj.traverse(o => { if (o.isMesh && o.userData.alto) { const x = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, o.count) : new THREE.Mesh(o.geometry, m); if (o.isInstancedMesh) x.instanceMatrix = o.instanceMatrix; x.frustumCulled = false; s.add(x); } });
    const r = this.r, tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.setRenderTarget(null); r.toneMapping = tm; return rt;
  }
  // campus inteiro: procura o giro (norte mais ou menos para cima) em que ele fica maior na tela
  #enquadra(v) { const k = [this.cam.aspect.toFixed(2), (this.rodape ?? 0).toFixed(2), (this.sobe ?? 0).toFixed(3)].join(); if (v.k !== k) { v.k = k; let m = null; for (const az of [v.az, -60, -45, -30, -15, 0, 15, 30, 45, 60]) { const q = this.#cabe({ ...v, az }), n = q.D * (1 + Math.abs(az) / 900) * (az === v.az ? .97 : 1); if (!m || n < m.n) m = { ...q, n }; } v.q = m; } return { x: v.q.x, z: v.q.z, y: 0, az: v.q.az, inc: v.q.inc, D: v.q.D }; }
  // afasta e centraliza até o campus inteiro caber no espaço livre da tela
  #cabe(v) {
    const a = v.az * Math.PI / 180, i = v.inc * Math.PI / 180, tv = Math.tan(this.cam.fov * Math.PI / 360), th = tv * this.cam.aspect, s = this.sobe ?? .06, sa = Math.sin(a), ca = Math.cos(a), si = Math.sin(i), ci = Math.cos(i), Y1 = 1 - Math.min(.45, this.rodape ?? .24), Y0 = .11, mx = .07; let x = 0, z = 0, D = 900;
    for (let n = 0; n < 26; n++) { let l = 9, r = -9, t = 9, b = -9; for (const p of v.env) { const X = p[0] - x, Z = -p[1] - z, w = X * sa * ci - Z * ca * ci, u = X * sa * si - Z * ca * si, q = Math.max(D * .15, D + w), e = .5 + (X * ca + Z * sa) / q / th / 2, f = .5 - u / q / tv / 2 - s; l = Math.min(l, e); r = Math.max(r, e); t = Math.min(t, f); b = Math.max(b, f); } const k = Math.max((r - l) / (1 - 2 * mx), (b - t) / (Y1 - Y0)), dx = ((r + l) / 2 - .5) * 2 * th * D, dy = ((Y0 + Y1) / 2 - (t + b) / 2) * 2 * tv * D / si; x += ca * dx + sa * dy; z += sa * dx - ca * dy; D = Math.max(230, D * (1 + (k - 1) * .8)); }
    return { x, z, y: 0, az: v.az, inc: v.inc, D };
  }
  #pose(v) { if (v.env) return this.#enquadra(v); const k = this.alto ? v.alto || 1.12 : 1 + Math.max(0, (this.sobe ?? .06) - .06) * 2.4; return { x: v.p[0], z: -v.p[1], y: v.p[2] || 0, az: v.az, inc: v.inc, D: v.D * k }; }
  tamanho(w, h) { this.w = w; this.h = h; this.alto = w / h > 1.25 ? false : w < 600; const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt((this.leve ? 1.1e6 : 3.6e6) / (w * h))) * this.corte; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.1 ? 32 : 28; this.cam.updateProjectionMatrix(); this.sujo = 2; }
  vista(k, dur = 2) { const g = this.grupo; if (!g) return; const alvo = typeof k === 'object' ? k : g.vistas[k]; this.k = typeof k === 'object' ? -1 : k; this.vis = alvo; const b = this.#pose(alvo), a = { ...this.c }; let d = ((b.az - a.az + 540) % 360) - 180; b.az = a.az + d; this.v.az = this.v.inc = this.v.x = this.v.z = 0; this.ancora = null; this.livre = false; this.t = 0; this.ocioso = 9; if (this.calmo || !dur) { this.tr = null; Object.assign(this.c, b); this.sujo = 2; return; } this.tr = { a, b, t: 0, dur }; }
  // gestos no estilo do Google Earth: agarrar o chão e arrastar; botão direito (ou Shift/Ctrl) gira e inclina; a roda aproxima do cursor.
  // No toque: um dedo arrasta; dois dedos aproximam, giram e, subindo ou descendo juntos, inclinam.
  #gestos() {
    const T = this.tela, D = this.dedos, V = this.v; let ant = 0, toque = null, garra = null, par = null, ult = null;
    const local = e => { const r = T.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, mexe = () => { this.ocioso = 0; this.tr = null; this.livre = true; }, para = () => { V.az = V.inc = V.x = V.z = 0; };
    const agarra = q => { const p = this.acha(...q), y = p ? p.H : 0; garra = { y, g: this.#chao(...q, y) }; };
    const dupla = () => { const [a, b] = [...D.values()]; return { m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: Math.max(12, Math.hypot(b[0] - a[0], b[1] - a[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
    const comeca = () => { par = D.size === 2 ? { ...dupla(), modo: null } : null; if (par) { par.i = { ...par }; agarra(par.m); } };
    T.addEventListener('contextmenu', e => e.preventDefault()); T.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
    T.addEventListener('pointerdown', e => {
      if (e.button > 2 || !this.grupo || D.size > 1) return; T.setPointerCapture(e.pointerId); const q = local(e); D.set(e.pointerId, q); ant = e.timeStamp; para(); this.alvoD = 0; this.ancora = null; mexe();
      const roda = e.button > 0 || e.shiftKey || e.ctrlKey; toque = D.size === 1 && !roda ? [...q, e.timeStamp, e.pointerType === 'mouse' ? 5 : 10] : null; if (D.size === 1) { garra = null; if (!roda) agarra(q); } else comeca(); T.classList.add(roda ? 'roda' : 'gira');
    });
    T.addEventListener('pointermove', e => {
      const p = D.get(e.pointerId), q = local(e); if (!p) { if (e.pointerType === 'mouse') this.sobre = q; return; }
      if (toque && Math.hypot(q[0] - toque[0], q[1] - toque[1]) < toque[3]) return; if (toque) toque = null; this.mexeu?.(); mexe();
      const dt = clamp((e.timeStamp - ant) / 1000, .008, .1), c = this.c; ant = e.timeStamp; D.set(e.pointerId, q);
      if (D.size === 2) this.#pinca(par, dupla(), garra);
      else if (garra) { const x = c.x, z = c.z, m = c.D * 2.6; this.#prende(q, garra); V.x += (clamp((c.x - x) / dt, -m, m) - V.x) * .5; V.z += (clamp((c.z - z) / dt, -m, m) - V.z) * .5; }
      else { const k = 210 / Math.max(500, this.w), da = (q[0] - p[0]) * k, di = (q[1] - p[1]) * k * .7; c.az += da; c.inc = this.#inc(c.inc + di); V.az += (clamp(da / dt, -80, 80) - V.az) * .5; V.inc += (clamp(di / dt, -40, 40) - V.inc) * .5; }
      this.sujo = 2;
    });
    T.addEventListener('pointerleave', () => { this.sobre = null; this.paira?.(null); });
    for (const t of ['pointerup', 'pointercancel']) T.addEventListener(t, e => {
      if (!D.delete(e.pointerId)) return; const q = local(e);
      if (toque && t === 'pointerup' && e.timeStamp - toque[2] < 600 && !this.tocou?.(...q)) { if (ult && e.timeStamp - ult[2] < 380 && Math.hypot(q[0] - ult[0], q[1] - ult[1]) < 24) { this.zoom(.5, q); this.mexeu?.(); ult = null; } else ult = [...q, e.timeStamp]; }
      toque = null; if (e.timeStamp - ant > 90 || par || this.calmo) para(); par = null; if (D.size === 1) agarra([...D.values()][0]); else { garra = null; T.classList.remove('gira', 'roda'); }
    });
    T.addEventListener('wheel', e => { e.preventDefault(); para(); mexe(); this.zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -150, 150) * .0016), local(e)); this.mexeu?.(); }, { passive: false });
  }
  // dois dedos: decide no começo entre inclinar e (aproximar + girar + arrastar)
  #pinca(p, n, garra) {
    const c = this.c, I = p.i, dif = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!p.modo) { const ab = Math.abs(n.d - I.d), gi = Math.abs(dif(n.a - I.a)) * n.d * .5, y = Math.abs(n.m[1] - I.m[1]), x = Math.abs(n.m[0] - I.m[0]); if (Math.max(ab, gi, x, y) < 12) return; p.modo = y > 1.4 * Math.max(ab, gi, x) ? 'inclina' : 'livre'; Object.assign(p, n); return; }
    if (p.modo === 'inclina') c.inc = this.#inc(c.inc + (n.m[1] - p.m[1]) * .22); else { c.D = this.#lim(c.D * p.d / n.d); c.az -= dif(n.a - p.a) * 180 / Math.PI; this.#prende(n.m, garra); }
    Object.assign(p, n);
  }
  // ponto do terreno (na altura y) que aparece em (sx, sy) da tela
  #chao(sx, sy, y = 0) {
    const c = this.c, a = c.az * Math.PI / 180, i = c.inc * Math.PI / 180, t = Math.tan(this.cam.fov * Math.PI / 360), X = (2 * sx / this.w - 1) * t * this.cam.aspect, Y = (1 - 2 * (sy / this.h + (this.sobe ?? .06))) * t, sa = Math.sin(a), ca = Math.cos(a), si = Math.sin(i), ci = Math.cos(i);
    const k = Math.min((c.y + si * c.D - y) / Math.max(si - Y * ci, .02), c.D * 4); return [c.x + sa * ci * (k - c.D) + (X * ca + Y * sa * si) * k, c.z - ca * ci * (k - c.D) + (X * sa - Y * ca * si) * k];
  }
  // desloca a câmera para o ponto agarrado voltar a ficar embaixo do cursor
  #prende(q, { g, y }) { const p = this.#chao(...q, y); this.#leva(g[0] - p[0], g[1] - p[1]); }
  #leva(dx, dz) { const R = this.grupo.raio * (this.grupo.masc ? .97 : .75), c = this.c; c.x = clamp(c.x + dx, -R, R); c.z = clamp(c.z + dz, -R, R); }
  #lim(D) { const g = this.grupo; return clamp(D, g.perto || 70, g.longe || g.raio * 2.6); }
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
  // com um ponto da tela, aproxima na direção dele
  zoom(f, q) { this.alvoD = this.#lim((this.alvoD || this.c.D) * f); this.ancora = q ? { q, y: 0, g: this.#chao(...q) } : null; this.sujo = 2; }
  // az: para onde a câmera olha, em graus a partir do norte
  quadro(dt) {
    const c = this.c, u = this.u; this.t += dt; if (!this.dedos.size) this.ocioso += dt; if (!this.grupo) return;
    if (u.uSobe.value < 1) { u.uSobe.value = Math.min(1, u.uSobe.value + dt / 2.3); this.par = !this.par; if (this.par || u.uSobe.value === 1) this.sombra = 1; this.sujo = 2; }
    if (this.tr) { const T = this.tr; T.t += dt / T.dur; const e = eio(Math.min(1, T.t)); for (const k in T.b) c[k] = T.a[k] + (T.b[k] - T.a[k]) * e; c.D *= 1 + .16 * Math.sin(Math.PI * e) * Math.min(1, Math.hypot(T.b.x - T.a.x, T.b.z - T.a.z) / 200); this.alvoD = 0; if (T.t >= 1) this.tr = null; this.sujo = 2; }
    else if (!this.dedos.size) { const f = Math.exp(-4.2 * dt); if (Math.abs(this.v.az) + Math.abs(this.v.inc) > .2) { this.v.az *= f; this.v.inc *= f; c.az += this.v.az * dt; c.inc = this.#inc(c.inc + this.v.inc * dt); this.sujo = 2; } if (Math.hypot(this.v.x, this.v.z) > c.D * .006) { this.v.x *= f; this.v.z *= f; this.#leva(this.v.x * dt, this.v.z * dt); this.sujo = 2; } }
    if (this.alvoD) { const k = 1 - Math.exp(-9 * dt); c.D += (this.alvoD - c.D) * k; if (this.ancora) this.#prende(this.ancora.q, this.ancora); if (Math.abs(this.alvoD - c.D) < .05) this.alvoD = 0; this.sujo = 2; }
    if (!this.calmo && !this.livre && this.ocioso > 5) { this.giro = (this.giro || 0) + (1 - (this.giro || 0)) * (1 - Math.exp(-.8 * dt)); const q = this.vis || this.grupo.vistas[0]; if (!this.tr) c.az += dt * this.giro * (q.bal ? Math.cos(this.t * .3) * .3 * q.bal : 1.5 * (q.giro ?? 1)); this.sujo = 2; } else this.giro = 0;
    if (this.sobre && !this.dedos.size && !this.tr) { this.paira?.(this.sobre); if (!this.giro) this.sobre = null; }
    if (this.sujo > 0) { this.sujo--; this.desenha(); }
  }
  desenha() {
    if (!this.grupo) return; this.#janela(); this.u.uBruma.value = .16 / clamp(this.c.D * .7, Math.min(430, this.grupo.raio), this.grupo.raio);
    const c = this.c, a = c.az * Math.PI / 180, i = c.inc * Math.PI / 180, ent = this.calmo ? 0 : (1 - this.u.uSobe.value) ** 3, D = c.D * (1 + ent * .55), inc = i + ent * .35;
    this.cam.position.set(c.x - Math.sin(a) * Math.cos(inc) * D, c.y + Math.sin(inc) * D, c.z + Math.cos(a) * Math.cos(inc) * D); this.cam.lookAt(c.x, c.y, c.z); this.cam.near = Math.max(1.5, D * .02); this.cam.far = D + this.grupo.raio * 3; const s = this.sobe ?? .06; this.cam.setViewOffset(this.w, this.h, 0, this.h * s, this.w, this.h); this.cam.updateMatrixWorld(); if (this.grupo.lod?.(this.cam.position)) this.sombra = Math.max(this.sombra, 1);
    if (this.sombra > 0) { this.sombra--; this.r.shadowMap.needsUpdate = true; } this.r.render(this.cena, this.cam); this.pintou?.(this.cam);
  }
}
