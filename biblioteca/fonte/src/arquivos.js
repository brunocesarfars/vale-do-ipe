// Arquivos dos livros (PDF, EPUB...). Ficam no aparelho; aparelhos.js passa para os outros aparelhos da mesma pessoa.
let abrindo = null; export const ARQ = {};
function banco() {
  return abrindo || (abrindo = new Promise((ok, no) => {
    const p = indexedDB.open('biblioteca-arquivos', 1);
    p.onupgradeneeded = () => { p.result.createObjectStore('info'); p.result.createObjectStore('dados'); };
    p.onsuccess = () => ok(p.result); p.onerror = () => { abrindo = null; no(p.error); }; p.onblocked = () => no(new Error('ocupado'));
  }));
}
const faz = (modo, f) => banco().then(b => new Promise((ok, no) => { const t = b.transaction(['info', 'dados'], modo), r = f(t.objectStore('info'), t.objectStore('dados')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error('não guardou')); }));
export function carregaArquivos() {
  return faz('readonly', i => { const c = i.openCursor(); c.onsuccess = () => { const r = c.result; if (r) { ARQ[r.key] = r.value; r.continue(); } }; }).catch(() => {});
}
export async function guardaArquivo(id, arquivo, info) {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  const x = Object.assign({ nome: arquivo.name, tam: arquivo.size, em: Date.now() }, info), dados = new Blob([await arquivo.arrayBuffer()], { type: arquivo.type });
  await faz('readwrite', (i, d) => { d.put(dados, id); i.put(x, id); }); ARQ[id] = x;
}
export async function marcaArquivo(id, m) { const x = Object.assign({}, ARQ[id], m); await faz('readwrite', i => { i.put(x, id); }); ARQ[id] = x; }
export async function leArquivo(id) { const b = await faz('readonly', (i, d) => d.get(id)); if (!b) throw new Error('sumiu'); return new File([await b.arrayBuffer()], ARQ[id].nome, { type: b.type }); }
export async function apagaArquivo(id) { await faz('readwrite', (i, d) => { d.delete(id); i.delete(id); }); delete ARQ[id]; }
export const tamanho = n => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
let carga = null;
/** O leitor é grande; só entra quando alguém usa um arquivo. */
export function leitor() {
  if (window.Leitor) return Promise.resolve(window.Leitor);
  return carga || (carga = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'leitor/leitor.js'; s.onload = () => ok(window.Leitor); s.onerror = e => { e.stopPropagation && e.stopPropagation(); carga = null; s.remove(); no(new Error('O leitor precisa de internet só na primeira vez. Conecte e tente de novo.')); }; document.head.appendChild(s); }));
}
