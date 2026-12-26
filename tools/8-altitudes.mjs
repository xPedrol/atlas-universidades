// Altitude de cada campus, lida no mesmo relevo que aparece na tela (bloco z10, suavizado).
import fs from 'fs';import {altura,T} from './bloco.mjs';const A=process.argv[2],U=JSON.parse(fs.readFileSync(A,'utf8'));
await Promise.all(U.map(async u=>{const z=10,n=2**z,r=u.lat*Math.PI/180,X=(u.lon+180)/360*n,Y=(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n,x=Math.floor(X),y=Math.floor(Y),h=await altura(z,x,y),i=Math.floor((X-x)*T),j=Math.floor((Y-y)*T);let s=0,c=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const p=i+a,q=j+b;if(p>=0&&q>=0&&p<T&&q<T){s+=h[q*T+p];c++}}u.alt=Math.round(s/c)}));
fs.writeFileSync(A,JSON.stringify(U));console.log(U.filter(u=>u.longa).map(u=>u.s+' '+u.alt+' m').join(', '));
