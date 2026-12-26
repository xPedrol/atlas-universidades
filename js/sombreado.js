// Aparência do mapa: cor por altitude, luz de noroeste, curvas de nível, costa, estradas e a linha da rota.
export const comum = /* glsl */`
precision highp float; precision highp sampler2D;
uniform sampler2D uBaseA, uBaseM, uA0, uA1, uA2, uM0, uM1, uM2, uP0, uP1, uP2;
uniform vec4 uBase;            // canto oeste, canto norte, largura, altura (km)
uniform vec3 uLado; uniform vec2 uC0, uC1, uC2; uniform vec3 uUsa;
uniform float uEx, uD;
vec2 uvBase(vec2 p){ return vec2((p.x-uBase.x)/uBase.z, (uBase.y-p.y)/uBase.w); }
float dentroBase(vec2 u){ vec2 q=min(u,1.-u); return smoothstep(0.,.07,min(q.x,q.y)); }
float peso(sampler2D P, vec2 t, vec2 c){ vec2 d=abs(t-c); return smoothstep(.75,1.,textureLod(P,t/8.,0.).r)*(1.-smoothstep(2.9,3.45,max(d.x,d.y))); }
float gL=1.;               // distância da câmera, em múltiplos de uD
float longe10(){ float a=1.42-.32*clamp((uD-100.)/70.,0.,1.); return 1.-smoothstep(a-.24,a-.02,gL); } // o detalhe some aos poucos antes de acabar
float longe12(){ return 1.-smoothstep(.94,1.13,gL); }
float altM(float h){ h=max(h,0.); return h/(1.+h/7000.); }
float altura(vec2 p){
  vec2 u=uvBase(p); float h=mix(-4600.,textureLod(uBaseA,u,0.).x,dentroBase(u)), w;
  if(uUsa.x>0.){ vec2 b=vec2(p.x,-p.y)/uLado.x; w=peso(uP0,b,uC0)*uUsa.x; if(w>0.) h=mix(h,textureLod(uA0,b/8.,0.).x,w); }
  if(uUsa.y>0.){ vec2 b=vec2(p.x,-p.y)/uLado.y; w=peso(uP1,b,uC1)*uUsa.y*longe10(); if(w>0.) h=mix(h,textureLod(uA1,b/8.,0.).x,w); }
  if(uUsa.z>0.){ vec2 b=vec2(p.x,-p.y)/uLado.z; w=peso(uP2,b,uC2)*uUsa.z*longe12(); if(w>0.) h=mix(h,textureLod(uA2,b/8.,0.).x,w); }
  return h;
}
`;

export const vertRelevo = /* glsl */`
${comum}
uniform vec3 uO, uL, uR, uU; uniform vec2 uTan, uDesl; uniform float uLonge;
out vec2 vP; out float vT;
void main(){
  vec2 q = (position.xy + uDesl) * uTan;
  vec3 d = normalize(uL + q.x*uR + q.y*uU);
  float t = d.z < -.02 ? -uO.z/d.z : uLonge; t = min(t, uLonge);
  vec2 p = uO.xy + d.xy*t;
  vP = p; vT = t; gL = t/uD;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, altM(altura(p))*uEx, 1.);
}`;

