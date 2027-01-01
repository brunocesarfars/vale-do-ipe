// Busca de páginas, capas e preço em fontes públicas.
import { isbn13, isbn10, mesmoLivro, lerPreco, norm, corrige, parecenca, fortes } from './dados.js';
import { nativo, pedeNativo } from './nativo.js';
const direto = url => nativo ? tenta(pedeNativo('ler', 26000, url)) : Promise.resolve(null);
const pede = (url, ms, texto) => {
  const c = typeof AbortController === 'function' ? new AbortController() : null;
  const t = setTimeout(() => c && c.abort(), ms || 12000);
  return fetch(url, c ? { signal: c.signal } : {}).then(r => { if (!r.ok) throw new Error('http ' + r.status); return texto ? r.text() : r.json(); }).then(v => { clearTimeout(t); return v; }, e => { clearTimeout(t); throw e; });
};
const tenta = p => p.catch(() => null);
export const imagemBoa = url => new Promise(ok => {
  const i = new Image(), t = setTimeout(() => ok(false), 12000);
  i.referrerPolicy = 'no-referrer';
  i.onload = () => { clearTimeout(t); ok(i.naturalWidth >= 90 && i.naturalHeight >= 120); };
  i.onerror = () => { clearTimeout(t); ok(false); };
  i.src = url;
});
const gCapa = v => { const l = v.imageLinks; const u = l && (l.thumbnail || l.smallThumbnail); return u ? u.replace(/^http:/, 'https:').replace('&edge=curl', '') : null; };
const candIsbn = i => { const d = isbn10(i), r = []; if (d) r.push({ url: 'https://m.media-amazon.com/images/P/' + d + '.01._SCLZZZZZZZ_.jpg', fonte: 'Amazon' }); r.push({ url: 'https://covers.openlibrary.org/b/isbn/' + i + '-L.jpg?default=false', fonte: 'Open Library' }); return r; };
const gb = q => tenta(pede('https://www.googleapis.com/books/v1/volumes?country=BR&maxResults=12&q=' + encodeURIComponent(q)));
const gIsbn = v => ((v.industryIdentifiers || []).map(x => isbn13(x.identifier)).filter(Boolean))[0] || null;

// Catálogo público da Livraria Martins Fontes Paulista: título, autor, páginas, ISBN, capa e preço.
const MF = 'https://www.martinsfontespaulista.com.br/api/catalog_system/pub/products/search';
const lista = t => { try { const j = JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1)); return Array.isArray(j) ? j : null; } catch (e) { return null; } };
const livre = t => { try { return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) { return null; } };
async function leCatalogo(u, abre, curto) {
  // A loja não responde direto a outros sites, então fora do APK a leitura passa por um leitor público.
  let t = await direto(u), j = t && abre(t);
  if (!j) { t = await tenta(pede('https://api.allorigins.win/raw?url=' + encodeURIComponent(u), 9000, true)); j = t && abre(t); }
  if (!j && !curto) { t = await tenta(pede('https://r.jina.ai/' + u, 15000, true)); j = t && abre(t.slice(Math.max(0, t.indexOf('Markdown Content:')))); }
  return j || null;
}
const RAIZ_MF = 'https://www.martinsfontespaulista.com.br';
/** Busca aproximada da loja: aceita grafia errada, mas traz muita coisa solta. */
async function mfAprox(q) {
  const j = await leCatalogo(RAIZ_MF + '/api/io/_v/api/intelligent-search/product_search/?count=24&page=1&fuzzy=auto&query=' + encodeURIComponent(q), livre);
  if (!j || !Array.isArray(j.products)) return null;
  return j.products.map(p => { const o = Object.assign({}, p, { link: RAIZ_MF + p.link }); (p.properties || []).forEach(x => { o[x.name] = x.values; }); return doCatalogo(o); });
}
/** Títulos que têm palavra começando assim. */
async function comeco(p) {
  const j = await leCatalogo(RAIZ_MF + '/buscaautocomplete?maxRows=50&productNameContains=' + encodeURIComponent(p), livre, true);
  return ((j && j.itemsReturned) || []).filter(x => (x.items || []).length).map(x => x.name);
}
async function mf(resto) { const j = await leCatalogo(MF + resto, lista); return j ? j.map(doCatalogo) : null; }
function doCatalogo(p) {
  const um = (p, k) => String((p[k] || [])[0] || '').trim();
    const it = (p.items || [])[0] || {}, of = (((it.sellers || [])[0] || {}).commertialOffer) || {}, img = (it.images || [])[0];
    const t = String(p.productName || '').replace(/^(.*?),\s*(OS|AS|O|A)(?=$|\s*[-–:(])/i, '$2 $1');
    const autor = autores(um(p, 'Autor'));
    return { titulo: bonito(t), autor, paginas: parseInt(um(p, 'Número de páginas'), 10) || null, isbn: isbn13(um(p, 'ISBN')) || isbn13(it.ean), capa: img ? img.imageUrl.replace(/^http:/, 'https:').replace(/\?.*$/, '') : null, idioma: um(p, 'Idioma'), preco: of.IsAvailable !== false && of.Price > 3 ? of.Price : null, link: p.link };
}
export const autores = t => t.replace(/\|\s*(?=(de|da|do|dos|das)\s)/gi, ' ').split(/[;|]/).map(a => a.trim()).filter(Boolean).map(a => bonito(a.split(',').reverse().map(x => x.trim()).join(' ').replace(/\s+/g, ' '))).join(' e ');
const bonito = t => t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s(\-.])([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|E|A|O|Em|Ao|À|Para|Com|Que)(?= )/g, m => m.toLowerCase()) : t;
const FMF = 'Martins Fontes Paulista';

