// Desenha a retrospectiva do mês como imagem para Stories ou post.
import { NOMES } from './dados.js';
import { NOMEMES, horas } from './leitura.js';
import { IC } from './icones.js';
const TI = 'Literata, Georgia, serif', TX = 'Figtree, system-ui, sans-serif';
/* a: centro do fundo, b: bordas, luz: brilho atrás dos livros, pele: quanto da capa aparece no fundo */
export const TEMAS = {
  capa: ['Da capa', null],
  noite: ['Noite', { a: '#1F4D3A', b: '#081A13', luz: '#E8C77E', tinta: '#FBF4E4', suave: '#C3D3C9', ouro: '#E6C27A', pele: .16 }],
  papel: ['Claro', { a: '#FFFFFF', b: '#E3E6DF', luz: '#FFFFFF', tinta: '#17362A', suave: '#566259', ouro: '#8F6A24', pele: .2, claro: 1 }],
  vinho: ['Vinho', { a: '#7E2438', b: '#2A0812', luz: '#F2A98A', tinta: '#FFF1EA', suave: '#E7BFC0', ouro: '#F3C08B', pele: .16 }],
  ceu: ['Azul', { a: '#2C6391', b: '#0B1E34', luz: '#9FD0F2', tinta: '#F2F8FF', suave: '#BBD2E6', ouro: '#F3D08A', pele: .16 }],
};
export const FIGURAS = { coracao: ['Coração', '#D9534F'], estrelinha: ['Estrela', '#E5B93C'], flor: ['Flor', '#D67BA0'], cafe: ['Café', '#8A5A3B'], cruz: ['Cruz', '#3F6F8F'], fogo: ['Fogo', '#E07B39'], trofeu: ['Troféu', '#B8934A'], citacao: ['Aspas', '#4F8A6B'] };
const local = u => new Promise(ok => { if (!u) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
const figura = k => local('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="-3 -3 30 30" stroke-linecap="round" stroke-linejoin="round"><g fill="#fff" stroke="#fff" stroke-width="6">${IC[k]}</g><g fill="${FIGURAS[k][1]}33" stroke="${FIGURAS[k][1]}" stroke-width="2">${IC[k]}</g></svg>`));
/* A capa só entra na imagem se o endereço dela permitir; por isso passa por um leitor de imagens. Sem ele, a capa é desenhada com o título. */
const guardadas = {};
const carrega = url => guardadas[url] || new Promise(ok => {
  if (!/^https:/.test(url || '')) return ok(null);
  const i = new Image(), t = setTimeout(() => ok(null), 9000); i.crossOrigin = 'anonymous';
  i.onload = () => { clearTimeout(t); const b = i.naturalWidth > 60 ? i : null; if (b) guardadas[url] = Promise.resolve(b); ok(b); }; i.onerror = () => { clearTimeout(t); ok(null); };
  i.src = 'https://wsrv.nl/?w=900&output=jpg&url=' + encodeURIComponent(url);
});
function linhas(c, txt, larg, max) {
  const r = []; let l = '';
  String(txt).replace(/\s+/g, ' ').trim().split(' ').forEach(p => { const n = l ? l + ' ' + p : p; if (l && c.measureText(n).width > larg) { r.push(l); l = p; } else l = n; });
  if (l) r.push(l);
  if (r.length > max) { r.length = max; while (r[max - 1].length > 1 && c.measureText(r[max - 1] + '…').width > larg) r[max - 1] = r[max - 1].replace(/\s*\S$/, ''); r[max - 1] = r[max - 1].replace(/[\s,;.]+$/, '') + '…'; }
  return r;
}
const hsl = (h, s, l) => `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`, soma = t => [...String(t)].reduce((a, x) => (a * 31 + x.charCodeAt(0)) >>> 0, 7);
/* Cor que mais aparece na capa, dando mais peso às cores vivas do que a preto, branco e cinza. */
function corDa(img) {
  try {
    const t = document.createElement('canvas'), g = t.getContext('2d', { willReadFrequently: true }), f = Array.from({ length: 24 }, () => [0, 0, 0]); t.width = t.height = 40; g.drawImage(img, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data; let vivo = 0;
    for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, v = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, v, b), mn = Math.min(r, v, b), l = (mx + mn) / 2, q = mx - mn; if (q < .08) continue; const s = q / (1 - Math.abs(2 * l - 1) + .001), h = (mx === r ? ((v - b) / q + 6) % 6 : mx === v ? (b - r) / q + 2 : (r - v) / q + 4) * 60, p = q * q; const k = f[Math.floor(h / 15) % 24]; k[0] += p; k[1] += h * p; k[2] += Math.min(1, s) * p; vivo += q; }
    const m = f.slice().sort((a, b) => b[0] - a[0])[0]; return m[0] && vivo > 25 ? { h: m[1] / m[0], s: m[2] / m[0] * 100 } : { h: 30, s: 8 };
  } catch (e) { return null; }
}
function temaDaCapa(cor) { const { h, s } = cor, v = Math.min(62, Math.max(10, s * .8)); return { a: hsl(h, v, 30), b: hsl(h, v * .9, 8), luz: hsl(h, Math.min(90, v + 25), 72), tinta: '#FFFBF3', suave: hsl(h, Math.min(30, v), 82), ouro: '#F0CD8C', pele: .5 }; }
const caixa = (c, x, y, w, a, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, a, r); else c.rect(x, y, w, a); };
/* Livro centrado em 0,0, com sombra, vinco da lombada e brilho. */
function livro(c, img, liv, w, a) {
  const x = -w / 2, y = -a / 2, r = [w * .012, w * .028, w * .028, w * .012];
  [[.16, .09, .5], [.045, .02, .42]].forEach(s => { c.save(); c.shadowColor = `rgba(0,0,0,${s[2]})`; c.shadowBlur = w * s[0]; c.shadowOffsetY = w * s[1]; c.fillStyle = '#222'; caixa(c, x, y, w, a, r); c.fill(); c.restore(); });
  c.save(); caixa(c, x, y, w, a, r); c.clip();
  if (img) { const e = Math.max(w / img.naturalWidth, a / img.naturalHeight), sw = w / e, sh = a / e; c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, a); }
  else {
    const h = [152, 348, 212, 28, 262, 186][soma(liv.titulo) % 6], g = c.createLinearGradient(x, y, -x, -y); g.addColorStop(0, hsl(h, 42, 32)); g.addColorStop(1, hsl(h, 46, 17)); c.fillStyle = g; c.fillRect(x, y, w, a);
    c.strokeStyle = '#E8C98A'; c.lineWidth = w * .006; c.strokeRect(x + w * .1, y + w * .07, w * .83, a - w * .14); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#FBF0D9'; let f = w * .135, ls;
    for (;; f -= w * .006) { c.font = `600 ${f}px ${TI}`; ls = linhas(c, liv.titulo, w * .68, 99); if ((ls.length <= 5 && ls.every(l => c.measureText(l).width <= w * .7)) || f < w * .06) break; }
    ls.forEach((l, i) => c.fillText(l, w * .015, -a * .08 + (i - (ls.length - 1) / 2) * f * 1.18 + f * .3)); c.font = `500 ${w * .056}px ${TX}`; c.fillStyle = '#E8C98A'; linhas(c, liv.autor || '', w * .68, 2).forEach((l, i) => c.fillText(l, w * .015, a * .36 + i * w * .07));
  }
  let g = c.createLinearGradient(x, 0, x + w * .1, 0); [[0, 'rgba(255,255,255,.22)'], [.18, 'rgba(0,0,0,.12)'], [.42, 'rgba(255,255,255,.16)'], [.62, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']].forEach(s => g.addColorStop(s[0], s[1])); c.fillStyle = g; c.fillRect(x, y, w * .1, a);
  g = c.createLinearGradient(x, y, -x, -y); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); c.fillStyle = g; c.fillRect(x, y, w, a); c.restore();
}
/* Composições em unidades de largura de capa: x, y, graus, tamanho. Quem vem antes fica atrás. O índice do livro é o último número. */
const ARR = {
  1: [[[0, 0, 0, 1, 0]]], 2: [[[.4, .07, 5, .96, 1], [-.4, -.05, -5, 1, 0]]], 3: [[[-.68, .04, -8, .86, 1], [.68, .04, 8, .86, 2], [0, 0, 0, 1.06, 0]]],
  4: [[[-1.05, .1, -9, .9, 2], [1.05, .1, 9, .9, 3], [.37, 0, 3, 1, 1], [-.37, 0, -3, 1, 0]], [[-.56, -.8, -4, 1, 0], [.56, -.72, 4, 1, 1], [-.5, .78, 3, 1, 2], [.58, .84, -3, 1, 3]]],
  5: [[[-1.35, .16, -11, .86, 3], [1.35, .16, 11, .86, 4], [-.7, .05, -5, .95, 1], [.7, .05, 5, .95, 2], [0, 0, 0, 1.06, 0]], [[-.9, -.72, -6, .92, 1], [.9, -.72, 6, .92, 2], [-.52, .76, -3, 1, 3], [.52, .76, 3, 1, 4], [0, -.66, 0, 1.06, 0]]],
  6: [[[-1.7, .2, -12, .84, 4], [1.7, .2, 12, .84, 5], [-1.04, .09, -7, .92, 2], [1.04, .09, 7, .92, 3], [.36, 0, 2, 1, 1], [-.36, 0, -2, 1, 0]], [[-.94, -.74, -6, .94, 1], [.94, -.74, 6, .94, 2], [0, -.74, 0, 1.04, 0], [-.94, .8, 5, .94, 3], [.94, .8, -5, .94, 4], [0, .84, 0, 1.04, 5]]],
};
function encaixa(n, larg, alt) {
  let m = null; ARR[n].forEach(l => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; l.forEach(([x, y, g, s]) => { const t = Math.abs(g) * Math.PI / 180, w = s * (Math.cos(t) + 1.5 * Math.sin(t)) / 2, a = s * (1.5 * Math.cos(t) + Math.sin(t)) / 2; x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - a); y1 = Math.max(y1, y + a); }); const e = Math.min(larg / (x1 - x0), alt / (y1 - y0)); if (!m || e > m.e) m = { e, l, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, a: (y1 - y0) * e, w: (x1 - x0) * e }; }); return m;
}
const mistura = (cor, a) => { const t = document.createElement('canvas').getContext('2d'); t.fillStyle = cor; const s = t.fillStyle; return s[0] === '#' ? s + Math.round(a * 255).toString(16).padStart(2, '0') : s.replace('rgb(', 'rgba(').replace(')', `, ${a})`); };
function fundo(c, W, H, V, img, hy) {
  let g = c.createRadialGradient(W / 2, hy, 60, W / 2, hy, H * .78); g.addColorStop(0, V.a); g.addColorStop(1, V.b); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (img) { // a capa desfocada: reduzir a poucos pontos e ampliar por etapas funciona em qualquer celular
    let t = document.createElement('canvas'); t.width = 9; t.height = 14; t.getContext('2d').drawImage(img, 0, 0, 9, 14); for (const k of [3, 3, 3]) { const u = document.createElement('canvas'), q = u.getContext('2d'); u.width = t.width * k; u.height = t.height * k; q.imageSmoothingQuality = 'high'; q.drawImage(t, 0, 0, u.width, u.height); t = u; }
    c.save(); c.globalAlpha = V.pele; c.imageSmoothingQuality = 'high'; c.drawImage(t, -W * .2, -H * .1, W * 1.4, H * 1.2); c.restore();
    g = c.createLinearGradient(0, 0, 0, H); const b = V.claro ? V.a : V.b; [[0, .82], [.28, V.claro ? .5 : .38], [.58, V.claro ? .5 : .32], [.76, .84], [1, .96]].forEach(s => g.addColorStop(s[0], mistura(b, s[1]))); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  g = c.createRadialGradient(W / 2, hy, 0, W / 2, hy, W * .72); g.addColorStop(0, mistura(V.luz, V.claro ? .75 : .42)); g.addColorStop(1, mistura(V.luz, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const t = document.createElement('canvas'), q = t.getContext('2d'), d = q.createImageData(180, 180); t.width = t.height = 180; for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 13; } q.putImageData(d, 0, 0); c.fillStyle = c.createPattern(t, 'repeat'); c.fillRect(0, 0, W, H);
}
export async function desenha({ mes, r, livros, quem, citacao, post, tema, figuras, retrato }) {
  if (retrato) citacao = null;
  const W = 1080, H = post ? 1350 : 1920, M = 84, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = W; cv.height = H;
  try { await Promise.all([`600 40px Literata`, `italic 400 40px Literata`, `600 40px Figtree`].map(f => document.fonts.load(f, 'ção'))); } catch (e) {}
  const leu = r.lidos.length > 0, base = leu ? r.lidos : r.lendo, mostra = base.slice(0, 6), [imgs, ft] = await Promise.all([Promise.all(mostra.map(x => carrega(livros[x.id].capa))), local(retrato)]);
  const im = imgs.find(Boolean), V = (TEMAS[tema] || TEMAS.capa)[1] || temaDaCapa((im && corDa(im)) || { h: mostra.length ? [152, 348, 212, 28, 262, 186][soma(livros[mostra[0].id].titulo) % 6] : 152, s: 50 });
  /* As alturas de baixo para cima; o que sobra é dos livros, para nunca restar vazio. */
  const topo = post ? 84 : 226, pe = post ? H - 58 : H - 200, [ano, me] = mes.split('-'), nm = NOMEMES[me - 1], Nm = nm;
  let fm = post ? 178 : 230; do { c.font = `600 ${fm}px ${TI}`; fm -= 2; } while (c.measureText(Nm).width > W - 2 * M); fm += 2;
  const yFrase = topo + 34, yMes = yFrase + 26 + fm * .8, h0 = yMes + (/[gjpqy]/.test(nm) ? fm * .26 : 26) + (post ? 20 : 34);
  const num = [[r.lidos.length, r.lidos.length === 1 ? 'livro lido' : 'livros lidos'], [r.p, r.p === 1 ? 'página' : 'páginas'], [r.dias, r.dias === 1 ? 'dia de leitura' : 'dias de leitura']].filter(x => x[0] > 0).map(x => [x[0].toLocaleString('pt-BR'), x[1]]); if (r.min >= 1) num.push([horas(r.min), num.length > 2 ? 'lendo' : 'de leitura']);
  const heroi = !mostra.length && !ft && num.length ? num.shift() : null; let fim = pe - 62, cit = null;
  if (citacao) {
    const t = '“' + citacao.texto.replace(/^[“"]+|[”"]+$/g, '') + '”', alt = post ? 210 : 330; let f = post ? 42 : 52, ls; for (;; f -= 2) { c.font = `italic 400 ${f}px ${TI}`; ls = linhas(c, t, W - 2 * M - 30, 99); if (ls.length * f * 1.36 <= alt || f <= 32) break; }
    ls = linhas(c, t, W - 2 * M - 30, Math.floor(alt / (f * 1.36))); const a = ls.length * f * 1.36 + 50; cit = { f, ls, y: fim - a }; fim -= a + (post ? 34 : 54);
  }
  const yNum = num.length ? fim - (post ? 42 : 46) : 0; if (num.length) fim -= post ? 142 : 168;
  const mais = base.length - mostra.length; if (mais) fim -= 52; fim -= post ? 44 : 64;
  const alt = fim - h0, hy = h0 + alt / 2; fundo(c, W, H, V, im, hy); c.textBaseline = 'alphabetic'; c.textAlign = 'center';
  const nome = p => (p === 'fran' ? 'a ' : 'o ') + NOMES[p], dois = quem.length > 1;
  c.fillStyle = V.suave; c.font = `500 ${post ? 36 : 42}px ${TX}`; c.fillText('O que ' + (dois ? nome('bruno') + ' e ' + nome('fran') + (leu ? ' leram em' : ' estão lendo em') : nome(quem[0]) + (leu ? ' leu em' : ' está lendo em')), W / 2, yFrase);
  c.fillStyle = V.tinta; c.font = `600 ${fm}px ${TI}`; c.fillText(Nm, W / 2, yMes);
  // palco: a foto de vocês, ou os livros
  let caixaH = { w: W - 2 * M, a: alt };
  if (ft) {
    const mol = 22, e = Math.min((W - 2 * M - 60 - 2 * mol) / ft.naturalWidth, (alt - 50 - 2 * mol) / ft.naturalHeight), fw = ft.naturalWidth * e, fa = ft.naturalHeight * e, k = im ? imgs.indexOf(im) : 0; c.save(); c.translate(W / 2, hy); c.rotate(-.022); c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 70; c.shadowOffsetY = 28; c.fillStyle = '#FFFDF8'; caixa(c, -fw / 2 - mol, -fa / 2 - mol, fw + 2 * mol, fa + 2 * mol, 10); c.fill(); c.restore(); c.drawImage(ft, -fw / 2, -fa / 2, fw, fa); c.restore(); caixaH = { w: fw + 90, a: fa + 60 };
    if (mostra.length) { const w = Math.min(230, alt * .26); c.save(); c.translate(Math.min(W - M - w / 2 + 20, W / 2 + fw / 2 - 20), hy + fa / 2 - w * .55); c.rotate(.1); livro(c, imgs[k], livros[mostra[k].id], w, w * 1.5); c.restore(); }
  } else if (mostra.length) {
    const m = encaixa(mostra.length, W - (mostra.length > 2 ? 72 : 2 * M), alt); caixaH = m; c.fillStyle = V.tinta;
    m.l.forEach(([x, y, g, s, k]) => { const w = m.e * s, a = w * 1.5; c.save(); c.translate(W / 2 + (x - m.cx) * m.e, hy + (y - m.cy) * m.e); c.rotate(g * Math.PI / 180); livro(c, imgs[k], livros[mostra[k].id], w, a);
      if (dois) { const q = Math.max(27, w * .085), ps = mostra[k].quem; ps.forEach((p, i) => { const px = w / 2 - q * 1.5 - (ps.length - 1 - i) * q * 1.55, py = a / 2 - q * 1.5; c.beginPath(); c.arc(px, py, q, 0, 7); c.fillStyle = p === 'fran' ? '#E0B566' : '#1F6B50'; c.fill(); c.lineWidth = q * .16; c.strokeStyle = '#FFFBF3'; c.stroke(); c.fillStyle = p === 'fran' ? '#2A1F08' : '#FFFBF3'; c.font = `600 ${q * 1.1}px ${TI}`; c.textAlign = 'center'; c.fillText(NOMES[p][0], px, py + q * .38); }); }
      c.restore(); });
  }
  if (heroi) { let f = 430; c.textAlign = 'center'; do { c.font = `600 ${f}px ${TI}`; f -= 6; } while (c.measureText(heroi[0]).width > W - 2 * M); c.fillStyle = V.ouro; c.fillText(heroi[0], W / 2, hy + f * .28); c.fillStyle = V.tinta; c.font = `500 52px ${TX}`; c.fillText(heroi[1], W / 2, hy + f * .28 + 100); }
  if (mais) { c.textAlign = 'center'; c.fillStyle = V.suave; c.font = `500 34px ${TX}`; c.fillText(`e mais ${mais} ${mais === 1 ? 'livro' : 'livros'}`, W / 2, fim + (post ? 44 : 60)); }
  if (num.length) {
    const cw = (W - 2 * 56) / num.length, f = num.length > 3 ? 84 : post ? 92 : 108; c.textAlign = 'center'; num.forEach((x, i) => { const px = 56 + (i + .5) * cw; let g = f; c.font = `600 ${g}px ${TI}`; while (c.measureText(x[0]).width > cw - 26) c.font = `600 ${--g}px ${TI}`; c.fillStyle = V.ouro; c.fillText(x[0], px, yNum - 54); c.fillStyle = V.suave; c.font = `500 ${num.length > 3 ? 30 : 34}px ${TX}`; c.fillText(x[1], px, yNum); });
    c.fillStyle = mistura(V.suave, .35); for (let i = 1; i < num.length; i++) c.fillRect(56 + i * cw - 1, yNum - 118, 2, 112);
  }
  if (cit) { c.textAlign = 'center'; c.fillStyle = V.tinta; c.font = `italic 400 ${cit.f}px ${TI}`; cit.ls.forEach((l, i) => c.fillText(l, W / 2, cit.y + cit.f + i * cit.f * 1.36)); c.fillStyle = V.suave; c.font = `500 30px ${TX}`; const lv = livros[citacao.id]; c.fillText(linhas(c, lv.titulo + (lv.autor ? ', ' + lv.autor : ''), W - 2 * M, 1)[0], W / 2, cit.y + cit.ls.length * cit.f * 1.36 + 44); }
  const fg = (await Promise.all((figuras || []).slice(0, 4).map(figura))).filter(Boolean), q = post ? 138 : 168, hx = Math.min(W / 2 - q * .5 - 14, caixaH.w / 2 + 6), hv = caixaH.a / 2 - q * .3;
  fg.forEach((i, n) => { const [sx, sy, g] = [[1, -1, .16], [-1, 1, -.18], [-1, -1, -.12], [1, 1, .2]][n]; c.save(); c.translate(W / 2 + sx * hx, hy + sy * hv); c.rotate(g); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 24; c.shadowOffsetY = 8; c.drawImage(i, -q / 2, -q / 2, q, q); c.restore(); });
  c.textAlign = 'center'; c.fillStyle = V.ouro; c.font = `600 32px ${TI}`; c.fillText('Livros para ler juntos, ' + ano, W / 2, pe);
  return cv;
}
