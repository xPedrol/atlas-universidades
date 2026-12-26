// Nomes do mapa: cidades (OpenStreetMap, via OpenFreeMap) e águas. Lê só os blocos já baixados.
import fs from 'fs';import path from 'path';import {VectorTile} from '@mapbox/vector-tile';import {PbfReader} from 'pbf';import {mundo,TERRA,REF} from '../js/viagem.js';
const [,,CACHE,OUT]=process.argv,C=new Map(),A=new Map();
for(const z of[8,10])for(const f of fs.readdirSync(path.join(CACHE,''+z))){const[x,y]=f.replace('.pbf','').split('_').map(Number),b=fs.readFileSync(path.join(CACHE,''+z,f));if(!b.length)continue;const t=new VectorTile(new PbfReader(b));
 const cada=(n,fn)=>{const l=t.layers[n];if(l)for(let i=0;i<l.length;i++){const e=l.feature(i);if(e.type!==1)continue;const p=e.loadGeometry()[0][0];if(p.x<0||p.y<0||p.x>4096||p.y>4096)continue;fn(e.properties,(x+p.x/4096),(y+p.y/4096))}};
 const ll=(X,Y)=>{const n=2**z;return[X/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*Y/n)))*180/Math.PI]};
 cada('place',(p,X,Y)=>{if(!['city','town'].includes(p.class))return;const[lon,lat]=ll(X,Y),n=p['name:pt']||p.name;if(!n)return;const k=n+'|'+lon.toFixed(1)+'|'+lat.toFixed(1),v=C.get(k);if(!v||p.rank<v.r)C.set(k,{n,lon:+lon.toFixed(4),lat:+lat.toFixed(4),r:p.rank||20,c:p.class==='city'?1:0,k:p.capital||0,pais:p.iso_a2||''})});
 cada('water_name',(p,X,Y)=>{const[lon,lat]=ll(X,Y),n=p['name:pt']||p.name;if(!n)return;const k=n+'|'+lon.toFixed(1)+'|'+lat.toFixed(1);if(!A.has(k))A.set(k,{n,lon:+lon.toFixed(3),lat:+lat.toFixed(3),c:p.class,z})})}
const L=[...C.values()].sort((a,b)=>a.r-b.r||b.c-a.c);console.log('cidades',L.length,'rank',Object.entries(L.reduce((o,c)=>(o[c.r]=(o[c.r]||0)+1,o),{})).map(([r,n])=>r+':'+n).join(' '));console.log(L.slice(0,30).map(c=>c.n).join(', '));
console.log('aguas',A.size,JSON.stringify([...A.values()].reduce((o,c)=>((o[c.c]??=[]).push(c.n),o),{})).slice(0,2600));
fs.writeFileSync(OUT,JSON.stringify({cidades:L,aguas:[...A.values()]}));