export const fragRelevo = (LB, HB) => /* glsl */`
${comum}
in vec2 vP; in float vT; out vec4 cor;
uniform vec2 uRes; uniform float uSombra, uPulsoT, uForaBR, uRevela, uDourado, uVeuF; uniform vec3 uCanto; uniform vec4 uPulso, uVeu; uniform vec3 uSol;
const vec3 PAPEL=vec3(.992,.984,.969); const float FINO=.62;
// interpolação bicúbica em quatro leituras: costa e curvas de nível lisas de perto
vec4 bic(sampler2D T, vec2 uv, vec2 tam){
#ifdef LEVE
  return textureLod(T,uv,0.);
#else
  vec2 p=uv*tam-.5, f=fract(p); p-=f; vec2 f2=f*f,f3=f2*f,g=1.-f;
  vec2 w0=g*g*g/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3;
  vec2 g0=w0+w1,g1=w2+w3,a=(p-.5+w1/g0)/tam,b=(p+1.5+w3/g1)/tam;
  return g0.y*(g0.x*textureLod(T,a,0.)+g1.x*textureLod(T,vec2(b.x,a.y),0.))+g1.y*(g0.x*textureLod(T,vec2(a.x,b.y),0.)+g1.x*textureLod(T,b,0.));
#endif
}
float iso(float v,float st,float w){ float f=v/st,g=fwidth(f); float d=abs(fract(f-.5)-.5)/max(g,1e-5); return (1.-smoothstep(w-.6,w+.6,d))*(1.-smoothstep(.22,.55,g)); }
vec3 rampa(float h){
  vec3 a=vec3(.992,.976,.945),b=vec3(.975,.940,.882),c=vec3(.952,.898,.818),d=vec3(.918,.845,.742),e=vec3(.862,.762,.635); h=max(h,0.);
  vec3 k=mix(a,b,smoothstep(20.,330.,h)); k=mix(k,c,smoothstep(300.,700.,h)); k=mix(k,d,smoothstep(650.,1150.,h)); k=mix(k,e,smoothstep(1100.,2300.,h)); return mix(k,vec3(.988,.966,.930),.24*(1.-smoothstep(200.,900.,uD))); }
float altSombra(vec2 p){
  float h=textureLod(uBaseA,uvBase(p),0.).x;
  if(uUsa.x>.5 && uD<2200.){ vec2 b=vec2(p.x,-p.y)/uLado.x; float w=peso(uP0,b,uC0); if(w>0.) h=mix(h,textureLod(uA0,b/8.,0.).x,w); }
  if(uUsa.y>.5){ vec2 b=vec2(p.x,-p.y)/uLado.y; float w=peso(uP1,b,uC1)*longe10(); if(w>0.) h=mix(h,textureLod(uA1,b/8.,0.).x,w); }
  return altM(h)*uEx; }
void main(){
  gL=vT/uD; vec2 p=vP; vec2 u=uvBase(p); float db=dentroBase(u);
  vec4 A0=mix(vec4(-4600.,0.,0.,1200.), texture(uBaseA,u), db), A=A0; float largo=textureLod(uBaseA,u,3.).x*db;
  if(uD<1700.) A=mix(vec4(-4600.,0.,0.,1200.), bic(uBaseA,u,vec2(${LB}.,${HB}.)), db);
  vec3 mB=texture(uBaseM,u).rgb*db; float br=mB.r; vec3 M=vec3(mB.g,0.,mB.b); float w;
  if(uUsa.x>0.){ vec2 b=vec2(p.x,-p.y)/uLado.x; w=peso(uP0,b,uC0)*uUsa.x; if(w>0.){ A=mix(A,bic(uA0,b/8.,vec2(2048.)),w); M=mix(M,(uD<500.?bic(uM0,b/8.,vec2(2048.)):textureLod(uM0,b/8.,0.)).rgb,w); } }
  if(uUsa.y>0.){ vec2 b=vec2(p.x,-p.y)/uLado.y; w=peso(uP1,b,uC1)*uUsa.y*longe10(); if(w>0.){ vec4 N=bic(uA1,b/8.,vec2(2048.)); N.yz=mix(A.yz,N.yz,FINO); A=mix(A,N,w); M=mix(M,textureLod(uM1,b/8.,0.).rgb,w); } }
  if(uUsa.z>0.){ vec2 b=vec2(p.x,-p.y)/uLado.z; w=peso(uP2,b,uC2)*uUsa.z*longe12(); if(w>0.){ vec4 N=bic(uA2,b/8.,vec2(2048.)); N.yz=mix(A.yz,N.yz,.55); A=mix(A,N,w); M=mix(M,textureLod(uM2,b/8.,0.).rgb,w); } }
  vec2 bq=min(u,1.-u); float bl=smoothstep(.03,.2,min(bq.x,bq.y)); float h=A.x, agua=A.w, pe=max(length(fwidth(p))*.7,1e-5);
  br=smoothstep(.25,.75,br); float brc=mix(uForaBR,1.,br);
  // luz de noroeste, como manda a cartografia
  float k=uEx/((1.+max(h,0.)/7000.)*(1.+max(h,0.)/7000.));
  vec3 n=normalize(vec3(-A.yz*k*2.05,1.)); float lit=dot(n,uSol)/uSol.z, som=1.;
#ifndef LEVE
  if(uSombra>0.){ float z=altSombra(p)+uEx*18.; vec2 dir=normalize(uSol.xy); float ps=uD*.0034, j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    for(int i=0;i<10;i++){ float s=(float(i)+.35+j)*ps*(1.+float(i)*.15), dh=altSombra(p+dir*s)-(z+s*.52); som=min(som,1.-smoothstep(0.,uD*.006,dh)); } som=mix(1.,som,uSombra); }
#endif
  float ao=clamp((h-largo)/420.,-1.,1.);
  vec3 fora=mix(vec3(.982,.976,.963),vec3(.953,.940,.919),smoothstep(200.,3500.,h));
  vec3 t=mix(fora,rampa(h),br);
  t=mix(t,t*vec3(.955,.915,.885),smoothstep(.15,.75,M.r)*mix(.35,1.,br)*mix(.45,1.,smoothstep(900.,200.,uD)));   // cidade
  float sh=clamp(lit,0.,1.5); vec3 cs=mix(vec3(.815,.732,.650),vec3(1.),smoothstep(.08,1.,sh));
  t*=mix(vec3(1.),cs,mix(.34,.9,br)); t=mix(t,vec3(1.,.996,.984),smoothstep(1.02,1.45,sh)*.6);
  t*=mix(vec3(.890,.838,.792),vec3(1.),mix(1.,som,mix(.35,1.,br))); t*=1.+ao*.07;
  t=mix(t,t*vec3(1.012,.968,.895),uDourado*(.35+.65*smoothstep(.9,1.35,sh)));
  // curvas de nível: o intervalo muda com a altura da câmera, em transição contínua
  float o=clamp(log2(uD/95.)*.62,-1.,2.6), oi=floor(o), of=smoothstep(.55,.95,o-oi), ci=50.*exp2(oi);
  float c1=mix(iso(h,ci,.60),iso(h,ci*2.,.60),of), c5=mix(iso(h,ci*5.,.95),iso(h,ci*10.,.95),of);
  t=mix(t,vec3(.60,.465,.345),(c1*.40+c5*.34)*mix(.2,1.,br));
  // estradas e divisas
  float pv=1.-smoothstep(260.,620.,uD), es=smoothstep(.22,.62,M.g)*pv; t=mix(t,vec3(.995,.975,.945),smoothstep(.06,.4,M.g)*.55*pv); t=mix(t,vec3(.735,.590,.470),es*.62*brc);
  t=mix(t,vec3(.46,.35,.265),smoothstep(.25,.8,M.b)*.46*brc);
  // água
  agua-=3.*smoothstep(450.,1500.,uD)+6.*smoothstep(1600.,5200.,uD); // de longe, só o que é largo conta como água
  float cob=smoothstep(-pe*.9,pe*.9,agua), prof=clamp(-A0.x/5200.,0.,1.);
  vec3 mar=mix(vec3(.957,.972,.967),vec3(.914,.944,.942),smoothstep(.05,.9,prof)); vec3 beira=mix(vec3(.868,.926,.932),vec3(.982,.986,.977),smoothstep(260.,1500.,uD)); mar=mix(beira,mar,smoothstep(0.,uD*mix(.018,.036,smoothstep(300.,1500.,uD)),agua));
  float pas=uD*.0044, lc=0.; int nl=uD<700.?4:7; for(int i=1;i<nl;i++){ float d=abs(agua-pas*float(i)*(1.+float(i)*.12)); lc=max(lc,(1.-smoothstep(pe*.45,pe*1.35,d))*(1.-float(i)*(uD<700.?.22:.13))); }
  mar=mix(mar,vec3(.52,.68,.71),lc*.30); mar=mix(mar,vec3(.60,.73,.75),iso(A0.x,1000.,.55)*.22*step(A0.x,-300.)*bl);
  mar*=mix(1.,som,.10); mar=mix(mar,mar*vec3(1.03,.99,.945),uDourado);
  vec3 c=mix(t,mar,cob); c=mix(c,mix(vec3(.47,.66,.71),vec3(.44,.52,.52),smoothstep(300.,1200.,uD)),(1.-smoothstep(pe*.35,pe*1.25,abs(agua)))*.55*mix(.5,1.,br));
  // onda de curvas em volta da universidade ativa
  if(uPulso.w>0.){ float d=length(p-uPulso.xy), R=uD*.17, a=0.; for(int i=0;i<3;i++){ float f=fract(uPulsoT+float(i)/3.); a+=(1.-smoothstep(pe*.8,pe*2.1,abs(d-R*f)))*(1.-f)*smoothstep(0.,.12,f); } c=mix(c,vec3(.749,.255,.322),clamp(a,0.,1.)*.62*uPulso.w); }
  // neblina de papel: no horizonte, na borda do mapa e atrás dos textos
  c=mix(c,PAPEL,smoothstep(uD*1.22,uD*2.05,vT)); 
  vec2 s=gl_FragCoord.xy/uRes; float v=1.-smoothstep(.42,1.,length((s-uVeu.xy)/uVeu.zw)); c=mix(c,PAPEL,v*uVeuF);
  float topo=smoothstep(.845,1.,s.y)*.88, canto=1.-smoothstep(.30,1.,length((s-vec2(.03,.03))/uCanto.xy)); c=mix(c,PAPEL,max(topo,canto*.9)*uCanto.z);
  cor=vec4(mix(PAPEL,c,uRevela),1.);
}`;

