// Painel de dados da universidade.
import { UF } from './busca.js';
import { TIPO } from './pinos.js';
const n = v => v.toLocaleString('pt-BR');
// O censo usa rótulos internos ("ABI", "formação de professor"): aqui viram nomes que as pessoas usam.
const AREA = [[/^Artes e human/, 'artes e humanidades'], [/^Ciências nat/, 'ciências e matemática'], [/^Ciências soc/, 'comunicação e ciências sociais'], [/^Engenharia/, 'engenharias'], [/^Computação/, 'computação'], [/^Educação/, 'educação'], [/^Saúde/, 'saúde']];
const area = t => { const c = t[0].toUpperCase() + t.slice(1), a = AREA.find(([r]) => r.test(c)); return a ? a[1] : t; };
export function curso(t) {
  if (t.startsWith('ABI ')) { const a = area(t.slice(4)); return a[0].toUpperCase() + a.slice(1) + ' (ingresso por área)'; }
  const m = t.match(/^Programas interdisciplinares abrangendo (.+)$/); if (m) return 'Interdisciplinar em ' + area(m[1]);
  return t.replace('língua brasileira de sinais', 'Libras').replace('português inglês', 'português e inglês').replace(/ formação de professor$/, ' (licenciatura)');
}
export function conteudo(u) {
  const d = [];
  d.push(u.aviso === 'matriculas' || u.mat == null ? '<div><dd class="falta">Em verificação</dd><dt>estudantes. O número de 2025 publicado pelo INEP não é coerente com os ingressantes do mesmo ano.</dt></div>' : `<div><dd>${n(u.mat)}</dd><dt>estudantes de graduação</dt></div>`);
  d.push(`<div><dd>${n(u.doc)}</dd><dt>professores</dt></div>`, `<div><dd>${Math.round(100 * u.dout / u.doc)}%</dd><dt>dos professores têm doutorado</dt></div>`, `<div><dd>${n(u.cur)}</dd><dt>cursos de graduação</dt></div>`);
  const ar = u.areas.filter(a => a[1] >= 1).slice(0, 5), m = Math.max(...ar.map(a => a[1]), 1), ead = u.aviso ? 0 : Math.round(100 * u.ead / u.mat);
  const cid = u.cid.map(c => c.split('/')[0]), outras = u.ncid - 1;
  return `<h2 id="p-sigla">${u.s}</h2><p class="nome">${u.n}</p><p class="local"><i class="forma ${u.t}"></i>${TIPO[u.t]}${u.ini ? `, desde ${u.ini}` : ''}. ${u.m === UF[u.uf] ? u.m + ', ' + u.uf : u.m + ', ' + UF[u.uf]}</p>
  <dl class="dados">${d.join('')}</dl>
  ${u.aviso ? '' : `<h3>Áreas com mais estudantes</h3><ul class="areas">${ar.map(([a, p]) => `<li><span>${a}</span><b>${p}%</b><i style="--v:${(100 * p / m).toFixed(0)}%"></i></li>`).join('')}</ul>`}
  <h3>Cursos com mais estudantes</h3><p class="texto">${u.top.map(curso).map((t, i) => i ? t[0].toLowerCase() + t.slice(1) : t).join(', ')}.</p>
  ${outras > 0 ? `<h3>Onde está</h3><p class="texto">${u.ncid} municípios têm cursos: ${cid.slice(0, 6).join(', ')}${u.ncid > 6 ? ` e mais ${u.ncid - 6}` : ''}.${ead >= 5 ? ` ${ead}% dos estudantes fazem cursos a distância.` : ''}</p>` : ''}
  ${u.site ? `<a class="botao leve site" href="${u.site}" target="_blank" rel="noopener">Ir para o site oficial</a>` : ''}
  <p class="origem">Censo da Educação Superior 2025, INEP. Só graduação.${u.ini ? ' Ano de fundação: Wikidata.' : ''}</p>`;
}
