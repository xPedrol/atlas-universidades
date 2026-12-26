// Busca por sigla, nome, cidade ou estado. Sem acento, em qualquer ordem.
const limpa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
export const UF = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
export function indexa(U) {
  const I = U.map((u, i) => ({ i, s: limpa(u.s), n: limpa(u.n), m: limpa(u.m), e: limpa(UF[u.uf]), uf: u.uf.toLowerCase(), c: limpa(u.cid.join(' ')), peso: Math.log10(u.mat + 10) }));
  return q => {
    const T = limpa(q).split(' ').filter(t => t && !['de', 'da', 'do', 'das', 'dos', 'e'].includes(t)); if (!T.length) return [];
    const pal = (s, t) => s.split(' ').some(p => p.startsWith(t));
    return I.map(o => {
      let nota = o.peso; for (const t of T) {
        const k = o.s === t ? 100 : o.s.startsWith(t) ? 60 : o.uf === t ? 34 : pal(o.m, t) ? 40 : pal(o.n, t) ? 26 : pal(o.e, t) ? 22 : t.length > 2 && o.s.includes(t) ? 16 : t.length > 3 && pal(o.c, t) ? 9 : 0;
        if (!k) return null; nota += k;
      } return { i: o.i, nota };
    }).filter(Boolean).sort((a, b) => b.nota - a.nota).map(o => o.i);
  };
}
export function montaBusca(U, escolhe) {
  const $ = s => document.querySelector(s), campo = $('#campo'), lista = $('#achados'), limpar = $('.limpar'), acha = indexa(U); let R = [], sel = 0;
  const linha = (i, k) => { const u = U[i]; return `<li id="r${k}" role="option" data-i="${i}" aria-selected="${k === sel}"><b><i class="forma ${u.t}"></i>${u.s}</b><span class="local">${u.m}, ${u.uf}</span><span class="extenso">${u.n}</span></li>`; };
  const abre = v => { lista.hidden = !v; campo.setAttribute('aria-expanded', v); if (!v) campo.removeAttribute('aria-activedescendant'); };
  const pinta = () => {
    const q = campo.value.trim(); limpar.hidden = !campo.value; if (!q) { R = []; abre(false); return; } R = acha(q).slice(0, 30); sel = 0;
    lista.innerHTML = R.length ? R.map(linha).join('') : `<li class="nada">Nenhuma universidade com “${q.replace(/[<&]/g, '')}”. Tente a sigla, a cidade ou o estado.</li>`; lista.scrollTop = 0; abre(true); if (R.length) campo.setAttribute('aria-activedescendant', 'r0');
  };
  const move = d => { if (!R.length) return; sel = (sel + d + R.length) % R.length; [...lista.children].forEach((l, k) => l.setAttribute('aria-selected', k === sel)); lista.children[sel].scrollIntoView({ block: 'nearest' }); campo.setAttribute('aria-activedescendant', 'r' + sel); };
  const vai = i => { campo.value = ''; pinta(); campo.blur(); escolhe(i); };
  campo.addEventListener('input', pinta); campo.addEventListener('focus', () => campo.value && pinta());
  campo.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Enter' && R.length) { e.preventDefault(); vai(R[sel]); } else if (e.key === 'Escape') { e.stopPropagation(); if (campo.value) { campo.value = ''; pinta(); } else campo.blur(); } });
  lista.addEventListener('pointerdown', e => e.preventDefault()); lista.addEventListener('click', e => { const l = e.target.closest('[data-i]'); if (l) vai(+l.dataset.i); });
  lista.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  limpar.addEventListener('pointerdown', e => e.preventDefault()); limpar.addEventListener('click', () => { campo.value = ''; pinta(); campo.focus(); });
  campo.addEventListener('blur', () => abre(false));
  addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); campo.focus(); } });
}
