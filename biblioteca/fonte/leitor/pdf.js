// PDF na aparência original: rola, amplia com os dois dedos, seleciona texto. E a versão em texto corrido.
import { linhas, repetidos, paragrafos, livroDeTexto } from './texto.js';
let lib = null;
const carrega = () => lib || (lib = import(new URL('leitor/pdf.js', document.baseURI).href).then(m => { m.GlobalWorkerOptions.workerSrc = new URL('leitor/pdf.worker.js', document.baseURI).href; return m; }, e => { lib = null; throw new Error('O leitor de PDF precisa de internet só na primeira vez.'); }));
export async function abrePdf(file, senha) {
  const L = await carrega();
  try { return { L, doc: await L.getDocument({ data: await file.arrayBuffer(), password: senha, isEvalSupported: false, enableXfa: false, useSystemFonts: false, standardFontDataUrl: new URL('leitor/fontes/', document.baseURI).href }).promise }; }
  catch (e) { const x = new Error(e.name === 'PasswordException' ? (senha ? 'Senha errada.' : 'Este PDF tem senha.') : 'Este PDF está danificado ou protegido e não abre.'); x.senha = e.name === 'PasswordException'; throw x; }
}
export async function sumarioPdf(doc) {
  const r = []; try { const o = await doc.getOutline(); const anda = async (l, n) => { for (const x of l || []) { let p = null; try { const d = typeof x.dest === 'string' ? await doc.getDestination(x.dest) : x.dest; if (d && d[0]) p = typeof d[0] === 'object' ? await doc.getPageIndex(d[0]) + 1 : d[0] + 1; } catch (e) {} if (p && x.title) r.push({ label: x.title.trim(), p, n }); if (n < 2) await anda(x.items, n + 1); } }; await anda(o, 0); } catch (e) {} return r;
}
const POR = 10;
export async function textoDoPdf(doc, meta, sumario) {
  const N = doc.numPages, cache = new Map(), pg = async n => { if (!cache.has(n)) cache.set(n, (async () => { const p = await doc.getPage(n); return linhas((await p.getTextContent()).items); })()); return cache.get(n); };
  const am = []; const q = Math.min(14, N); for (let i = 0; i < q; i++) am.push(await pg(1 + Math.floor(i * (N - 1) / Math.max(1, q - 1))));
  const letras = am.reduce((a, l) => a + l.reduce((b, x) => b + x.texto.length, 0), 0) / q; if (letras < 60) return null;
  const rep = repetidos(am), partes = []; for (let i = 1; i <= N; i += POR) { const a = i, b = Math.min(N, i + POR - 1); partes.push({ size: (b - a + 1) * 1500, html: async () => { const ls = []; for (let n = a; n <= b; n++) { ls.push(await pg(n)); cache.delete(n); } return paragrafos(ls, a, rep); } }); }
  const href = p => Math.floor((p - 1) / POR) + '#p' + p; return Object.assign(livroDeTexto({ titulo: meta.titulo, autor: meta.autor, partes, toc: sumario.map(s => ({ label: s.label, href: href(s.p), n: s.n })) }), { hrefDaPagina: href, porParte: POR });
}
export class VisorPdf {
  constructor(el, { L, doc }, on) {
    this.L = L; this.doc = doc; this.on = on; this.N = doc.numPages; this.z = 1; this.pg = []; this.feitas = new Map(); this.morto = false;
    this.el = el; el.className = 'lt-pdf'; el.innerHTML = '<div class="lt-tira"></div>'; this.tira = el.firstChild;
  }
  async abre(p) {
    const v = (await this.doc.getPage(1)).getViewport({ scale: 1 }); this.r0 = v.height / v.width;
    for (let i = 1; i <= this.N; i++) { const d = document.createElement('div'); d.className = 'lt-pg'; d.dataset.n = i; this.tira.appendChild(d); this.pg.push({ d, r: this.r0 }); }
    this.mede(); this.obs = new IntersectionObserver(l => l.forEach(x => { const n = +x.target.dataset.n; if (x.isIntersecting) this.pinta(n); else this.solta(n); }), { root: this.el, rootMargin: '120% 0px' }); this.pg.forEach(x => this.obs.observe(x.d));
    this.vai(p || 1); let t; this.el.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => this.avisa(), 120); }, { passive: true }); this.gestos();
    this.ro = new ResizeObserver(() => { if (this.W && Math.abs(this.el.clientWidth - this.W) > 2) { const o = this.onde(); this.mede(); this.refaz(); this.vai(o.pagina, o.dentro); } }); this.ro.observe(this.el); this.avisa();
  }
  mede() { this.W = this.el.clientWidth; const w = Math.round(this.W * this.z); this.tira.style.width = w + 'px'; this.pg.forEach(x => { x.d.style.height = Math.round(w * x.r) + 'px'; }); }
  async pinta(n) {
    if (this.morto || this.feitas.has(n)) return; const x = this.pg[n - 1], eu = {}; this.feitas.set(n, eu);
    try {
      const p = await this.doc.getPage(n); if (this.feitas.get(n) !== eu) return; const v0 = p.getViewport({ scale: 1 }), r = v0.height / v0.width, W = this.W * this.z;
      if (Math.abs(r - x.r) > .004) { const antes = x.d.offsetHeight, topo = x.d.offsetTop; x.r = r; x.d.style.height = Math.round(W * r) + 'px'; if (topo + antes < this.el.scrollTop) this.el.scrollTop += x.d.offsetHeight - antes; }
      const e = W / v0.width; let q = Math.min(window.devicePixelRatio || 1, 2.5); while (W * q * W * r * q > 9e6) q *= .85; const v = p.getViewport({ scale: e * q }), c = document.createElement('canvas'); c.width = Math.floor(v.width); c.height = Math.floor(v.height);
      eu.t = p.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: v }); await eu.t.promise; if (this.feitas.get(n) !== eu) return; x.d.textContent = ''; x.d.appendChild(c);
      const tl = document.createElement('div'); tl.className = 'textLayer'; tl.style.setProperty('--scale-factor', e); x.d.appendChild(tl); eu.tl = new this.L.TextLayer({ textContentSource: p.streamTextContent(), container: tl, viewport: p.getViewport({ scale: e }) }); await eu.tl.render();
    } catch (e) { if (this.feitas.get(n) === eu && e.name !== 'RenderingCancelledException' && e.name !== 'AbortException') { this.feitas.delete(n); x.d.textContent = 'Esta página não abriu.'; } }
  }
  solta(n) { const f = this.feitas.get(n); if (!f) return; this.feitas.delete(n); try { f.t && f.t.cancel(); f.tl && f.tl.cancel(); } catch (e) {} const d = this.pg[n - 1].d, c = d.querySelector('canvas'); if (c) c.width = c.height = 0; d.textContent = ''; }
  refaz() { [...this.feitas.keys()].forEach(n => this.solta(n)); this.pg.forEach(x => { this.obs.unobserve(x.d); this.obs.observe(x.d); }); }
  vai(p, dentro) { const x = this.pg[Math.max(1, Math.min(this.N, p)) - 1].d; this.el.scrollTop = x.offsetTop + (dentro || 0) * x.offsetHeight; }
  onde() { const y = this.el.scrollTop, m = y + this.el.clientHeight * .4; let a = 0, b = this.N - 1; while (a < b) { const k = (a + b + 1) >> 1; if (this.pg[k].d.offsetTop <= m) a = k; else b = k - 1; } const d = this.pg[a].d; return { pagina: a + 1, dentro: Math.max(0, (y - d.offsetTop) / d.offsetHeight), fim: y + this.el.clientHeight >= this.el.scrollHeight - 8 }; }
  avisa() { if (!this.morto) this.on.mudou(this.onde()); }
  passa(d) { this.el.scrollBy({ top: d * this.el.clientHeight * .88, behavior: 'smooth' }); }
  zoom(z, cx, cy) { z = Math.max(1, Math.min(5, z)); if (Math.abs(z - this.z) < .01) return; const k = z / this.z, x = this.el.scrollLeft + cx, y = this.el.scrollTop + cy; this.z = z; this.mede(); this.el.scrollLeft = x * k - cx; this.el.scrollTop = y * k - cy; this.refaz(); this.avisa(); }
  gestos() {
    let d0 = 0, c = null, k = 1, ult = 0, tx = 0, ty = 0, mexeu = false, tt; const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    this.el.addEventListener('touchstart', e => { if (e.touches.length === 2) { d0 = dist(e); k = 1; const b = this.el.getBoundingClientRect(); c = [(e.touches[0].clientX + e.touches[1].clientX) / 2 - b.left, (e.touches[0].clientY + e.touches[1].clientY) / 2 - b.top]; this.tira.style.transformOrigin = (this.el.scrollLeft + c[0]) + 'px ' + (this.el.scrollTop + c[1]) + 'px'; } }, { passive: true });
    this.el.addEventListener('touchmove', e => { if (d0 && e.touches.length === 2) { e.preventDefault(); k = Math.max(1 / this.z, Math.min(5 / this.z, dist(e) / d0)); this.tira.style.transform = `scale(${k})`; } }, { passive: false });
    const fim = () => { if (!d0) return; d0 = 0; this.tira.style.transform = ''; this.zoom(this.z * k, c[0], c[1]); ult = 0; }; this.el.addEventListener('touchend', fim); this.el.addEventListener('touchcancel', fim);
    this.el.addEventListener('pointerdown', e => { tx = e.clientX; ty = e.clientY; mexeu = false; }); this.el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - tx, e.clientY - ty) > 9) mexeu = true; });
    this.el.addEventListener('click', e => { if (mexeu || String(getSelection())) return; const n = Date.now(), b = this.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (n - ult < 300) { ult = 0; clearTimeout(tt); this.zoom(this.z > 1.2 ? 1 : 2, x, y); return; } ult = n; clearTimeout(tt); tt = setTimeout(() => this.on.toque(y / b.height), 300); });
  }
  fecha() { this.morto = true; if (this.obs) this.obs.disconnect(); if (this.ro) this.ro.disconnect(); [...this.feitas.keys()].forEach(n => this.solta(n)); this.el.textContent = ''; }
}
