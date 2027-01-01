// Fotos: escolher, recortar, ler o texto de uma página e guardar o álbum da leitura.
import { N, leva, traz } from './nuvem.js';
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = e => { if (e && e.stopPropagation) e.stopPropagation(); s.remove(); no(new Error('Isso precisa de internet só na primeira vez. Conecte e tente de novo.')); }; document.head.appendChild(s); });
let peca = null;
const recortador = () => window.Cropper ? Promise.resolve() : peca || (peca = (() => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'pecas/cropper.min.css'; document.head.appendChild(l); return script('pecas/cropper.min.js').catch(e => { peca = null; throw e; }); })());
/** Abre a câmera ou a galeria. Devolve a imagem já girada certo e de tamanho razoável. */
export function escolheFoto() {
  return new Promise((ok, no) => {
    const v = document.getElementById('fotoin'); if (v) v.remove(); const e = document.createElement('input'); e.type = 'file'; e.accept = 'image/*'; e.id = 'fotoin'; e.hidden = true; document.body.appendChild(e);
    e.onchange = async () => { const f = e.files[0]; e.remove(); if (!f) return; try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close(); ok(c.toDataURL('image/jpeg', .92)); } catch (x) { no(new Error('Esse arquivo não é uma foto que eu consiga abrir.')); } };
    e.click();
  });
}
/** Liga o recorte na imagem. `prop` nulo deixa o corte livre. */
export async function ligaRecorte(img, prop) { await recortador(); return new Promise(ok => { const c = new window.Cropper(img, { aspectRatio: prop || NaN, viewMode: 1, dragMode: 'move', autoCropArea: prop ? .9 : .96, background: false, guides: false, center: false, toggleDragModeOnDblclick: false, ready: () => ok(c) }); }); }
/* ---------- texto da página ---------- */
let leitorT = null;
async function obreiro(aviso) {
  if (leitorT) return leitorT; if (!window.Tesseract) await script('ocr/tesseract.min.js'); const b = u => new URL('ocr/' + u, document.baseURI).href;
  const w = await window.Tesseract.createWorker('por', 1, { workerPath: b('worker.min.js'), corePath: b('tesseract-core-simd-lstm.wasm.js'), langPath: b('').replace(/\/$/, ''), workerBlobURL: false, gzip: true, logger: m => { if (aviso && m.status === 'recognizing text') aviso(Math.round(m.progress * 100)); }, errorHandler: () => {} }); return leitorT = w;
}
/* Tira a sombra da página: cada ponto é comparado com o claro em volta dele. */
function clareia(c) {
  const w = c.width, a = c.height, x = c.getContext('2d'), d = x.getImageData(0, 0, w, a), p = document.createElement('canvas'), pw = Math.max(1, w >> 5), pa = Math.max(1, a >> 5); p.width = pw; p.height = pa; const q = p.getContext('2d', { willReadFrequently: true });
  const cinza = new Float32Array(w * a); for (let i = 0; i < cinza.length; i++) cinza[i] = d.data[i * 4] * .3 + d.data[i * 4 + 1] * .59 + d.data[i * 4 + 2] * .11;
  const fundo = new Float32Array(pw * pa); for (let y = 0; y < pa; y++) for (let z = 0; z < pw; z++) { let m = 0; for (let j = y * 32; j < Math.min(a, y * 32 + 32); j += 2) for (let i = z * 32; i < Math.min(w, z * 32 + 32); i += 2) { const v = cinza[j * w + i]; if (v > m) m = v; } fundo[y * pw + z] = m; }
  const im = q.createImageData(pw, pa); for (let i = 0; i < fundo.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = fundo[i]; im.data[i * 4 + 3] = 255; } q.putImageData(im, 0, 0); const g = document.createElement('canvas'); g.width = w; g.height = a; const gx = g.getContext('2d', { willReadFrequently: true }); gx.imageSmoothingQuality = 'high'; gx.drawImage(p, 0, 0, w, a); const f = gx.getImageData(0, 0, w, a).data;
  for (let i = 0; i < cinza.length; i++) { const v = Math.min(255, cinza[i] / Math.max(40, f[i * 4]) * 250); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; } x.putImageData(d, 0, 0); return c;
}
export const arrumaTexto = t => t.replace(/\r/g, '').replace(/[|¦]/g, '').replace(/([a-zà-ÿ])[-‐­]\n+([a-zà-ÿ])/g, '$1$2').split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim()).filter(p => /[a-zà-ÿ]{2}/i.test(p)).join('\n\n');
export async function textoDaFoto(canvas, aviso) { const w = await obreiro(aviso), r = await w.recognize(clareia(canvas)); return arrumaTexto(r.data.text || ''); }
/* ---------- álbum ---------- */
// O índice fica em casa/album; a imagem em dias/<pessoa>/fotos/<livro>, que só é buscada quando alguém abre.
let abrindo = null; const banco = () => abrindo || (abrindo = new Promise((ok, no) => { const p = indexedDB.open('biblioteca-fotos', 1); p.onupgradeneeded = () => p.result.createObjectStore('f'); p.onsuccess = () => ok(p.result); p.onerror = () => { abrindo = null; no(p.error); }; }));
const faz = (m, f) => banco().then(b => new Promise((ok, no) => { const t = b.transaction('f', m), r = f(t.objectStore('f')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }));
export const FOTO = {}; const indo = {};
export async function guardaFoto(p, l, em, url) { FOTO[p + l] = { em, url }; await faz('readwrite', s => s.put({ em, url, sobe: 1 }, p + '/' + l)); sobeFotos(); }
/** Foto do álbum, do aparelho ou da nuvem. Chama `pronto` quando ela chega. */
export function foto(p, l, em, pronto) {
  const k = p + l, a = FOTO[k]; if (a && a.em === em) return a.url; if (indo[k] && Date.now() - indo[k] < 20000) return ''; indo[k] = Date.now();
  (async () => { let x = await faz('readonly', s => s.get(p + '/' + l)).catch(() => null); if (!x || x.em !== em) { const u = await traz('dias/' + p + '/fotos/' + l); if (typeof u !== 'string' || !/^data:image\/jpeg;base64,[\w+/=]+$/.test(u)) return; x = { em, url: u }; faz('readwrite', s => s.put(x, p + '/' + l)).catch(() => {}); } FOTO[k] = { em, url: x.url }; delete indo[k]; pronto(); })().catch(() => {}); return '';
}
let subindo = false;
export async function sobeFotos() {
  if (subindo || !N.membro || N.estado !== 'ligado') return; subindo = true;
  try { const ks = await faz('readonly', s => s.getAllKeys()); for (const k of ks) { const [p, l] = k.split('/'); if (p !== N.eu) continue; const x = await faz('readonly', s => s.get(k)); if (!x || !x.sobe) continue; await leva('dias/' + p + '/fotos/' + l, x.url); const y = await faz('readonly', s => s.get(k)); if (y && y.em === x.em) await faz('readwrite', s => s.put({ em: x.em, url: x.url }, k)); } } catch (e) {} subindo = false;
}
export async function tiraFoto(l) { delete FOTO[N.eu + l]; await faz('readwrite', s => s.delete(N.eu + '/' + l)).catch(() => {}); if (N.membro) leva('dias/' + N.eu + '/fotos/' + l, null).catch(() => {}); }
setInterval(sobeFotos, 30000);
