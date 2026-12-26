// Gera um bloco de relevo: altitude + distancia da agua (metade de cima) e cidade/estrada/divisa (metade de baixo).
import fs from 'fs';import path from 'path';import sharp from 'sharp';import {VectorTile} from '@mapbox/vector-tile';import {PbfReader} from 'pbf';
sharp.concurrency(1);sharp.cache(false);
export const T=256,B=2,W=T+2*B; // bloco com borda de 2 px para interpolar sem emenda
const MVT='https://tiles.openfreemap.org/planet/20261220_080001_pt';
const CACHE=process.env.CACHE_RELEVO||path.join(process.env.TEMP||'/tmp','uni','cache');
export async function baixa(url,arq){const f=path.join(CACHE,arq);if(fs.existsSync(f))return fs.readFileSync(f);
 for(let k=0;k<5;k++){try{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(r.status===404||r.status===204)return null;if(!r.ok)throw r.status;const b=Buffer.from(await r.arrayBuffer());fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);return b}catch(e){await new Promise(s=>setTimeout(s,600*2**k))}}
 throw new Error('falhou '+url)}
const LRU=new Map();const memo=(k,fn)=>{if(LRU.has(k)){const v=LRU.get(k);LRU.delete(k);LRU.set(k,v);return v}const v=fn();LRU.set(k,v);if(LRU.size>700)LRU.delete(LRU.keys().next().value);return v};
export const altura=(z,x,y)=>memo(`h${z}/${x}/${y}`,async()=>{const o=new Float32Array(T*T);const b=await baixa(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,`h/${z}/${x}_${y}.png`);if(!b)return o;
 const{data,info}=await sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true});for(let i=0;i<T*T;i++){const k=i*info.channels;o[i]=data[k]*256+data[k+1]+data[k+2]/256-32768}return o});
const S=2; // mascaras desenhadas no dobro da resolucao
const caminho=(f,fecha)=>f.loadGeometry().map(a=>'M'+a.map(p=>(p.x/4096*T*S).toFixed(1)+' '+(p.y/4096*T*S).toFixed(1)).join('L')+(fecha?'Z':'')).join('');
async function pinta(corpo){const n=T*S;if(!corpo)return new Uint8Array(n*n);const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}"><rect width="100%" height="100%" fill="#000"/>${corpo}</svg>`;return new Uint8Array(await sharp(Buffer.from(svg),{unlimited:true}).extractChannel(0).raw().toBuffer())}
export const mascaras=(z,x,y)=>memo(`m${z}/${x}/${y}`,async()=>{const b=await baixa(`${MVT}/${z}/${x}/${y}.pbf`,`v/${z}/${x}_${y}.pbf`);let ag='',ur='',es='',di='';
 if(b&&b.length){const t=new VectorTile(new PbfReader(b));const cada=(n,fn)=>{const l=t.layers[n];if(l)for(let i=0;i<l.length;i++){const f=l.feature(i);fn(f,f.properties)}};
  cada('water',(f,p)=>{if(f.type===3&&p.intermittent!==1)ag+=`<path fill="#fff" fill-rule="evenodd" d="${caminho(f,1)}"/>`});
  const lr=z>=12?1.8:z>=10?1.7:1.2;cada('waterway',(f,p)=>{if(p.class==='river'&&p.brunnel!=='tunnel')ag+=`<path fill="none" stroke="#fff" stroke-width="${lr}" stroke-linejoin="round" stroke-linecap="round" d="${caminho(f)}"/>`});
  cada('landuse',(f,p)=>{if(['residential','suburb','commercial','industrial','retail','quarter','neighbourhood'].includes(p.class))ur+=`<path fill="#fff" fill-rule="evenodd" d="${caminho(f,1)}"/>`});
  const LE=z>=12?{motorway:3,trunk:2.6,primary:2,secondary:1.4}:z>=10?{motorway:2.4,trunk:2,primary:1.4}:{motorway:1.5,trunk:1.3};
  cada('transportation',(f,p)=>{if(LE[p.class]&&p.brunnel!=='tunnel')es+=`<path fill="none" stroke="#fff" stroke-width="${LE[p.class]}" stroke-linejoin="round" d="${caminho(f)}"/>`});
  cada('boundary',(f,p)=>{if(p.admin_level<=4&&p.maritime!==1)di+=`<path fill="none" stroke="#fff" stroke-width="${p.admin_level<=2?3:2}" d="${caminho(f)}"/>`});}
 const[a,u,e,d]=await Promise.all([ag,ur,es,di].map(pinta));return{a,u,e,d}});