/** Tudo o que se sabe de um ISBN. */
export async function porIsbn(cod) {
  const i = isbn13(cod); if (!i) return null;
  const [m, br, g, ol] = await Promise.all([
    mf('?fq=alternateIds_Ean:' + i),
    tenta(pede('https://brasilapi.com.br/api/isbn/v1/' + i)),
    gb('isbn:' + i),
    tenta(pede('https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:' + i))
  ]);
  const v = g && g.items && g.items.map(x => x.volumeInfo).find(x => (x.industryIdentifiers || []).some(y => isbn13(y.identifier) === i));
  const o = ol && ol['ISBN:' + i], caps = candIsbn(i), r = { isbn: i, titulo: '', autor: '', paginas: null, capas: caps };
  const junta = (t, a, p, c, f) => {
    if (!r.titulo && t) r.titulo = t; if (!r.autor && a) r.autor = a;
    if (!r.paginas && p > 0) { r.paginas = p; r.fontePaginas = f; }
    if (c) caps.push({ url: c, fonte: f });
  };
  const x = m && m[0]; if (x) junta(x.titulo, x.autor, x.paginas, x.capa, FMF);
  if (br) junta(br.title, (br.authors || []).join(' e '), br.page_count, br.cover_url && br.cover_url.replace(/^http:/, 'https:'), 'cadastro do ISBN');
  if (v) junta(v.title, (v.authors || []).join(' e '), v.pageCount, gCapa(v), 'Google Books');
  if (o) junta(o.title, (o.authors || []).map(a => a.name).join(' e '), o.number_of_pages, o.cover && o.cover.large, 'Open Library');
  r.achou = !!(x || br || v || o);
  return r;
}
/** Procura um livro da lista: páginas e todas as capas que existirem. */
export async function procura(liv) {
  const capas = [], out = { paginas: null, fontePaginas: '', isbn: null };
  const pos = [];
  if (liv.isbn) {
    const r = await porIsbn(liv.isbn);
    if (r) { r.capas.forEach(c => capas.push(c)); if (r.paginas) { out.paginas = r.paginas; out.fontePaginas = r.fontePaginas; } }
  }
  const sob = norm(liv.autor.split(/ e /)[0]).split(' ').pop();
  const [m, g, o] = await Promise.all([
    mf('/' + encodeURIComponent((liv.titulo + ' ' + sob).replace(/[?/]/g, '')) + '?_from=0&_to=11'),
    gb('intitle:"' + liv.titulo.replace(/[?"]/g, '') + '" inauthor:' + sob),
    tenta(pede('https://openlibrary.org/search.json?limit=10&fields=title,author_name,cover_i,editions,editions.title,editions.language,editions.isbn,editions.cover_i&lang=pt&title=' + encodeURIComponent(liv.titulo.replace(/\?/g, '')) + '&author=' + encodeURIComponent(sob)))
  ]);
  (m || []).filter(x => !/ingl|espan/i.test(x.idioma) && mesmoLivro(liv, x.titulo, [x.autor])).forEach(x => {
    if (!out.paginas && x.paginas > 20) { out.paginas = x.paginas; out.fontePaginas = FMF; out.isbn = out.isbn || x.isbn; }
    if (x.capa) capas.push({ url: x.capa, fonte: 'Martins Fontes' });
    if (x.isbn) candIsbn(x.isbn).forEach(c => pos.push(c));
  });
  ((g && g.items) || []).map(x => x.volumeInfo).filter(v => /^pt/.test(v.language || '') && mesmoLivro(liv, v.title, v.authors)).forEach(v => {
    const i = gIsbn(v);
    if (!out.paginas && v.pageCount > 20) { out.paginas = v.pageCount; out.fontePaginas = 'Google Books'; }
    if (i && !out.isbn) out.isbn = i;
    if (i) candIsbn(i).forEach(c => pos.push(c));
    if (gCapa(v)) capas.push({ url: gCapa(v), fonte: 'Google Books' });
  });
  ((o && o.docs) || []).forEach(d => ((d.editions && d.editions.docs) || []).forEach(e => {
    if (!mesmoLivro(liv, e.title, d.author_name)) return;
    if (e.cover_i) capas.push({ url: 'https://covers.openlibrary.org/b/id/' + e.cover_i + '-L.jpg', fonte: 'Open Library' });
    const i = (e.isbn || []).map(isbn13).filter(Boolean)[0];
    if (i) { if (!out.isbn) out.isbn = i; candIsbn(i).forEach(c => pos.push(c)); }
  }));
  out.capas = await boas(capas.concat(pos));
  out.rede = !!(m || g || o || out.capas.length);
  return out;
}
export async function boas(lista) {
  const vis = {}, un = lista.filter(c => c && /^https:/.test(c.url) && !vis[c.url] && (vis[c.url] = 1)).slice(0, 14);
  const ok = await Promise.all(un.map(c => imagemBoa(c.url)));
  return un.filter((c, i) => ok[i]).slice(0, 8);
}
/** Pesquisa livre para adicionar livro. */
export async function pesquisa(q) {
  const vis = {}, unico = x => { const k = norm(x.titulo + x.autor); return !vis[k] && (vis[k] = 1); };
  const exata = t => mf('/' + encodeURIComponent(t.replace(/[?/]/g, ' ').trim()) + '?_from=0&_to=23');
  const ordena = (l, t) => l.filter(unico).map(x => ({ x, n: parecenca(t, x) })).filter(y => y.n >= 0.5).sort((a, b) => b.n - a.n).slice(0, 8).map(y => Object.assign(y.x, { fontePaginas: FMF }));
  const m = await exata(q);
  if (m && m.length) return m.filter(unico).sort((a, b) => parecenca(q, b) - parecenca(q, a)).slice(0, 8).map(x => Object.assign(x, { fontePaginas: FMF }));
  // Nada com essa grafia: descobre as palavras certas no próprio catálogo e pesquisa de novo.
  let certo = q;
  if (m) {
    const [apr, nomes] = await Promise.all([mfAprox(q), Promise.all(fortes(q).filter(p => p.length > 3).slice(0, 5).map(p => comeco(norm(p).slice(0, p.length > 6 ? 5 : 3))))]);
    const soltos = apr || [];
    certo = corrige(q, [].concat(...nomes, soltos.map(x => x.titulo + ' ' + x.autor)));
    const f = fortes(certo);
    const mais = await Promise.all([certo, f.join(' ')].concat(f.length > 2 ? [f.slice(0, 2).join(' '), f[0] + ' ' + f[f.length - 1]] : []).filter((t, i, l) => t && norm(t) !== norm(q) && l.findIndex(z => norm(z) === norm(t)) === i).map(exata));
    const r = ordena([].concat(...mais.map(x => x || []), soltos), certo);
    if (r.length) { if (norm(certo) !== norm(q)) r.certo = certo; return r; }
  }
  q = certo;
  const g = await gb(q);
  let r = ((g && g.items) || []).map(x => x.volumeInfo).filter(v => v.title).map(v => ({ titulo: v.title + (v.subtitle && v.title.length < 12 ? ': ' + v.subtitle : ''), autor: (v.authors || []).join(' e '), paginas: v.pageCount || null, isbn: gIsbn(v), capa: gCapa(v), pt: /^pt/.test(v.language || '') }));
  if (!r.length) {
    const o = await tenta(pede('https://openlibrary.org/search.json?limit=12&lang=pt&fields=title,author_name,cover_i&q=' + encodeURIComponent(q)));
    if (!o && !g && !m) return null;
    r = ((o && o.docs) || []).map(d => ({ titulo: d.title, autor: (d.author_name || []).join(' e '), capa: d.cover_i ? 'https://covers.openlibrary.org/b/id/' + d.cover_i + '-M.jpg' : null }));
  }
  return r.sort((a, b) => (b.pt ? 1 : 0) - (a.pt ? 1 : 0)).filter(unico).slice(0, 8);
}
/** Lê a página da loja por um leitor público (o navegador não pode abrir a loja direto). */
export async function lerLoja(url) {
  const m = url.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/(\d{9}[\dXx])(?=[/?#]|$)/) || url.match(/(97[89]\d{10})/);
  const r = { isbn: m ? isbn13(m[1]) : null, preco: null, capas: [] };
  const pmf = url.match(/^https:\/\/www\.martinsfontespaulista\.com\.br\/([^/?#]+)\/p/);
  if (pmf) { const x = ((await mf('/' + pmf[1] + '/p')) || [])[0]; if (x) return { isbn: x.isbn, preco: x.preco, capas: x.capa ? [{ url: x.capa, fonte: 'loja' }] : [], leu: true }; }
  let t = await direto(url);
  if (t) r.preco = lerPreco(t);
  if (!r.preco) { const k = await tenta(pede('https://r.jina.ai/' + url, 25000, true)); if (k) { r.preco = lerPreco(k); t = (t || '') + k; } }
  if (!r.preco) { const h = await tenta(pede('https://api.allorigins.win/raw?url=' + encodeURIComponent(url), 20000, true)); if (h) { r.preco = lerPreco(h); t = (t || '') + h; } }
  if (t) {
    const og = t.match(/og:image["'][^>]*content=["'](https:[^"']+)/i); if (og) r.capas.push({ url: og[1].replace(/&amp;/g, '&'), fonte: 'loja' });
    const am = t.match(/https:\/\/m\.media-amazon\.com\/images\/I\/[\w+%-]+\.[\w,.%-]*?jpg/); if (am) r.capas.push({ url: am[0].replace(/\._[^/]*_\./, '.'), fonte: 'loja' });
    const ml = t.match(/https:\/\/http2\.mlstatic\.com\/D_[\w-]+-[OF]\.(?:jpg|webp)/); if (ml) r.capas.push({ url: ml[0], fonte: 'loja' });
    if (!r.isbn) { const i = t.match(/ISBN(?:-13)?[^\d]{0,30}(97[89][\d-]{10,14})/i); if (i) r.isbn = isbn13(i[1]); }
  }
  r.leu = !!t;
  return r;
}
