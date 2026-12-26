// Palco: a tela à esquerda do painel. Mostra a maquete em 3D ou as fotos da universidade aberta, saindo do ponto dela no mapa.
const $ = (s, p = document) => p.querySelector(s), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SEM_NOME = 'Prédio sem nome no mapa';
const CREDITO = 'Planta: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Alturas e árvores aproximadas.';
const NOME = { modelo: '<span>Campus </span>3D', campus: '<span>Campus </span>3D', fotos: 'Fotos', mapa: 'Mapa' };

export class Palco {
  constructor({ leve, calmo, sem3d }) {
    Object.assign(this, { leve, calmo, sem3d, etq: [], todos: false }); this.el = $('#palco'); this.tela = $('.palco-tela', this.el); this.lona = $('canvas', this.el); this.fotos = $('.palco-fotos', this.el); this.placa = $('.placa', this.el); this.modos = $('.modos', this.el); this.rot = $('.palco-nomes', this.el);
    this.dados = fetch('data/palco.json').then(r => r.json()).catch(() => ({})); this.id = null; this.modo = null; this.quer = null; this.vez = 0; this.k = 0; this.ant = 0; this.pan = { x: .5, alvo: null, t: 0 };
    this.modos.addEventListener('click', e => { const b = e.target.closest('[data-modo]'); if (b) { this.quer = b.dataset.modo; this.#troca(b.dataset.modo); } });
    $('.volta', this.el).addEventListener('click', () => this.anda(-1)); $('.segue', this.el).addEventListener('click', () => this.anda(1)); $('.conta', this.el).addEventListener('click', () => this.tudo()); this.bNomes = $('.nomes-todos', this.el); this.bNomes.addEventListener('click', () => { this.todos = !this.todos; this.#botaoNomes(); if (this.m3) this.m3.sujo = 2; });
    addEventListener('resize', () => { clearTimeout(this.tr); this.tr = setTimeout(() => this.#mede(), 140); }); this.#arrastaFoto();
  }
  tem(id) { return !!this.D?.[id]; }
  async abre(id, ponto) { // ponto: posição do pino na tela, de onde a janela se abre
    const vez = ++this.vez; this.D = await this.dados; if (vez !== this.vez) return; const d = this.sem3d && !this.D[id]?.fotos ? null : this.D[id]; document.body.classList.toggle('com-palco', !!d); if (!d) { this.id = null; this.el.hidden = true; return; }
    this.id = id; this.d = d; const L = [d.modelo && !this.sem3d && (d.modelo.heroi ? 'modelo' : 'campus'), d.fotos?.length && 'fotos', !this.sem3d && 'mapa'].filter(Boolean); this.modos.hidden = L.length < 2; this.modos.innerHTML = L.map(m => `<button type="button" data-modo="${m}" aria-pressed="false">${NOME[m]}</button>`).join('');
    this.el.hidden = false; this.#mede(); this.ponto = ponto; const quer = L.includes(this.quer) ? this.quer : L[0]; await this.#troca(quer, vez);
  }
  fecha() { this.vez++; this.#cobre(false); this.id = null; this.modo = null; this.ligado = false; this.el.classList.remove('vivo', 'placa-viva'); document.body.classList.remove('palco-foto', 'com-palco', 'palco-vivo'); clearTimeout(this.tf); this.tf = setTimeout(() => { if (!this.id) { this.el.hidden = true; this.fotos.replaceChildren(); } }, this.calmo ? 0 : 720); }
  esconde() { this.vez++; this.#cobre(false); this.ligado = false; this.el.classList.remove('vivo', 'placa-viva'); document.body.classList.remove('palco-foto', 'palco-vivo'); } // a caminho da próxima universidade
  // com a janela toda aberta, o mapa atrás para de ser desenhado; ao fechar, volta antes de aparecer
  #cobre(v) { clearTimeout(this.tc); if (v) this.tc = setTimeout(() => { this.cobre = this.ligado; }, this.calmo ? 60 : 1700); else if (this.cobre) { this.cobre = false; this.descobriu?.(); } }
  #centra() { if (this.m3) { const s = this.placa.offsetWidth > this.w * .75 ? Math.min(.2, (this.hp || 0) / 2 / this.h) : .06; const r = Math.min(.45, ((this.hp || 0) + 8) / this.h), env = this.m3.vis?.env && Math.abs(r - (this.m3.rodape ?? 0)) > .01; this.m3.rodape = r; if (s !== this.m3.sobe || env) { this.m3.sobe = s; this.m3.sujo = 2; if (!this.el.classList.contains('mexeu')) this.m3.vista(this.k, 0); } } } // sobe o centro da vista quando a legenda ocupa a largura toda
  #mede() { const r = this.tela.getBoundingClientRect(); this.w = Math.round(r.width); this.h = Math.round(r.height); if (this.w && this.h) this.m3?.tamanho(this.w, this.h); if (this.id && this.hp) { this.hp = this.placa.offsetHeight + 40; this.#centra(); this.#botaoNomes(); } this.larg = null; }
  async #troca(m, vez = ++this.vez) {
    if (!this.id) return; const antes = this.modo; this.modo = m; this.k = 0; for (const b of this.modos.children) b.setAttribute('aria-pressed', b.dataset.modo === m); const el = this.el, vivo = el.classList.contains('vivo'); clearTimeout(this.tf);
    if (m === 'mapa') { this.ligado = false; this.#cobre(false); el.classList.remove('vivo'); el.classList.add('placa-viva', 'so-modos'); document.body.classList.remove('palco-foto', 'palco-vivo'); return; }
    const p = this.ponto?.() || [this.w / 2, this.h / 2]; el.style.setProperty('--px', p[0].toFixed(0) + 'px'); el.style.setProperty('--py', p[1].toFixed(0) + 'px'); el.classList.add('carregando');
    try { if (m === 'fotos') await this.#poeFoto(0); else await this.#poeModelo(vez); } catch (e) { console.error(e); if (vez === this.vez) { el.classList.remove('carregando'); if (m !== 'fotos' && this.d.fotos) return this.#troca('fotos', vez); return this.#troca('mapa', vez); } return; }
    if (vez !== this.vez) return; el.classList.remove('carregando', 'so-modos'); el.dataset.modo = m === 'fotos' ? 'fotos' : 'modelo'; this.#escreve(); void el.offsetWidth; el.classList.add('vivo', 'placa-viva'); document.body.classList.add('palco-vivo'); document.body.classList.toggle('palco-foto', m === 'fotos'); this.#cobre(true);
    if (!this.ligado) { this.ligado = true; this.soma = this.n = 0; this.ant = performance.now(); requestAnimationFrame(t => this.#gira(t)); }
  }
  // ---------- maquete ----------
  async #poeModelo(vez) {
    const id = this.id, d = this.d.modelo; if (!this.m3) { const { Maquete } = await import('./maquetes/cena.js'); this.m3 ??= new Maquete(this.lona, { leve: this.leve, calmo: this.calmo }); this.m3.mexeu = () => this.el.classList.add('mexeu'); this.m3.pintou = c => this.#rotulos(c); this.m3.tocou = (x, y) => { const p = this.#alvo(x, y); if (p) this.visita(p); return !!p; }; this.m3.paira = q => { const p = q && this.#alvo(...q); if (p === this.sob) return; this.sob = p; this.lona.classList.toggle('mira', !!p); this.m3.realca(p || this.sel); }; this.#mede(); }
    if (vez !== this.vez) return; const [mod, camp] = await Promise.all([d.heroi ? import(`./maquetes/${id}.js`) : null, import('./maquetes/campus.js')]); await new Promise(r => setTimeout(r, 30)); if (vez !== this.vez) return;
    this.g3 = await this.m3.carrega(id, async M => mod ? mod.default(M) : camp.campus(M, `data/campus/${id}.json`, d.op || {})); if (vez !== this.vez) return;
    const g = this.g3; this.sel = this.sob = null; g.paradas ??= [...g.vistas.map((v, i) => ({ v, ...((l => ({ t: v.t || l?.t || g.leg[0], d: v.d || l?.d || g.leg[1] }))(v.env ? null : d.legendas?.[i - (g.vistas[0].env ? 1 : 0)])) })), ...g.nomes.map(n => ({ t: n.p.nome || n.t, p: n.p })).filter(n => !d.legendas?.some(l => l.t === n.t))]; if (g.nomes.length < 5) for (const p of g.predios.filter(p => p.cp && p.A > 150 && !g.nomes.some(n => n.p === p)).sort((a, b) => b.A - a.A).slice(0, 6 - g.nomes.length)) g.paradas.push({ t: p.nome || SEM_NOME, p });
    this.#poeRotulos(g);
  }
  #alvo(x, y) { for (const s of this.etq) if (s.on && x > s.b[0] && x < s.b[2] && y > s.b[1] && y < s.b[3] + 6) return s.pr; const m = this.m3.acha(x, y); if (m?.nome) return m; let r = null, d = 11; for (const s of this.etq) if (s.pt) { const q = Math.hypot(s.X - x, s.Y - y); if (q < d) { d = q; r = s.pr; } } return r || m; }
  // leva a câmera até um prédio, com ou sem nome no mapa
  visita(p) { this.el.classList.add('mexeu'); const i = this.g3.paradas.findIndex(q => q.p === p); if (i >= 0) this.k = i; this.sel = p; this.solto = i < 0; this.m3.realca(p); this.m3.vista(this.m3.vistaDe(p), 1.6); this.#escreve(); }
  tudo() { this.k = 0; this.sel = null; this.solto = false; this.m3.realca(null); this.m3.vista(0); this.#escreve(); }
  // etiquetas: as principais aparecem sempre; as dos outros prédios do campus, só com "Ver todos os nomes" ou sob o mouse; as dos vizinhos, só sob o mouse
  #botaoNomes() { const b = this.bNomes; b.hidden = this.modo === 'fotos' || !this.etq.some(q => q.cp && !q.g); b.textContent = this.todos ? 'Ver só os principais' : 'Ver todos os nomes'; const t = this.tela.getBoundingClientRect(), r = b.getBoundingClientRect(); this.bx = b.hidden ? null : [r.left - t.left - 6, r.top - t.top - 6, r.right - t.left + 6, r.bottom - t.top + 6]; }
  #poeRotulos(g) {
    const ja = new Set(g.nomes.map(n => n.p)), T = [...g.nomes.map(n => ({ ...n, g: 1 })), ...g.predios.filter(p => p.nome && !ja.has(p)).sort((a, b) => b.A - a.A).map(p => ({ t: p.nome, p, g: 0 }))];
    this.pts ??= document.createElement('canvas'); this.etq = T.map(({ t, p, g }) => { const s = document.createElement('span'); s.textContent = t.length > 36 ? t.slice(0, 34).replace(/[\s,(]+\S*$/, '') + '…' : t; if (!g) s.className = 'menor'; return { s, pr: p, g, cp: g || p.cp, p: [p.c[0], p.H + 2.5, -p.c[1]], on: false, pt: false }; }); this.rot.replaceChildren(this.pts, ...this.etq.map(q => q.s));
  }
  // a cada quadro: quem cabe vira etiqueta e quem não cabe vira um ponto
  #rotulos(cam) {
    const L = this.etq; if (!L?.length) return; if (!L[0].w) for (const q of L) q.w = q.s.offsetWidth; const u = this.m3.u.uSobe.value > .82, e = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, cx = this.bx ? [this.bx] : [], baixo = this.h - (this.hp || 150), bate = b => cx.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]);
    const poe = (q, forca) => { const { X, Y, w } = q, b = q.b = [X - w / 2 - 6, Y - 34, X + w / 2 + 6, Y]; const v = !!u && q.z < 0 && b[0] > 8 && b[2] < this.w - 8 && Y > 60 && Y < baixo && !!(forca || q.g || this.todos && q.cp) && !bate(b); if (v) cx.push(b); if (v || q.on) q.s.style.transform = `translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,0) translate(-50%,-100%)`; if (v !== q.on) { q.on = v; q.s.classList.toggle('vista', v); } };
    for (const q of L) { const [x, y, z] = q.p, vx = e[0] * x + e[4] * y + e[8] * z + e[12], vy = e[1] * x + e[5] * y + e[9] * z + e[13], vz = q.z = e[2] * x + e[6] * y + e[10] * z + e[14]; q.X = ((p[0] * vx + p[8] * vz) / -vz * .5 + .5) * this.w; q.Y = (.5 - (p[5] * vy + p[9] * vz) / -vz * .5) * this.h; }
    const um = L.find(q => q.pr === this.sob), dois = L.find(q => q.pr === this.sel); if (um) poe(um, true); if (dois && dois !== um) poe(dois, this.todos); for (const q of L) if (q !== um && q !== dois) poe(q);
    const c = this.pts, r = Math.min(devicePixelRatio || 1, 2), W = Math.round(this.w * r), H = Math.round(this.h * r), k = c.getContext('2d'), gr = new Set(); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } k.setTransform(r, 0, 0, r, 0, 0); k.clearRect(0, 0, this.w, this.h); k.beginPath();
    for (const q of L) { const { X, Y } = q; q.pt = false; if (!u || q.on || !q.cp || q.z >= 0 || X < 6 || X > this.w - 6 || Y < 60 || Y > baixo || bate([X - 4, Y - 4, X + 4, Y + 4])) continue; const n = Math.round(X / 13) + '|' + Math.round(Y / 13); if (gr.has(n)) continue; gr.add(n); q.pt = true; k.moveTo(X + 2.6, Y); k.arc(X, Y, 2.6, 0, 7); }
    k.fillStyle = 'rgba(110,78,48,.62)'; k.strokeStyle = 'rgba(255,254,251,.7)'; k.lineWidth = 1.6; k.stroke(); k.fill();
  }
  // ---------- fotos ----------
  async #poeFoto(k) {
    const F = this.d.fotos[k], id = this.id, i = new Image(), dpr = Math.min(devicePixelRatio || 1, 2); i.alt = F.d; i.draggable = false; i.src = F.a + (Math.max(this.h * dpr * F.w / F.h, this.w * dpr) <= 1180 ? '-p' : '') + '.webp'; await i.decode(); if (id !== this.id) return;
    const q = document.createElement('div'); q.className = 'foto'; q.append(i); const v = [...this.fotos.children]; this.fotos.append(q); this.foto = { i, F }; this.larg = null; this.pan = { x: F.f?.[0] ?? .12, s: 1, t: 0, livre: 0 }; void q.offsetWidth; q.classList.add('vista'); v.forEach(o => { o.classList.add('sai'); setTimeout(() => o.remove(), this.calmo ? 0 : 1000); });
    const pr = this.d.fotos[(k + 1) % this.d.fotos.length]; if (pr !== F) setTimeout(() => { if (id === this.id) new Image().src = i.src.includes('-p.') ? pr.a + '-p.webp' : pr.a + '.webp'; }, 600);
  }
  #quadraFoto() { const { i, F } = this.foto, e = Math.max(this.w / F.w, this.h / F.h) * 1.02; this.larg = [F.w * e, F.h * e]; i.style.width = this.larg[0] + 'px'; i.style.height = this.larg[1] + 'px'; }
  #arrastaFoto() { let p = null; const f = this.fotos; f.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; f.setPointerCapture(e.pointerId); this.el.classList.add('mexeu'); }); f.addEventListener('pointermove', e => { if (!p || !this.larg) return; const s = this.larg[0] - this.w, d = e.clientX - p[0]; if (s > 4) this.pan.x = clamp(this.pan.x - d / s, 0, 1); this.pan.livre = 6; p = [e.clientX, e.clientY]; }); for (const t of ['pointerup', 'pointercancel']) f.addEventListener(t, () => p = null); }
  // ---------- legenda ----------
  async anda(d) { const n = this.modo === 'fotos' ? this.d.fotos.length : this.g3.paradas.length; this.k = (this.k + d + n) % n; const k = this.k; this.el.classList.add('mexeu'); if (this.modo === 'fotos') { this.placa.classList.add('troca'); await this.#poeFoto(k).catch(() => { }); if (k !== this.k) return; } else { const q = this.g3.paradas[k]; if (q.p) return this.visita(q.p); this.sel = null; this.solto = false; this.m3.realca(null); this.m3.vista(k); } this.#escreve(); }
  #escreve() {
    const f = this.modo === 'fotos', d = this.d, L = f ? d.fotos : this.g3.paradas, s = !f && this.sel, x = this.solto && s ? { t: s.nome || (s.cp ? SEM_NOME : 'Prédio vizinho'), p: s } : L[this.k] || L[0], t = $('.txt', this.placa), m2 = s && (s.A < 1000 ? Math.round(s.A / 10) * 10 : Math.round(s.A / 100) * 100).toLocaleString('pt-BR'); if (s && !f) x.d = `Ocupa cerca de ${m2} m² do terreno.` + (s.nome || s.cp ? '' : ' Sem nome no mapa.');
    t.innerHTML = f ? `<p class="d">${esc(x.d)}</p><p class="credito">Foto: <a href="${esc(x.pag)}" target="_blank" rel="noopener">${esc(x.autor)}</a>, ${x.licu ? `<a href="${esc(x.licu)}" target="_blank" rel="noopener license">${esc(x.lic)}</a>` : esc(x.lic)}</p>` : `<h3>${esc(x.t)}</h3><p class="d">${esc(x.d)}</p><p class="credito">${this.g3.dados?.ms ? CREDITO.replace('</a>.', '</a> e Microsoft (satélite).') : CREDITO}</p>`;
    { const c = $('.conta', this.placa), v = !f && (this.k > 0 || s); c.textContent = v ? 'Ver tudo' : `${this.k + 1} de ${L.length}`; c.disabled = !v; } $('.passos', this.placa).hidden = L.length < 2; $('.volta', this.placa).setAttribute('aria-label', f ? 'Foto anterior' : 'Prédio anterior'); $('.segue', this.placa).setAttribute('aria-label', f ? 'Próxima foto' : 'Próximo prédio'); this.placa.classList.remove('troca'); this.hp = this.placa.offsetHeight + 40; this.#centra(); this.#botaoNomes();
  }
  #gira(agora) {
    if (!this.ligado) return; requestAnimationFrame(t => this.#gira(t)); const dt = Math.min(.05, (agora - this.ant) / 1000), bruto = (agora - this.ant) / 1000; this.ant = agora;
    if (this.modo === 'fotos') { if (!this.foto) return; if (!this.larg) this.#quadraFoto(); const P = this.pan, sx = this.larg[0] - this.w, sy = this.larg[1] - this.h; if (P.livre > 0) P.livre -= dt; else if (!this.calmo && sx > 4) { const v = clamp(26 / sx, .01, .09); P.x += v * dt * P.s; if (P.x > .96) P.s = -1; else if (P.x < .04) P.s = 1; } this.foto.i.style.transform = `translate3d(${(-sx * P.x).toFixed(2)}px,${(-sy * (this.foto.F.f?.[1] ?? .5)).toFixed(2)}px,0)`; }
    else if (this.m3) { const s = this.m3.sujo > 0 || this.m3.giro > 0; this.m3.quadro(dt); if (s && bruto < .2) { this.soma = (this.soma || 0) + bruto; if (++this.n > 50 || !this.n) { if (this.n && this.soma / this.n > .025 && this.m3.corte > .6) { this.m3.corte *= .84; this.m3.tamanho(this.w, this.h); } this.n = this.soma = 0; } } }
  }
}