// junta a vizinhanca 3x3 para borrar e medir distancias sem emenda
async function junta(z,x,y,m,pega,n){const L=n+2*m,o=new Float32Array(L*L),N=2**z;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(y+j<0||y+j>=N)continue;const s=await pega(z,x+i,y+j);
 for(let v=Math.max(0,-m-j*n);v<n;v++){const Y=v+j*n+m;if(Y<0||Y>=L)continue;for(let u=0;u<n;u++){const X=u+i*n+m;if(X>=0&&X<L)o[Y*L+X]=s[v*n+u]}}}return o}
function gauss(a,L,sg){const r=Math.ceil(sg*2.6),k=[];let t=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/(2*sg*sg));k.push(v);t+=v}const b=new Float32Array(L*L),c=new Float32Array(L*L);
 for(let y=0;y<L;y++)for(let x=0;x<L;x++){let s=0;for(let i=-r;i<=r;i++)s+=a[y*L+Math.min(L-1,Math.max(0,x+i))]*k[i+r];b[y*L+x]=s/t}
 for(let y=0;y<L;y++)for(let x=0;x<L;x++){let s=0;for(let i=-r;i<=r;i++)s+=b[Math.min(L-1,Math.max(0,y+i))*L+x]*k[i+r];c[y*L+x]=s/t}return c}
// distancia euclidiana exata (Felzenszwalb)
function edt(f,L){const INF=1e9,d=new Float32Array(L),v=new Int32Array(L),z=new Float32Array(L+1),g=new Float32Array(L);const um=(o,p)=>{let k=0;for(let q=0;q<L;q++)g[q]=f[o+q*p];v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<L;q++){let s;do{const r=v[k];s=(g[q]+q*q-g[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>=0);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<L;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=(q-r)*(q-r)+g[r]}for(let q=0;q<L;q++)f[o+q*p]=d[q]};
 for(let x=0;x<L;x++)um(x,L);for(let y=0;y<L;y++)um(y*L,1);return f}
export async function gera(z,x,y,{alisa=.9,passo=1}={}){
 const mh=B+6,Lh=T+2*mh,h=gauss(await junta(z,x,y,mh,altura,T),Lh,alisa);
 const n=T*S,ms=64+B*S,L=n+2*ms,ag=await junta(z,x,y,ms,async(...k)=>(await mascaras(...k)).a,n);
 const dentro=new Float32Array(L*L),fora=new Float32Array(L*L);for(let i=0;i<L*L;i++){const c=ag[i]/255;dentro[i]=c>=1?1e8:c<=0?0:Math.max(0,c-.5)**2;fora[i]=c<=0?1e8:c>=1?0:Math.max(0,.5-c)**2;}
 edt(dentro,L);edt(fora,L);
 const mask=await Promise.all(['u','e','d'].map(k=>junta(z,x,y,B*S,async(...q)=>(await mascaras(...q))[k],n))),Lm=n+2*B*S;
 const out=Buffer.alloc(W*W*2*3);
 for(let j=0;j<W;j++)for(let i=0;i<W;i++){const k=(j*W+i)*3,v=Math.round((h[(j+mh-B)*Lh+i+mh-B]+8192)/passo)|0;out[k]=v>>8;out[k+1]=v&255;
  let sd=0;for(let b=0;b<S;b++)for(let a=0;a<S;a++){const q=((j-B)*S+b+ms)*L+(i-B)*S+a+ms;sd+=Math.sqrt(dentro[q])-Math.sqrt(fora[q])}sd/=S*S*S; // px do bloco; positivo dentro da agua
  out[k+2]=Math.max(0,Math.min(255,Math.round(128+sd*4)));
  const k2=(W*W+j*W+i)*3;for(let c=0;c<3;c++){let s=0;for(let b=0;b<S;b++)for(let a=0;a<S;a++)s+=mask[c][(j*S+b)*Lm+i*S+a];out[k2+c]=Math.round(s/(S*S)/17)*17}}
 return sharp(out,{raw:{width:W,height:W*2,channels:3}}).webp({lossless:true,effort:5}).toBuffer()}
