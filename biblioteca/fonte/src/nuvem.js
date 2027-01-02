// Dados no aparelho + Firebase. Tudo grava primeiro no aparelho; a fila sobe quando houver internet.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, onAuthStateChanged, signOut } from 'firebase/auth';
import { getDatabase, ref, onValue, update, set, query, limitToLast, orderByKey, startAt, endAt, connectDatabaseEmulator, goOffline, goOnline, forceWebSockets } from 'firebase/database';
import { semente, outro, CAPAS_RUINS } from './dados.js';
import { nativo, pedeNativo } from './nativo.js';

const CFG = { apiKey: 'AIzaSyDjvXwqfwHSgEIxHiDKS3ATEH0-tmSmdAI', authDomain: 'biblioteca-bruno-e-fran.firebaseapp.com', projectId: 'biblioteca-bruno-e-fran', databaseURL: 'https://biblioteca-bruno-e-fran-default-rtdb.firebaseio.com', messagingSenderId: '879465585990', appId: '1:879465585990:web:31bf9eaaf24fe524745947' };
const RAIZ = 'biblioteca', K = 'biblioteca.v1.';
const lê = (k, d) => { try { const v = JSON.parse(localStorage.getItem(K + k)); return v == null ? d : v; } catch (e) { return d; } };
const guarda = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const clone = o => JSON.parse(JSON.stringify(o));
const vazio = () => ({ casa: semente(), pessoal: { bruno: { l01: { fav: true } }, fran: {} }, resenhas: {}, notas: {}, notasIdx: {}, historico: {}, dias: {}, pref: {} });

export const N = { eu: lê('eu', null), S: null, estado: 'local', aviso: '', fila: lê('fila', []), membro: lê('membro', false), conta: null };
let base = lê('base', null) || vazio();
// Quem abriu uma versão anterior recebe as capas e páginas que passaram a vir prontas.
if (!lê('membro', false)) { const sm = semente().livros, bl = base.casa.livros || {}; Object.keys(sm).forEach(i => { const c = bl[i]; if (c && CAPAS_RUINS.test(c.capa || '')) { delete c.capa; delete c.capas; if (c.isbn === '9788573118728') delete c.isbn; } if (bl[i] && bl[i].titulo === sm[i].titulo) ['capa', 'capas', 'isbn', 'paginas', 'fontePaginas'].forEach(k => { if (bl[i][k] == null && sm[i][k] != null && !(k === 'fontePaginas' && bl[i].paginas !== sm[i].paginas)) bl[i][k] = sm[i][k]; }); }); }
let mudou = () => {}, avisa = () => {};
export const aoMudar = (f, g) => { mudou = f; avisa = g; };

function poe(o, caminho, v) {
  const p = caminho.split('/'); let x = o;
  for (let i = 0; i < p.length - 1; i++) { if (x[p[i]] == null || typeof x[p[i]] !== 'object') { if (v == null) return; x[p[i]] = {}; } x = x[p[i]]; }
  const f = p[p.length - 1];
  if (v == null) delete x[f]; else x[f] = clone(v);
}
export const pega = (caminho, o) => caminho.split('/').reduce((a, k) => a == null ? undefined : a[k], o || N.S);
function monta() {
  const s = clone(base);
  Object.keys(vazio()).forEach(k => { if (!s[k]) s[k] = {}; });
  if (!s.casa.livros) s.casa.livros = {}; if (!s.casa.grupos) s.casa.grupos = {};
  N.fila.forEach(f => Object.keys(f.u).forEach(c => poe(s, c, f.u[c])));
  N.S = s;
}
monta();
let tSalva;
const salva = () => { clearTimeout(tSalva); tSalva = setTimeout(salvaJa, 250); };
function salvaJa() { clearTimeout(tSalva); if (!guarda('base', base)) avisa('A memória do aparelho está cheia. Exporte um backup.'); }
const salvaFila = () => { if (!guarda('fila', N.fila)) avisa('Não consegui guardar neste aparelho. A memória está cheia.'); };
if (typeof addEventListener === 'function') addEventListener('pagehide', salvaJa);

