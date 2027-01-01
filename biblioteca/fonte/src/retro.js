// Desenha a retrospectiva do mês como imagem para Stories ou post.
import { NOMES } from './dados.js';
import { NOMEMES, horas } from './leitura.js';
const TI = 'Literata, Georgia, serif', TX = 'Figtree, system-ui, sans-serif';
const V = { creme: '#F9F6EF', tinta: '#26241F', suave: '#6B665B', verde: '#1F4A38', ouro: '#B8934A', fio: '#E4DDCD' };
/* A capa só entra na imagem se o endereço dela permitir; por isso passa por um leitor de imagens. Sem ele, a capa é desenhada com o título. */
const carrega = url => new Promise(ok => {
  if (!/^https:/.test(url || '')) return ok(null);
  const i = new Image(), t = setTimeout(() => ok(null), 9000); i.crossOrigin = 'anonymous';
  i.onload = () => { clearTimeout(t); ok(i.naturalWidth > 60 ? i : null); }; i.onerror = () => { clearTimeout(t); ok(null); };
  i.src = 'https://wsrv.nl/?w=600&output=jpg&url=' + encodeURIComponent(url);
});
function linhas(c, txt, larg, max) {
  const r = []; let l = '';
  String(txt).replace(/\s+/g, ' ').trim().split(' ').forEach(p => { const n = l ? l + ' ' + p : p; if (l && c.measureText(n).width > larg) { r.push(l); l = p; } else l = n; });
  if (l) r.push(l);
  if (r.length > max) { r.length = max; while (r[max - 1].length > 1 && c.measureText(r[max - 1] + '…').width > larg) r[max - 1] = r[max - 1].replace(/\s*\S$/, ''); r[max - 1] = r[max - 1].replace(/[\s,;.]+$/, '') + '…'; }
  return r;
}
function desenhaCapa(c, img, liv, x, y, w, a) {
  c.save(); c.shadowColor = 'rgba(38,36,31,.3)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.fillStyle = '#2D5745'; c.fillRect(x, y, w, a); c.restore();
  if (img) { const e = Math.max(w / img.naturalWidth, a / img.naturalHeight), sw = w / e, sh = a / e; c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, a); return; }
  c.fillStyle = V.verde; c.fillRect(x, y, w * .07, a); c.fillStyle = '#F5ECD8'; c.textAlign = 'left'; const f = Math.round(w * .115); c.font = `550 ${f}px ${TI}`;
  linhas(c, liv.titulo, w * .76, 6).forEach((l, i) => c.fillText(l, x + w * .15, y + w * .2 + i * f * 1.25));
}
export async function desenha({ mes, r, livros, quem, citacao, post }) {
  const W = 1080, H = post ? 1350 : 1920, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = W; cv.height = H;
  try { await Promise.all([`600 40px Literata`, `italic 400 40px Literata`, `600 40px Figtree`].map(f => document.fonts.load(f, 'ção'))); } catch (e) {}
  const base = r.lidos.length ? r.lidos : r.lendo, max = post ? 3 : citacao ? 3 : 6, mostra = base.slice(0, base.length > 3 && max === 6 ? 6 : 3);
  const imgs = await Promise.all(mostra.map(x => carrega(livros[x.id].capa)));
  c.fillStyle = V.creme; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
  const M = 90, [ano, me] = mes.split('-'); let y = post ? 120 : 300;
  c.textAlign = 'left'; c.fillStyle = V.verde; c.font = `600 38px ${TX}`; c.fillText(quem.length > 1 ? 'O que Bruno e Fran leram em' : 'O que ' + NOMES[quem[0]] + ' leu em', M, y);
  y += post ? 112 : 132; c.fillStyle = V.tinta; c.font = `600 ${post ? 112 : 132}px ${TI}`; const nm = NOMEMES[me - 1]; c.fillText(nm, M - 5, y); const lw = c.measureText(nm).width; c.fillStyle = V.suave; c.font = `400 ${post ? 54 : 62}px ${TI}`; c.fillText(ano, M + lw + 22, y);
  // estante
  const fil = mostra.length > 3 ? [mostra.slice(0, 3), mostra.slice(3)] : [mostra], dois = fil.length > 1, w = dois ? 228 : mostra.length === 1 ? (post ? 250 : 330) : post ? 236 : 272, a = w * 1.5, gap = mostra.length > 2 ? (W - 2 * M - 3 * w) / 2 : 50; let n = 0;
  y += post ? 56 : 84;
  fil.forEach(f => {
    f.forEach((x, i) => { const px = M + i * (w + gap), k = n++; desenhaCapa(c, imgs[k], livros[x.id], px, y, w, a); });
    c.fillStyle = V.ouro; c.fillRect(M - 30, y + a, W - 2 * M + 60, 12);
    c.fillStyle = V.suave; c.textAlign = 'left'; c.font = `500 30px ${TX}`; f.forEach((x, i) => { const px = M + i * (w + gap), t = (r.lidos.length ? '' : 'lendo: ') + (x.quem.length > 1 ? 'os dois' : NOMES[x.quem[0]]); if (quem.length > 1 || !r.lidos.length) c.fillText(t, px, y + a + 56); });
    y += a + (dois ? 104 : 96);
  });
  if (!mostra.length) y += 10;
  if (base.length > mostra.length) { const q = base.length - mostra.length; c.fillText(`e mais ${q} ${q === 1 ? 'livro' : 'livros'}`, M, y + 10); y += 52; }
  // números
  const num = [[r.lidos.length, r.lidos.length === 1 ? 'livro lido' : 'livros lidos'], [r.p, r.p === 1 ? 'página' : 'páginas'], [r.dias, r.dias === 1 ? 'dia de leitura' : 'dias de leitura']].filter(x => x[0] > 0).map(x => [x[0].toLocaleString('pt-BR'), x[1]]); if (r.min >= 1 && num.length < 4) num.push([horas(r.min), 'no cronômetro']);
  if (num.length) { const cw = (W - 2 * M) / Math.max(2, num.length); y += post ? 62 : 84; num.forEach((x, i) => { c.fillStyle = V.verde; c.font = `600 ${num.length > 3 ? 62 : 78}px ${TI}`; c.fillText(x[0], M + i * cw, y); c.fillStyle = V.suave; c.font = `500 ${num.length > 3 ? 27 : 31}px ${TX}`; c.fillText(x[1], M + i * cw, y + 46); }); y += 46; }
  // citação: diminui a letra até caber
  const pe = post ? H - 70 : H - 270;
  if (citacao) {
    y += post ? 56 : 84; const alt = pe - 60 - y - 56; let f = post ? 42 : 52, ls;
    for (;; f -= 2) { c.font = `italic 400 ${f}px ${TI}`; ls = linhas(c, '“' + citacao.texto.replace(/^[“"]+|[”"]+$/g, '') + '”', W - 2 * M, 99); if (ls.length * f * 1.4 <= alt || f <= 32) break; }
    ls = linhas(c, '“' + citacao.texto.replace(/^[“"]+|[”"]+$/g, '') + '”', W - 2 * M, Math.max(1, Math.floor(alt / (f * 1.4))));
    c.fillStyle = V.tinta; ls.forEach((l, i) => c.fillText(l, M, y + f + i * f * 1.4)); y += f + ls.length * f * 1.4;
    c.fillStyle = V.suave; c.font = `500 30px ${TX}`; const lv = livros[citacao.id]; c.fillText(linhas(c, lv.titulo + ', ' + lv.autor, W - 2 * M, 1)[0], M, y + 8);
  }
  c.fillStyle = V.ouro; c.font = `600 30px ${TI}`; c.fillText('Livros para ler juntos', M, pe);
  return cv;
}
