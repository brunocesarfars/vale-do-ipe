// Livros iniciais e contas puras (sem tela, sem rede).
const L = (n, titulo, autor, grupo, paginas, x) => Object.assign({ titulo, autor, grupo, ordem: n, casa: 'desejado', paginas: paginas || null }, x || {});
export const META = 24;
export function semente() {
  const b = [
    L(1, 'Manso e Humilde', 'Dane Ortlund', 'g1', 224, { isbn: '9786556894386' }),
    L(2, 'Os Quatro Amores', 'C.S. Lewis', 'g1', 192, { isbn: '9788578601959' }),
    L(3, 'O Significado do Casamento', 'Timothy Keller', 'g1', 296, { sub: 's1', isbn: '9788527505260', fontePaginas: 'edição Vida Nova, 2012' }),
    L(4, 'Em Busca de Deus', 'A.W. Tozer', 'g2', 183),
    L(5, 'Cristianismo Puro e Simples', 'C.S. Lewis', 'g2', 288, { isbn: '9788578601775' }),
    L(6, 'O Deus Pródigo', 'Timothy Keller', 'g3', 48, { isbn: '9788527508780' }),
    L(7, 'As 5 Linguagens do Amor', 'Gary Chapman', 'g3', 208, { isbn: '9788573258929' }),
    L(8, 'Não Desperdice a Sua Vida', 'John Piper', 'g3'),
    L(9, 'Amor e Respeito', 'Emerson Eggerichs', 'g3'),
    L(10, 'A Cruz do Rei', 'Timothy Keller', 'g3', 264, { isbn: '9788527505055', fontePaginas: 'edição Vida Nova, 2012' }),
    L(11, 'Caminhando com Deus em Meio à Dor e ao Sofrimento', 'Timothy Keller', 'g3', 352, { isbn: '9788527506694' }),
    L(12, 'A Paixão de Jesus Cristo', 'John Piper', 'g3', 144),
    L(13, 'Conhecendo a Deus', 'J.I. Packer', 'g3'),
    L(14, 'O Discípulo Radical', 'John Stott', 'g3', 136),
    L(15, 'Entendes o que lês?', 'Gordon D. Fee e Douglas Stuart', 'g3', 336, { isbn: '9788527504607' }),
    L(16, 'O Custo do Discipulado', 'Dietrich Bonhoeffer', 'g3'),
    L(17, 'O Peregrino', 'John Bunyan', 'g3', 297),
    L(18, 'O Evangelho Maltrapilho', 'Brennan Manning', 'g3', 226),
    L(19, 'A Volta do Filho Pródigo', 'Henri Nouwen', 'g3', 161),
    L(20, 'Casamento Sagrado', 'Gary Thomas', 'g3', 304, { isbn: '9786587285931', fontePaginas: '2ª edição, Esperança, 2022' }),
    L(21, 'Teologia Sistemática', 'Wayne Grudem', 'g4', 1744, { isbn: '9786559670161', fontePaginas: '2ª edição, Vida Nova, 2022' }),
    L(22, 'Pregação Bíblica', 'Haddon Robinson', 'g4', 272, { isbn: '9788588315174', fontePaginas: '2ª edição, Shedd' }),
    L(23, 'Introdução ao Novo Testamento', 'D.A. Carson e Douglas Moo', 'g4', 1024, { fontePaginas: '2ª edição, Vida Nova, 2024' }),
    L(24, 'Pregação', 'Tim Keller', 'g4', 208)
  ];
  const VT = 'https://martinsfontespaulista.vteximg.com.br/arquivos/ids/', AZ = i => ['https://m.media-amazon.com/images/P/' + isbn10(i) + '.01._SCLZZZZZZZ_.jpg', 'Amazon'], V = i => [VT + i, 'Martins Fontes'];
  const capas = {
    1: [AZ('9786556894386')], 2: [AZ('9788578601959')], 3: [AZ('9788527505260')], 5: [AZ('9788578601775')], 6: [AZ('9788527508780')], 7: [AZ('9788573258929')],
    10: [AZ('9788527505055')], 11: [AZ('9788527506694')], 15: [AZ('9788527504607')], 21: [AZ('9786559670161')],
    4: [V('355564/824935_ampliada.jpg'), V('1548188/1045724.jpg'), V('1782473/1199428.jpg.jpg')], 9: [V('1787640/1202413.jpg.jpg')], 12: [V('788305/621428_vitrine.jpg')],
    14: [['https://covers.openlibrary.org/b/id/15212681-L.jpg', 'Open Library']], 16: [V('1495396/836369.jpg')], 17: [V('1707902/1146529.jpg'), V('266006/865234_ampliada.jpg'), V('1773190/1193920.jpg'), V('1678664/1127520.jpg')],
    18: [V('1401105/209340.jpg'), V('1775896/1195104.jpg')], 20: [V('1645119/1106155.jpg')], 22: [AZ('9788588315174')], 23: [V('1630161/1097420.jpg')], 24: [V('368891/810316_ampliada.jpg')]
  };
  b.forEach((l, i) => { const c = capas[i + 1]; if (c) { l.capas = c.map(x => ({ url: x[0], fonte: x[1] })); l.capa = l.capas[0].url; } });
  const livros = {};
  b.forEach((l, i) => { livros['l' + String(i + 1).padStart(2, '0')] = l; });
  return {
    livros,
    grupos: {
      g1: { nome: 'Já decididos', nota: 'Os 3 que a Fran escolheu', ordem: 1, subs: { s1: { nome: 'Timothy Keller', ordem: 1 } } },
      g2: { nome: 'Somados depois', ordem: 2 },
      g3: { nome: 'Sugestões em aberto', ordem: 3 },
      g4: { nome: 'Para aprofundar o estudo da Bíblia', ordem: 4 }
    }
  };
}
export const NOMES = { bruno: 'Bruno', fran: 'Fran' };
export const outro = p => p === 'bruno' ? 'fran' : 'bruno';
export const STATUS = { nao: 'não começou', lendo: 'lendo', pausado: 'pausado', abandonado: 'abandonado', lido: 'lido' };
export const CASA = { desejado: 'desejado', comprado: 'comprado, aguardando leitura' };
export const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Progresso: nunca inventa % a partir de capítulo. Devolve null quando não dá para saber.
export function porcento(liv, pes) {
  if (!pes) return 0;
  if (pes.status === 'lido') return 100;
  if (pes.pagina > 0 && liv.paginas > 0) return Math.min(100, Math.round(pes.pagina / liv.paginas * 100));
  if (typeof pes.pct === 'number') return pes.pct;
  if (pes.capitulo || pes.pagina) return null;
  return 0;
}
const D = 864e5;
export const dia = d => { const x = d ? new Date(d) : new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
export const deDia = s => { const p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); };
export const fmtDia = s => s ? s.split('-').reverse().join('/') : '';
export function ritmo(fins, meta, hoje) {
  const ini = new Date(2027, 0, 1), h = hoje ? new Date(hoje) : new Date();
  const n = fins.length;
  if (n >= meta) return { tipo: 'pronto' };
  const dentro = fins.filter(f => f && f >= '2027-01-01').length;
  if (h < ini) return { tipo: 'antes' };
  if (!dentro) return { tipo: 'sem' };
  const dias = Math.max(1, Math.round((h - ini) / D) + 1);
  return { tipo: 'ok', data: new Date(h.getTime() + (meta - n) * dias / dentro * D), porMes: dentro / dias * 30.4 };
}
export function sequencia(dias, hoje) {
  const h = hoje ? deDia(hoje) : deDia(dia());
  let c = 0, d = new Date(h);
  if (!dias[dia(d)]) d.setDate(d.getDate() - 1);
  while (dias[dia(d)]) { c++; d.setDate(d.getDate() - 1); }
  return c;
}
// Lojas aceitas: o domínio exato ou um subdomínio dele.
export const LOJAS = {
  'amazon.com.br': 'Amazon', 'amzn.to': 'Amazon', 'a.co': 'Amazon',
  'mercadolivre.com.br': 'Mercado Livre', 'mercadolivre.com': 'Mercado Livre',
  'magazineluiza.com.br': 'Magazine Luiza', 'magalu.com': 'Magazine Luiza', 'magazinevoce.com.br': 'Magazine Luiza',
  'americanas.com.br': 'Americanas', 'shopee.com.br': 'Shopee',
  'casasbahia.com.br': 'Casas Bahia', 'travessa.com.br': 'Livraria da Travessa', 'leitura.com.br': 'Livraria Leitura',
  'martinsfontespaulista.com.br': 'Martins Fontes Paulista', 'estantevirtual.com.br': 'Estante Virtual',
  'thomasnelson.com.br': 'Thomas Nelson Brasil', 'vidanova.com.br': 'Vida Nova', 'mundocristao.com.br': 'Mundo Cristão',
  'sheddpublicacoes.com.br': 'Shedd Publicações', 'loja.editorafiel.com.br': 'Editora Fiel', 'editorafiel.com.br': 'Editora Fiel',
  'editoravida.com.br': 'Editora Vida', 'hagnos.com.br': 'Hagnos', 'ultimato.com.br': 'Ultimato',
  'cpad.com.br': 'CPAD', 'paulinas.com.br': 'Paulinas', 'paulus.com.br': 'Paulus'
};
export function loja(link) {
  let u; try { u = new URL(String(link).trim()); } catch (e) { return { erro: 'Esse texto não é um link. Copie o endereço completo da página do livro.' }; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return { erro: 'Só entram links https de lojas conhecidas.' };
  if (/\.(pdf|epub|mobi)$/i.test(u.pathname)) return { erro: 'Aqui só entra link de compra, não arquivo de livro.' };
  const h = u.hostname.toLowerCase().replace(/^www\./, '');
  const k = Object.keys(LOJAS).find(d => h === d || h.endsWith('.' + d));
  if (!k) return { erro: 'Loja não reconhecida' };
  return { url: u.href, dominio: h, nome: LOJAS[k] };
}
// ISBN
export const isbn13 = v => {
  const s = String(v || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  if (s.length === 13 && /^97[89]\d{10}$/.test(s)) { let t = 0; for (let i = 0; i < 12; i++) t += +s[i] * (i % 2 ? 3 : 1); return (10 - t % 10) % 10 === +s[12] ? s : null; }
  if (s.length === 10 && /^\d{9}[\dX]$/.test(s)) {
    let t = 0; for (let i = 0; i < 10; i++) t += (s[i] === 'X' ? 10 : +s[i]) * (10 - i);
    if (t % 11) return null;
    const c = '978' + s.slice(0, 9); let q = 0; for (let i = 0; i < 12; i++) q += +c[i] * (i % 2 ? 3 : 1);
    return c + (10 - q % 10) % 10;
  }
  return null;
};
export const isbn10 = i13 => { if (!/^978\d{10}$/.test(i13 || '')) return null; const c = i13.slice(3, 12); let t = 0; for (let i = 0; i < 9; i++) t += +c[i] * (10 - i); const d = (11 - t % 11) % 11; return c + (d === 10 ? 'X' : d); };
// Mesmo livro? Título principal igual e um sobrenome em comum.
export function mesmoLivro(liv, titulo, autores) {
  const limpa = t => norm(String(t).split(/[:(\[–—]| - /)[0]);
  const a = limpa(liv.titulo), b = limpa(titulo);
  if (!a || a !== b) return false;
  const aut = norm([].concat(autores || []).join(' ')).split(' ');
  const comuns = { e: 1, de: 1, da: 1, do: 1, d: 1, john: 1, timothy: 1, tim: 1, gary: 1, junior: 1 };
  return norm(liv.autor).split(' ').some(p => p.length > 2 && !comuns[p] && aut.indexOf(p) >= 0);
}
// Preço lido da página da loja. Só devolve quando há um valor claro.
export function lerPreco(txt) {
  const num = s => { s = String(s).replace(/[^\d.,]/g, ''); if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); const n = parseFloat(s); return n > 3 && n < 5000 ? n : null; };
  // Amazon: o preço a pagar vem marcado; sem isso, o preço de capa riscado passaria na frente.
  let m = txt.match(/twister-plus-buying-options-price-data[\s\S]{0,600}?"priceAmount"\s*:\s*([\d.]+)/); if (m && +m[1] > 3) return Math.round(+m[1] * 100) / 100;
  m = txt.match(/\{priceToPay\}[^>]*>\s*R\$(?:&nbsp;|\s)*([\d.]+,\d{2})/); if (m) return num(m[1]);
  m = txt.match(/(?:product:price:amount|og:price:amount)["'][^>]*content=["']([\d.,]+)/i) || txt.match(/itemprop=["']price["'][^>]*content=["']([\d.,]+)/i) || txt.match(/"@type"\s*:\s*"(?:Aggregate)?Offer"[^}]*?"(?:price|lowPrice)"\s*:\s*"?([\d.,]+)/i);
  if (m) return num(m[1]);
  if (/<html|<div|<span/i.test(txt)) txt = txt.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' ');
  txt = txt.replace(/&nbsp;|&#160;/g, ' ').replace(/[ \t\r\n\u00a0]+/g, ' ');
  const re = /R\$\s*([\d.]+)\s*,\s*(\d{2})/g; let r, ult = 0;
  while ((r = re.exec(txt))) {
    const antes = txt.slice(Math.max(ult, r.index - 32), r.index).toLowerCase(), depois = txt.slice(re.lastIndex, re.lastIndex + 12).toLowerCase(); ult = re.lastIndex;
    if (/\d\s*x\s*(de)?\s*$|frete|entrega|economi|cupom|acima de|a partir|~~$|\bde:?\s*$|cashback|parcela/.test(antes) || /^\s*(~~|de desconto|off)/.test(depois)) continue;
    const v = num(r[1] + ',' + r[2]); if (v) return v;
  }
  return null;
}
export const real = n => 'R$ ' + Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const cel = v => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
export const csv = linhas => '\ufeff' + linhas.map(l => l.map(cel).join(';')).join('\r\n');

export const CAPAS_RUINS = /556342\/728820|images\/P\/8573118725/;

/* ---------- Pesquisa que tolera erro de digitação ---------- */
/** Como a palavra soa: confiçoes, confisões e confissões ficam iguais. */
export const som = p => norm(String(p || '').replace(/[çÇ]/g, 'ss')).replace(/ph/g, 'f').replace(/sc(?=[ei])|xc(?=[ei])|c(?=[ei])|z/g, 's').replace(/qu(?=[ei])|ck/g, 'k').replace(/c(?!h)/g, 'k').replace(/g(?=[ei])/g, 'j').replace(/y/g, 'i').replace(/w/g, 'v').replace(/([^clns])h|\bh/g, '$1').replace(/m(?=[^aeiou]|$)/g, 'n').replace(/(.)\1+/g, '$1');
export function distancia(a, b) {
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i), ant2 = null;
  for (let i = 1; i <= a.length; i++) {
    const at = [i];
    for (let j = 1; j <= b.length; j++) {
      at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (ant2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) at[j] = Math.min(at[j], ant2[j - 2] + 1);
    }
    ant2 = ant; ant = at;
  }
  return ant[b.length];
}
const MIUDAS = /^(a|o|as|os|e|de|da|do|das|dos|em|no|na|nos|nas|um|uma|com|por|para|que|ao|the|of)$/;
export const palavras = q => String(q || '').toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter(Boolean);
export const fortes = q => palavras(q).filter(p => p.length > 2 && !MIUDAS.test(norm(p)));
const folga = p => p.length < 4 ? 0 : p.length < 6 ? 1 : p.length < 9 ? 2 : 3;
/** Troca cada palavra pela mais parecida que existe nos títulos e autores dados. */
export function corrige(q, textos) {
  const voc = {}; textos.forEach(t => palavras(t).forEach(p => { if (p.length > 2) voc[p] = (voc[p] || 0) + 1; }));
  const lista = Object.keys(voc).map(p => ({ p, n: norm(p), s: som(p), q: voc[p] }));
  return palavras(q).map(p => {
    const n = norm(p), s = som(p);
    if (p.length < 4 || MIUDAS.test(n) || lista.some(v => v.n === n)) return p;
    let m = null;
    lista.forEach(v => { const d = distancia(s, v.s) + distancia(n, v.n) / 10; if (distancia(s, v.s) <= folga(s) && (!m || d < m.d - 1e-9 || (Math.abs(d - m.d) < 1e-9 && v.q > m.q))) m = { d, p: v.p, q: v.q }; });
    return m ? m.p : p;
  }).join(' ');
}
/** 0 a 1: quanto do que a pessoa digitou aparece neste livro. */
export function parecenca(q, livro) {
  const t = palavras(livro.titulo + ' ' + (livro.autor || '')).map(som), f = fortes(q).map(som); if (!f.length) return 0;
  const nota = f.reduce((a, p) => a + Math.max(0, ...t.map(x => x === p ? 1 : distancia(p, x) <= folga(p) && folga(p) ? 1 - distancia(p, x) / p.length : x.length > 3 && p.length > 3 && x.indexOf(p) === 0 ? 0.8 : 0)), 0) / f.length;
  return nota - Math.min(0.15, Math.max(0, fortes(livro.titulo).length - f.length) * 0.015);
}
