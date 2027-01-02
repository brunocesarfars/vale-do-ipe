// Contas de leitura: páginas por dia, previsão, plano a dois e retrospectiva. Sem tela e sem rede.
import { dia, deDia } from './dados.js';
const D = 864e5;
export const soma = (s, n) => { const d = deDia(s); d.setDate(d.getDate() + n); return dia(d); };
export const entre = (a, b) => Math.round((deDia(b) - deDia(a)) / D);
/** Um dia guardado pode ser 1 (só marcou que leu) ou { s: { chave: { l: livro, p: páginas, min } } }. */
export function doDia(v, livro) {
  const r = { leu: !!v, p: 0, min: 0 }; const s = (v && v.s) || {};
  Object.keys(s).forEach(k => { if (livro && s[k].l !== livro) return; r.p += s[k].p || 0; r.min += s[k].min || 0; });
  r.p = Math.max(0, r.p); return r;
}
export function periodo(dias, ini, fim) {
  const r = { dias: 0, p: 0, min: 0 };
  Object.keys(dias || {}).forEach(d => { if (d < ini || d > fim) return; const x = doDia(dias[d]); r.dias++; r.p += x.p; r.min += x.min; });
  return r;
}
/** Página em que a pessoa está. null = não dá para saber (só marcou capítulo). */
export function ondeEsta(liv, m) {
  const t = liv.paginas; m = m || {};
  if (m.status === 'lido') return t || null;
  if (m.pagina > 0) return t ? Math.min(t, m.pagina) : m.pagina;
  if (typeof m.pct === 'number' && m.pct > 0) return t ? Math.round(t * m.pct / 100) : null;
  return m.capitulo ? null : 0;
}
/** Ritmo nas últimas três semanas. Só prevê depois de dois dias com páginas; nunca chuta. */
export function previsao(dias, livro, faltam, hoje) {
  hoje = hoje || dia(); const ini = soma(hoje, -20), com = []; let p = 0, min = 0, pm = 0;
  Object.keys(dias || {}).filter(d => d >= ini && d <= hoje).sort().forEach(d => {
    const x = doDia(dias[d], livro); if (x.p > 0) { com.push(d); p += x.p; }
    const s = (dias[d] && dias[d].s) || {}; Object.keys(s).forEach(k => { if (s[k].l === livro && s[k].min > 0 && s[k].p > 0) { min += s[k].min; pm += s[k].p; } });
  });
  const r = { minutos: min >= 15 && pm >= 5 && faltam > 0 ? Math.round(faltam * min / pm) : null };
  if (com.length < 2 || !(faltam > 0)) return r;
  const leuHoje = com[com.length - 1] === hoje, n = entre(com[0], hoje) + (leuHoje ? 1 : 0);
  r.porDia = p / n; const q = Math.ceil(faltam / r.porDia); if (q > 730) return r;
  r.data = soma(hoje, leuHoje ? q : q - 1); return r;
}
/** Situação de uma pessoa no plano: { ini, fim, de: { bruno, fran } }. */
export function noPlano(pl, liv, m, p, hoje) {
  hoje = hoje || dia(); const t = liv.paginas, pag = ondeEsta(liv, m);
  if ((m || {}).status === 'lido') return { tipo: 'terminou', pag: t };
  if (!t || pag == null) return { tipo: 'sem' };
  const falta = t - pag;
  // Quem começa depois divide o livro pelos dias que restam, sem dever os dias anteriores.
  const base = ((pl.de || {})[p]) || 0; if (!base && m && m.inicio > pl.ini && m.inicio <= pl.fim) pl = Object.assign({}, pl, { ini: m.inicio > hoje ? hoje : m.inicio });
  if (hoje < pl.ini) return { tipo: 'antes', pag, porDia: Math.ceil(falta / (entre(pl.ini, pl.fim) + 1)) };
  if (hoje > pl.fim) return { tipo: 'passou', pag, falta };
  const de = Math.min(t, ((pl.de || {})[p]) || 0), n = entre(pl.ini, pl.fim) + 1, i = entre(pl.ini, hoje) + 1, alvo = de + Math.ceil((t - de) * i / n);
  return { tipo: pag >= alvo ? 'emdia' : 'falta', pag, alvo, dif: pag - alvo, porDia: Math.ceil(falta / (n - i + 1)) };
}
export const horas = m => { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : ''); };
export const nivel = v => { if (!v) return 0; const p = doDia(v).p; return p > 50 ? 4 : p > 25 ? 3 : p > 10 ? 2 : 1; };
export const relogio = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
/** Os dias de uma pessoa com as páginas que faltam na soma. A primeira marcação de um livro não entra no dia, para não distorcer o ritmo;
 *  aqui, o que vai da página 1 até onde a pessoa está conta no dia em que ela começou. Livro sem data de início fica de fora. */
export function diasCheios(S, p) {
  const ds = Object.assign({}, (S.dias || {})[p]), ps = (S.pessoal || {})[p] || {}, liv = S.casa.livros || {}, ja = {};
  Object.keys(ds).forEach(d => { const s = (ds[d] && ds[d].s) || {}; Object.keys(s).forEach(k => { ja[s[k].l] = (ja[s[k].l] || 0) + (s[k].p || 0); }); });
  Object.keys(ps).forEach(id => { const m = ps[id], o = liv[id] && m.inicio ? ondeEsta(liv[id], m) : 0, f = (o || 0) - Math.max(0, ja[id] || 0); if (f > 0) { const d = ds[m.inicio]; ds[m.inicio] = { s: Object.assign({}, d && d.s, { ['i' + id]: { l: id, p: f } }) }; } });
  return ds;
}
/** O que aconteceu num mês (AAAA-MM), para uma ou duas pessoas. */
export function doMes(S, mes, quem) {
  const ini = mes + '-01', fim = mes + '-31', liv = S.casa.livros, r = { dias: 0, p: 0, min: 0, lidos: [], lendo: [], citacoes: [] }, ds = {}, t = {}, l = {};
  quem.forEach(p => {
    const dd = diasCheios(S, p), x = periodo(dd, ini, fim); r.p += x.p; r.min += x.min;
    Object.keys(dd).forEach(d => { if (d < ini || d > fim) return; ds[d] = 1; const s = (dd[d] && dd[d].s) || {}; Object.keys(s).forEach(k => { if (liv[s[k].l]) (l[s[k].l] = l[s[k].l] || {})[p] = 1; }); });
    const ps = (S.pessoal || {})[p] || {};
    Object.keys(ps).forEach(id => { if (!liv[id]) return; const m = ps[id]; if (m.status === 'lido' && (m.fim || '').slice(0, 7) === mes) (t[id] = t[id] || {})[p] = 1; else if (m.status === 'lendo' && (m.inicio || '').slice(0, 7) === mes) (l[id] = l[id] || {})[p] = 1; });
    const ns = (S.notas || {})[p] || {};
    Object.keys(ns).forEach(id => { if (liv[id]) Object.keys(ns[id] || {}).forEach(k => { const n = ns[id][k]; if (n && n.tipo === 'citacao' && n.ts && dia(n.ts).slice(0, 7) === mes) r.citacoes.push({ k, id, p, texto: n.texto }); }); });
  });
  const arr = (o, f) => Object.keys(o).filter(f).map(id => ({ id, quem: quem.filter(p => o[id][p]) }));
  r.lidos = arr(t, () => true); r.lendo = arr(l, id => !t[id]); r.dias = Object.keys(ds).length;
  r.vazio = !r.dias && !r.lidos.length && !r.lendo.length; return r;
}
export const NOMEMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
