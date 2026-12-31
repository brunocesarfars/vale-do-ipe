// Ponte com o aplicativo Android (APK). No navegador comum, `nativo` é nulo e nada aqui é usado.
export const nativo = typeof window !== 'undefined' && window.Nativo && typeof window.Nativo.entrar === 'function' ? window.Nativo : null;
const espera = {}; let n = 0;
if (typeof window !== 'undefined') window.__nativo = (id, v, erro) => { const f = espera[id]; if (!f) return; delete espera[id]; if (erro) f.no(new Error(erro)); else f.ok(v); };
/** Chama uma função do Android que responde depois. */
export function pedeNativo(nome, ms, ...a) {
  return new Promise((ok, no) => {
    const id = 'p' + (++n); espera[id] = { ok, no };
    if (ms) setTimeout(() => { if (espera[id]) { delete espera[id]; no(new Error('tempo')); } }, ms);
    try { nativo[nome](id, ...a); } catch (e) { delete espera[id]; no(e); }
  });
}
/** Salvar arquivo: a pessoa escolhe a pasta, sem prazo. */
export const salvaNativo = (nome, tipo, txt) => new Promise((ok, no) => { espera.salvo = { ok, no }; nativo.salvar(nome, tipo, txt); });
export const convite = () => { try { return nativo ? nativo.convite() : ''; } catch (e) { return ''; } };
