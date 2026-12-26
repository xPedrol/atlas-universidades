// Escolhe os nomes que entram no mapa: cidades maiores do Brasil e as vizinhas de cada universidade; águas à mão, conferidas no mapa-base.
import fs from 'fs';import sharp from 'sharp';import {mundo,TERRA,REF} from '../js/viagem.js';
const [,,BRUTO,BASE,UNI,UFS,OUT]=process.argv,J=f=>JSON.parse(fs.readFileSync(f,'utf8')),N=J(BRUTO).cidades,U=J(UNI);
const W=2560,H=3072,{data}=await sharp(BASE,{unlimited:true}).raw().toBuffer({resolveWithObject:true}),K=TERRA/64/256,bx=(17-REF.x/4)*TERRA/64,by=-(29-REF.y/4)*TERRA/64;
const le=(lon,lat,c,m=0)=>{const[x,y]=mundo(lon,lat),i=Math.floor((x-bx)/K),j=Math.floor((by-y)/K);return data[((j+m*H)*W+i)*3+c]};
const km=(a,b)=>Math.hypot((a.lat-b.lat)*111,(a.lon-b.lon)*111*Math.cos(a.lat*Math.PI/180));
const vis=new Map();for(const c of N){if(!(le(c.lon,c.lat,0,1)>120))continue;const d=Math.min(...U.map(u=>km(u,c)));if(c.n.length>24||c.r>13)continue;if(c.r<=7||d<75)vis.set(c.n+c.lon.toFixed(1),{...c,d})}
let L=[...vis.values()];
// poucas por universidade: as mais importantes, sem amontoar
const fica=new Set();for(const u of U){L.filter(c=>km(u,c)<75).sort((a,b)=>(a.r-b.r)||km(u,a)-km(u,b)).slice(0,16).forEach(c=>fica.add(c))}L=L.filter(c=>fica.has(c)||c.r<=7).sort((a,b)=>a.r-b.r);
const cid=L.map(c=>[c.n,c.lon,c.lat,c.r,c.k?1:0]);
// [nome, lon, lat, distância mínima e máxima da câmera, rotação, tamanho]
const AG=[['Oceano Atlântico',-23.6,-10.6,2400,14000,-14,2],
['Rio Amazonas',-50.95,.02,30,300,38,1.15],['Baía do Guajará',-48.53,-1.33,30,180,70,.95],['Baía de Marajó',-48.6,-.75,60,400,45,1.1],['Rio Negro',-60.35,-3.02,30,260,18,1.05],['Rio Tapajós',-54.95,-2.55,30,260,60,1.05],['Rio Amazonas',-54.45,-2.2,60,300,12,1.05],['Baía de São Marcos',-44.42,-2.42,30,300,58,1.05],
['Oceano Atlântico',-38.33,-3.52,30,420,0,1.3],['Oceano Atlântico',-34.98,-5.72,30,420,68,1.3],['Oceano Atlântico',-34.62,-7.12,30,420,78,1.3],['Oceano Atlântico',-34.68,-8.12,30,420,80,1.3],['Oceano Atlântico',-35.45,-9.85,30,420,42,1.3],['Oceano Atlântico',-36.85,-11.15,30,420,55,1.3],['Oceano Atlântico',-38.35,-13.2,30,420,30,1.3],['Baía de Todos os Santos',-38.62,-12.86,30,200,0,.9],['Oceano Atlântico',-38.8,-14.85,30,420,80,1.3],['Oceano Atlântico',-40.02,-20.45,30,420,60,1.3],['Oceano Atlântico',-40.75,-21.85,30,420,60,1.3],
['Baía de Guanabara',-43.155,-22.79,30,160,82,.85],['Oceano Atlântico',-43.05,-23.13,30,420,0,1.3],['Oceano Atlântico',-46.1,-24.15,30,420,14,1.3],['Baía de Paranaguá',-48.42,-25.48,30,200,0,.85],['Oceano Atlântico',-48.3,-27.62,30,420,82,1.3],['Oceano Atlântico',-48.4,-26.7,60,420,80,1.3],
['Lagoa dos Patos',-51.35,-31.2,60,900,48,1.15],['Guaíba',-51.27,-30.13,30,200,80,.95],['Lagoa Mirim',-53.05,-32.7,60,700,52,1.05],['Oceano Atlântico',-51.75,-32.3,30,420,46,1.3],['Lago Paranoá',-47.835,-15.79,20,110,0,.8],['Lago de Itaipu',-54.45,-25.15,30,260,66,.9],['Oceano Atlântico',-49.6,1.2,300,1500,-48,1.8]];
const S=v=>((v-128)/4*K).toFixed(1);for(const a of AG)if(le(a[1],a[2],2)<129)console.log('fora da agua no mapa-base:',a[0],a[1],a[2],S(le(a[1],a[2],2))+' km');
const NOME={AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'Mato Grosso do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RS:'Rio Grande do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins'};
const COD={11:'RO',12:'AC',13:'AM',14:'RR',15:'PA',16:'AP',17:'TO',21:'MA',22:'PI',23:'CE',24:'RN',25:'PB',26:'PE',27:'AL',28:'SE',29:'BA',31:'MG',32:'ES',33:'RJ',35:'SP',41:'PR',42:'SC',43:'RS',50:'MS',51:'MT',52:'GO',53:'DF'};
// rótulo do estado no ponto mais interno do polígono
const est=J(UFS).features.map(f=>{const u=COD[f.properties.codarea],P=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>p[0]).sort((a,b)=>b.length-a.length)[0];const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let m=-1,b;const C=[];
 for(let i=1;i<28;i++)for(let j=1;j<28;j++){const x=x0+(x1-x0)*i/28,y=y0+(y1-y0)*j/28;let k=false,d=1e9;for(let a=0,c=P.length-1;a<P.length;c=a++){if((P[a][1]>y)!==(P[c][1]>y)&&x<(P[c][0]-P[a][0])*(y-P[a][1])/(P[c][1]-P[a][1])+P[a][0])k=!k;d=Math.min(d,Math.hypot((P[a][0]-x)*.75,P[a][1]-y))}if(k)C.push([x,y,d]);if(k&&d>m){m=d;b=[x,y]}}
 // mais pontos internos, espalhados, para o nome achar lugar em qualquer enquadramento
 const E=[b],B=C.filter(c=>c[2]>m*.3);while(E.length<9){let q=null,r=0;for(const c of B){const e=Math.min(...E.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])));if(e>r){r=e;q=c}}if(!q||r<.9)break;E.push(q)}
 return[NOME[u],u,E.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]),+m.toFixed(2)]});
fs.writeFileSync(OUT,JSON.stringify({cidades:cid,aguas:AG,estados:est}));console.log('cidades',cid.length,(fs.statSync(OUT).size/1024).toFixed(0)+' KB');
