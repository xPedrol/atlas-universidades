// Mapa-base da América do Sul (z6): um arquivo só, com a mesma codificação dos blocos.
import fs from 'fs';import sharp from 'sharp';import {T,altura,mascaras} from './bloco.mjs';
const [,,UFS,OUT]=process.argv,Z=6,X0=17,X1=26,Y0=29,Y1=40,W=(X1-X0+1)*T,H=(Y1-Y0+1)*T;
const h=new Float32Array(W*H),M={a:new Float32Array(W*H),u:new Float32Array(W*H),d:new Float32Array(W*H)};
const L=[];for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++)L.push([x,y]);
await Promise.all(Array.from({length:8},async()=>{while(L.length){const[x,y]=L.pop(),a=await altura(Z,x,y),m=await mascaras(Z,x,y),ox=(x-X0)*T,oy=(y-Y0)*T;
 for(let j=0;j<T;j++)for(let i=0;i<T;i++){const k=(oy+j)*W+ox+i;h[k]=a[j*T+i];for(const c of['a','u','d'])M[c][k]=(m[c][(2*j)*512+2*i]+m[c][(2*j)*512+2*i+1]+m[c][(2*j+1)*512+2*i]+m[c][(2*j+1)*512+2*i+1])/1020}}}));
// Brasil (IBGE)
const mx=l=>((l+180)/360*64-X0)*T,my=a=>{const r=a*Math.PI/180;return((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*64-Y0)*T};
const cam=JSON.parse(fs.readFileSync(UFS,'utf8')).features.map(f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).flat().map(r=>'M'+r.map(([x,y])=>mx(x).toFixed(1)+' '+my(y).toFixed(1)).join('L')+'Z').join('')).join('');
const br=new Uint8Array(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/><path fill="#fff" stroke="#fff" stroke-width="2.5" d="${cam}"/></svg>`),{unlimited:true}).extractChannel(0).raw().toBuffer());
function gauss(a,sg){const r=Math.ceil(sg*2.6),k=[];let t=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/(2*sg*sg));k.push(v);t+=v}const b=new Float32Array(W*H),c=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let i=-r;i<=r;i++)s+=a[y*W+Math.min(W-1,Math.max(0,x+i))]*k[i+r];b[y*W+x]=s/t}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let i=-r;i<=r;i++)s+=b[Math.min(H-1,Math.max(0,y+i))*W+x]*k[i+r];c[y*W+x]=s/t}return c}
function edt(f){const INF=1e9,N=Math.max(W,H),d=new Float32Array(N),v=new Int32Array(N),z=new Float32Array(N+1),g=new Float32Array(N);const um=(o,p,n)=>{let k=0;for(let q=0;q<n;q++)g[q]=f[o+q*p];v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(g[q]+q*q-g[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>=0);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=(q-r)*(q-r)+g[r]}for(let q=0;q<n;q++)f[o+q*p]=d[q]};
 for(let x=0;x<W;x++)um(x,W,H);for(let y=0;y<H;y++)um(y*W,1,W);return f}
const dentro=new Float32Array(W*H),fora=new Float32Array(W*H);for(let i=0;i<W*H;i++){const c=M.a[i];dentro[i]=c>=1?1e8:c<=0?0:Math.max(0,c-.5)**2;fora[i]=c<=0?1e8:c>=1?0:Math.max(0,.5-c)**2}edt(dentro);edt(fora);
const fino=gauss(h,.75),grosso=gauss(h,2.2),out=Buffer.alloc(W*H*6);
for(let i=0;i<W*H;i++){const mar=h[i]<=0&&M.a[i]>.5,passo=mar?96:br[i]>20?4:14,v=Math.round(Math.round((mar?grosso[i]:fino[i])/passo)*passo/2+4096),k=i*3;out[k]=v>>8;out[k+1]=v&255;
 const sd=Math.sqrt(dentro[i])-Math.sqrt(fora[i]);out[k+2]=Math.max(0,Math.min(255,Math.round(128+sd*4)));
 const q=(W*H+i)*3;out[q]=Math.round(br[i]/17)*17;out[q+1]=Math.round(M.u[i]*15)*17;out[q+2]=Math.round(M.d[i]*15)*17}
await sharp(out,{raw:{width:W,height:H*2,channels:3},limitInputPixels:false}).webp({lossless:true,effort:4}).toFile(OUT);console.log(W,H,(fs.statSync(OUT).size/1e6).toFixed(2)+' MB');
