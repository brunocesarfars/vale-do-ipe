// Passa os arquivos dos livros entre os aparelhos da mesma pessoa (celular e tablet).
// Vai em pedaços para pref/<pessoa>, a parte do banco que só a própria conta lê.
// Envio para o outro: caixa de passagem em dias/<pessoa>/envio. Quem recebe guarda a cópia e avisa; quem enviou esvazia a caixa.
import { N, grava, pega, leva, traz } from './nuvem.js';
import { outro, NOMES } from './dados.js';
import { ARQ, guardaArquivo, leArquivo, apagaArquivo, marcaArquivo } from './arquivos.js';
const PED = 240 * 1024, MB = 1048576, LIM = 100 * MB, TOTAL = 300 * MB, SEMPERGUNTA = 15 * MB;
const K = 'biblioteca.v1.', le = k => { try { return JSON.parse(localStorage.getItem(K + k)); } catch (e) { return null; } }, poe = (k, v) => { try { v == null ? localStorage.removeItem(K + k) : localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} };
export const PASSA = {}; // livro -> { t: 'sobe' | 'baixa' | 'espera' | 'grande' | 'cheio' | 'erro', p }
const pedido = {}; let girando = false, denovo = false, muda = () => {}, avisa = () => {}, falhas = 0, tentar = 0;
export const ligado = () => !le('semarq');
export const ligaPassa = v => { poe('semarq', v ? null : 1); gira(); };
const lista = () => pega('pref/' + N.eu + '/arq') || {};
/** O arquivo está nos meus aparelhos, mas não neste? */
const caixa = (p, k) => N.caixa[p + k] || {}, pronta = () => N.enviaPronto && ['envio', 'recebi'].every(k => N.caixa[N.eu + k] && N.caixa[outro(N.eu) + k]);
const env = () => pega('pref/' + N.eu + '/envia') || {};
export const enviaTudo = () => !!env().tudo;
/** Este arquivo deve ir para o outro? O que veio dele não volta. */
export const querEnviar = id => { const e = env(), v = (e.livro || {})[id]; return !(ARQ[id] || {}).de && (v === 's' || v !== 'n' && !!e.tudo); };
export const marcaEnvio = (id, v) => { const u = {}; u['pref/' + N.eu + '/envia/' + (id ? 'livro/' + id : 'tudo')] = id ? (v ? 's' : 'n') : v || null; grava(u); tentar = 0; gira(); };
/** O outro mandou e ainda não chegou aqui. */
const vindo = id => { const c = caixa(outro(N.eu), 'envio')[id], r = caixa(N.eu, 'recebi')[id] || 0, x = ARQ[id] || lista()[id]; return N.membro && pronta() && c && c.em > r && !(x && x.em && !x.de) ? c : null; };
export const veioDoOutro = id => !propria(id) && !!vindo(id);
export const naNuvem = id => propria(id) || vindo(id);
export function situacaoEnvio(id) {
  const x = ARQ[id], ela = outro(N.eu), q = (ela === 'fran' ? 'a ' : 'o ') + NOMES[ela], Q = q[0].toUpperCase() + q.slice(1), s = PASSA['>' + id];
  if (!x || !N.membro) return ''; if (x.de) return 'Este arquivo veio ' + (ela === 'fran' ? 'da Fran.' : 'do Bruno.');
  if ((caixa(ela, 'recebi')[id] || 0) >= x.em) return Q + ' já recebeu este arquivo.';
  if (!querEnviar(id)) return '';
  if (s && s.t === 'sobe') return 'Enviando para ' + q + ', ' + Math.round(s.p * 100) + '%';
  if (s && s.t === 'grande') return 'Passa de 100 MB, então não dá para enviar por aqui.';
  if (s && s.t === 'cheio') return 'Espera ' + q + ' receber os outros arquivos para ir este.';
  if (s && s.t === 'espera') return 'Arquivo grande: vai para ' + q + ' quando houver Wi-Fi.';
  if (s && s.t === 'erro') return 'Não consegui enviar agora. Tento de novo sozinho.';
  return (caixa(N.eu, 'envio')[id] || {}).em === x.em ? 'Enviado. Chega quando ' + q + ' abrir o aplicativo.' : 'Vai para ' + q + ' quando houver internet.';
}
export const recusa = id => { const c = vindo(id); if (caixa(N.eu, 'envio')[id]) esvazia(id).catch(() => {}); return c ? leva('dias/' + N.eu + '/recebi/' + id, c.em).catch(() => {}) : Promise.resolve(); };
const propria = id => { const c = lista()[id]; return N.membro && c && c.em && !(ARQ[id] && ARQ[id].em >= c.em) ? c : null; };
const movel = () => { const c = navigator.connection; return !!c && (c.type === 'cellular' || !!c.saveData); };
const meu = x => !x.dono || x.dono === N.eu;
const diz = (id, t, p) => { const a = PASSA[id]; if (t) PASSA[id] = { t, p: p || 0 }; else delete PASSA[id]; if ((a && a.t) !== t) muda(); else if (t) document.querySelectorAll('[data-passa="' + id + '"]').forEach(e => { e.textContent = id[0] === '>' ? situacaoEnvio(id.slice(1)) : situacao(id); }); };
export function situacao(id) {
  const s = PASSA[id], x = ARQ[id], pc = s ? Math.round(s.p * 100) + '%' : '';
  if (s && s.t === 'sobe') return 'Enviando para os seus outros aparelhos, ' + pc;
  if (s && s.t === 'baixa') return (veioDoOutro(id) ? 'Recebendo ' + (N.eu === 'bruno' ? 'da Fran, ' : 'do Bruno, ') : 'Baixando do seu outro aparelho, ') + pc;
  if (s && s.t === 'espera') return x ? 'Arquivo grande: vai para os seus outros aparelhos quando houver Wi-Fi.' : 'Arquivo grande: baixa sozinho quando houver Wi-Fi.';
  if (s && s.t === 'grande') return 'Passa de 100 MB, então fica só neste aparelho. Guarde o arquivo também no outro.';
  if (s && s.t === 'cheio') return 'Seus arquivos já ocupam 300 MB na nuvem, então este fica só aqui. Remova algum de todos os aparelhos para abrir espaço.';
  if (s && s.t === 'erro') return 'Não consegui passar agora. Tento de novo sozinho.';
  if (x && x.nuvem && lista()[id] && lista()[id].em === x.em) return 'Já está nos seus outros aparelhos ligados à sua conta.';
  return !N.membro ? 'Fica só neste aparelho até você entrar com o Google.' : !ligado() ? 'Fica só neste aparelho.' : 'Vai para os seus outros aparelhos quando houver internet.';
}
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const bin = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
const dados = (eu, id, em) => 'pref/' + eu + '/arqDados/' + id + (em ? '/' + em : '');

