// Audiobooks em arquivo (MP3, M4B...). Ficam só no aparelho em que foram escolhidos; o ponto de cada pessoa é que passa de um para o outro.
export const AUD = {}; let abrindo = null; const MB = 1048576, PED = 4 * MB;
const banco = () => abrindo || (abrindo = new Promise((ok, no) => { const p = indexedDB.open('biblioteca-audios', 1); p.onupgradeneeded = () => { p.result.createObjectStore('info'); p.result.createObjectStore('partes'); }; p.onsuccess = () => ok(p.result); p.onerror = () => { abrindo = null; no(p.error); }; }));
const faz = (modo, f) => banco().then(b => new Promise((ok, no) => { const t = b.transaction(['info', 'partes'], modo), r = f(t.objectStore('info'), t.objectStore('partes')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error('não guardou')); }));
export const carregaAudios = () => faz('readonly', i => { const c = i.openCursor(); c.onsuccess = () => { const r = c.result; if (r) { AUD[r.key] = r.value; r.continue(); } }; }).catch(() => {});
export const ehAudio = f => /^audio\//.test(f.type || '') || /\.(mp3|m4a|m4b|aac|ogg|oga|opus|wav|flac)$/i.test(f.name || '');
const mime = f => /^audio\//.test(f.type || '') ? f.type : /\.(m4a|m4b|aac)$/i.test(f.name) ? 'audio/mp4' : /\.(ogg|oga|opus)$/i.test(f.name) ? 'audio/ogg' : /\.wav$/i.test(f.name) ? 'audio/wav' : /\.flac$/i.test(f.name) ? 'audio/flac' : 'audio/mpeg';
/** Copia em pedaços para não encher a memória com arquivos grandes. */
export async function guardaAudios(id, fs, k, anda) {
  fs = fs.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true, sensitivity: 'base' })); const total = fs.reduce((s, f) => s + f.size, 0); let foi = 0;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); const e = navigator.storage && await navigator.storage.estimate(); if (e && e.quota && e.quota - e.usage < total * 1.1) throw new Error('espaco'); } catch (e) { if (e.message === 'espaco') throw new Error('Não cabe neste aparelho. Libere espaço e tente de novo.'); }
  await apagaAudios(id);
  try {
    for (let n = 0; n < fs.length; n++) { const f = fs[n], ps = []; for (let i = 0; i < f.size; i += PED) { ps.push(new Blob([await f.slice(i, i + PED).arrayBuffer()])); foi += Math.min(PED, f.size - i); anda(foi / total); } const b = new Blob(ps, { type: mime(f) }); await faz('readwrite', (i, p) => { p.put(b, id + '/' + n); }); }
    const x = { k, tam: total, partes: fs.map(f => ({ nome: f.name, tam: f.size })) }; await faz('readwrite', i => { i.put(x, id); }); AUD[id] = x; return x;
  } catch (e) { await faz('readwrite', (i, p) => { p.delete(IDBKeyRange.bound(id + '/', id + '/\uffff')); }).catch(() => {}); throw new Error(/quota/i.test(e.name + e.message) ? 'Não cabe neste aparelho. Libere espaço e tente de novo.' : 'Não consegui copiar o áudio. Tente de novo.'); }
}
export async function apagaAudios(id) { await faz('readwrite', (i, p) => { i.delete(id); p.delete(IDBKeyRange.bound(id + '/', id + '/\uffff')); }); delete AUD[id]; }
/** Mesmos comandos do player do YouTube, tocando os arquivos do aparelho. */
export function tocadorArquivo(caixa, id, ini, ev) {
  const info = AUD[id], n = info.partes.length, a = document.createElement('audio'); let i = Math.min(ini.i || 0, n - 1), url = '', vez = 0, vel = 1, querIr = ini.s || 0, morto = false, troca = false; a.preload = 'auto'; caixa.appendChild(a);
  const manda = d => { if (!morto) ev.onStateChange({ data: d }); }, mal = () => { if (!morto) ev.onError({ data: 'arq' }); };
  async function poe(k, s, toca) { const v = ++vez; troca = true; i = k; querIr = s; try { const b = await faz('readonly', (x, p) => p.get(id + '/' + k)); if (v !== vez || morto) return; if (!b) return mal(); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); a.src = url; a.playbackRate = a.defaultPlaybackRate = vel; if (toca) a.play().catch(() => {}); } catch (e) { mal(); } }
  a.onloadedmetadata = () => { if (querIr > 0) a.currentTime = Math.min(querIr, Math.max(0, (a.duration || 1e9) - 1)); querIr = 0; troca = false; };
  a.onplaying = () => manda(1); a.onpause = () => { if (!troca && !a.ended) manda(2); }; a.onended = () => { if (i < n - 1) poe(i + 1, 0, true); else manda(0); }; a.onerror = () => { if (a.getAttribute('src')) mal(); };
  poe(i, querIr, false).then(() => { if (!morto) ev.onReady(); });
  return { playVideo: () => a.play().catch(() => {}), pauseVideo: () => a.pause(), seekTo: s => { if (troca) querIr = s; else a.currentTime = s; }, getCurrentTime: () => troca ? querIr : a.currentTime, getDuration: () => isFinite(a.duration) ? a.duration || 0 : 0, setPlaybackRate: r => { vel = r; a.playbackRate = a.defaultPlaybackRate = r; }, getPlaylist: () => info.partes, getPlaylistIndex: () => i, nextVideo: () => { if (i < n - 1) poe(i + 1, 0, true); }, previousVideo: () => { if (i) poe(i - 1, 0, true); }, getVideoData: () => ({ title: n > 1 ? info.partes[i].nome.replace(/\.[^.]+$/, '') : '' }), destroy: () => { morto = true; vez++; a.pause(); a.removeAttribute('src'); a.load(); a.remove(); if (url) URL.revokeObjectURL(url); } };
}
