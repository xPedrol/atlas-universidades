// Extrai as 116 universidades publicas dos microdados do Censo da Educacao Superior 2025 (INEP).
import fs from 'fs';import path from 'path';import readline from 'readline';
const DIR=process.argv[2],OUT=process.argv[3];const f=n=>path.join(DIR,`ces2025_microdados_tabela_${n}.csv`);
async function* linhas(arq){let cab;for await(let l of readline.createInterface({input:fs.createReadStream(arq,'utf8'),crlfDelay:Infinity})){l=l.replace(/^\uFEFF/,'');const v=l.split(';').map(s=>s.replace(/^"|"$/g,''));if(!cab){cab=v;continue}yield{o:Object.fromEntries(cab.map((k,i)=>[k,v[i]])),n:v.length,c:cab.length}}}
const N=v=>+v||0,U=new Map();let ruins=0,tot=0;
for await(const{o,n,c}of linhas(f('ies'))){if(n!==c)ruins++;if(o.TP_ORGANIZACAO_ACADEMICA==='1'&&o.TP_REDE==='1')
 U.set(o.CO_IES,{co:+o.CO_IES,nome:o.NO_IES,sigla:o.SG_IES,tipo:{1:'federal',2:'estadual',3:'municipal',7:'municipal'}[o.TP_CATEGORIA_ADMINISTRATIVA],mun:o.NO_MUNICIPIO_IES,ibge:+o.CO_MUNICIPIO_IES,uf:o.SG_UF_IES,regiao:o.NO_REGIAO_IES,tec:N(o.QT_TEC_TOTAL),mat:0,ead:0,ing:0,conc:0,cursos:0,cid:new Map(),areas:new Map(),top:new Map(),end:[o.DS_ENDERECO_IES,o.DS_NUMERO_ENDERECO_IES,o.NO_BAIRRO_IES,o.NU_CEP_IES].join(', ')})}
for await(const{o,n,c}of linhas(f('curso'))){if(n!==c)ruins++;if(o.TP_NIVEL_ACADEMICO!=='1')continue;const m=N(o.QT_MATRICULA_TOTAL);tot+=m;const u=U.get(o.CO_IES);if(!u)continue;u.mat+=m;u.ing+=N(o.QT_INGRESSO_TOTAL);u.conc+=N(o.QT_CONCLUINTE_TOTAL);u.cursos+=N(o.QT_CURSO);
 if(o.TP_MODALIDADE_ENSINO==='2')u.ead+=m;else if(m&&o.NO_MUNICIPIO_LO)u.cid.set(o.NO_MUNICIPIO_LO+'/'+o.SG_UF_LO,(u.cid.get(o.NO_MUNICIPIO_LO+'/'+o.SG_UF_LO)||0)+m);
 u.areas.set(o.NO_CINE_AREA_GERAL,(u.areas.get(o.NO_CINE_AREA_GERAL)||0)+m);u.top.set(o.NO_CINE_ROTULO,(u.top.get(o.NO_CINE_ROTULO)||0)+m)}
for await(const{o,n,c}of linhas(f('docente'))){if(n!==c)ruins++;const u=U.get(o.CO_IES);if(u&&o.TP_NIVEL_AGREGACAO==='1'){u.doc=N(o.QT_DOC_TOTAL);u.docEx=['SEM_GRAD','GRAD','ESP','MEST','DOUT'].reduce((s,k)=>s+N(o['QT_DOC_EX_'+k]),0);u.dout=N(o.QT_DOC_EX_DOUT);u.docF=N(o.QT_DOC_EX_FEMI)}}
const ord=m=>[...m].sort((a,b)=>b[1]-a[1]);const L=[...U.values()].map(u=>({...u,cid:ord(u.cid),areas:ord(u.areas).slice(0,4),top:ord(u.top).slice(0,5)}));
fs.writeFileSync(OUT,JSON.stringify(L));const s=k=>L.reduce((a,u)=>a+(u[k]||0),0),t=k=>L.filter(u=>u.tipo===k).length;
console.log({linhasComErro:ruins,matriculasBrasil:tot,universidades:L.length,federais:t('federal'),estaduais:t('estadual'),municipais:t('municipal'),matriculas:s('mat'),ead:s('ead'),docentes:s('doc'),docentesEmExercicio:s('docEx'),doutores:s('dout'),cursos:s('cursos'),semMatricula:L.filter(u=>!u.mat).map(u=>u.sigla),semDocente:L.filter(u=>!u.doc).map(u=>u.sigla)});
console.log(L.map(u=>`${u.sigla}|${u.nome}|${u.tipo[0]}|${u.mun}/${u.uf}|${u.mat}|${u.doc}|${u.cursos}`).join('\n'));