// A rota: fita com largura constante na tela. Cheia por onde já passou, pontilhada adiante.
export const vertRota = /* glsl */`
${comum}
uniform vec2 uRes; uniform float uLarg; uniform vec3 uO;
in vec2 tang; in vec3 info; // lado, parada+fração, km
out float vLado, vRota, vKm;
void main(){
  gL=length(vec3(position.xy,0.)-uO)/uD; float z=altM(altura(position.xy))*uEx+uD*.0014;
  vec4 a=projectionMatrix*viewMatrix*vec4(position.xy,z,1.), b=projectionMatrix*viewMatrix*vec4(position.xy+tang*uD*.012,z,1.);
  vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; d=length(d)>1e-6?normalize(d):vec2(1.,0.);
  a.xy+=vec2(-d.y,d.x)*info.x*uLarg/uRes*2.*a.w;
  vLado=info.x; vRota=info.y; vKm=info.z; gl_Position=a.w>uD*.02?a:vec4(2.,2.,2.,1.);
}`;
export const fragRota = /* glsl */`
precision highp float; in float vLado, vRota, vKm; out vec4 cor;
uniform float uLarg, uRota, uLivre, uD, uDpr, uFio, uRevela, uVeuF; uniform vec4 uVeu; uniform vec2 uRes; uniform vec3 uCanto;
float pontos(float k){ float g=fwidth(k); vec2 q=vec2((fract(k)-.5)/max(g,1e-6), vLado*uLarg); return (1.-smoothstep(uFio*.78-.6,uFio*.78+.6,length(q)))*(1.-smoothstep(.10,.22,g)); }
float tracos(float k){ float g=fwidth(k); return (1.-smoothstep(.27-g,.27+g,abs(fract(k)-.5)))*(1.-smoothstep(.2,.45,g)); } // visão livre: traços
void main(){
  float l=abs(vLado)*uLarg, cheia=1.-smoothstep(uFio-.6,uFio+.6,l), halo=1.-smoothstep(uFio+uDpr*.8,uFio+uDpr*2.4,l);
  float e=log2(uD*.0105), ei=floor(e), f=smoothstep(.35,.85,e-ei), p=mix(pontos(vKm/exp2(ei)),pontos(vKm/exp2(ei+1.)),f);
  float feito=1.-smoothstep(uRota-.0005,uRota+.0005,vRota);
  vec3 P=vec3(.749,.255,.322); vec4 a=vec4(mix(vec3(.992,.984,.969),P,cheia),max(cheia,halo*.75)), b=vec4(P,p*.95);
  float e2=log2(uD*.021), i2=floor(e2), t=mix(tracos(vKm/exp2(i2)),tracos(vKm/exp2(i2+1.)),smoothstep(.35,.85,e2-i2)); vec4 r=vec4(.60,.36,.30,t*(1.-smoothstep(uFio*.8-.6,uFio*.8+.6,l))*.62);
  cor=mix(mix(b,a,feito),r,uLivre); vec2 s=gl_FragCoord.xy/uRes; float v=1.-smoothstep(.42,1.,length((s-uVeu.xy)/uVeu.zw));
  float topo=smoothstep(.875,.97,s.y), canto=1.-smoothstep(.30,1.,length((s-vec2(.03,.03))/uCanto.xy)); cor.a*=uRevela*(1.-v*uVeuF)*(1.-max(topo,canto)*.93*uCanto.z); if(cor.a<.004) discard;
}`;