export const novoId = pre => (pre || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/** Grava vários caminhos de uma vez: {'casa/livros/l01/preco': 30}. `hist` vira linha no histórico. */
export function grava(u, hist) {
  u = Object.assign({}, u);
  if (hist && N.eu) u['historico/' + novoId('h')] = { quem: N.eu, livro: hist.livro || null, txt: hist.txt, ts: Date.now() };
  if (u && hist) Object.keys(u).forEach(k => { if (u[k] && u[k].livro === null) delete u[k].livro; });
  if (N.membro || N.estado !== 'local') { N.fila.push({ id: novoId('q'), u: clone(u) }); salvaFila(); }
  else { Object.keys(u).forEach(c => poe(base, c, u[c])); salva(); }
  monta(); mudou(); sobe();
}
export function escolheEu(p) { N.eu = p; guarda('eu', p); mudou(); }

/* ---------- Firebase ---------- */
let db = null, auth = null, escutas = {}, conectado = false, subindo = false, uid = null;
N.locais = lê('locais', null); N.caixa = {};
const R = c => ref(db, RAIZ + '/' + c);
const get = r => new Promise((ok, no) => onValue(r, ok, no, { onlyOnce: true }));
export function ligaNuvem() {
  try {
    const app = initializeApp(CFG, 'biblioteca');
    forceWebSockets(); db = getDatabase(app); // o caminho reserva do Firebase é lento demais para os arquivos
    if (__TESTE__) {
      const t = new URLSearchParams(location.search).get('uid') || sessionStorage.getItem('uid');
      sessionStorage.setItem('uid', t || '');
      connectDatabaseEmulator(db, '127.0.0.1', 5999, t ? { mockUserToken: { sub: t, user_id: t } } : {});
      if (t && !/login/.test(location.search)) entrou({ uid: t, email: t + '@teste' });
    } else {
      auth = getAuth(app); auth.languageCode = 'pt-BR';
      onAuthStateChanged(auth, u => u ? entrou(u) : saiu());
    }
    onValue(ref(db, '.info/connected'), s => { conectado = !!s.val(); if (N.membro) N.estado = conectado ? 'ligado' : 'offline'; mudou(); sobe(); });
  } catch (e) { N.aviso = 'Sincronização indisponível neste navegador.'; mudou(); }
}
export async function entrarGoogle() {
  if (nativo) {
    const t = await pedeNativo('entrar');
    if (__TESTE__) { await entrou({ uid: t, email: t + '@teste' }); return; }
    try { await signInWithCredential(auth, GoogleAuthProvider.credential(t)); await entrou(auth.currentUser); } catch (e) { throw new Error(/network/.test(e.code) ? 'Sem internet agora. Tente de novo quando voltar.' : 'O Google não deixou entrar (' + (e.code || e.message) + ').'); }
    return;
  }
  if (__TESTE__) return;
  try { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); await signInWithPopup(auth, p); }
  catch (e) {
    if (/popup-closed|cancelled/.test(e.code)) throw new Error('A janela do Google foi fechada antes de terminar.');
    if (/popup-blocked/.test(e.code)) throw new Error('O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo.');
    if (/network/.test(e.code)) throw new Error('Sem internet agora. Tente de novo quando voltar.');
    throw new Error('O Google não deixou entrar (' + (e.code || e.message) + ').');
  }
}
export async function sairGoogle() { desliga(); N.membro = false; guarda('membro', false); N.estado = 'local'; if (auth) await signOut(auth); mudou(); }
function saiu() { uid = null; N.conta = null; desliga(); if (N.membro) { N.estado = 'offline'; N.aviso = 'Entre de novo com o Google para voltar a sincronizar.'; } mudou(); }
const prazo = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('tempo')), ms))]);
async function entrou(u) {
  uid = u.uid; N.conta = u.email || 'conta Google'; N.aviso = ''; mudou();
  if (N.membro && N.eu) escuta();
  try {
    const s = await prazo(get(R('acesso')), 12000), a = s.val() || {};
    const p = a.bruno === uid ? 'bruno' : a.fran === uid ? 'fran' : null;
    if (p) vira(p); else if (N.membro) { N.membro = false; guarda('membro', false); N.estado = 'local'; mudou(); }
    else mudou();
  } catch (e) { if (N.membro && N.eu) { escuta(); } else { N.aviso = e.message === 'tempo' ? 'O banco de dados não respondeu. Confira a internet.' : ''; mudou(); } }
}
/** Primeira vez: confere o código da lista e prende esta conta à pessoa escolhida. */
export async function entraNaLista(codigo) {
  if (!uid) throw new Error('Entre com o Google primeiro.');
  const cod = codigo.trim().toUpperCase();
  try { await prazo(set(R('pedidos/' + uid), cod), 12000); }
  catch (e) { throw new Error(e.message === 'tempo' ? 'O banco de dados não respondeu. Confira a internet e tente de novo.' : 'Código recusado. Confira se digitou igual. Se o banco ainda não foi preparado no Firebase, ele recusa qualquer código.'); }
  try { await prazo(set(R('acesso/' + N.eu), uid), 12000); }
  catch (e) { throw new Error((N.eu === 'bruno' ? 'O Bruno' : 'A Fran') + ' já está ligado(a) a outra conta Google. Entre com aquela conta.'); }
  vira(N.eu);
}
function vira(p) {
  if (!N.membro) {
    // O que foi feito antes de ligar entra na fila para subir junto.
    N.locais = clone(base); guarda('locais', N.locais);
    base = vazio(); base.casa = clone(N.locais.casa); base.pessoal = { bruno: {}, fran: {} }; base.pessoal[p] = clone(N.locais.pessoal[p] || {});
    monta(); salvaJa();
  }
  N.eu = p; guarda('eu', p); N.membro = true; guarda('membro', true); N.aviso = '';
  N.estado = conectado ? 'ligado' : 'offline';
  escuta(); mudou(); sobe();
}
function desliga() { Object.keys(escutas).forEach(k => escutas[k]()); escutas = {}; N.arqPronto = N.enviaPronto = false; N.caixa = {}; }
/** O que o vigia de recados do Android precisa para perguntar ao banco com o aplicativo fechado. */
export const credencial = () => auth && auth.currentUser ? { chave: CFG.apiKey, db: CFG.databaseURL, renova: auth.currentUser.refreshToken } : null;
export const leva = (c, v) => prazo(set(R(c), v), 90000);
export const traz = c => prazo(get(R(c)), 90000).then(s => s.val());
function ouve(c, f, q) {
  if (escutas[c]) return;
  escutas[c] = onValue(q || R(c), s => { N.recebi = Date.now(); delete caidas[c]; f(s.val()); }, () => {
    // O banco encerrou esta escuta (login vencido, por exemplo). Sem religar, o aparelho pararia de receber novidades até ser reaberto.
    delete escutas[c]; if (/^(notas|resenhas)\//.test(c) && c.split('/')[1] !== N.eu) return;
    const n = caidas[c] = (caidas[c] || 0) + 1; setTimeout(async () => { if (!uid || !N.membro || escutas[c]) return; await renova(); ouve(c, f, q); }, Math.min(60000, 1500 * 2 ** n));
  });
}
const caidas = {};
const renova = async () => { try { if (auth && auth.currentUser) await auth.currentUser.getIdToken(true); } catch (e) {} };
/** Refaz a conexão e pede tudo de novo. Depois de um tempo em segundo plano, a conexão antiga costuma estar morta sem avisar. */
export function atualiza() { if (!db || !N.membro || !uid) return; goOffline(db); goOnline(db); escuta(); sobe(); }
let tRe;
const chegou = c => v => {
  if (v == null) poe(base, c, null); else poe(base, c, v);
  monta(); salva(); libera(); clearTimeout(tRe); tRe = setTimeout(mudou, 30);
};
function escuta() {
  if (!uid) return;
  const eu = N.eu, ela = outro(eu);
  ouve('casa', v => {
    if (!v || !v.grupos && !v.livros) {
      const s = clone((N.locais || base).casa); base.casa = s;
      N.fila.unshift({ id: novoId('q'), u: { casa: s } }); salvaFila(); monta(); sobe();
    } else { base.casa = v; }
    if (N.locais) {
      const l = N.locais, u = {}; N.locais = null;
      Object.keys(l.pessoal[eu] || {}).forEach(id => { u['pessoal/' + eu + '/' + id] = l.pessoal[eu][id]; });
      ['resenhas', 'notas', 'notasIdx', 'dias', 'pref'].forEach(k => { const x = l[k] && l[k][eu]; if (x) Object.keys(x).forEach(id => { u[k + '/' + eu + '/' + id] = x[id]; }); });
      Object.keys(l.historico || {}).forEach(h => { if (l.historico[h].quem === eu) u['historico/' + h] = l.historico[h]; });
      // Só sobe o que o banco ainda não tem, para não passar por cima do que já está lá.
      get(R('pessoal/' + eu)).then(s => {
        const ja = s.val() || {};
        Object.keys(u).forEach(c => { if (ja[c.split('/')[2]] && /^(pessoal|resenhas|notas|notasIdx)\//.test(c)) delete u[c]; });
        if (Object.keys(u).length) { N.fila.push({ id: novoId('q'), u }); salvaFila(); }
        guarda('locais', null); monta(); mudou(); sobe();
      }).catch(() => { N.locais = l; });
    }
    monta(); salva(); mudou();
  });
  [['pessoal/' + eu], ['pessoal/' + ela], ['resenhas/' + eu], ['notas/' + eu], ['notasIdx/' + eu], ['notasIdx/' + ela], ['pref/' + eu + '/lembrete'], ['pref/' + eu + '/capsula']].forEach(x => ouve(x[0], chegou(x[0])));
  // pref/<eu>/arqDados guarda os arquivos e é pesado: só a lista deles é acompanhada.
  ouve('pref/' + eu + '/arq', v => { chegou('pref/' + eu + '/arq')(v); N.arqPronto = true; });
  // dias/<pessoa> guarda os dias de leitura (chaves de data) e a caixa de envio de arquivos, que é pesada e fica fora desta consulta.
  [eu, ela].forEach(p => {
    ouve('dias/' + p, chegou('dias/' + p), query(R('dias/' + p), orderByKey(), startAt('0'), endAt('9\uf8ff')));
    ['envio', 'recebi'].forEach(k => ouve('dias/' + p + '/' + k, v => { N.caixa[p + k] = v || {}; clearTimeout(tRe); tRe = setTimeout(mudou, 30); }));
  });
  ouve('pref/' + eu + '/envia', v => { chegou('pref/' + eu + '/envia')(v); N.enviaPronto = true; });
  ouve('historico', chegou('historico'), query(R('historico'), orderByKey(), limitToLast(400)));
  libera();
}
/** Regra do spoiler, igual à do banco: só pede ao banco o que ele já deixaria ler. */
export const chegouLa = (meu, n) => !!meu && (meu.status === 'lido' || (n.pagina > 0 && meu.pagina >= n.pagina) || (!n.pagina && n.pct > 0 && meu.pct >= n.pct));
function libera() {
  if (!uid || !N.membro) return;
  const eu = N.eu, ela = outro(eu), meus = pega('pessoal/' + eu, base) || {}, dela = pega('pessoal/' + ela, base) || {}, idx = pega('notasIdx/' + ela, base) || {};
  Object.keys(N.S.casa.livros).forEach(id => {
    const c = 'resenhas/' + ela + '/' + id;
    if (meus[id] && meus[id].status === 'lido' && dela[id] && dela[id].status === 'lido') ouve(c, chegou(c));
    else if (escutas[c]) { escutas[c](); delete escutas[c]; poe(base, c, null); monta(); }
    else if (pega(c, base)) { poe(base, c, null); monta(); }
    Object.keys(idx[id] || {}).forEach(n => { const cn = 'notas/' + ela + '/' + id + '/' + n; if (chegouLa(meus[id], idx[id][n])) ouve(cn, chegou(cn)); });
  });
}
async function sobe() {
  if (subindo || !conectado || !uid || !N.membro || !N.fila.length) return;
  subindo = true;
  while (N.fila.length && conectado) {
    const f = N.fila[0], u = {};
    Object.keys(f.u).forEach(c => { u[c] = f.u[c]; });
    try {
      await prazo(update(ref(db, RAIZ), u), 20000);
      Object.keys(f.u).forEach(c => poe(base, c, f.u[c]));
      N.fila = N.fila.filter(x => x.id !== f.id);
    } catch (e) {
      if (/permission/i.test(e.code || e.message) && (f.neg || 0) < 2) { f.neg = (f.neg || 0) + 1; salvaFila(); await renova(); await new Promise(r => setTimeout(r, __TESTE__ ? 50 : 2000 * f.neg)); continue; }
      if (/permission/i.test(e.code || e.message)) { N.fila = N.fila.filter(x => x.id !== f.id); avisa('O banco recusou uma alteração e ela foi desfeita.'); }
      else break;
    }
    salvaFila(); salva(); monta(); mudou();
  }
  subindo = false; libera();
}
if (typeof addEventListener === 'function') { addEventListener('online', () => { if (db) { goOffline(db); goOnline(db); } sobe(); }); setInterval(sobe, 30000); }
if (typeof document !== 'undefined') { let saiuEm = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) saiuEm = Date.now(); else if (saiuEm && Date.now() - saiuEm > 15000) atualiza(); }); }
