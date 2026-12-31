// Busca de páginas, capas e preço em fontes públicas.
import { isbn13, isbn10, mesmoLivro, lerPreco, norm } from './dados.js';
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
async function mf(resto) {
  // A loja não responde direto a outros sites, então a leitura passa por um leitor público.
  const u = MF + resto;
  let t = await direto(u), j = t && lista(t);
  if (!j) { t = await tenta(pede('https://api.allorigins.win/raw?url=' + encodeURIComponent(u), 9000, true)); j = t && lista(t); }
  if (!j) { t = await tenta(pede('https://r.jina.ai/' + u, 15000, true)); j = t && lista(t.slice(Math.max(0, t.indexOf('Markdown Content:')))); }
  if (!Array.isArray(j)) return null;
  const um = (p, k) => String((p[k] || [])[0] || '').trim();
  return j.map(p => {
    const it = (p.items || [])[0] || {}, of = (((it.sellers || [])[0] || {}).commertialOffer) || {}, img = (it.images || [])[0];
    const t = String(p.productName || '').replace(/^(.*?),\s*(OS|AS|O|A)(?=$|\s*[-–:(])/i, '$2 $1');
    const autor = um(p, 'Autor').split(';').map(a => a.split(',').reverse().map(x => x.trim()).join(' ')).join(' e ');
    return { titulo: bonito(t), autor: bonito(autor), paginas: parseInt(um(p, 'Número de páginas'), 10) || null, isbn: isbn13(um(p, 'ISBN')) || isbn13(it.ean), capa: img ? img.imageUrl.replace(/^http:/, 'https:').replace(/\?.*$/, '') : null, idioma: um(p, 'Idioma'), preco: of.IsAvailable !== false && of.Price > 3 ? of.Price : null, link: p.link };
  });
}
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
  const vis = {}, m = await mf('/' + encodeURIComponent(q.replace(/[?/]/g, ' ')) + '?_from=0&_to=11');
  if (m && m.length) return m.filter(x => { const k = norm(x.titulo + x.autor); return !vis[k] && (vis[k] = 1); }).slice(0, 8).map(x => Object.assign(x, { fontePaginas: FMF }));
  const g = await gb(q);
  let r = ((g && g.items) || []).map(x => x.volumeInfo).filter(v => v.title).map(v => ({ titulo: v.title + (v.subtitle && v.title.length < 12 ? ': ' + v.subtitle : ''), autor: (v.authors || []).join(' e '), paginas: v.pageCount || null, isbn: gIsbn(v), capa: gCapa(v), pt: /^pt/.test(v.language || '') }));
  if (!r.length) {
    const o = await tenta(pede('https://openlibrary.org/search.json?limit=12&lang=pt&fields=title,author_name,cover_i&q=' + encodeURIComponent(q)));
    if (!o && !g && !m) return null;
    r = ((o && o.docs) || []).map(d => ({ titulo: d.title, autor: (d.author_name || []).join(' e '), capa: d.cover_i ? 'https://covers.openlibrary.org/b/id/' + d.cover_i + '-M.jpg' : null }));
  }
  return r.sort((a, b) => (b.pt ? 1 : 0) - (a.pt ? 1 : 0)).filter(x => { const k = norm(x.titulo + x.autor); return !vis[k] && (vis[k] = 1); }).slice(0, 8);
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
