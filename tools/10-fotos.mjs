// Fotos livres do Wikimedia Commons -> fotos/<sigla>-<n>.webp (2400 px) e -p.webp (1280 px), com autor e licença.
// uso: node 10-fotos.mjs <pasta do site> <sigla> <escolha.json> [dados.json]  (escolha: [{t: "File:...", d: "legenda", f: [x, y] foco opcional}])
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { createHash } from 'crypto'; const sharp = createRequire(import.meta.url)('sharp');
const [, , site, sigla, esc, cache] = process.argv, L = JSON.parse(fs.readFileSync(esc, 'utf8')), H = { 'User-Agent': 'atlas-universidades/1.0 (mapa educativo, uso baixo)' }, limpa = s => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// a API do Commons limita pedidos: espera o tempo que ela pedir
const api = async u => { for (let k = 0; k < 12; k++) { const r = await fetch(u, { headers: H }); if (r.ok) return r.json(); await new Promise(z => setTimeout(z, ((+r.headers.get('retry-after') || 15) + 1 + k * 2) * 1000)); } throw new Error('API ocupada'); };
// dados.json (opcional) guarda respostas já pedidas em lote; ao lado dele, orig/<md5 do título> guarda imagens já baixadas
const G = cache && fs.existsSync(cache) ? JSON.parse(fs.readFileSync(cache, 'utf8')) : {};
const j = L.every(x => G[x.t]) ? { query: { pages: L.map(x => G[x.t]) } } : await api('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', titles: L.map(x => x.t).join('|'), prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '2560', iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist' }));
const saida = []; for (const [n, x] of L.entries()) saida.push(await (async () => {
  const f = j.query.pages.find(p => p.title.normalize() === x.t.normalize())?.imageinfo?.[0]; if (!f) throw new Error('sem ' + x.t); const m = f.extmetadata, lic = m.LicenseShortName.value; if (!/^(cc[ -]?(by|0|zero)|public|pd)/i.test(lic) || /-n[cd]/i.test(lic)) throw new Error(lic);
  const g = cache && path.join(path.dirname(cache), 'orig', createHash('md5').update(x.t).digest('hex').slice(0, 16)); let b;
  if (g && fs.existsSync(g)) b = fs.readFileSync(g); else { let r; for (let k = 0; k < 8; k++) { await new Promise(r => setTimeout(r, 1200)); r = await fetch(f.width > 2700 ? f.thumburl : f.url, { headers: H, signal: AbortSignal.timeout(40000) }); if (r.status !== 429) break; await new Promise(z => setTimeout(z, (+r.headers.get('retry-after') || 8) * 1000)); } if (!r.ok) throw new Error(r.status + ' ' + x.t); b = Buffer.from(await r.arrayBuffer()); }
  const q = path.join(site, 'fotos', `${sigla}-${n + 1}`);
  const a = await sharp(b).rotate().resize(2400, 2400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toFile(q + '.webp'), p = await sharp(b).rotate().resize(1280, 1280, { fit: 'inside' }).webp({ quality: 76, effort: 5 }).toFile(q + '-p.webp');
  console.log(q, `${f.width}x${f.height} -> ${a.width}x${a.height} ${(a.size / 1024).toFixed(0)} KB, celular ${(p.size / 1024).toFixed(0)} KB`, lic, limpa(m.Artist?.value));
  return { a: `fotos/${sigla}-${n + 1}`, w: a.width, h: a.height, d: x.d, autor: limpa(m.Artist?.value), lic: /^(public|pd)/i.test(lic) ? 'domínio público' : lic, licu: m.LicenseUrl?.value, pag: f.descriptionurl, ...(x.f ? { f: x.f } : {}) };
})());
const D = path.join(site, 'data/palco.json'), P = fs.existsSync(D) ? JSON.parse(fs.readFileSync(D, 'utf8')) : {}; (P[sigla] ??= {}).fotos = saida; fs.writeFileSync(D, JSON.stringify(P));
