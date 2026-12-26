import * as THREE from 'three';
import { montaViagem, preparaParadas, focoDe, voo, mundo, exagero } from './viagem.js';
import { Relevo } from './relevo.js';
import { Camera } from './camera.js';
import { criaRota } from './rota.js';
import { Nomes } from './nomes.js';
import { Pinos } from './pinos.js';
import { montaBusca, UF } from './busca.js';
import { conteudo } from './painel.js';
import { MapaInteiro } from './geral.js';
import { TIPO } from './pinos.js';
import { Palco } from './palco.js';

const lugar = u => u.m === UF[u.uf] ? `${u.m}, ${u.uf}` : `${u.m}, ${UF[u.uf]}`;
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const B = document.body, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, macio = t => t * t * (3 - 2 * t), eio = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const Q = new URLSearchParams(location.search), TESTE = Q.has('teste'), CALMO = Q.has('calmo') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const toque = matchMedia('(pointer: coarse)').matches, LEVE = Q.has('leve') || (toque && Math.min(screen.width, screen.height) < 820);
const pega = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
history.scrollRestoration = 'manual';

// ---------- carregamento ----------
const carga = $('#carga'), cargaN = $('#carga-n'); let prog = 0, progV = 0, linhas = [];
const passo = (() => { const p = {}; return (k, v) => { p[k] = v; prog = (p.dados || 0) * .1 + (p.base || 0) * .62 + (p.gpu || 0) * .13 + (p.bloco || 0) * .15; }; })();
async function baixaBase() {
  const r = await fetch('relevo/base.webp'); if (!r.ok) throw new Error('base'); const T = +r.headers.get('content-length') || 2.93e6, L = r.body.getReader(), P = []; let n = 0;
  for (;;) { const { done, value } = await L.read(); if (done) break; P.push(value); n += value.length; passo('base', Math.min(1, n / T) * .8); }
  return URL.createObjectURL(new Blob(P));
}
const [U, contorno, indice, nomesD] = await Promise.all([pega('data/universidades.json'), pega('data/contorno.json'), pega('relevo/indice.json'), pega('data/lugares.json')]);
passo('dados', 1);
const paradas = preparaParadas(U), N = U.length;

// ---------- motor ----------
let renderer; try { const tela = $('#mapa'), gl = Q.has('sem3d') ? null : tela.getContext('webgl2', { antialias: !LEVE, alpha: false, powerPreference: 'high-performance' }); if (gl) renderer = new THREE.WebGLRenderer({ canvas: tela, context: gl, antialias: !LEVE }); } catch { /* cai na lista */ }
if (!renderer) semMapa(); else iniciar().catch(e => { console.error(e); semMapa(); });

