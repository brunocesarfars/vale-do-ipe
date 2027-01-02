// Audiobook pelo YouTube: entende o link e fala com o player oficial. Sem tela.
/** Aceita qualquer formato de link do YouTube, mesmo no meio de um texto colado. */
export function leLink(t) {
  const m = String(t || '').match(/(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\/[^\s<>"']+/i); if (!m) return null; let u; try { u = new URL(/^https?:/i.test(m[0]) ? m[0] : 'https://' + m[0]); } catch (e) { return null; }
  if (!/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/i.test(u.hostname)) return null;
  const p = u.pathname.split('/').filter(Boolean), q = u.searchParams; let v = /youtu\.be$/i.test(u.hostname) ? p[0] : q.get('v') || (/^(embed|shorts|live|v)$/.test(p[0]) ? p[1] : ''); if (v === 'videoseries' || !/^[\w-]{11}$/.test(v || '')) v = '';
  // Listas que começam com RD são misturas geradas na hora; WL e LL são particulares.
  let l = q.get('list') || ''; if (!/^(PL|UU|OL|FL)[\w-]{10,60}$/.test(l)) l = ''; if (!v && !l) return null;
  const s = String(q.get('t') || q.get('start') || ''), k = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/), ini = k ? (+k[1] || 0) * 3600 + (+k[2] || 0) * 60 + (+k[3] || 0) : 0;
  const r = {}; if (v) r.v = v; if (l) r.l = l; if (ini) r.ini = ini; return r;
}
export const endereco = (a, i, s) => 'https://www.youtube.com/' + (a.v ? 'watch?v=' + a.v + (a.l ? '&list=' + a.l : '') + (s ? '&t=' + Math.floor(s) + 's' : '') : 'playlist?list=' + a.l);
export const tempo = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
export const ERROS = { 2: 'Este link do YouTube não está certo.', 5: 'O YouTube não conseguiu tocar este vídeo aqui.', 100: 'Este vídeo saiu do ar ou é particular.', 101: 'O YouTube não deixou tocar este vídeo aqui. O motivo aparece no quadro acima.', 150: 'O YouTube não deixou tocar este vídeo aqui. O motivo aparece no quadro acima.', 153: 'O YouTube não aceitou tocar dentro do aplicativo.' };
let api = null;
export const player = () => window.YT && window.YT.Player ? Promise.resolve(window.YT) : api || (api = new Promise((ok, no) => {
  const s = document.createElement('script'), t = setTimeout(() => falha(), 20000), falha = () => { clearTimeout(t); api = null; s.remove(); no(new Error('O audiobook precisa de internet. Confira a conexão e tente de novo.')); };
  window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(window.YT); }; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = e => { if (e && e.stopPropagation) e.stopPropagation(); falha(); }; document.head.appendChild(s);
}));
