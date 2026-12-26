// Descobre os blocos que a câmera vê ao longo da viagem e gera só esses. Uso: node 4-blocos.mjs [contar|gerar z]
import fs from 'fs';import path from 'path';import {montaViagem,preparaParadas,mundo,ladoBloco,origemBloco,FOV,TERRA,REF} from '../js/viagem.js';
const modo=process.argv[2]||'contar',RAIZ=process.argv[3]||'.',UFS=process.argv[4];
const U=JSON.parse(fs.readFileSync(path.join(RAIZ,'data/universidades.json'),'utf8')),P=preparaParadas(U);
const LIM={10:170,12:63},usa={8:new Set(),10:new Set(),12:new Set()};
const tan=Math.tan(FOV*Math.PI/360),rad=g=>g*Math.PI/180;
for(const alto of[false,true]){const v=montaViagem(P,{alto}),as=alto?.5:1.95;for(let q=2;q<v.total-1.5;q+=.02){const e=v.em(q);for(const z of[10,12]){if(e.D>LIM[z])continue;const a=rad(e.az),f=rad(e.inc),L=[Math.sin(a)*Math.cos(f),Math.cos(a)*Math.cos(f),-Math.sin(f)],R=[Math.cos(a),-Math.sin(a),0],Uu=[Math.sin(a)*Math.sin(f),Math.cos(a)*Math.sin(f),Math.cos(f)],O=[e.x-L[0]*e.D,e.y-L[1]*e.D,-L[2]*e.D],s=ladoBloco(z),o=origemBloco(z);
  for(let j=0;j<=14;j++)for(let i=0;i<=16;i++){const nx=(-1.06+2.12*i/16+2*e.ox)*tan*as,ny=(-1.25+2.2*j/14-2*e.oy)*tan,d=[0,1,2].map(k=>L[k]+nx*R[k]+ny*Uu[k]);if(d[2]>-.02)continue;const t=-O[2]/d[2];if(t*Math.hypot(...d)>e.D*(z===12?1.15:1.42-.32*Math.min(1,Math.max(0,(e.D-100)/70))))continue;const x=O[0]+d[0]*t,y=O[1]+d[1]*t;usa[z].add(Math.floor(x/s)+o[0]+'_'+(Math.floor(-y/s)+o[1]))}}}}
// z8: Brasil inteiro, com uma margem
const cam=JSON.parse(fs.readFileSync(UFS,'utf8')).features.flatMap(f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).flat()),s8=ladoBloco(8);
const dentro=(x,y)=>{let k=false;for(const r of cam)for(let i=0,j=r.length-1;i<r.length;j=i++){const[a1,b1]=r[i],[a2,b2]=r[j];if((b1>y)!==(b2>y)&&x<(a2-a1)*(y-b1)/(b2-b1)+a1)k=!k}return k};
const ll=(x,y)=>{const X=(x+.0)/256*360-180,n=Math.PI*(1-2*y/256);return[X,Math.atan(Math.sinh(n))*180/Math.PI]};
for(let y=122;y<154;y++)for(let x=74;x<104;x++){let k=false;for(let j=-1;j<=4&&!k;j++)for(let i=-1;i<=4&&!k;i++)k=dentro(...ll(x+i/3,y+j/3));if(k)usa[8].add(x+'_'+y)}
for(const z in usa)console.log('z'+z,usa[z].size);
if(modo==='gerar'){const{gera}=await import('./bloco.mjs');const z=+process.argv[5],k=+(process.argv[6]||0),n=+(process.argv[7]||1),dir=path.join(RAIZ,'relevo',''+z);fs.mkdirSync(dir,{recursive:true});
 const L=[...usa[z]].sort((a,b)=>{const[p,q]=a.split('_').map(Number),[r,s]=b.split('_').map(Number);return q-s||p-r});const parte=L.slice(Math.floor(L.length*k/n),Math.floor(L.length*(k+1)/n)).filter(t=>!fs.existsSync(path.join(dir,t+'.webp')));
 let i=0,b=0;const t0=Date.now();await Promise.all(Array.from({length:4},async()=>{while(i<parte.length){const t=parte[i++],[x,y]=t.split('_').map(Number);const w=await gera(z,x,y,{passo:2,alisa:z===12?1.3:1.1});fs.writeFileSync(path.join(dir,t+'.webp'),w);b+=w.length}}));console.log(`z${z} parte ${k+1}/${n}: ${parte.length} blocos, ${(b/1e6).toFixed(1)} MB, ${((Date.now()-t0)/1000).toFixed(0)} s`)}
if(modo==='indice'){const o={};for(const z of[8,10,12]){const d=path.join(RAIZ,'relevo',''+z);o[z]=fs.existsSync(d)?fs.readdirSync(d).map(f=>f.replace('.webp','')):[]}fs.writeFileSync(path.join(RAIZ,'relevo/indice.json'),JSON.stringify(o));console.log(Object.entries(o).map(([z,l])=>z+': '+l.length).join(', '))}