async function envia(id) {
  const eu = N.eu, x = ARQ[id], em = x.em, f = await leArquivo(id), n = Math.ceil(f.size / PED), a = le('subindo.' + id), antes = lista()[id];
  for (let i = a && a.em === em ? a.i : 0; i < n; i++) {
    if (!ARQ[id] || ARQ[id].em !== em || N.eu !== eu || !ligado()) return;
    diz(id, 'sobe', i / n); await leva(dados(eu, id, em) + '/' + i, await b64(f.slice(i * PED, (i + 1) * PED))); poe('subindo.' + id, { em, i: i + 1 });
  }
  if (!ARQ[id] || ARQ[id].em !== em || N.eu !== eu) return;
  const u = {}; u['pref/' + eu + '/arq/' + id] = { nome: x.nome, tam: f.size, tipo: x.tipo, paginas: x.paginas || null, mime: f.type || null, em, n }; if (x.de) u['pref/' + eu + '/arq/' + id].de = x.de;
  if (!u['pref/' + eu + '/arq/' + id].paginas) delete u['pref/' + eu + '/arq/' + id].paginas; if (!f.type) delete u['pref/' + eu + '/arq/' + id].mime;
  if (antes && antes.em && antes.em !== em) u[dados(eu, id, antes.em)] = null;
  grava(u); await marcaArquivo(id, { nuvem: true, dono: eu }); poe('subindo.' + id, null);
}
async function recebe(id, c) {
  const eu = N.eu, ps = [];
  for (let i = 0; i < c.n; i++) {
    if (N.eu !== eu || !ligado() && !pedido[id] || (lista()[id] || {}).em !== c.em) return;
    diz(id, 'baixa', i / c.n); const s = await traz(dados(eu, id, c.em) + '/' + i); if (typeof s !== 'string') throw new Error('pedaço faltando'); ps.push(bin(s));
  }
  const f = new File(ps, c.nome, { type: c.mime || '' }); if (f.size !== c.tam) throw new Error('tamanho diferente');
  await guardaArquivo(id, f, { tipo: c.tipo, paginas: c.paginas || null, em: c.em, nuvem: true, dono: eu, de: c.de || null }); delete pedido[id];
}
const caixaDados = (p, id, em) => 'dias/' + p + '/envioDados/' + id + (em ? '/' + em : '');
async function esvazia(id) { await leva('dias/' + N.eu + '/envio/' + id, null); await leva(caixaDados(N.eu, id), null); poe('enviando.' + id, null); }
async function manda(id) {
  const eu = N.eu, x = ARQ[id], em = x.em, f = await leArquivo(id), n = Math.ceil(f.size / PED), a = le('enviando.' + id), segue = () => ARQ[id] && ARQ[id].em === em && N.eu === eu && querEnviar(id);
  if (!(a && a.em === em)) await leva(caixaDados(eu, id), null);
  for (let i = a && a.em === em ? a.i : 0; i < n; i++) { if (!segue()) return; diz('>' + id, 'sobe', i / n); await leva(caixaDados(eu, id, em) + '/' + i, await b64(f.slice(i * PED, (i + 1) * PED))); poe('enviando.' + id, { em, i: i + 1 }); }
  if (!segue()) return; const o = { nome: x.nome, tam: f.size, tipo: x.tipo, em, n }; if (x.paginas) o.paginas = x.paginas; if (f.type) o.mime = f.type;
  await leva('dias/' + eu + '/envio/' + id, o); poe('enviando.' + id, null);
}
async function pegaDoOutro(id, c) {
  const eu = N.eu, ela = outro(eu), ps = [];
  for (let i = 0; i < c.n; i++) { if (N.eu !== eu || (caixa(ela, 'envio')[id] || {}).em !== c.em) return; diz(id, 'baixa', i / c.n); const s = await traz(caixaDados(ela, id, c.em) + '/' + i); if (typeof s !== 'string') throw new Error('pedaço faltando'); ps.push(bin(s)); }
  const f = new File(ps, c.nome, { type: c.mime || '' }); if (f.size !== c.tam) throw new Error('tamanho diferente');
  await guardaArquivo(id, f, { tipo: c.tipo, paginas: c.paginas || null, em: c.em, de: ela, dono: eu }); delete pedido[id];
  await leva('dias/' + eu + '/recebi/' + id, c.em); avisa(id, ela); denovo = true;
}
async function passaParaOutro(livros, faz) {
  if (!pronta()) return; const eu = N.eu, ela = outro(eu), minha = caixa(eu, 'envio');
  for (const id of Object.keys(minha)) if (!livros[id] || (caixa(ela, 'recebi')[id] || 0) >= minha[id].em || ARQ[id] && !querEnviar(id)) await faz('>' + id, () => esvazia(id));
  for (const id of Object.keys(ARQ)) {
    const x = ARQ[id], k = '>' + id; if (!x || !meu(x) || !livros[id] || !querEnviar(id) || (caixa(ela, 'recebi')[id] || 0) >= x.em || (caixa(eu, 'envio')[id] || {}).em === x.em) continue;
    const usado = Object.keys(caixa(eu, 'envio')).reduce((s, i) => s + (i !== id && caixa(eu, 'envio')[i].tam || 0), 0);
    if (x.tam > LIM) diz(k, 'grande'); else if (usado + x.tam > LIM) diz(k, 'cheio'); else if (x.tam > SEMPERGUNTA && movel()) diz(k, 'espera'); else await faz(k, () => manda(id));
  }
  for (const id of Object.keys(caixa(ela, 'envio'))) {
    const c = caixa(ela, 'envio')[id], x = ARQ[id] || lista()[id]; if (!livros[id] || c.em <= (caixa(eu, 'recebi')[id] || 0)) continue;
    // Quem já tem arquivo próprio do livro fica com o seu.
    if (x && x.em && !x.de) { await leva('dias/' + eu + '/recebi/' + id, c.em).catch(() => {}); continue; }
    if (!pedido[id] && c.tam > SEMPERGUNTA && movel()) diz(id, 'espera'); else await faz(id, () => pegaDoOutro(id, c));
  }
}
/** Uma volta: sobe o que falta na nuvem, baixa o que falta aqui. Um arquivo de cada vez. */
export async function gira() {
  if (girando) { denovo = true; return; } if (!N.membro || N.estado !== 'ligado' || !N.arqPronto || Date.now() < tentar) return;
  girando = true; denovo = false; Object.keys(PASSA).forEach(k => { if (PASSA[k].t === 'erro') delete PASSA[k]; }); let deu = false, mal = false; const livros = N.S.casa.livros || {};
  const faz = async (id, f) => { try { await f(); deu = true; diz(id, null); } catch (e) { mal = true; console.warn('arquivo', id, e && e.message); diz(id, 'erro'); } };
  for (const id of Object.keys(ARQ)) {
    const x = ARQ[id], c = lista()[id]; if (!x || !meu(x) || !livros[id]) continue;
    if (c && c.fora && x.nuvem && c.fora >= x.em) { await faz(id, () => apagaArquivo(id)); continue; }
    if (!ligado() || c && c.em >= x.em) { if (PASSA[id]) diz(id, null); continue; }
    const usado = Object.keys(lista()).reduce((s, k) => s + (k !== id && lista()[k].tam || 0), 0);
    if (x.tam > LIM) diz(id, 'grande'); else if (usado + x.tam > TOTAL) diz(id, 'cheio'); else if (x.tam > SEMPERGUNTA && movel()) diz(id, 'espera'); else await faz(id, () => envia(id));
  }
  for (const id of Object.keys(lista())) {
    const c = propria(id); if (!c || !livros[id]) continue;
    if (!pedido[id] && (!ligado() || le('naoquero.' + id) === c.em)) continue;
    if (!pedido[id] && c.tam > SEMPERGUNTA && movel()) diz(id, 'espera'); else await faz(id, () => recebe(id, c));
  }
  try { await passaParaOutro(livros, faz); } catch (e) { mal = true; console.warn('arquivo', e && e.message); }
  falhas = mal ? falhas + 1 : 0; if (mal) { tentar = Date.now() + Math.min(6e5, 15000 * falhas); setTimeout(gira, Math.min(6e5, 15000 * falhas) + 50); }
  girando = false; if (deu) muda(); if (denovo && !mal) gira();
}
export function baixaJa(id) { pedido[id] = 1; poe('naoquero.' + id, null); tentar = 0; diz(id, 'baixa', 0); gira(); }
export async function tiraDaqui(id) { const c = lista()[id]; await apagaArquivo(id); poe('subindo.' + id, null); if (c && c.em) poe('naoquero.' + id, c.em); diz(id, null); }
/** Caminhos que tiram o arquivo de todos os aparelhos da pessoa. */
export const foraDeTodos = id => { const u = {}; if (lista()[id]) { u['pref/' + N.eu + '/arq/' + id] = { fora: Date.now() }; u[dados(N.eu, id)] = null; } return u; };
export function comecaPassar(f, g) { muda = f; avisa = g; setInterval(gira, 20000); addEventListener('online', () => { tentar = 0; gira(); }); if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', gira); setTimeout(gira, 1500); }
