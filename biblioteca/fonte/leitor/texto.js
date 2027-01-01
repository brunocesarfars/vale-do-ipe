// Monta um livro "de texto corrido" a partir de PDF ou TXT, no formato que o paginador entende.
const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const limpaXml = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
const moda = o => { let k = null, m = -1; for (const [a, b] of o) if (b > m) { m = b; k = a; } return k; };
/** Junta os pedaços soltos do PDF em linhas. */
export function linhas(itens) {
  const r = []; let a = null;
  for (const i of itens) {
    if (!i.str) { if (i.hasEOL) a = null; continue; }
    const t = Math.hypot(i.transform[2], i.transform[3]) || i.height || 10, x = i.transform[4], y = i.transform[5];
    if (!i.str.trim()) { if (a) a.texto += ' '; if (i.hasEOL) a = null; continue; }
    if (Math.abs(i.transform[1]) > Math.abs(i.transform[0])) continue;
    const mesma = a && Math.abs(y - a.y) < Math.max(t, a.tam) * .55 && x > a.x2 - t * 2.5;
    if (!mesma) { a = { x, x2: x + i.width, y, tam: t, texto: '', n: 0, pesos: new Map() }; r.push(a); } else if (x - a.x2 > t * .18 && !/\s$/.test(a.texto) && !/^\s/.test(i.str)) a.texto += ' ';
    a.texto += i.str; a.x2 = Math.max(a.x2, x + i.width); const k = Math.round(t * 2) / 2; a.pesos.set(k, (a.pesos.get(k) || 0) + i.str.length); a.tam = moda(a.pesos);
    if (i.hasEOL) a = null;
  }
  for (const l of r) l.texto = l.texto.replace(/\s+/g, ' ').trim(); return r.filter(l => l.texto);
}
const marca = t => t.toLowerCase().replace(/\d+/g, '#').replace(/[^a-zà-ÿ#]+/g, ' ').trim();
/** Cabeçalhos, rodapés e números que se repetem de página em página. */
export function repetidos(pags) {
  const c = new Map(); for (const p of pags) { const o = [...p].sort((a, b) => b.y - a.y), v = new Set([...o.slice(0, 2), ...o.slice(-2)].map(l => marca(l.texto))); for (const k of v) c.set(k, (c.get(k) || 0) + 1); }
  const r = new Set(); for (const [k, n] of c) if (k && n >= Math.max(3, pags.length * .25)) r.add(k); return r;
}
/** Linhas de várias páginas viram parágrafos e títulos; palavras cortadas no fim da linha se juntam. */
export function paragrafos(pags, prim, rep) {
  const tams = new Map(), xs = new Map(), fim = [];
  const ps = pags.map(ls => { const o = [...ls].sort((a, b) => b.y - a.y), pontas = new Set([...o.slice(0, 2), ...o.slice(-2)]); return ls.filter(l => !(pontas.has(l) && (rep.has(marca(l.texto)) || /^[\divxlc]{1,5}$/i.test(l.texto)))); });
  for (const ls of ps) for (const l of ls) { tams.set(l.tam, (tams.get(l.tam) || 0) + l.texto.length); }
  const corpo = moda(tams) || 10; for (const ls of ps) for (const l of ls) if (Math.abs(l.tam - corpo) < .6) { const k = Math.round(l.x / 3) * 3; xs.set(k, (xs.get(k) || 0) + 1); fim.push(l.x2); }
  const dir = fim.sort((a, b) => a - b)[Math.floor(fim.length * .85)] || 0, blocos = []; let b = null, ant = null;
  ps.forEach((ls, pi) => {
    let esq = new Map(); for (const l of ls) if (Math.abs(l.tam - corpo) < .6) { const k = Math.round(l.x / 3) * 3; esq.set(k, (esq.get(k) || 0) + 1); } esq = moda(esq) ?? moda(xs) ?? 0;
    let sinal = prim + pi, novaPag = true;
    for (const l of ls) {
      const tit = l.tam >= corpo * 1.17, dy = ant && !novaPag ? ant.y - l.y : null, curta = ant && ant.x2 < dir - corpo * 3.2, recuo = l.x > esq + corpo * .7 && l.x < esq + corpo * 6;
      const quebra = !b || tit !== b.tit || (tit && Math.abs(l.tam - b.tam) > 1) || (novaPag ? b.tit || curta || /[.!?:…”"»]$/.test(b.texto) && recuo : dy < 0 && !tit || dy > corpo * (tit ? 2.6 : 1.95) || !tit && (curta && /[.!?:…”"»)\]\d]$/.test(ant.texto) || recuo && !(ant.x > esq + corpo * .7)));
      if (quebra) { b = { tit, tam: l.tam, texto: '', html: '' }; blocos.push(b); }
      let t = l.texto, sep = b.texto ? ' ' : ''; if (sep && /[a-zà-ÿ][-\u00ad\u2010]$/i.test(b.texto) && /^[a-zà-ÿ]/.test(t)) { b.texto = b.texto.slice(0, -1); b.html = b.html.replace(/[-\u00ad\u2010]$/, ''); sep = ''; }
      if (sinal) { b.html += sep + `<span data-p="${sinal}" id="p${sinal}"></span>`; sep = ''; sinal = 0; }
      b.texto += (b.texto ? sep || '' : '') + t; b.html += sep + h(limpaXml(t)); ant = l; novaPag = false;
    }
    if (sinal) blocos.push({ vazio: true, html: `<span data-p="${sinal}" id="p${sinal}"></span>` });
  });
  return blocos.map(x => x.vazio ? `<div>${x.html}</div>` : x.tit ? `<h2>${x.html}</h2>` : `<p>${x.html}</p>`).join('\n');
}
const doc = corpo => `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" lang="pt-BR"><head><title>.</title></head><body>${corpo}</body></html>`;
/** partes: [{ size, html: async () => string }], toc: [{ label, href }] com href 'seção#id'. */
export function livroDeTexto({ titulo, autor, partes, toc }) {
  const urls = new Map(), pront = new Map(), txt = i => { if (!pront.has(i)) pront.set(i, Promise.resolve(partes[i].html()).then(doc)); return pront.get(i); };
  return {
    metadata: { title: titulo, author: autor, language: 'pt-BR' }, rendition: {}, dir: 'ltr', toc,
    sections: partes.map((p, i) => ({
      id: i, size: p.size, linear: 'yes',
      load: async () => { if (!urls.has(i)) urls.set(i, URL.createObjectURL(new Blob([await txt(i)], { type: 'application/xhtml+xml' }))); return urls.get(i); },
      unload: () => { if (urls.has(i)) { URL.revokeObjectURL(urls.get(i)); urls.delete(i); } },
      createDocument: async () => new DOMParser().parseFromString(await txt(i), 'application/xhtml+xml')
    })),
    resolveHref: x => { const [s, id] = String(x).split('#'); return { index: +s, anchor: d => (id && d.getElementById(id)) || 0 }; },
    splitTOCHref: x => { const [s, id] = String(x || '').split('#'); return [+s, id]; }, getTOCFragment: (d, id) => id ? d.getElementById(id) : d.body,
    isExternal: x => /^https?:/i.test(x), destroy: () => { for (const u of urls.values()) URL.revokeObjectURL(u); }
  };
}
export function livroTxt(t, nome) {
  t = limpaXml(t).replace(/\r\n?/g, '\n'); const ps = (/\n\s*\n/.test(t) ? t.split(/\n\s*\n+/).map(x => x.replace(/\n/g, ' ')) : t.split('\n')).map(x => x.trim()).filter(Boolean), partes = [], toc = []; let a = [], n = 0;
  const fecha = () => { if (!a.length) return; const x = a.join('\n'); partes.push({ size: n, html: () => x }); a = []; n = 0; };
  for (const p of ps) { const cap = p.length < 80 && /^(cap[ií]tulo|parte|pr[oó]logo|ep[ií]logo|introdu|pref[aá]cio|conclus)/i.test(p); if (cap || n > 30000) fecha(); if (cap) toc.push({ label: p, href: String(partes.length) }); a.push(cap ? `<h2>${h(p)}</h2>` : `<p>${h(p)}</p>`); n += p.length; }
  fecha(); return livroDeTexto({ titulo: nome, autor: '', partes, toc });
}
