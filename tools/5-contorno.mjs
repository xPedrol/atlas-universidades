// Curvas do carregamento: o contorno do Brasil e recuos paralelos para dentro, em coordenadas do mundo (unidade = 10 km).
import fs from 'fs';import sharp from 'sharp';import {TERRA,REF} from '../js/viagem.js';
const [,,BASE,OUT]=process.argv,W=2560,H=3072,F=4,w=W/F,h=H/F;
const {data,info}=await sharp(BASE,{unlimited:true}).extract({left:0,top:H,width:W,height:H}).extractChannel(0).resize(w,h,{kernel:'cubic'}).raw().toBuffer({resolveWithObject:true});
const K=TERRA/64/256*F,bx=(17-REF.x/4)*TERRA/64,by=-(29-REF.y/4)*TERRA/64;
const INF=1e9;function um(f,o,p,L){const d=[],v=[0],z=[-INF,INF],g=[];let k=0;for(let q=0;q<L;q++)g[q]=f[o+q*p];for(let q=1;q<L;q++){let s;do{const r=v[k];s=(g[q]+q*q-g[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>=0);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<L;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+g[v[k]]}for(let q=0;q<L;q++)f[o+q*p]=d[q]}
const edt=f=>{for(let x=0;x<w;x++)um(f,x,w,h);for(let y=0;y<h;y++)um(f,y*w,1,w);return f};
const a=new Float32Array(w*h),b=new Float32Array(w*h);for(let i=0;i<w*h;i++){const c=data[i]/255;a[i]=c>=1?1e8:Math.max(0,c-.5)**2;b[i]=c<=0?1e8:Math.max(0,.5-c)**2}edt(a);edt(b);
let d=new Float32Array(w*h);for(let i=0;i<w*h;i++)d[i]=(Math.sqrt(a[i])-Math.sqrt(b[i]))*K;
const borra=(s,r)=>{let o=s;for(const p of[1,w]){const n=new Float32Array(w*h);for(let i=0;i<w*h;i++){let t=0,c=0;for(let k=-r;k<=r;k++){const j=i+k*p;if(j>=0&&j<w*h){const g=Math.exp(-k*k*2/(r*r));t+=o[j]*g;c+=g}}n[i]=t/c}o=n}return o};
function curvas(s,v){const S=new Map(),pt=(x0,y0,x1,y1)=>{const p=s[y0*w+x0]-v,q=s[y1*w+x1]-v,t=p/(p-q);return[x0+(x1-x0)*t,y0+(y1-y0)*t]},key=p=>p[0].toFixed(3)+','+p[1].toFixed(3),add=(p,q)=>{S.set(key(p),[p,q])};
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const c=(s[y*w+x]>v?1:0)|(s[y*w+x+1]>v?2:0)|(s[(y+1)*w+x+1]>v?4:0)|(s[(y+1)*w+x]>v?8:0);if(!c||c===15)continue;const t=()=>pt(x,y,x+1,y),r=()=>pt(x+1,y,x+1,y+1),u=()=>pt(x,y+1,x+1,y+1),l=()=>pt(x,y,x,y+1);
  ({1:()=>add(l(),t()),2:()=>add(t(),r()),3:()=>add(l(),r()),4:()=>add(r(),u()),5:()=>{add(l(),t());add(r(),u())},6:()=>add(t(),u()),7:()=>add(l(),u()),8:()=>add(u(),l()),9:()=>add(u(),t()),10:()=>{add(t(),r());add(u(),l())},11:()=>add(u(),r()),12:()=>add(r(),l()),13:()=>add(r(),t()),14:()=>add(t(),l())})[c]()}
 const L=[];while(S.size){const[k,[p,q]]=S.entries().next().value;S.delete(k);const c=[p,q];let n=key(q);while(S.has(n)){const e=S.get(n)[1];S.delete(n);c.push(e);n=key(e)}L.push(c)}return L}
function simp(p,e){if(p.length<3)return p;let m=0,k=0;const[a,b]=[p[0],p[p.length-1]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);for(let i=1;i<p.length-1;i++){const v=l<1e-6?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):Math.abs(dy*p[i][0]-dx*p[i][1]+b[0]*a[1]-b[1]*a[0])/l;if(v>m){m=v;k=i}}return m>e?[...simp(p.slice(0,k+1),e).slice(0,-1),...simp(p.slice(k),e)]:[a,b]}
const out=[];for(const[v,r]of[[0,1],[45,4],[100,8],[170,11],[250,13],[340,14],[440,14],[560,14],[690,14]]){const s=borra(d,r);const L=curvas(s,v).filter(c=>c.length>(v?46:60)).sort((a,b)=>b.length-a.length).slice(0,v?4:2);if(!L.length)continue;
 out.push(L.map(c=>'M'+simp(c,v?.32:.3).map(p=>(((p[0]+.5)*K+bx)/10).toFixed(1)+' '+(((p[1]+.5)*K-by)/10).toFixed(1)).join('L')+'Z').join(''))}
fs.writeFileSync(OUT,JSON.stringify(out));console.log(out.map(o=>o.length),'bytes');
const vb=[bx/10,-by/10,w*K/10,h*K/10].map(v=>v.toFixed(0)).join(' ');await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="700" height="840" viewBox="${vb}"><rect x="-9999" y="-9999" width="99999" height="99999" fill="#FDFBF7"/>${out.map(p=>`<path d="${p}" fill="none" stroke="#a58563" stroke-width="1"/>`).join('')}</svg>`)).png().toFile(OUT+'.png');