function semMapa() {
  B.classList.add('sem3d'); B.dataset.cena = 'lista'; const L = $('#lista'); L.hidden = false; const G = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];
  L.innerHTML = G.map(r => `<h2>${r}</h2><ul>${U.map((u, i) => [u, i]).filter(([u]) => u.r === r).map(([u, i]) => `<li><button type="button" data-i="${i}"><b>${u.s}</b> ${u.n}, ${u.m}, ${u.uf}</button></li>`).join('')}</ul>`).join('');
  const p = $('#painel'), palco = new Palco({ leve: true, calmo: true, sem3d: true }), abre = i => { palco.abre(U[i].s.toLowerCase()); $('.miolo').innerHTML = conteudo(U[i]); $('.vizinhas').hidden = true; p.hidden = false; requestAnimationFrame(() => p.classList.add('aberto')); $('.fechar', p).focus(); };
  const fecha = () => { palco.fecha(); p.classList.remove('aberto'); setTimeout(() => p.hidden = true, 500); };
  L.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) abre(+b.dataset.i); }); $('.fechar', p).addEventListener('click', fecha); addEventListener('keydown', e => e.key === 'Escape' && fecha()); montaBusca(U, abre);
  const doLink = () => { const s = location.hash.replace(/^#\/?/, '').toLowerCase(), i = U.findIndex(u => u.s.toLowerCase() === s); if (i >= 0) abre(i); else if (!p.hidden) fecha(); }; addEventListener('hashchange', doLink); doLink();
}

async function iniciar() {
  const cena = new THREE.Scene(), cam = new Camera(), rel = new Relevo(renderer, cam, { leve: LEVE, indice }); cena.add(rel.malha); cena.matrixWorldAutoUpdate = false; renderer.setClearColor(0xFDFBF7);
  const geral = new MapaInteiro(cam), palco = new Palco({ leve: LEVE, calmo: CALMO }); palco.descobriu = () => { sujo = Math.max(sujo, 3); };
  let W, H, dpr, alto, V, sujo = 3, corte = 1, som = !LEVE;
  const svg = $('#carga svg');

  // vista a pino em que o desenho do carregamento coincide com o relevo
  const zenite = () => { const [x0, y0] = mundo(-74, 5.6), [x1, y1] = mundo(-34.5, -34), w = (x1 - x0) * 1.12, h = (y0 - y1) * 1.2; return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, D: Math.max(h / 2 / cam.tan, w / 2 / cam.tan / cam.aspecto), az: 0, inc: 89.9, ox: 0, oy: 0, sobe: 0 }; };
  function poeSvg() { const e = zenite(), k = H * 10 / (2 * e.D * cam.tan); svg.setAttribute('viewBox', '0 0 100 100'); svg.style.cssText = `left:${W / 2 - e.x / 10 * k}px;top:${H / 2 + e.y / 10 * k}px;width:${100 * k}px;height:${100 * k}px`; svg.style.strokeWidth = 1.4 / k; }
  function medidas() {
    W = innerWidth; const prova = document.createElement('div'); prova.style.cssText = 'position:fixed;height:100lvh;width:0;top:0'; B.append(prova); H = prova.offsetHeight || innerHeight; prova.remove();
    dpr = Math.max(.6, Math.min(devicePixelRatio || 1, 2, Math.sqrt((LEVE ? 1.5e6 : 4.4e6) / (W * H))) * corte); cam.tamanho(W, H); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); rel.grade(W, H);
    rel.u.uRes.value.set(W * dpr, H * dpr); const a = W <= 560 || W / H < 1.2; if (a !== alto || !V || Math.abs(W / H - S.asp) > .02) { const i = S.i; alto = a; S.asp = W / H; V = montaViagem(paradas, { alto, aspecto: W / H }); if (S.pronto) { trilho(); vaiQ(i >= 0 ? V.meioParada(i) : S.q); geral.refaz(V.geral); } } trilho(); poeSvg(); sujo = 3;
  }
  const S = { q: 0, i: -1, pronto: false, painel: -1, tr: null, e: null, cena: '', cab: -1, sozinho: false, intro: 0, veu: 0 };
  const trilho = () => { $('#trilho').style.height = (V.total + 1) * H + 'px'; };
  medidas(); svg.innerHTML = contorno.map(d => `<path d="${d}" pathLength="1"/>`).join(''); linhas = $$('path', svg); poeSvg();
  (function anda() { if (S.pronto) return; progV += (prog - progV) * .12; if (prog > .999 && progV > .985) progV = 1; cargaN.textContent = Math.floor(progV * 100); const n = linhas.length; linhas.forEach((l, i) => { l.style.strokeDashoffset = 1 - macio(clamp(progV * (1 + .5) - i / n * .5, 0, 1)); }); requestAnimationFrame(anda); })();

  const fontes = Promise.all(['400 40px Marcellus', '500 16px Commissioner', '600 16px Commissioner', 'italic 400 16px "Libre Caslon Text"'].map(f => document.fonts.load(f, 'Aãç'))).catch(() => { });
  await rel.base(await baixaBase()); passo('base', 1);
  const rota = criaRota(paradas, rel); cena.add(rota.malha);
  const pinos = new Pinos($('#pinos'), U, rel, i => abrir(i)), nomes = new Nomes($('#nomes'), nomesD, rel); await fontes;
  const escalaNomes = () => { nomes.tamanho(W, H, Math.min(devicePixelRatio || 1, 2), Math.max(15, parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.12)); pinos.mede(); rota.u.uDpr.value = dpr; rota.u.uFio.value = (toque ? 1.6 : 1.7) * dpr; rota.u.uLarg.value = 5 * dpr; };
  escalaNomes(); { const xs = pinos.P.map(p => p.x), a = Math.min(...xs), b = Math.max(...xs); pinos.P.forEach(p => p.ordem = 1 - (p.x - a) / (b - a)); } // do litoral para o interior
  let precisa = renderer.compileAsync ? renderer.compileAsync(cena, cam.c) : Promise.resolve(); await precisa; passo('gpu', 1);

  // ---------- estado da câmera ----------
  const fim = tipo => V.seg.find(g => g.tipo === tipo), voa = nome => V.seg.find(g => g.nome === nome);
  function noPainel(i) { const p = V.P[i]; return { x: p.x, y: p.y, D: Math.max(30, p.D * .62), az: p.az + 14, inc: 50, ox: alto ? 0 : .205, oy: alto ? .31 : .01, rota: i, i, tipo: 'painel' }; }
  const alvo = () => S.painel >= 0 ? noPainel(S.painel) : geral.a ? geral.e : V.em(S.q);
  function transita(dur) {
    const a = S.e, b = alvo(), d = Math.hypot(b.x - a.x, b.y - a.y), v = voo(d, a.D * 1.29, b.D * 1.29); if (CALMO) { $('#mapa').classList.add('corte'); setTimeout(() => $('#mapa').classList.remove('corte'), 220); S.tr = null; return; }
    S.tr = { a, v, D1: b.D, t: 0, dur: dur ?? clamp(.95 + .36 * v.S, 1.1, 3.4) }; if (d > 60) rel.adianta(b.x, b.y, b.D);
  }
  function misturado(b, dt) {
    const T = S.tr; if (!T) return b; T.t += dt / T.dur; if (T.t >= 1) { S.tr = null; return b; }
    const e = eio(T.t), [u, w] = T.v.em(e * T.v.S), a = T.a; return { ...b, x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), D: w / 1.29 * (b.D / T.D1) ** e, az: lerp(a.az, b.az, e), inc: lerp(a.inc, b.inc, e), ox: lerp(a.ox, b.ox, e), oy: lerp(a.oy, b.oy, e), rota: S.painel >= 0 || Math.abs(a.rota - b.rota) > 1.2 ? (e < .5 ? a.rota : b.rota) : lerp(a.rota, b.rota, e), voando: true };
  }

  // ---------- rolagem ----------
  const lenis = !CALMO && window.Lenis ? new Lenis({ lerp: .09, wheelMultiplier: .9, smoothWheel: true, syncTouch: false, prevent: n => n.closest?.('#achados,.folha,.miolo,dialog') }) : null; lenis?.stop();
  const posQ = () => scrollY / H, vaiQ = q => { const y = clamp(q, 0, V.total) * H; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); S.q = clamp(q, 0, V.total); };
  const suaveQ = (q, d = 1.6) => lenis ? lenis.scrollTo(q * H, { duration: d, easing: eio, force: true }) : vaiQ(q);
  function irPara(i, dur) { para(); if (S.painel >= 0) return abrir(i); if (geral.a) saiGeral(false); vaiQ(V.meioParada(i)); transita(dur); }

  // ---------- painel ----------
  const painel = $('#painel'), miolo = $('.miolo'), rotulo = i => U[i] ? `<b>${U[i].s}</b><span>${U[i].m}, ${U[i].uf}</span>` : ''; let volta = null;
  const ajusta = (el, max) => { el.style.transform = ''; const w = el.scrollWidth || el.offsetWidth; if (w > max) el.style.transform = `scale(${(max / w).toFixed(3)})`; };
  function abrir(i, { historia = true } = {}) {
    para(); fechaIndice(); const jaAberto = S.painel >= 0; if (S.painel === i) return; if (!jaAberto) volta = document.activeElement; S.painel = i; if (geral.a) { geral.pausa = true; geral.a.rota = i; if (S.doInicio) { S.doInicio = false; rotulaInteiro('Voltar', 'à viagem'); } } vaiQ(V.meioParada(i)); lenis?.stop(); document.documentElement.style.overflow = 'hidden'; transita(); const dur = S.tr?.dur ?? 0;
    const troca = () => { if (S.painel !== i) return; miolo.innerHTML = conteudo(U[i]); miolo.scrollTop = 0; $('.ant').innerHTML = i ? 'Anterior<span> na rota</span>' + rotulo(i - 1) : ''; $('.ant').disabled = !i; $('.prox').innerHTML = i < N - 1 ? 'Próxima<span> na rota</span>' + rotulo(i + 1) : ''; $('.prox').disabled = i === N - 1; painel.hidden = false; void painel.offsetWidth; painel.classList.add('aberto'); const h = $('h2', miolo); ajusta(h, miolo.clientWidth * .74); };
    palco.esconde(); clearTimeout(S.tPalco); S.tPalco = setTimeout(() => S.painel === i && palco.abre(U[i].s.toLowerCase(), () => { const p = pinos.P[i]; return [p.sx || W * (alto ? .5 : .295), (p.sy || H * (alto ? .26 : .42)) - 14]; }), CALMO ? 0 : Math.max(250, dur * 1000 - 420));
    B.classList.add('painel'); if (jaAberto) { gsap.to(miolo, { autoAlpha: 0, duration: .18, onComplete: () => { troca(); gsap.to(miolo, { autoAlpha: 1, duration: .4 }); } }); } else setTimeout(() => { troca(); $('.fechar', painel).focus({ preventScroll: true }); }, CALMO ? 0 : clamp(dur - .75, .05, 2.6) * 1000);
    if (historia) { const h = '#/' + U[i].s.toLowerCase(); jaAberto ? history.replaceState({ u: i, nossa: history.state?.nossa }, '', h) : history.pushState({ u: i, nossa: true }, '', h); } document.title = `${U[i].s}, ${U[i].n}`; S.cab = -1; sujo = 3;
  }
  function fechar({ historia = true } = {}) {
    if (S.painel < 0) return; const i = S.painel; S.painel = -1; clearTimeout(S.tPalco); palco.fecha(); painel.classList.remove('aberto'); B.classList.remove('painel'); setTimeout(() => { if (S.painel < 0) painel.hidden = true; }, 750); geral.pausa = false; vaiQ(V.meioParada(i)); if (!geral.a) solta(); transita(geral.a ? undefined : 1.3); document.title = tituloP;
    if (historia) history.state?.nossa ? history.back() : history.replaceState(null, '', '#/'); (volta?.isConnected && volta !== B ? volta : pinos.P[i].b).focus?.({ preventScroll: true }); volta = null; S.cab = -1;
  }
  const tituloP = document.title, doHash = () => { const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')).toLowerCase(); return h ? U.findIndex(u => u.s.toLowerCase() === h) : -1; };
  addEventListener('popstate', () => { const i = doHash(); i >= 0 ? abrir(i, { historia: false }) : fechar({ historia: false }); });
  $('.fechar', painel).addEventListener('click', () => fechar()); $('.ant').addEventListener('click', () => abrir(S.painel - 1)); $('.prox').addEventListener('click', () => abrir(S.painel + 1));

  // ---------- mapa inteiro ----------
  const solta = () => { document.documentElement.style.overflow = ''; lenis?.start(); }, bInteiro = $('.inteiro'), rotulaInteiro = (a, b) => { $('span', bInteiro).innerHTML = `${a}<i> ${b}</i>`; bInteiro.setAttribute('aria-label', `${a} ${b}`); }, tipos = $('.tipos'); rotulaInteiro('Mapa', 'inteiro');
  // aberto pela tela inicial, o mapa devolve à tela inicial; depois de abrir uma universidade, devolve à viagem naquele ponto
  function entraGeral() { if (geral.a || S.painel >= 0) return; para(); fechaIndice(); S.doInicio = S.cena === 'abertura'; S.intro = 1; geral.entra(V.geral, S.e.rota || 0); lenis?.stop(); document.documentElement.style.overflow = 'hidden'; B.classList.add('geral'); rotulaInteiro('Voltar', S.doInicio ? 'ao início' : 'à viagem'); transita(); if (S.doInicio) setTimeout(() => geral.a && bInteiro.focus({ preventScroll: true }), 120); }
  function saiGeral(voa = true) { if (!geral.a) return; const ini = S.doInicio; S.doInicio = false; geral.sai(); solta(); if (ini && voa) setTimeout(() => $('.livre').focus({ preventScroll: true }), 120); B.classList.remove('geral'); rotulaInteiro('Mapa', 'inteiro'); S.cenaI = null; if (voa) { vaiQ(S.q); transita(); } }
  bInteiro.addEventListener('click', () => geral.a ? saiGeral() : entraGeral()); $('.lupa').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) geral.a && geral.zoom(+b.dataset.z); });
  tipos.innerHTML = Object.entries(TIPO).map(([t, n]) => `<button type="button" data-t="${t}" aria-pressed="true"><i class="forma ${t}"></i>${n === 'Federal' ? 'Federais' : n === 'Estadual' ? 'Estaduais' : 'Municipais'} <b>${U.filter(u => u.t === t).length}</b></button>`).join(''); const esconde = new Set();
  tipos.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; esconde.has(t) ? esconde.delete(t) : esconde.size < 2 && esconde.add(t); $$('[data-t]', tipos).forEach(x => x.setAttribute('aria-pressed', !esconde.has(x.dataset.t))); pinos.t = 0; });

  // ---------- índice ----------
  const indiceEl = $('#indice'), onde = $('.onde'), regioes = $('.regioes'), REG = [...new Set(U.map(u => u.r))];
  regioes.innerHTML = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'].map(r => `<section><h3>${r}</h3>${[...new Set(U.filter(u => u.r === r).map(u => u.uf))].map(uf => `<button type="button" data-uf="${uf}">${UF[uf]}<span>${U.filter(u => u.uf === uf).length}</span></button>`).join('')}</section>`).join('');
  const fechaIndice = () => { if (indiceEl.hidden) return; indiceEl.hidden = true; onde.setAttribute('aria-expanded', false); };
  onde.addEventListener('click', () => { const v = indiceEl.hidden; indiceEl.hidden = !v; onde.setAttribute('aria-expanded', v); if (v) { para(); $$('[data-uf]', regioes).forEach(b => b.toggleAttribute('aria-current', b.dataset.uf === U[Math.max(0, S.i)].uf)); ($('[aria-current]', regioes) || regioes.firstChild).focus?.({ preventScroll: true }); } });
  regioes.addEventListener('click', e => { const b = e.target.closest('[data-uf]'); if (b) { fechaIndice(); irPara(U.findIndex(u => u.uf === b.dataset.uf)); } });
  addEventListener('pointerdown', e => { if (!indiceEl.hidden && !e.target.closest('#indice,.onde')) fechaIndice(); });

  // ---------- viajar sozinho ----------
  const soz = $('.sozinho'); const para = () => { if (!S.sozinho) return; S.sozinho = false; soz.setAttribute('aria-pressed', false); $('span', soz).textContent = 'Viajar sozinho'; lenis?.start(); };
  soz.addEventListener('click', () => { if (S.sozinho) return para(); S.sozinho = true; soz.setAttribute('aria-pressed', true); $('span', soz).textContent = 'Pausar'; });
  for (const ev of ['wheel', 'touchstart', 'pointerdown']) addEventListener(ev, e => { if (!e.target.closest?.('.sozinho')) para(); }, { passive: true });
  function piloto(dt) { const g = V.em(S.q).g, dur = g.tipo === 'parada' ? (paradas[g.i].longa ? 4.6 : 2.3) : g.tipo === 'voo' ? (g.nome ? 5 : clamp(.9 + .42 * g.v.S, 1, 3)) : 3; const q = S.q + g.len / dur * dt; if (q >= V.total - .05) return para(); vaiQ(q); }

  // ---------- teclado e botões ----------
  addEventListener('keydown', e => {
    if ($('#fontes').open || e.altKey || e.ctrlKey || e.metaKey) return; const campo = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (e.key === 'Escape') { if (!indiceEl.hidden) { fechaIndice(); onde.focus(); } else if (S.painel >= 0) fechar(); else saiGeral(); return; } if (campo) return;
    if (e.key === 'm' || e.key === 'M') { if (S.painel < 0 && (geral.a || S.cena === 'viagem' || S.cena === 'abertura')) geral.a ? saiGeral() : entraGeral(); return; }
    if (geral.vivo) { const s = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]; if (s) { e.preventDefault(); geral.arrasta(...s); } else if (e.key === '+' || e.key === '=') geral.zoom(.7); else if (e.key === '-') geral.zoom(1.43); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const d = e.key === 'ArrowRight' ? 1 : -1, i = S.painel >= 0 ? S.painel : S.i, j = i < 0 ? (S.q > V.total / 2 ? N - 1 : 0) : i + d; if (j < 0 || j >= N) return; e.preventDefault(); S.painel >= 0 ? abrir(j) : irPara(j); }
    else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) para();
  });
  $('.livre').addEventListener('click', entraGeral); $('.comecar').addEventListener('click', () => suaveQ((fim('escala').ini + fim('escala').fim) / 2, 2.4)); $('.denovo').addEventListener('click', () => { vaiQ(0); transita(2.6); });
  $('.marca').addEventListener('click', e => { e.preventDefault(); if (S.painel >= 0) fechar(); saiGeral(false); para(); vaiQ(0); transita(2.6); });
  $$('.fontes-abrir').forEach(b => b.addEventListener('click', () => { fechaIndice(); $('#fontes').showModal(); })); $('#fontes').addEventListener('click', e => e.target.id === 'fontes' && e.target.close());
  $('.ficha .abrir').addEventListener('click', () => S.cab >= 0 && abrir(S.cab)); montaBusca(U, i => abrir(i));

  // ---------- textos da viagem ----------
  const ficha = $('.ficha'), [fs, fn, fc] = $$('.linha>span', ficha), rNome = $('.regiao'), eNome = $('.estado'), barra = $('.barra i'); let trocando = 0, livre = [];
  function escreve(i) {
    const u = U[i]; fs.textContent = u.s; fn.textContent = u.n; fc.textContent = lugar(u); ficha.classList.toggle('longa', !!u.longa); ajusta(fs, ficha.clientWidth); S.cab = i;
  }
  function mostra(i, agora) {
    if (i < 0) { ficha.classList.remove('vista'); if (S.mostra !== -1) { S.mostra = -1; S.cabLivre = agora + 350; mede(420); } return; }
    if (i === S.cab && ficha.classList.contains('vista')) { S.mostra = i; return; } if (agora < trocando) return; S.mostra = i;
    if (!ficha.classList.contains('vista')) { if (agora < (S.cabLivre || 0) - 200) return; escreve(i); void ficha.offsetWidth; ficha.classList.add('vista'); trocando = agora + 260; mede(0); return; }
    trocando = agora + 330; ficha.classList.add('troca'); setTimeout(() => { ficha.classList.replace('troca', 'entra'); escreve(S.mostra >= 0 ? S.mostra : i); void ficha.offsetWidth; ficha.classList.remove('entra'); mede(0); }, CALMO ? 0 : 200);
  }
  let tMede; function mede(ms) { clearTimeout(tMede); tMede = setTimeout(() => {
    const R = []; const poe = (el, m = 8, k = {}) => { const r = el.getBoundingClientRect(); if (r.width && r.height) R.push([r.left - m, r.top - m, r.right + m + (k.d || 0), r.bottom + m]); return r; };
    poe($('.marca'), 6); if (S.painel < 0) { poe($('.busca'), 6); if (S.cena === 'viagem' || S.cena === 'geral') poe($('.guia'), 10); if (S.cena === 'geral') { poe(tipos, 8); poe($('.lupa'), 8); } }
    let alvoV = null; const el = S.painel >= 0 ? null : S.cena === 'viagem' && ficha.classList.contains('vista') ? ficha : S.cena === 'escala' ? $('.escala') : S.cena === 'abertura' ? $('.abertura') : S.cena === 'chegada' ? $('.chegada') : null;
    if (el) { const it = $$(':scope > *', el).map(x => { const l = x.matches('.linha') ? $('span', x) : x, r = x.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(l); const t = x.matches('button') ? r : g.getBoundingClientRect(); return [r.left, r.top, r.left + Math.min(t.width, r.width), r.bottom]; }); const b = [Math.min(...it.map(r => r[0])), Math.min(...it.map(r => r[1])), Math.max(...it.map(r => r[2])), Math.max(...it.map(r => r[3]))]; R.push([b[0] - 14, b[1] - 4, b[2] + 14, b[3] + 10]); const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; alvoV = [cx / W, 1 - cy / H, ((b[2] - b[0]) * .78 + 130) / W, ((b[3] - b[1]) * .95 + 110) / H]; }
    livre = R; S.veuR = alvoV || S.veuR; S.veuA = alvoV ? (S.cena === 'abertura' ? .55 : .94) : 0; sujo = 3; pinos.t = nomes.t = 0; }, ms); }

  // ---------- quadro ----------
  let ant = performance.now(), lentos = 0, medidos = 0, soma = 0, tFoco = 0, chave = '', pulso = { i: -1, t: 9 }, px = 0, py = 0, pxA = 0, pyA = 0;
  if (!toque && !CALMO) addEventListener('pointermove', e => { pxA = e.clientX / W - .5; pyA = e.clientY / H - .5; }, { passive: true });
  function cenaDe(q) { const ida = voa('ida'), des = voa('descida'), sub = voa('subida'); return q < ida.ini + ida.len * .16 ? 'abertura' : q > ida.ini + ida.len * .7 && q < des.ini + des.len * .1 ? 'escala' : q > des.ini + des.len * .5 && q < sub.ini + sub.len * .12 ? 'viagem' : q > sub.ini + sub.len * .66 ? 'chegada' : 'transito'; }
  function fichaDe(q) { const { g, t } = V.em(q); if (g.tipo === 'parada') return g.i; if (g.tipo !== 'voo') return -1; if (g.nome) return g.nome === 'descida' && t > .86 ? 0 : g.nome === 'subida' && t < .1 ? N - 1 : -1; const f = g.len > .3 ? .16 : g.len > .2 ? .32 : .5; return t < f ? g.i : t > 1 - f ? g.i + 1 : -1; }
  function quadro(agora) {
    requestAnimationFrame(quadro); passoDeQuadro(agora);
  }
  function passoDeQuadro(agora) {
    const bruto = (agora - ant) / 1000, dt = Math.min(.05, Math.max(0, bruto)); ant = agora; if (!S.pronto) return;
    lenis?.raf(agora); if (S.sozinho && S.painel < 0 && !S.tr) piloto(dt); if (S.painel < 0) S.q = clamp(posQ(), 0, V.total);
    let e; if (S.intro < 1) { S.intro = Math.min(1, S.intro + dt / 3); const k = clamp((S.intro - .12) / .88, 0, 1), s = eio(k), a = zenite(), b = V.em(S.q); e = { ...b }; for (const c of ['x', 'y', 'az', 'inc', 'ox', 'oy']) e[c] = lerp(a[c], b[c], s); e.D = a.D * (b.D / a.D) ** s; e.sobe = clamp(k * 1.25 - .15, 0, 1) ** 1.4; rel.u.uRevela.value = clamp(S.intro / .16, 0, 1); }
    else { if (geral.vivo) geral.passo(dt); let b = alvo(); if (CALMO && S.painel < 0 && b.tipo === 'voo' && !b.nome) { const i = b.t < .5 ? b.g.i : b.g.i + 1; b = V.em(V.meioParada(i)); } e = misturado(b, dt); e.sobe = 1; rel.u.uRevela.value = 1; }
    if (S.painel >= 0 && !CALMO && !S.tr) { S.giro = (S.giro || 0) + dt; e = { ...e, az: e.az + Math.sin(S.giro * .16) * 9 }; } else S.giro = 0;
    S.e = { ...e }; { const solto = geral.a ? 0 : 1, k = 1 - Math.exp(-4 * dt); px += (pxA * solto - px) * k; py += (pyA * solto - py) * k; } /* no mapa inteiro nada se mexe sob o mouse, para os pontos ficarem parados na hora do clique */ e.az += px * 2.4; e.inc = clamp(e.inc - py * 1.6, 20, 89.9);

    // cena e textos
    const c = S.painel >= 0 ? S.cena : geral.a ? 'geral' : S.tr && S.tr.t < .72 && S.cena !== 'abertura' && cenaDe(S.q) === 'viagem' ? S.cena === 'viagem' ? 'viagem' : 'transito' : S.intro < .82 ? 'carregando2' : cenaDe(S.q);
    if (c !== S.cena) { S.cena = c; B.dataset.cena = c; $('#campo').placeholder = c === 'abertura' ? (W < 480 || H < 520 ? 'Nome, sigla ou cidade' : 'Busque por nome, sigla ou cidade') : 'Busque uma universidade'; if (c === 'escala') conta(); if (c !== 'viagem' && c !== 'geral') fechaIndice(); mede(c === 'transito' ? 0 : 60); mede2(); }
    const ia = S.painel >= 0 ? S.painel : c === 'viagem' && !(S.tr && S.tr.t < .72) ? fichaDe(S.q) : -1; if (c === 'viagem' && S.painel < 0) mostra(ia, agora); else if (ficha.classList.contains('vista')) mostra(-1, agora);
    const ip = clamp(Math.round(e.rota), 0, N - 1); if (ip !== S.i || S.cenaI !== c) { S.i = c === 'viagem' || c === 'geral' || S.painel >= 0 ? ip : -1; S.cenaI = c; const u = U[ip], g = c === 'geral', a = g ? 'Brasil' : u.r, b = g ? 'Escolha um ponto para abrir' : UF[u.uf]; if (rNome.textContent !== a) rNome.textContent = a; if (eNome.textContent !== b) eNome.textContent = b; }
    const bp = (clamp(e.rota, 0, N - 1) / (N - 1)).toFixed(4); if (bp !== S.bp) { S.bp = bp; barra.style.transform = `scaleX(${bp})`; }
    pinos.fora = c === 'geral' && S.painel < 0 ? esconde : null; pinos.marca(S.tr && S.tr.t < .6 ? -1 : c === 'geral' && S.painel < 0 ? (S.doInicio ? -1 : ip) : ia); if (ia >= 0 && ia !== pulso.i && !(S.tr && S.tr.t < .8)) { pulso = { i: ia, t: 0 }; if (ia < N - 1) { const p = V.P[ia + 1]; rel.adianta(p.x, p.y, p.D); } } else if (ia < 0) pulso.i = -1; pulso.t += dt;

    // relevo
    const [fx, fy] = focoDe(e); tFoco -= dt; if (tFoco <= 0) { tFoco = .1; rel.foco(fx, fy, e.D); }
    const pa = ia >= 0 ? paradas[ia] : null, up = rel.u.uPulso.value; const forca = CALMO ? 0 : clamp(pulso.t * 2, 0, 1) * clamp((7 - pulso.t) / 1.2, 0, 1); if (pa) up.set(pa.x, pa.y, 0, forca); else up.w *= Math.exp(-6 * dt); rel.u.uPulsoT.value = pulso.t * .36;
    if (S.veuR) { const v = rel.u.uVeu.value, k = S.veu < .05 ? 1 : 1 - Math.exp(-9 * dt); v.x += (S.veuR[0] - v.x) * k; v.y += (S.veuR[1] - v.y) * k; v.z += (S.veuR[2] - v.z) * k; v.w += (S.veuR[3] - v.w) * k; } const veuAnt = S.veu; S.veu += ((S.veuA || 0) - S.veu) * (1 - Math.exp(-7 * dt)); rel.u.uVeuF.value = S.veu; { const cn = rel.u.uCanto.value, a = (c === 'viagem' || c === 'geral') && S.painel < 0 ? 1 : 0; cn.z += (a - cn.z) * (1 - Math.exp(-5 * dt)); if (Math.abs(a - cn.z) > .003) sujo = 2; }
    const lat = clamp((e.rota || 0) / (N - 1), 0, 1); rel.u.uDourado.value = lerp(rel.u.uDourado.value, c === 'chegada' ? 1 : lat ** 2 * .45, 1 - Math.exp(-2 * dt)); { const g = (28 + 26 * lat) * Math.PI / 180; rel.u.uSol.value.set(-.72 - .08 * lat, .62 - .3 * lat, .80 - .1 * lat).normalize(); }
    const hz = rel.altitude(e.x, e.y), z = rel.altura(S.hz = S.hz === undefined ? hz : S.hz + (hz - S.hz) * (1 - Math.exp(-5 * dt)), e.D) * e.sobe; cam.aplica(e, z); rel.atualiza(e, dt, cam); rota.u.uRota.value = e.rota || 0; { const l = rota.u.uLivre, q = c === 'geral' ? 1 : 0; l.value = Math.abs(q - l.value) < .004 ? q : lerp(l.value, q, 1 - Math.exp(-6 * dt)); }

    // só desenha quando algo mudou
    const k = [e.x, e.y, e.D, e.az, e.inc, e.ox, z].map(v => v.toFixed(3)).join() + S.veu.toFixed(3) + rel.u.uDourado.value.toFixed(3) + rel.u.uRevela.value + rota.u.uLivre.value.toFixed(2) + (e.sobe).toFixed(3), mexe = k !== chave || up.w > .002 || rel.movendo; chave = k; if (mexe) sujo = Math.max(sujo, 2);
    if (sujo > 0) {
      sujo--; if (!(palco.ligado && palco.cobre)) renderer.render(cena, cam.c);
      if (!TESTE && bruto < .2) { soma += bruto; if (++medidos === 45) { const m = soma / 45; medidos = soma = 0; if (m > .024 && ++lentos > 1) { lentos = 0; if (corte > .62) { corte *= .82; dpr = 0; medidas(); escalaNomes(); } else if (som) { som = false; rel.u.uSombra.value = 0; } } else if (m < .02) lentos = 0; } }
    }
    const surge = S.intro < 1 ? clamp((S.intro - .8) / .2, 0, 1) * 1.02 : c === 'escala' && S.acende !== undefined && S.acende < 1.02 ? (S.acende = Math.min(1.02, S.acende + dt / 1.1)) : 1.02;
    pinos.desenha(cam, e.D, e.rota || 0, dt, { livre: c === 'abertura' || c === 'escala' ? [] : livre, siglas: S.painel >= 0 || c === 'viagem' || c === 'geral', acende: surge + .02 });
    nomes.pagina = livre; if (nomes.desenha(cam, e.D, [fx, fy], () => livre.concat(pinos.caixas || []), dt, S.intro < 1 ? clamp((S.intro - .8) / .2, 0, 1) : c === 'escala' ? .0 : 1)) sujo = Math.max(sujo, 0);
  }
  let tm2; const mede2 = () => { clearTimeout(tm2); tm2 = setTimeout(() => mede(0), 900); };
  function conta() { if (S.contou || CALMO) return; S.contou = true; S.acende = 0; $$('[data-conta]').forEach((d, i) => { const f = +d.dataset.conta, c = +(d.dataset.casas || 0), o = { v: 0 }; d.textContent = '0' + (d.dataset.fim || ''); gsap.to(o, { v: f, duration: 1.5, delay: .1 + i * .12, ease: 'power3.out', onUpdate: () => { d.textContent = o.v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }) + (d.dataset.fim || ''); } }); }); }

  // ---------- começo ----------
  let tR; addEventListener('resize', () => { clearTimeout(tR); tR = setTimeout(() => { if (toque && innerWidth === W) return; medidas(); escalaNomes(); if (S.cab >= 0) ajusta(fs, ficha.clientWidth); mede(50); }, 120); });
  const direto = doHash(); { const e0 = zenite(); S.e = e0; const e1 = direto >= 0 ? (S.q = V.meioParada(direto), noPainel(direto)) : V.em(0); cam.aplica(e0, 0); rel.foco(...focoDe(e1), e1.D); }
  await new Promise(ok => { const t0 = performance.now(); (function v() { const f = rel.fila.length + rel.voando; passo('bloco', 1 - f / Math.max(1, (v.m = Math.max(v.m || 1, f)))); if (!f || performance.now() - t0 > 9000) { passo('bloco', 1); ok(); } else setTimeout(v, 60); })(); });
  await new Promise(ok => { const t0 = performance.now(); (function v() { progV >= 1 || TESTE || performance.now() - t0 > 2500 ? ok() : setTimeout(v, 40); })(); });
  linhas.forEach(l => l.style.strokeDashoffset = 0); carga.classList.add('pronta'); S.pronto = true; ant = performance.now(); if (CALMO || direto >= 0) S.intro = 1; requestAnimationFrame(quadro); requestAnimationFrame(() => requestAnimationFrame(() => B.classList.add('mapa-pronto')));
  setTimeout(() => { carga.classList.add('some'); setTimeout(() => carga.remove(), 1000); }, CALMO ? 0 : 260); lenis?.start(); vaiQ(0);
  if (direto >= 0) { S.e = noPainel(direto); abrir(direto, { historia: false }); }
  if (TESTE) window.__M = { S, palco, geral, entraGeral, saiGeral, U, V: () => V, rel, cam, rota, pinos, nomes, abrir, fechar, irPara, vaiQ, passo: passoDeQuadro,
    async vai(q, ms = 0) { S.intro = 1; S.tr = null; vaiQ(q); await this.assenta(ms); return { cena: S.cena, D: Math.round(S.e.D), i: S.i }; },
    async assenta(ms = 0) { const t0 = performance.now(); let n = 0; while (performance.now() - t0 < 15000) { passoDeQuadro(performance.now()); await new Promise(r => setTimeout(r, 25)); n++; const vivo = S.tr || !rel.prontos() || rel.movendo; if (!vivo && n > 30 && performance.now() - t0 > 1500 + ms) break; } return n; } };
}
