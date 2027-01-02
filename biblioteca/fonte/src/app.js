import { NOMES, STATUS, CASA, META, outro, norm, porcento, dia, deDia, fmtDia, ritmo, sequencia, loja, isbn13, real, csv, parecenca, distancia } from './dados.js';
import { atualiza, N, pega, grava, novoId, escolheEu, aoMudar, ligaNuvem, entrarGoogle, sairGoogle, entraNaLista, chegouLa, credencial } from './nuvem.js';
import { nativo, pedeNativo, salvaNativo, convite } from './nativo.js';
import { diasCheios, soma, entre, doDia, periodo, previsao, noPlano, ondeEsta, horas, nivel, relogio, doMes, NOMEMES } from './leitura.js';
import { desenha as desenhaRetro, TEMAS as RTEMAS, FIGURAS } from './retro.js';
import { escolheFoto, ligaRecorte, textoDaFoto, foto, guardaFoto, tiraFoto, sobeFotos } from './fotos.js';
import { leLink, endereco, tempo, ERROS, player } from './ouvir.js';
import { AUD, carregaAudios, guardaAudios, apagaAudios, tocadorArquivo, ehAudio } from './audios.js';
import { CORES, conquistas, perguntas, significado, capsulaAberta } from './extras.js';
import { IC } from './icones.js';
import { ARQ, carregaArquivos, guardaArquivo, leArquivo, apagaArquivo, tamanho, leitor } from './arquivos.js';
import { PASSA, gira, naNuvem, situacao, situacaoEnvio, querEnviar, marcaEnvio, enviaTudo, veioDoOutro, recusa, baixaJa, tiraDaqui, foraDeTodos, comecaPassar, ligado as passaLigado, ligaPassa } from './aparelhos.js';
import { porIsbn, procura, pesquisa, lerLoja, boas } from './busca.js';

const $ = s => document.querySelector(s), app = $('#app');
const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ic = (n, c) => `<svg class="ic ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const estrela = c => `<svg class="ic est ${c ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg>`;
const lsv = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('biblioteca.v1.' + k)); localStorage.setItem('biblioteca.v1.' + k, JSON.stringify(v)); } catch (e) { return null; } };

const F = { q: '', st: '', pessoa: '', grupo: '', sub: '', tag: '', por: '' };
let rec = lsv('rec') || {}, folha = null, ocup = {}, tToast;
export function toast(t, ms) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tToast); tToast = setTimeout(() => { e.className = ''; }, ms || 3600); }

/* ---------- atalhos de dados ---------- */
const livros = () => N.S.casa.livros, liv = id => livros()[id], pes = (p, id) => pega('pessoal/' + p + '/' + id) || {};
const porOrdem = o => Object.keys(o || {}).sort((a, b) => (o[a].ordem || 0) - (o[b].ordem || 0) || (a < b ? -1 : 1));
const grupos = () => N.S.casa.grupos, fila = () => { const f = N.S.casa.fila; return (Array.isArray(f) ? f : Object.keys(f || {}).map(k => f[k])).filter(id => id && liv(id)); };
const lidos = p => Object.keys(livros()).filter(id => pes(p, id).status === 'lido');
const tags = () => { const t = {}; Object.keys(livros()).forEach(i => (liv(i).tags || []).forEach(x => { t[x] = 1; })); return Object.keys(t).sort((a, b) => a.localeCompare(b, 'pt')); };
const loc = l => { const g = grupos()[l.grupo]; return g ? { g: l.grupo, s: g.subs && g.subs[l.sub] ? l.sub : '' } : { g: '', s: '' }; };
const nomeLocal = l => { const x = loc(l); return x.g ? grupos()[x.g].nome + (x.s ? ', ' + grupos()[x.g].subs[x.s].nome : '') : 'Sem grupo'; };

/* ---------- peças ---------- */
function capa(l, cls) {
  return `<span class="capa ${cls || ''}">${l.capa ? `<img src="${h(l.capa)}" alt="Capa de ${h(l.titulo)}" loading="lazy" referrerpolicy="no-referrer" data-capa>` : ''}<span class="semcapa"><b>${h(l.titulo)}</b><i>sem capa ainda</i></span></span>`;
}
function barra(p, id) {
  const l = liv(id), x = pes(p, id), n = porcento(l, x), st = x.status || 'nao';
  const txt = st === 'lido' ? `<strong class="lido">lido ✓</strong>` : n == null ? (x.capitulo ? 'cap. ' + h(x.capitulo) : 'pág. ' + h(x.pagina)) : n > 0 ? n + '%' + (st !== 'lendo' && st !== 'nao' ? ', ' + STATUS[st] : '') : STATUS[st];
  return `<span class="linha ${p}"><span class="quem">${NOMES[p]}</span><span class="txt">${txt}</span><span class="bar" role="img" aria-label="${NOMES[p]}: ${n == null ? 'sem porcentagem' : n + '%'}"><i style="width:${n || 0}%"></i></span></span>`;
}
const perfil = p => (N.S.casa.perfil || {})[p] || {}, ANO = String(Math.max(2027, new Date().getFullYear()));
/* A estante é dos dois. A lista do ano é de cada um: pessoal/<pessoa>/<livro>/anos/<ano> guarda a posição, e só o dono muda a sua. */
const naLista = (p, id) => (pes(p, id).anos || {})[ANO], listaAno = p => Object.keys(livros()).filter(id => naLista(p, id)).sort((a, b) => naLista(p, a) - naLista(p, b) || (a < b ? -1 : 1));
const feitos = p => listaAno(p).filter(id => pes(p, id).status === 'lido'), metaDe = p => listaAno(p).length, foraDaLista = p => lidos(p).filter(id => !naLista(p, id) && (pes(p, id).fim || '').slice(0, 4) === ANO).length;
const placar = p => metaDe(p) ? `${feitos(p).length} de ${metaDe(p)} lidos` : 'lista ainda vazia';
function guardaLista(ids, txt) { const u = {}; listaAno(N.eu).forEach(i => { if (ids.indexOf(i) < 0) u['pessoal/' + N.eu + '/' + i + '/anos/' + ANO] = null; }); ids.forEach((i, n) => { if (naLista(N.eu, i) !== n + 1) u['pessoal/' + N.eu + '/' + i + '/anos/' + ANO] = n + 1; }); if (Object.keys(u).length) grava(u, txt); }
const montaLista = () => escolheLivros({ t: 'Minha lista de ' + ANO, ids: Object.keys(livros()), varios: 'Guardar', livre: true, m: listaAno(N.eu), nota: i => naLista(outro(N.eu), i) && 'na lista ' + DE[outro(N.eu)], usa: v => { guardaLista(v); toast(v.length ? (v.length === 1 ? 'Lista com 1 livro.' : 'Lista com ' + v.length + ' livros.') : 'Sua lista ficou vazia.'); mexeu(); } });
/* Quem pôs o livro na estante. Os que entraram antes disso saem do histórico. */
let hRef, hMapa = {};
const quemPos = id => { const l = liv(id); if (l.por) return l.por; if (hRef !== N.S.historico) { hRef = N.S.historico; hMapa = {}; Object.keys(hRef).forEach(k => { const x = hRef[k]; if (x && x.livro && x.txt === 'adicionou o livro') hMapa[x.livro] = x; }); } return hMapa[id] && hMapa[id].quem; };
const postoPor = id => { const q = quemPos(id), em = liv(id).em || (hMapa[id] || {}).ts; return q ? 'Adicionado ' + (q === 'fran' ? 'pela Fran' : 'pelo Bruno') + (em ? ' em ' + fmtDia(dia(em)) : '') : 'Da lista inicial de vocês'; };
/* A foto entra por uma folha de estilo só, para não repetir a imagem em cada bolinha. */
const elFotos = document.createElement('style'); document.head.appendChild(elFotos); let fotosAnt = '';
function fotosPerfil() { const t = ['bruno', 'fran'].map(p => { const f = perfil(p).foto; return /^data:image\/jpeg;base64,[\w+/=]+$/.test(f || '') ? `.av.${p}{background:center/cover url(${f});color:#0000;text-shadow:none}` : ''; }).join(''); if (t !== fotosAnt) elFotos.textContent = fotosAnt = t; }
const avatar = (p, c) => `<span class="av ${p} ${c || ''}" aria-hidden="true">${NOMES[p][0]}</span>`;
function cartao(id) {
  const l = liv(id), prox = fila()[0] === id, fv = ['bruno', 'fran'].filter(p => pes(p, id).fav);
  return `<button class="livro" data-a="abre" data-v="${id}"><span class="cx">${capa(l)}${prox ? `<span class="selo">${ic('marca')}próximo</span>` : ''}${ARQ[id] ? `<span class="sarq" role="img" aria-label="Arquivo neste aparelho">${ic('aberto')}</span>` : naNuvem(id) ? `<span class="sarq" role="img" aria-label="Arquivo no seu outro aparelho">${ic('nuvem')}</span>` : ''}${fv.length ? `<span class="fv" role="img" aria-label="Favorito: ${fv.map(p => NOMES[p]).join(' e ')}">${estrela(1)}</span>` : ''}</span><span class="corpo"><span class="tit">${h(l.titulo)}</span><span class="aut">${h(l.autor)}</span>${quemPos(id) ? `<span class="quemp">${avatar(quemPos(id), 'mi')}${NOMES[quemPos(id)]} pôs na estante</span>` : ''}
  ${barra('bruno', id)}${barra('fran', id)}
  <span class="chips">${naLista(N.eu, id) ? `<span class="chip ouro">sua lista</span>` : ''}<span class="chip">${l.casa === 'comprado' ? 'comprado' : 'desejado'}</span>${l.paginas ? `<span class="chip">${l.paginas} pág.</span>` : ''}${(l.tags || []).slice(0, 3).map(t => `<span class="chip">${h(t)}</span>`).join('')}</span></span></button>`;
}
function passa(id) {
  const l = liv(id), x = loc(l), q = norm(F.q);
  if (q && norm(l.titulo + ' ' + l.autor).indexOf(q) < 0) return false;
  if (F.grupo && (F.grupo === '-' ? x.g : x.g !== F.grupo)) return false;
  if (F.sub && x.s !== F.sub) return false;
  if (F.tag && (l.tags || []).indexOf(F.tag) < 0) return false;
  if (F.por && quemPos(id) !== F.por) return false;
  if (F.st === 'desejado' || F.st === 'comprado') return (l.casa || 'desejado') === F.st && (!F.pessoa || (pes(F.pessoa, id).status || 'nao') !== 'nao');
  if (F.st === 'fav') return (F.pessoa ? [F.pessoa] : ['bruno', 'fran']).some(p => pes(p, id).fav);
  if (F.st) return (F.pessoa ? [F.pessoa] : ['bruno', 'fran']).some(p => (pes(p, id).status || 'nao') === F.st);
  if (F.pessoa) return (pes(F.pessoa, id).status || 'nao') !== 'nao';
  return true;
}
/* A meta como estante: cada livro terminado vira uma lombada. */
function prateleira(p) {
  const n = feitos(p).length, alt = [82, 94, 74, 100, 88, 78, 96, 84, 92, 72, 98, 86];
  let s = ''; for (let i = 0; i < Math.min(60, metaDe(p)); i++) s += `<i class="${i < n ? 'on l' + (i * 5 + (p === 'fran' ? 2 : 0)) % 6 : ''}" style="height:${alt[(i * 5 + (p === 'fran' ? 3 : 0)) % 12]}%"></i>`;
  return `<span class="prat" role="img" aria-label="${NOMES[p]}: ${placar(p)}">${s}</span>`;
}
function textoRitmo(p) {
  if (!metaDe(p)) return p === N.eu ? 'escolha os livros que você quer ler em ' + ANO : NOMES[p] + ' ainda não montou a lista';
  const r = ritmo(feitos(p).map(id => pes(p, id).fim || ''), metaDe(p));
  return { pronto: 'meta cumprida', antes: 'a meta começa a contar em 01/01/2027', sem: 'o ritmo aparece quando terminar o primeiro livro de 2027' }[r.tipo] || 'nesse ritmo, termina em ' + r.data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}
function lembrete() {
  if (!N.eu || !(N.S.pref[N.eu] || {}).lembrete) return '';
  const lendo = Object.keys(livros()).filter(i => pes(N.eu, i).status === 'lendo'); if (!lendo.length) return '';
  const d = Object.keys(N.S.dias[N.eu] || {}).sort().pop(), q = d ? Math.round((deDia(dia()) - deDia(d)) / 864e5) : 99;
  if (q < 2 || lsv('lemb') === dia()) return '';
  return `<div class="faixa"><p>${d ? 'Faz ' + q + ' dias que você não registra leitura.' : 'Que tal registrar a leitura de hoje?'} <b>${h(liv(lendo[0]).titulo)}</b> está esperando.</p><button class="b leve" data-a="lemb">Agora não</button><button class="b" data-a="abre" data-v="${lendo[0]}">Abrir</button></div>`;
}
function ligacao() {
  if (N.estado === 'ligado') return N.fila.length ? 'Sincronizando' : 'Sincronizado';
  if (N.estado === 'offline') return N.fila.length ? 'Sem conexão, ' + N.fila.length + ' para enviar' : 'Sem conexão';
  return 'Só neste celular';
}

/* ---------- plano a dois, cronômetro e novidades ---------- */
const DE = { bruno: 'do Bruno', fran: 'da Fran' };
const pag = n => n + (n === 1 ? ' página' : ' páginas');
const plano = () => { const p = N.S.casa.plano; return p && p.livro && liv(p.livro) && p.ini && p.fim ? p : null; };
/* Começou: marcou situação, página ou porcentagem, ou tem leitura registrada deste livro. */
const comecou = (p, id) => { const m = pes(p, id), d = N.S.dias[p] || {}; return !!(m.status && m.status !== 'nao' || m.pagina > 0 || m.pct > 0 || m.capitulo || Object.keys(d).some(k => { const x = d[k] && d[k].s; return x && Object.keys(x).some(y => x[y] && x[y].l === id); })); };
const lendoOutro = (p, id) => Object.keys(livros()).filter(i => i !== id && pes(p, i).status === 'lendo').sort((a, b) => String(pes(p, b).inicio || '').localeCompare(String(pes(p, a).inicio || '')))[0];
function linhaPlano(p) {
  const pl = plano(), l = liv(pl.livro), m = pes(p, pl.livro);
  if (!comecou(p, pl.livro)) { const o = lendoOutro(p, pl.livro); return `<div class="linha ${p}"><span class="quem">${NOMES[p]}</span><span class="txt">ainda não começou</span>${o ? `<small class="lo">Lendo agora: ${h(liv(o).titulo)}</small>` : ''}</div>`; }
  const x = noPlano(pl, l, m, p), n = porcento(l, m) || 0, al = x.alvo ? Math.min(100, x.alvo / l.paginas * 100) : 0;
  const onde = x.tipo === 'terminou' ? 'terminou o livro' : x.tipo === 'sem' ? (l.paginas ? 'falta marcar a página' : 'falta o total de páginas do livro') : x.pag ? 'está na página ' + x.pag : 'página ainda não marcada';
  const meta = { antes: `Vão ser ${x.porDia} por dia`, passou: `Faltam ${pag(x.falta)}`, emdia: x.dif > 0 ? `Em dia, com ${pag(x.dif)} de folga` : 'Em dia', falta: `Meta de hoje: chegar à página ${x.alvo}` }[x.tipo];
  return `<div class="linha ${p}"><span class="quem">${NOMES[p]}</span><span class="txt ${x.tipo === 'terminou' ? 'bom' : ''}">${onde}</span><span class="bar" role="img" aria-label="${NOMES[p]}: ${n}%">${al && al < 100 ? `<em style="left:${al}%"></em>` : ''}<i style="width:${n}%"></i></span>${meta ? `<small class="lo ${x.tipo === 'emdia' ? 'bom' : ''}">${meta}</small>` : ''}</div>`;
}
function frente() {
  const pl = plano(), l = liv(pl.livro), b = ondeEsta(l, pes('bruno', pl.livro)), f = ondeEsta(l, pes('fran', pl.livro));
  const cb = comecou('bruno', pl.livro), cf = comecou('fran', pl.livro);
  if (!cb && !cf) { const x = noPlano(pl, l, {}, 'bruno'); return x.alvo ? 'Para terminar no prazo, hoje vão até a página ' + x.alvo + '.' : ''; }
  if (!cb || !cf || !b || !f) return ''; if (b === f) return b === l.paginas ? 'Vocês terminaram juntos.' : 'Vocês estão na mesma página.';
  return (b > f ? 'Bruno' : 'Fran') + ' está ' + pag(Math.abs(b - f)) + ' à frente.';
}
function cartaoPlano() {
  const pl = plano(); if (!pl) return ''; const l = liv(pl.livro), h0 = dia(), r = entre(h0, pl.fim), os2 = ['bruno', 'fran'].every(p => pes(p, pl.livro).status === 'lido');
  const q = os2 ? 'Os dois terminaram' : h0 < pl.ini ? 'Começa em ' + fmtDia(pl.ini) : r < 0 ? 'O prazo era ' + fmtDia(pl.fim) : r === 0 ? 'Termina hoje' : 'Até ' + fmtDia(pl.fim) + ', ' + (r === 1 ? 'falta 1 dia' : 'faltam ' + r + ' dias');
  return `<section class="plano"><button class="pcab" data-a="abre" data-v="${pl.livro}">${capa(l, 'm')}<span><span class="pt1">${ic('juntos')}Lendo juntos</span><b class="tit">${h(l.titulo)}</b><small>${q}</small></span></button>${linhaPlano('bruno')}${linhaPlano('fran')}<div class="prod"><p class="det">${frente()}</p>${os2 ? `<button class="b" data-a="xplano">${ic('trofeu')}Concluir plano</button>` : `<button class="b leve" data-a="plano">${ic('alvo')}Ajustar plano</button>`}</div></section>`;
}
const crono = () => { const c = lsv('crono'); return c && c.quem === N.eu && liv(c.l) ? c : null; };
const corrido = c => c.ac + (c.ini ? Date.now() - c.ini : 0);
/* Mini barra de leitura: fica acima do menu de baixo enquanto o cronômetro está ligado. */
function mini(c) {
  const l = liv(c.l); return `<div class="mini"><button class="mcab" data-a="leitura">${capa(l, 'n')}<span><b>${h(l.titulo)}</b><small>${c.ini ? 'Lendo agora' : 'Em pausa'}</small></span><span class="rel" data-rel>${relogio(corrido(c))}</span></button><button class="bic" data-a="pausa" aria-label="${c.ini ? 'Pausar' : 'Continuar'}">${ic(c.ini ? 'pausa' : 'toca', 'ch')}</button></div>`;
}
setInterval(() => { const c = crono(); if (!c || !c.ini) return; const ms = corrido(c); document.querySelectorAll('[data-rel]').forEach(e => { e.textContent = relogio(ms); }); const a = $('[data-anel]'); if (a) a.style.strokeDashoffset = 100 - ms / 600 % 100; }, 1000);
/* Novidades: o que o outro escreveu, já passou pela trava de spoiler e ainda não foi visto neste celular. */
if (!lsv('desde')) lsv('desde', Date.now());
function visiveis(id) { const o = outro(N.eu), i = pega('notasIdx/' + o + '/' + id) || {}, m = pes(N.eu, id); return Object.keys(i).filter(k => chegouLa(m, i[k])).map(k => [k, i[k]]); }
const novas = id => { const v = lsv('visto') || {}, d = lsv('desde') || 0; return visiveis(id).filter(x => (x[1].ts || 0) > d && !v[x[0]]).map(x => x[0]); };
function viu(id) { const n = liv(id) ? novas(id) : []; if (!n.length) return; const v = lsv('visto') || {}; n.forEach(k => { v[k] = 1; }); lsv('visto', v); }
const abertos = () => lsv('bilhetes') || {}, fechado = (p, x, k) => x.tipo === 'bilhete' && p !== N.eu && !abertos()[k];
function faixaNovas() {
  const o = outro(N.eu), l = Object.keys(livros()).map(id => [id, novas(id).length]).filter(x => x[1]); if (!l.length) return ''; const [id, n] = l[0];
  return `<div class="faixa">${avatar(o)}<p><b>${NOMES[o]}</b> ${novas(id).some(k => ((pega('notasIdx/' + o + '/' + id) || {})[k] || {}).b) ? 'deixou um bilhete para você em' : 'escreveu em'} <b>${h(liv(id).titulo)}</b>${n > 1 ? ', ' + n + ' mensagens novas' : ''}${l.length > 1 ? ` e em mais ${l.length - 1} ${l.length === 2 ? 'livro' : 'livros'}` : ''}.</p><button class="b" data-a="conversa" data-v="${id}">Ler</button></div>`;
}
/* O outro pôs um livro na estante nos últimos dias. */
function faixaLivro() {
  const o = outro(N.eu), v = lsv('livv') || {}, l = Object.keys(livros()).filter(i => liv(i).por === o && liv(i).em > Math.max(lsv('desde') || 0, Date.now() - 12096e5) && !v[i]).sort((a, b) => liv(b).em - liv(a).em); if (!l.length) return '';
  return `<div class="faixa">${avatar(o)}<p><b>${NOMES[o]}</b> pôs <b>${h(liv(l[0]).titulo)}</b>${l.length > 1 ? ` e mais ${l.length - 1}` : ''} na estante.</p><button class="b" data-a="vernovo" data-v="${l.join('|')}">Ver</button></div>`;
}
/* Soma páginas ao dia de hoje sem apagar o que já foi registrado. */
function somaPag(u, id, n) { const c = 'dias/' + N.eu + '/' + dia(), a = pega(c + '/s/m' + id) || {}; if (!n) return; delete u[c]; u[c + '/s/m' + id] = { l: id, p: (a.p || 0) + n }; }
function textoPrev(p, id) {
  const l = liv(id), m = pes(p, id), o = ondeEsta(l, m); if (m.status !== 'lendo' || !l.paginas || o == null) return '';
  const r = previsao(N.S.dias[p], id, l.paginas - o), t = r.minutos ? ', cerca de ' + horas(r.minutos) + ' de leitura' : '';
  return r.data ? `No ritmo de ${Math.max(1, Math.round(r.porDia))} por dia, termina em ${fmtDia(r.data)}${t}.` : p === N.eu ? 'A previsão de término aparece depois de dois dias com páginas marcadas.' : '';
}

/* ---------- telas ---------- */
let aba = 'inicio', menu = false, ultimo = '';
const cheio = l => `<span class="ambiente" aria-hidden="true">${l.capa ? `<img src="${h(l.capa)}" alt="" referrerpolicy="no-referrer" data-capa>` : ''}</span>`;
const nomeia = (i, t, x) => `<header class="sec"><h2>${t}</h2>${x || ''}</header>`;
const lendoDe = p => Object.keys(livros()).filter(i => pes(p, i).status === 'lendo').sort((a, b) => (pes(p, b).inicio || '') < (pes(p, a).inicio || '') ? -1 : 1);
function heroi(id) {
  const l = liv(id), m = pes(N.eu, id), n = porcento(l, m), c = crono(), meu = c && c.l === id, st = m.status || 'nao', o = ondeEsta(l, m);
  const pv = st === 'lendo' && l.paginas && o != null ? previsao(N.S.dias[N.eu], id, l.paginas - o).data : null;
  const onde = m.pagina ? 'Página ' + m.pagina + (l.paginas ? ' de ' + l.paginas : '') : m.capitulo ? 'Capítulo ' + h(m.capitulo) : st === 'lendo' ? 'Marque a página quando parar' : l.paginas ? l.paginas + ' páginas pela frente' : 'Ainda não começou';
  return `<article class="heroi">${cheio(l)}<button class="hc" data-a="abre" data-v="${id}" aria-label="Abrir ${h(l.titulo)}">${capa(l)}</button><div class="ht"><h2>${h(l.titulo)}</h2><p>${h(l.autor)}</p><div class="hp">${n ? `<span class="bar"><i style="width:${n}%"></i></span>` : ''}<small>${onde}${pv ? '<br>Termina em ' + fmtDia(pv).slice(0, 5) + ' nesse ritmo' : ''}</small></div>${meu ? `<button class="b ouro" data-a="leitura">${ic('relogio')}<span data-rel>${relogio(corrido(c))}</span></button>` : ARQ[id] ? `<button class="b ouro" data-a="lerarq" data-v="${id}">${ic('aberto')}${lugarDe(id) ? 'Continuar lendo' : 'Abrir o livro'}</button>` : `<button class="b ouro" data-a="crono" data-v="${id}">${ic('toca', 'ch')}${st === 'lendo' ? 'Continuar lendo' : 'Começar a ler'}</button>`}${audAqui(id) ? `<button class="b fosco" data-a="ouve" data-v="${id}">${ic('fone')}${ondeAud(id) ? 'Continuar ouvindo' : 'Ouvir'}</button>` : ''}</div></article>`;
}
function semana() {
  const ds = [6, 5, 4, 3, 2, 1, 0].map(i => soma(dia(), -i));
  return `<section class="semana">${nomeia('', 'A semana de vocês')}<div class="sg"><span></span>${ds.map(d => `<small class="${d === dia() ? 'hj' : ''}">${'DSTQQSS'[deDia(d).getDay()]}</small>`).join('')}<span></span>${['bruno', 'fran'].map(p => { const x = diasCheios(N.S, p), q = sequencia(N.S.dias[p] || {}); return `${avatar(p)}${ds.map(d => `<i class="dd ${p} ${x[d] ? 'on' : ''} ${d === dia() ? 'hj' : ''}" role="img" aria-label="${NOMES[p]}, ${fmtDia(d).slice(0, 5)}: ${x[d] ? 'leu' : 'sem leitura'}">${x[d] ? ic('certo') : ''}</i>`).join('')}<span class="seq ${q ? 'on' : ''}" role="img" aria-label="${q} dias seguidos">${ic('fogo')}<b>${q}</b></span>`; }).join('')}</div></section>`;
}
const fita = ids => `<div class="fita" data-rola="fita">${ids.map(id => `<button data-a="abre" data-v="${id}" class="fl">${capa(liv(id), 'f')}<b>${h(liv(id).titulo)}</b><small>${h(liv(id).autor)}</small></button>`).join('')}</div>`;
/* ---------- versão nova ---------- */
const temVersao = nativo && typeof nativo.versao === 'function';
function faixaVersao() {
  if (!temVersao) return ''; const e = nativo.estadoVersao(), p = nativo.podeInstalar();
  if (e === 'pronta' || e === 'confirmar') return `<div class="faixa">${ic('baixa')}<p><b>Saiu uma versão nova.</b> ${!p ? 'Permita uma vez e as próximas entram sozinhas.' : e === 'pronta' && nativo.instalaSozinho() ? 'Ela entra sozinha quando você sair do aplicativo.' : 'O Android pede a sua confirmação.'}</p><button class="b" data-a="${p ? 'versaoja' : 'versaopode'}">${p ? 'Instalar agora' : 'Permitir'}</button></div>`;
  return p || lsv('semauto') || !N.eu ? '' : `<div class="faixa">${ic('busca')}<p><b>Atualização automática.</b> Permita uma vez nas configurações do Android e as versões novas entram sozinhas.</p><button class="b" data-a="versaopode">Permitir</button><button class="link" data-a="versaonao">Agora não</button></div>`;
}
window.__versao = () => { if (!ler && !folha) mexeu(); else if (folha && folha.tipo === 'conta') mexeu(); };
const ocioso = () => !!N.eu && !ler && !ouv && !folha && !menu && !(document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
let vistoEm = 0;
async function checaVersao() {
  if (Date.now() - vistoEm < 3e5 || !navigator.onLine) return; vistoEm = Date.now();
  if (temVersao) try { const j = await (await fetch('app/versao.json?' + Date.now(), { cache: 'no-store' })).json(); if (j.codigo > nativo.versao()) nativo.baixaVersao(j.codigo, j.sha256); } catch (e) {}
  // Telas novas: recarrega só se a pessoa não estiver no meio de nada, e uma vez por versão.
  try { const v = document.documentElement.dataset.v, t = await (await fetch('sw.js?' + Date.now(), { cache: 'no-store' })).text(), n = (t.match(/biblioteca-app-([0-9a-f]{10})/) || [])[1]; const ja = (sessionStorage.getItem('foi') || '').split('/'), vz = ja[0] === n ? +ja[1] || 1 : 0; if (v && n && v !== n) { if (ocioso() && vz < 4) { sessionStorage.setItem('foi', n + '/' + (vz + 1)); location.reload(); } else vistoEm = Date.now() - 24e4; } } catch (e) {}
}
setTimeout(checaVersao, 4000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(checaVersao, 800); });
function avisos() {
  return (N.estado === 'local' ? `<div class="faixa">${ic('nuvem')}<p><b>Este celular ainda não está ligado ao outro.</b> O que você marcar fica guardado aqui e sobe quando ligar.</p><button class="b" data-a="conta">Ligar os dois celulares</button></div>` : N.aviso ? `<div class="faixa">${ic('semnuvem')}<p>${h(N.aviso)}</p><button class="b" data-a="conta">Resolver</button></div>` : '') + faixaVersao() + faixaNovas() + faixaLivro() + lembrete();
}
/* Todas as mensagens que este celular já pode mostrar. */
function falas() {
  const r = [], o = outro(N.eu); Object.keys(livros()).forEach(id => { const a = pega('notas/' + N.eu + '/' + id) || {}, b = pega('notas/' + o + '/' + id) || {}, ix = pega('notasIdx/' + o + '/' + id) || {}, m = pes(N.eu, id); Object.keys(a).forEach(k => r.push({ id, k, p: N.eu, x: a[k] })); Object.keys(b).forEach(k => { if (ix[k] && chegouLa(m, ix[k]) && !(b[k] && b[k].tipo === 'pergunta' && !a[k])) r.push({ id, k, p: o, x: b[k] }); }); });
  return r.filter(y => y.x && y.x.texto).sort((a, b) => (b.x.ts || 0) - (a.x.ts || 0));
}
/* Lista do ano: a minha eu edito, a do outro eu só vejo. */
function telaLista() {
  const p = folhaLista === outro(N.eu) ? outro(N.eu) : N.eu, eu = p === N.eu, l = listaAno(p), q = `<div class="seg quem" role="group">${[N.eu, outro(N.eu)].map(x => `<button data-a="listade" data-v="${x}" aria-pressed="${x === p}">${avatar(x, 'mm')}${x === N.eu ? 'Minha' : 'Lista ' + DE[x]}</button>`).join('')}</div>`, fo = foraDaLista(p);
  if (!l.length) return q + `<div class="nada">${ic('alvo')}<b>${eu ? 'Quais livros você quer ler em ' + ANO + '?' : NOMES[p] + ' ainda não montou a lista'}</b><p>${eu ? 'A estante guarda todos os livros de vocês. Aqui entram só os que você escolher para este ano, e dá para mudar quando quiser.' : 'Quando ' + (p === 'fran' ? 'ela' : 'ele') + ' escolher, os livros aparecem aqui.'}</p>${eu ? `<button class="b" data-a="montalista">${ic('mais')}Escolher livros</button>` : ''}</div>`;
  return q + `<section class="lano ${p}"><h1>${feitos(p).length} <span>de ${l.length} lidos</span></h1>${prateleira(p)}<p class="det">${textoRitmo(p)[0].toUpperCase() + textoRitmo(p).slice(1)}.${fo ? ' Mais ' + fo + (fo === 1 ? ' lido' : ' lidos') + ' fora da lista.' : ''}</p>${eu ? `<button class="b" data-a="montalista">${ic('lapis')}Editar lista</button>` : ''}</section>
  <ol class="fila lan">${l.map((id, i) => { const x = liv(id), m = pes(p, id), n = porcento(x, m); return `<li class="${m.status === 'lido' ? 'ok' : ''}"><button class="fl" data-a="abre" data-v="${id}">${capa(x, 'p')}<span class="ft"><b>${h(x.titulo)}</b><small>${h(x.autor)}</small><small class="es2">${m.status === 'lido' ? 'lido' + (m.fim ? ' em ' + fmtDia(m.fim) : '') : STATUS[m.status || 'nao'] + (n ? ', ' + n + '%' : '')}</small></span></button><span class="gb">${eu ? `${i ? `<button data-a="lsobe" data-v="${id}" aria-label="Subir ${h(x.titulo)}">${ic('cima')}</button>` : ''}<button data-a="ltira" data-v="${id}" aria-label="Tirar ${h(x.titulo)} da lista">${ic('fecha')}</button>` : naLista(N.eu, id) ? '' : `<button data-a="lpoe" data-v="${id}" aria-label="Pôr ${h(x.titulo)} na minha lista">${ic('mais')}</button>`}</span></li>`; }).join('')}</ol>`;
}
let folhaLista = '';
const TELAS = {
  inicio() {
    const c = crono(), pl = plano(), hr = new Date().getHours(), fl = fila().filter(i => pes(N.eu, i).status !== 'lido'), ja = {}, hs = [c && c.l].concat(pl && pes(N.eu, pl.livro).status !== 'lido' && pl.livro, lendoDe(N.eu), lendoDe(N.eu).length ? [] : fl.slice(0, 1)).filter(i => i && !ja[i] && (ja[i] = 1)).slice(0, 5);
    const daLista = listaAno(N.eu).filter(i => !ja[i] && !pes(N.eu, i).status), resto = daLista.length ? daLista : porOrdem(livros()).filter(i => !ja[i] && !pes(N.eu, i).status), ct = falas().filter(y => y.x.tipo === 'citacao'), q = ct.length ? ct[Math.floor(deDia(dia()).getTime() / 864e5) % ct.length] : null, tres = porOrdem(livros()).filter(i => liv(i).capa).slice(0, 3);
    return `<div class="ola"><h1>${hr < 5 || hr > 17 ? 'Boa noite' : hr < 12 ? 'Bom dia' : 'Boa tarde'}, ${NOMES[N.eu]}</h1><p>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div>
    ${hs.length ? `<div class="herois ${hs.length > 1 ? 'varios' : ''}" data-rola="herois">${hs.map(heroi).join('')}</div>` : `<article class="heroi vazio"><div class="leque">${tres.map(i => capa(liv(i))).join('')}</div><h2>Qual livro abre o ano?</h2><p>Escolha um da estante e comece a contar a leitura.</p><button class="b ouro" data-a="ler">${ic('toca', 'ch')}Escolher e começar</button></article>`}
    ${avisos()}${semana()}${cartaoPlano() || `<button class="convite" data-a="plano"><span class="duplo">${avatar('bruno')}${avatar('fran')}</span><span><b>Leiam um livro juntos</b><small>Escolham até quando e o aplicativo diz quanto ler por dia.</small></span>${ic('dir')}</button>`}
    ${nomeia('', fl.length ? 'Na fila' : daLista.length ? 'Da sua lista de ' + ANO : 'Para escolher', `<button class="link" data-a="fila">${fl.length ? 'Organizar' : 'Montar a fila'}${ic('dir')}</button>`)}${fita((fl.length ? fl : resto).slice(0, 10))}
    <button class="meta" data-a="irlista"><span class="mt"><b>Listas de ${ANO}</b>${ic('dir')}</span>${[N.eu, outro(N.eu)].map(p => `<span class="pl"><span class="pn"><b>${NOMES[p]}</b> ${placar(p)}</span>${metaDe(p) ? prateleira(p) : ''}<small>${textoRitmo(p)}</small></span>`).join('')}</button>
    ${cartaoCapsula()}${q ? `<button class="frase" data-a="conversa" data-v="${q.id}">${ic('citacao')}<q>${h(q.x.texto.replace(/^[“"]+|[”"]+$/g, '').slice(0, 260))}</q><small>${h(liv(q.id).titulo)}, guardada por ${NOMES[q.p]}</small></button>` : ''}`;
  },
  estante() {
    const seg = `<div class="segl" role="group" aria-label="O que mostrar"><button data-a="estv" data-v="" aria-pressed="${!lsv('estv')}">${ic('estante')}Nossa estante</button><button data-a="estv" data-v="ano" aria-pressed="${lsv('estv') === 'ano'}">${ic('alvo')}Listas de ${ANO}</button></div>`;
    if (lsv('estv') === 'ano') return seg + telaLista();
    const ids = porOrdem(livros()), ok = ids.filter(passa), filtra = !!(F.q || F.st || F.pessoa || F.grupo || F.sub || F.tag || F.por), vista = lsv('vista') || 'grade';
    const chips = [['', 'Todos'], ['desejado', 'Desejado'], ['comprado', 'Comprado'], ['lendo', 'Lendo'], ['lido', 'Lido'], ['pausado', 'Pausado'], ['fav', 'Favoritos']];
    const outros = [F.pessoa && NOMES[F.pessoa], F.por && 'Adicionados ' + (F.por === 'fran' ? 'pela Fran' : 'pelo Bruno'), F.grupo && (F.grupo === '-' ? 'Sem grupo' : (grupos()[F.grupo] || {}).nome), F.sub && F.grupo && ((grupos()[F.grupo] || {}).subs || {})[F.sub] && grupos()[F.grupo].subs[F.sub].nome, F.tag, F.st && !chips.some(c => c[0] === F.st) && STATUS[F.st]].filter(Boolean);
    const ord = lsv('ordem') || 'grupo'; let sec = '';
    if (ORD[ord]) { if (ok.length) sec = `<div class="lista ${vista}">${ok.slice().sort(ORD[ord][1]).map(cartao).join('')}</div>`; } else porOrdem(grupos()).concat(['']).forEach(g => {
      const G = grupos()[g], meus = ok.filter(id => loc(liv(id)).g === g), subs = G ? porOrdem(G.subs) : [];
      if (!meus.length && (filtra || !G)) return;
      const f = !!rec[g] && !filtra, L = x => `<div class="lista ${vista}">${x.map(cartao).join('')}</div>`;
      sec += `<section class="grupo"><header><button class="nome" data-a="recolhe" data-v="${g}" aria-expanded="${!f}"><span><h2>${h(G ? G.nome : 'Sem grupo')}</h2><small>${meus.length} ${meus.length === 1 ? 'livro' : 'livros'}${G && G.nota ? ', ' + h(G.nota.charAt(0).toLowerCase() + G.nota.slice(1)) : ''}</small></span>${ic('seta')}</button>${G ? `<button class="bic" data-a="renomeia" data-v="${g}" aria-label="Renomear ${h(G.nome)}">${ic('lapis')}</button>` : ''}</header>`;
      if (!f) {
        const so = meus.filter(id => !loc(liv(id)).s); if (so.length) sec += L(so);
        subs.forEach(s => {
          const m = meus.filter(id => loc(liv(id)).s === s), k = g + '/' + s, fs = !!rec[k] && !filtra; if (!m.length && filtra) return;
          sec += `<div class="sub"><button class="nome" data-a="recolhe" data-v="${k}" aria-expanded="${!fs}"><span><h3>${h(G.subs[s].nome)}</h3></span><em>${m.length}</em>${ic('seta')}</button><button class="bic" data-a="renomeia" data-v="${k}" aria-label="Renomear ${h(G.subs[s].nome)}">${ic('lapis')}</button></div>`;
          if (!fs) sec += m.length ? L(m) : '<p class="vazio">Nenhum livro neste subgrupo.</p>';
        });
        if (!meus.length && !subs.length) sec += '<p class="vazio">Nenhum livro neste grupo.</p>';
      }
      sec += '</section>';
    });
    return seg + `<h1>Nossa estante <span>${ids.length} ${ids.length === 1 ? 'livro' : 'livros'}</span></h1>
    <div class="acha"><label class="busca">${ic('lupa')}<input id="busca" type="search" placeholder="Buscar por título ou autor" aria-label="Buscar por título ou autor" value="${h(F.q)}" autocomplete="off"></label><button class="bic cheio ${outros.length ? 'on' : ''}" data-a="filtros" aria-label="Mais filtros">${ic('filtro')}</button></div>
    <div class="filtros" data-rola="filtros">${outros.length ? `<button class="fc on" data-a="filtros">${h(outros.join(', '))}</button>` : ''}${chips.map(c => `<button class="fc ${F.st === c[0] ? 'on' : ''}" data-a="fst" data-v="${c[0]}" aria-pressed="${F.st === c[0]}">${c[1]}</button>`).join('')}</div>
    <div class="faz"><button class="b add" data-a="add">${ic('mais')}Adicionar livro</button><button class="blocog" data-a="grupos">${ic('pastas')}<span><b>Grupos e subgrupos</b><small>renomear, criar e organizar</small></span>${ic('dir')}</button></div>
    <div class="vista"><p>${filtra ? `${ok.length} ${ok.length === 1 ? 'livro' : 'livros'}` : ocup.capas ? 'Buscando capas: ' + ocup.capas : `<select id="ordem" aria-label="Ordem da estante">${[['grupo', 'Por grupo']].concat(Object.keys(ORD).map(k => [k, ORD[k][0]])).map(x => `<option value="${x[0]}" ${x[0] === ord ? 'selected' : ''}>${x[1]}</option>`).join('')}</select>`}</p>${filtra ? '<button class="link" data-a="limpa">Limpar filtros</button>' : ''}<span class="seg"><button data-a="vista" data-v="grade" aria-pressed="${vista === 'grade'}" aria-label="Ver em capas">${ic('grade')}</button><button data-a="vista" data-v="linhas" aria-pressed="${vista === 'linhas'}" aria-label="Ver em lista">${ic('lista')}</button></span></div>
    ${sec || `<div class="nada">${ic('lupa')}<b>Nenhum livro com esses filtros</b><p>Tire um filtro ou pesquise outro nome.</p></div>`}`;
  },
  conversas() {
    const fc = lsv('fcv') || 'tudo', tds = falas(), l = tds.filter(y => fc === 'tudo' || (fc === 'citacao' ? y.x.tipo === 'citacao' : CORES[fc] ? y.x.cor === fc : y.p === fc)), o = outro(N.eu), nv = {}; Object.keys(livros()).forEach(i => novas(i).forEach(k => { nv[k] = 1; }));
    return `<h1>Conversas</h1><div class="filtros" data-rola="fcv">${[['tudo', 'Tudo'], ['citacao', 'Citações'], [o, 'Só ' + DE[o]], [N.eu, 'Só minhas']].concat(Object.keys(CORES).map(k => [k, `<em class="ponto" style="background:${CORES[k][1]}"></em>` + CORES[k][0]])).map(c => `<button class="fc ${fc === c[0] ? 'on' : ''}" data-a="fcv" data-v="${c[0]}" aria-pressed="${fc === c[0]}">${c[1]}</button>`).join('')}</div>
    ${CORES[fc] && l.length ? `<button class="b leve" data-a="copiacor">${ic('copia')}Copiar todas</button>` : ''}${l.length ? `<div class="falas">${l.slice(0, 120).map(y => `<button class="fala ${y.p} ${y.x.tipo}" data-a="conversa" data-v="${y.id}">${avatar(y.p)}<span class="bal">${nv[y.k] ? '<span class="chip ouro">nova</span>' : ''}${y.x.cor && CORES[y.x.cor] ? `<span class="marca" style="--m:${CORES[y.x.cor][1]}">${CORES[y.x.cor][0]}</span>` : ''}<span class="tx">${fechado(y.p, y.x, y.k) ? 'Um bilhete fechado. Toque para abrir.' : h(y.x.texto.slice(0, 320))}</span><small>${h(liv(y.id).titulo)}${y.x.pagina ? ', pág. ' + y.x.pagina : ''}${y.x.ts ? ', ' + fmtDia(dia(y.x.ts)).slice(0, 5) : ''}</small></span></button>`).join('')}</div>` : `<div class="nada">${ic(fc === 'citacao' ? 'citacao' : 'conversa')}<b>${tds.length ? 'Nada com esse filtro' : 'Nenhuma conversa ainda'}</b><p>Abra um livro e guarde uma nota ou citação. ${NOMES[o]} só vê depois de chegar naquela página, e aí vocês podem conversar sobre ela.</p><button class="b" data-a="aba" data-v="estante">${ic('estante')}Ir para a estante</button></div>`}`;
  },
  numeros() { return numeros(); }
};
const ABAS = [['inicio', 'casa', 'Início'], ['estante', 'estante', 'Estante'], ['', 'toca', 'Ler'], ['conversas', 'conversa', 'Conversas'], ['numeros', 'grafico', 'Números']];
function desenha(novo) {
  fotosPerfil();
  document.body.classList.toggle('dentro', !!N.eu);
  if (!N.eu) {
    ultimo = ''; app.innerHTML = `<main class="quem-e"><div class="abertura" aria-hidden="true">${[78, 96, 64, 88, 100, 72, 90, 80, 94].map((a, i) => `<i class="l${i % 6}" style="height:${a}%"></i>`).join('')}</div><h1>Quem é você?</h1><p>A Biblioteca é de vocês dois. A escolha fica guardada neste celular.</p>${['bruno', 'fran'].map(p => `<button class="sou" data-a="eu" data-v="${p}">${avatar(p)}<b>${NOMES[p]}</b>${ic('dir')}</button>`).join('')}</main>`; return barras();
  }
  const c = crono(), nn = Object.keys(livros()).reduce((a, i) => a + novas(i).length, 0);
  const t = `<header class="topo"><button class="bic" data-a="menu" aria-label="Abrir menu">${ic('menu')}</button><b class="marca">Biblioteca</b><button class="eu" data-a="conta" aria-label="${NOMES[N.eu]}, ${ligacao()}">${avatar(N.eu)}<i class="pt ${N.estado}"></i></button></header><main class="tela t-${aba}${novo ? ' entra' : ''}">${TELAS[aba]()}</main>${c ? mini(c) : ''}<nav class="nav" aria-label="Principal">${ABAS.map(a => a[0] ? `<button data-a="aba" data-v="${a[0]}" ${aba === a[0] ? 'aria-current="page"' : ''}><span>${ic(a[1])}${a[0] === 'conversas' && nn ? `<i class="bola">${nn > 9 ? '9+' : nn}</i>` : ''}</span>${a[2]}</button>` : `<button class="ler" data-a="ler"><span>${ic(c ? 'relogio' : 'toca', c ? '' : 'ch')}</span>${c ? 'Lendo' : 'Ler'}</button>`).join('')}</nav>`;
  if (t === ultimo && app.firstChild) return barras();
  const b0 = $('#busca'), foco = b0 && document.activeElement === b0 ? b0.selectionStart : -1, rola = {}; if (!novo) document.querySelectorAll('#app [data-rola]').forEach(e => { rola[e.dataset.rola] = e.scrollLeft; });
  ultimo = t; app.innerHTML = t; document.body.classList.toggle('commini', !!c);
  Object.keys(rola).forEach(k => { const e = document.querySelector(`#app [data-rola="${k}"]`); if (e && rola[k]) e.scrollLeft = rola[k]; });
  if (foco >= 0 && $('#busca')) { const b = $('#busca'); b.focus(); try { b.setSelectionRange(foco, foco); } catch (e) {} }
  barras();
}

/* ---------- aparência, menu e barras do celular ---------- */
const ESC = () => document.documentElement.dataset.tema === 'escuro';
function tema() { const t = lsv('tema') || 'claro'; document.documentElement.dataset.tema = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro') : t; }
let bAnt = '';
function barras() {
  const e = ESC(), lac = '#12291F', fundo = e ? '#101A15' : '#F9F6EF', nav = e ? '#16231C' : '#FFFFFF';
  let t = fundo, b = N.eu ? nav : fundo; if (!N.eu || menu) t = b = lac; else if (folha) { const ch = CHEIA[folha.tipo]; if (ch === 2) t = b = lac; else if (ch) { t = ch === 3 ? lac : fundo; b = fundo; } else { t = e ? '#080D0B' : '#7B7974'; b = fundo; } }
  if (esc) t = b = fundo; if (ouv) t = b = '#0E1713'; if (ler && corLer) { t = corLer[0]; b = corLer[1]; }
  if (temVersao) nativo.livre(ocioso());
  const k = t + b; if (k === bAnt) return; bAnt = k; const m = $('meta[name=theme-color]'); if (m) m.content = t; try { if (nativo && typeof nativo.barras === 'function') nativo.barras(t, b); } catch (x) {}
}
const acesa = v => { try { if (nativo && typeof nativo.acesa === 'function') nativo.acesa(v); else if (v && navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { trava = w; }, () => {}); else if (!v && trava) { trava.release(); trava = null; } } catch (e) {} };
let trava = null;
const empurra = o => { try { history.pushState(o, ''); } catch (e) {} }, troca = o => { try { history.replaceState(o, ''); } catch (e) {} };
try { history.scrollRestoration = 'manual'; } catch (e) {}
function vai(v) {
  if (v === aba) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const de = aba; aba = v; if (v === 'inicio') { ignora = true; history.back(); } else if (de === 'inicio') empurra({ aba: 1 }); desenha(true); window.scrollTo(0, 0);
}
const elMenu = document.createElement('div'); elMenu.id = 'menu'; document.body.insertBefore(elMenu, $('#folha'));
function pintaMenu() {
  const t = lsv('tema') || 'claro', it = (v, i, n, x) => `<button data-a="m" data-v="${v}" ${v === 'aba:' + aba ? 'aria-current="page"' : ''}>${ic(i)}<span>${n}</span>${x || ''}</button>`, nn = Object.keys(livros()).reduce((a, i) => a + novas(i).length, 0);
  elMenu.innerHTML = `<div class="gaveta" role="dialog" aria-modal="true" aria-label="Menu"><div class="gt"><span class="duplo">${['bruno', 'fran'].map(p => `<button data-a="mperfil" data-v="${p}" aria-label="Perfil ${DE[p]}">${avatar(p, 'gg')}</button>`).join('')}</span><b>Bruno e Fran</b><small><i class="pt ${N.estado}"></i>${ligacao()}</small></div><div class="gi">
  ${it('aba:inicio', 'casa', 'Início')}${it('aba:estante', 'estante', 'Estante', `<em>${Object.keys(livros()).length}</em>`)}${it('aba:conversas', 'conversa', 'Conversas', nn ? `<i class="bola">${nn}</i>` : '')}${it('aba:numeros', 'grafico', 'Números')}<hr>
  ${it('acao:importa', 'arquivo', 'Abrir PDF ou ebook')}${it('folha:plano', 'juntos', 'Ler juntos')}${it('folha:fila', 'fila', 'Fila de leitura', fila().length ? `<em>${fila().length}</em>` : '')}${it('folha:album', 'album', 'Álbum da leitura')}${it('folha:capsula', 'ampulheta', 'Cápsula do tempo')}${it('acao:retro', 'brilho', 'Retrospectiva do mês')}${it('folha:grupos', 'pastas', 'Grupos e subgrupos')}<hr>
  ${it('acao:faltam', 'capas', 'Buscar capas que faltam')}${it('acao:csv', 'csv', 'Exportar CSV')}${it('acao:json', 'backup', 'Backup em JSON')}<hr>
  ${it('folha:perfil', 'pessoa', 'Meu perfil')}${it('folha:conta', 'sino', 'Conta e avisos')}</div><div class="tm"><span>Aparência</span><span class="seg">${[['claro', 'sol', 'Claro'], ['escuro', 'lua', 'Escuro']].map(x => `<button data-a="tema" data-v="${x[0]}" aria-pressed="${t === x[0]}">${ic(x[1])}${x[2]}</button>`).join('')}</span></div></div>`;
}
function fechaMenu(semVoltar) { if (!menu) return; menu = false; elMenu.className = ''; document.body.classList.toggle('trava', !!folha); if (!semVoltar) { ignora = true; history.back(); } barras(); }

/* ---------- folhas (telas por cima) ---------- */
/* 1: tela inteira; 2: tela inteira escura; 3: tela inteira com a capa no topo; sem número: gaveta que sobe. */
const CHEIA = { livro: 3, leitura: 2, fim: 2, grupos: 1, fila: 1, retro: 1, perfil: 1, album: 1, capsula: 1, recorta: 1, plano: 1, edita: 1, add: 1 };
function abre(tipo, dados) { if (folha && folha.tipo === 'livro' && N.eu) viu(folha.id); if (!folha) empurra({ folha: 1 }); const ant = folha && folha.tipo; folha = Object.assign({ tipo }, dados); if (ant === 'leitura' || tipo === 'leitura') acesa(tipo === 'leitura'); pintaFolha(true); }
function fecha(semVoltar) { if (!folha) return; paraCamera(); if (folha.tipo === 'livro' && N.eu) viu(folha.id); if (folha.tipo === 'leitura') acesa(false); folha = null; const e = $('#folha'), p = e.firstElementChild; document.body.classList.remove('trava'); if (p && !matchMedia('(prefers-reduced-motion: reduce)').matches && !__TESTE__) { e.classList.add('sai'); clearTimeout(tSai); tSai = setTimeout(() => { if (!folha) { e.className = ''; e.innerHTML = ''; } }, 190); } else { e.className = ''; e.innerHTML = ''; } if (!semVoltar && history.state && history.state.folha) { ignora = true; history.back(); } desenha(); }
let ignora = false, tSai;
window.addEventListener('popstate', () => { if (ignora) { ignora = false; return; } if (ouv) return fechaOuvir(true); if (ler) { if (ler.ct && ler.ct.voltar()) { empurra({ leitor: 1 }); return; } return fechaLeitor(true); } if (menu) return fechaMenu(true); if (esc) return fechaEsc(true); if (folha) return fecha(true); if (aba !== 'inicio') { aba = 'inicio'; desenha(true); window.scrollTo(0, 0); } });
/* ---------- escolher livro: uma tela própria por cima da folha, pensada para centenas de livros ---------- */
/* ids: quais podem ser escolhidos; varios: texto do botão quando dá para marcar mais de um; usa: recebe a lista escolhida. */
let esc = null; const elEsc = document.createElement('div'); elEsc.id = 'escolhe'; document.body.appendChild(elEsc);
const cmp = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base', numeric: true, ignorePunctuation: true }), titulo = (a, b) => cmp(liv(a).titulo || '', liv(b).titulo || ''), autor = (a, b) => cmp(liv(a).autor || 'zz', liv(b).autor || 'zz') || titulo(a, b), recente = (a, b) => (liv(b).ordem || 0) - (liv(a).ordem || 0) || (a < b ? 1 : -1);
const ORD = { az: ['Título, A a Z', titulo], autor: ['Autor, A a Z', autor], novo: ['Adicionados por último', recente] };
const letra = t => { const c = norm(t)[0] || '#'; return /[a-z]/.test(c) ? c.toUpperCase() : '#'; };
/* Todas as palavras digitadas precisam aparecer, com folga para erro de digitação. Quanto menor a nota, mais perto do topo. */
function notaBusca(q, l) {
  const t = norm(l.titulo), tudo = norm([l.titulo, l.autor, (l.tags || []).join(' ')].join(' ')), ws = tudo.split(' '); let n = t.startsWith(q) ? 0 : t.includes(q) ? 1 : tudo.includes(q) ? 2 : 3;
  for (const p of q.split(' ')) { if (tudo.includes(p)) continue; const f = p.length > 6 ? 2 : p.length > 3 ? 1 : 0; if (!f || !ws.some(w => distancia(p, w) <= f || w.length > p.length && distancia(p, w.slice(0, p.length)) <= f)) return -1; n += 3; }
  return n;
}
function escolheLivros(o) { const dono = folha; esc = Object.assign({ q: '', f: '', m: [] }, o, { dono }); empurra({ escolhe: 1 }); elEsc.className = 'on'; pintaEsc(); barras(); }
function fechaEsc(semVoltar) { if (!esc) return; esc = null; elEsc.className = ''; elEsc.innerHTML = ''; if (!semVoltar) { ignora = true; history.back(); } barras(); if (pend) setTimeout(mexeu, 0); }
function filtroEsc(f) { if (!f) return () => true; const [t, v] = [f[0], f.slice(2)]; return t === 'g' ? id => loc(liv(id)).g === v : v === 'fav' ? id => !!pes(N.eu, id).fav : id => (pes(N.eu, id).status || 'nao') === v; }
function pintaEsc() {
  const e = esc, st = {}; e.ids.forEach(i => { const k = pes(N.eu, i).status || 'nao'; st[k] = (st[k] || 0) + 1; });
  const fv = e.ids.filter(i => pes(N.eu, i).fav).length, ch = Object.keys(STATUS).filter(k => st[k] && st[k] < e.ids.length).map(k => ['s:' + k, STATUS[k][0].toUpperCase() + STATUS[k].slice(1), st[k]]).concat(fv ? [['s:fav', 'Favoritos', fv]] : []), gs = porOrdem(grupos()).map(g => ['g:' + g, grupos()[g].nome, e.ids.filter(i => loc(liv(i)).g === g).length]).filter(x => x[2]);
  elEsc.innerHTML = `<div class="ep" role="dialog" aria-modal="true" aria-label="${h(e.t)}"><div class="fc-topo"><button class="bic" data-a="xesc" aria-label="Voltar">${ic('volta')}</button><h2>${h(e.t)}</h2>${e.sorte ? `<button class="bic" data-a="esorte" aria-label="Sortear um livro">${ic('sorte')}</button>` : ''}</div>
  <div class="eb"><label class="busca">${ic('lupa')}<input id="eq" type="search" placeholder="Título ou autor" aria-label="Buscar por título ou autor" autocomplete="off" enterkeyhint="search"></label></div>
  <div class="filtros">${[['', 'Todos', e.ids.length]].concat(ch, gs.length > 1 ? gs : []).map(c => `<button class="fc ${e.f === c[0] ? 'on' : ''}" data-a="ef" data-v="${c[0]}" aria-pressed="${e.f === c[0]}">${h(c[1])} <i>${c[2]}</i></button>`).join('')}</div>
  <div class="eo"><span id="en" role="status"></span><select id="eord" aria-label="Ordem">${Object.keys(ORD).map(k => `<option value="${k}" ${(lsv('eord') || 'az') === k ? 'selected' : ''}>${ORD[k][0]}</option>`).join('')}</select></div>
  <div class="el"><div class="es" id="es"></div><div class="et" id="et" aria-hidden="true"></div></div>${e.varios ? '<div class="ef" id="ef"></div>' : ''}</div>`; listaEsc(); peEsc();
}
function vistaEsc() { const e = esc, q = norm(e.q), ids = e.ids.filter(filtroEsc(e.f)).filter(liv); if (!q) return ids.sort(ORD[lsv('eord') || 'az'][1]); const n = {}; return ids.filter(i => (n[i] = notaBusca(q, liv(i))) >= 0).sort((a, b) => n[a] - n[b] || titulo(a, b)); }
function listaEsc() {
  const e = esc, ids = vistaEsc(), o = lsv('eord') || 'az', cab = !e.q && o !== 'novo' && ids.length > 12, campoL = i => o === 'autor' ? liv(i).autor : liv(i).titulo; let ant = '', s = '', ls = [];
  if (e.novo && !e.q && !e.f) s += `<button class="er" data-a="ee" data-v=""><span class="enovo">${ic('mais')}</span><span class="ft"><b>${h(e.novo)}</b><small>Ainda não está na estante</small></span></button>`;
  ids.forEach(i => { const l = liv(i), L = cab ? letra(campoL(i)) : ''; if (cab && L !== ant) { s += `<h3 data-l="${L}">${L}</h3>`; ls.push(L); ant = L; } const k = e.m.indexOf(i), x = pes(N.eu, i).status; s += `<button class="er ${k >= 0 || e.v === i ? 'on' : ''}" data-a="ee" data-v="${i}" ${e.varios ? `aria-pressed="${k >= 0}"` : ''}>${capa(l, 'p')}<span class="ft"><b>${h(l.titulo)}</b><small>${h(l.autor || 'Autor não informado')}</small>${x && x !== 'nao' || e.nota && e.nota(i) ? `<small class="es2">${[x && x !== 'nao' && STATUS[x], e.nota && e.nota(i)].filter(Boolean).join(', ')}</small>` : ''}</span><em>${k >= 0 ? k + 1 : e.v === i ? ic('certo') : ''}</em></button>`; });
  $('#es').innerHTML = ids.length || s ? s : `<div class="nada">${ic('lupa')}<b>${e.ids.length ? 'Nenhum livro encontrado' : 'Nenhum livro aqui'}</b><p>${e.ids.length ? 'Confira o nome ou tire o filtro.' : h(e.vazio || '')}</p></div>`; $('#es').scrollTop = 0;
  $('#en').textContent = ids.length === 1 ? '1 livro' : ids.length + ' livros'; $('#et').innerHTML = ids.length > 24 && ls.length > 3 ? ls.map(x => `<i data-l="${x}">${x}</i>`).join('') : ''; elEsc.classList.toggle('letras', !!$('#et').innerHTML);
}
function peEsc() { const e = esc, p = $('#ef'); if (!p) return; const n = e.m.length, on = n || e.livre; p.className = 'ef' + (on ? ' on' : ''); p.innerHTML = on ? `<button class="link" data-a="elimpa">Desmarcar</button><button class="b" data-a="eusa">${h(e.varios)}: ${n} ${n === 1 ? 'livro' : 'livros'}</button>` : ''; }
function usaEsc(v) { const e = esc, mesma = folha === e.dono; fechaEsc(); if (mesma) e.usa(v); }
/* Letras na lateral: tocar ou deslizar o dedo pula para aquela parte da lista. */
{ const vai = y => { const a = Array.from($('#et').children), x = a.find(i => y < i.getBoundingClientRect().bottom) || a[a.length - 1]; if (!x || x.className) return; a.forEach(i => { i.className = i === x ? 'on' : ''; }); const t = elEsc.querySelector(`h3[data-l="${x.dataset.l}"]`); if (t) { const ir = () => { $('#es').scrollTop = t.nextElementSibling.offsetTop - t.offsetHeight; }; ir(); requestAnimationFrame(() => { if (t.isConnected) ir(); }); } }; let on = false;
  elEsc.addEventListener('pointerdown', e => { if (!e.target.closest('#et')) return; on = true; e.preventDefault(); vai(e.clientY); }); elEsc.addEventListener('pointermove', e => { if (on) vai(e.clientY); }); ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, () => { if (on) { on = false; Array.from(($('#et') || { children: [] }).children).forEach(i => { i.className = ''; }); } })); }
/* Botão que mostra o livro escolhido e abre a tela acima. O valor fica num campo escondido e avisa por "change", como uma lista comum. */
const PEGA = {};
function campoLivro(id, r, v, o, d) { PEGA[id] = o; const l = v && liv(v); return `<div class="campo"><span>${r}</span><input type="hidden" id="${id}" value="${h(v || '')}"><button class="pegal" data-a="pegal" data-v="${id}">${l ? `${capa(l, 'p')}<span class="ft"><b>${h(l.titulo)}</b><small>${h(l.autor || '')}</small></span>` : `<span class="enovo">${ic(o.novo ? 'mais' : 'estante')}</span><span class="ft"><b>${h(o.novo || o.nada || 'Escolher livro')}</b></span>`}${ic('dir')}</button>${d ? `<small>${d}</small>` : ''}</div>`; }
const FOLHAS = {};
function pintaFolha(topo) {
  const e = $('#folha'); if (!folha) return;
  const c = FOLHAS[folha.tipo](folha); if (!c) return fecha();
  const ch = CHEIA[folha.tipo] || 0, y = topo ? 0 : (e.querySelector('.fc-corpo') || {}).scrollTop; clearTimeout(tSai);
  e.innerHTML = `<div class="painel p${ch} ${topo ? 'entra' : ''}" role="dialog" aria-modal="true" aria-label="${h(c.t)}"><div class="fc-topo">${ch ? `<button class="bic" data-a="fecha" aria-label="Fechar">${ic(ch === 2 ? 'seta' : 'volta')}</button>` : '<i class="puxa"></i>'}<h2>${ch > 1 ? '' : h(c.t)}</h2>${c.ac || ''}${ch ? '' : `<button class="bic" data-a="fecha" aria-label="Fechar">${ic('fecha')}</button>`}</div><div class="fc-corpo">${c.h}</div></div>`;
  e.className = 'on' + (ch ? ' ch' : ''); document.body.classList.add('trava'); const q = e.querySelector('.fc-corpo'); q.scrollTop = y || 0; if (ch === 3) q.onscroll = () => e.firstElementChild.classList.toggle('rolou', q.scrollTop > 210), q.onscroll();
  if (topo && c.foco) { const f = $(c.foco); if (f) f.focus(); } barras();
}
const sel = (id, ops, v, x) => `<select id="${id}" ${x || ''}>${ops.map(o => `<option value="${h(o[0])}" ${String(o[0]) === String(v == null ? '' : v) ? 'selected' : ''}>${h(o[1])}</option>`).join('')}</select>`;
const campo = (r, c, d) => `<label class="campo"><span>${r}</span>${c}${d ? `<small>${d}</small>` : ''}</label>`;
const opLocal = () => { const r = []; porOrdem(grupos()).forEach(g => { r.push([g + '/', grupos()[g].nome]); porOrdem(grupos()[g].subs).forEach(s => r.push([g + '/' + s, grupos()[g].nome + ' › ' + grupos()[g].subs[s].nome])); }); r.push(['/', 'Sem grupo']); return r; };
const estrelas = (n, id) => `<div class="estrelas" ${id ? 'role="group" aria-label="Sua avaliação"' : ''}>${[1, 2, 3, 4, 5].map(i => id ? `<button data-a="nota5" data-v="${i}" aria-label="${i} de 5">${estrela(i <= n)}</button>` : estrela(i <= n)).join('')}</div>`;

FOLHAS.livro = f => {
  const id = f.id, l = liv(id); if (!l) return null;
  const eu = N.eu, ela = outro(eu), m = pes(eu, id), d = pes(ela, id), st = m.status || 'nao', rm = pega('resenhas/' + eu + '/' + id) || {}, rd = pega('resenhas/' + ela + '/' + id);
  const n = porcento(l, m), fl = fila(), pos = fl.indexOf(id), cr = crono(), np = plano();
  const mi = pega('notasIdx/' + eu + '/' + id) || {}, mn = pega('notas/' + eu + '/' + id) || {}, di = pega('notasIdx/' + ela + '/' + id) || {}, dn = pega('notas/' + ela + '/' + id) || {};
  const ponto = x => x.pagina ? 'pág. ' + x.pagina : x.pct ? x.pct + '%' : 'sem página';
  const nv = novas(id), RG = { amei: 'Amei', concordo: 'Concordo', pensar: 'Me fez pensar', amem: 'Amém' }, rmeu = m.reag || {}, rdel = d.reag || {};
  const fala = (k, x, minha, resp) => !minha && fechado(ela, x, k) ? `<li class="carta"><button data-a="abrebilhete" data-v="${k}">${ic('bilhete')}<span><b>${ela === 'fran' ? 'A Fran' : 'O Bruno'} deixou um bilhete aqui</b><small>${ponto(x)}. Toque para abrir.</small></span></button></li>` : `<li class="${resp ? 'resp' : ''} ${minha ? '' : 'dela-n'}"><small>${avatar(minha ? eu : ela, 'mm')}<b>${NOMES[minha ? eu : ela]}</b>${resp ? '' : `, ${x.tipo === 'citacao' ? 'citação' : x.tipo === 'bilhete' ? 'bilhete' : 'nota'}, ${ponto(x)}`}${x.cor && CORES[x.cor] ? ` <span class="marca" style="--m:${CORES[x.cor][1]}">${CORES[x.cor][0]}</span>` : ''}${!minha && nv.indexOf(k) >= 0 ? ' <span class="chip ouro">nova</span>' : ''}</small><p class="${x.tipo === 'citacao' ? 'cit' : x.tipo === 'bilhete' ? 'bilh' : ''}">${h(x.texto)}</p>${x.aud && audDe(id) ? `<button class="link" data-a="ouve" data-v="${id}|${x.aud.i}|${x.aud.s}">${ic('fone')}Ouvir este trecho, ${tempo(x.aud.s)}</button>` : ''}${minha && RG[rdel[k]] ? `<small class="reag">${NOMES[ela]}: ${RG[rdel[k]]}</small>` : ''}
    <div class="acs">${minha ? '' : `<button class="link" data-a="reagir" data-v="${k}" aria-expanded="${f.reag === k}">${ic('reage')}${RG[rmeu[k]] || 'Reagir'}</button>`}${resp ? '' : `<button class="link" data-a="responder" data-v="${k}">${ic('responde')}Responder</button>`}${minha ? `<button class="link" data-a="xnota" data-v="${k}">Apagar</button>` : ''}</div>${!minha && f.reag === k ? `<div class="ops">${Object.keys(RG).map(r => `<button class="op ${rmeu[k] === r ? 'on' : ''}" data-a="reage" data-v="${r}" aria-pressed="${rmeu[k] === r}">${RG[r]}</button>`).join('')}</div>` : ''}</li>`;
  const vis = Object.keys(dn).filter(k => di[k] && chegouLa(m, di[k])), pres = Object.keys(di).length - vis.length;
  const msgs = Object.keys(mn).map(k => [k, mn[k], 1]).concat(vis.map(k => [k, dn[k], 0])).filter(x => x[1] && x[1].tipo !== 'pergunta'), raiz = msgs.filter(x => !x[1].r), rs = k => msgs.filter(x => x[1].r === k).sort((a, b) => a[1].ts - b[1].ts), ult = x => Math.max(x[1].ts || 0, ...rs(x[0]).map(y => y[1].ts || 0));
  const orf = msgs.filter(x => x[1].r && !raiz.some(y => y[0] === x[1].r));
  const caixa = x => { const o = pes(ela, id), pp = x[1].pagina; return `<li class="resp">${campo('Sua resposta', '<textarea id="rtexto" rows="2" maxlength="4000"></textarea>', pp ? `${NOMES[ela]} ${chegouLa(o, x[1]) ? 'já passou' : 'ainda vai chegar'} na página ${pp}. Evite contar o que vem depois dela.` : chegouLa(o, x[1]) ? '' : `${NOMES[ela]} só vê quando chegar lá.`)}<div class="duo"><button class="b" data-a="envia">Enviar resposta</button><button class="b leve" data-a="responder" data-v="">Cancelar</button></div></li>`; };
  const conversa = raiz.sort((a, b) => ult(b) - ult(a)).map(x => fala(x[0], x[1], x[2]) + rs(x[0]).map(y => fala(y[0], y[1], y[2], 1)).join('') + (f.resp === x[0] ? caixa(x) : '')).join('') + orf.map(x => fala(x[0], Object.assign({}, x[1], { texto: x[1].texto }), x[2], 1)).join('');
  const lj = l.link ? loja(l.link) : null, oc = ocup[id];
  const hist = Object.keys(N.S.historico).map(k => N.S.historico[k]).filter(x => x.livro === id).sort((a, b) => b.ts - a.ts);
  const SI = { nao: 'marca', lendo: 'aberto', pausado: 'pausa', abandonado: 'bandeira', lido: 'certo' }, ab = f.aba || 'leitura', nvs = nv.length, av = !l.paginas || f.mais, tp = l.paginas;
  return { t: l.titulo, ac: `<button class="bic" data-a="fav" aria-pressed="${!!m.fav}" aria-label="${m.fav ? 'Tirar dos favoritos' : 'Favoritar'}">${estrela(m.fav)}</button><button class="bic" data-a="edita" aria-label="Editar livro">${ic('lapis')}</button>`, h: `
  <div class="ficha">${cheio(l)}${capa(l, 'g')}<h1>${h(l.titulo)}</h1><p class="aut">${h(l.autor)}</p><p class="fich">${[tp && tp + ' páginas', h(nomeLocal(l))].filter(Boolean).join(', ')}</p><p class="fich">${postoPor(id)}</p><div class="fd">${barra('bruno', id)}${barra('fran', id)}</div></div>
  <div class="abas" role="tablist">${[['leitura', 'aberto', 'Leitura'], ['conversa', 'conversa', 'Conversa'], ['livro', 'marca', 'Livro']].map(x => `<button role="tab" data-a="la" data-v="${x[0]}" aria-selected="${ab === x[0]}">${ic(x[1])}${x[2]}${x[0] === 'conversa' && nvs ? `<i class="bola">${nvs}</i>` : ''}</button>`).join('')}</div>
  <div class="painelaba" data-aba="leitura" ${ab === 'leitura' ? '' : 'hidden'}>
   ${st !== 'lido' ? `<div class="marca-p"><div class="mp1"><button class="bic cheio" data-a="passo" data-v="-1" aria-label="Uma página a menos">${ic('menos')}</button><label><span>Página atual</span><input id="pagina" type="number" inputmode="numeric" min="0" placeholder="0" value="${h(m.pagina || '')}"><small>${tp ? 'de ' + tp : 'total ainda em branco'}</small></label><button class="bic cheio" data-a="passo" data-v="1" aria-label="Uma página a mais">${ic('mais')}</button></div>${tp ? `<input id="desliza" type="range" min="0" max="${tp}" value="${m.pagina || 0}" style="--v:${(m.pagina || 0) / tp * 100}%" aria-label="Arraste até a página em que está">` : ''}${n != null ? `<p class="num">${n}%</p>` : ''}</div>
   ${ARQ[id] && st !== 'lido' ? `<p class="det">Lendo por aqui, a página é marcada sozinha. Leu no livro de papel? Marque acima, e o arquivo abre no mesmo ponto.</p>` : ''}${cr && cr.l === id ? `<button class="b g" data-a="leitura">${ic('relogio')}Lendo há <span data-rel>${relogio(corrido(cr))}</span></button>` : ARQ[id] ? `<button class="b g" data-a="lerarq" data-v="${id}">${ic('aberto')}${lugarDe(id) ? 'Continuar lendo aqui' : 'Abrir o livro'}</button><button class="link" data-a="crono" data-v="${id}">${ic('relogio')}Vou ler no papel, só contar o tempo</button>` : `<button class="b g" data-a="crono" data-v="${id}">${ic('toca', 'ch')}${st === 'lendo' ? 'Continuar lendo' : 'Começar a ler'}</button>`}` : `${ARQ[id] ? `<button class="b g" data-a="lerarq" data-v="${id}">${ic('aberto')}Abrir o livro</button>` : ''}<div class="feito">${ic('trofeu')}<p><b>Você terminou este livro</b>${m.fim ? 'em ' + fmtDia(m.fim) : ''}${m.inicio && m.fim && m.fim >= m.inicio ? `, em ${entre(m.inicio, m.fim) + 1} ${entre(m.inicio, m.fim) ? 'dias' : 'dia'}` : ''}</p></div><button class="b leve g" data-a="fotolivro" data-v="${id}">${ic('camera')}${(((N.S.casa.album || {})[id] || {})[eu]) ? 'Trocar a foto do álbum' : 'Guardar uma foto no álbum'}</button>`}
   ${ARQ[id] ? '' : naNuvem(id) ? (PASSA[id] ? `<p class="det" role="status" data-passa="${id}">${situacao(id)}</p>` : `<button class="b leve g" data-a="baixaarq">${ic('baixa')}${veioDoOutro(id) ? 'Receber o arquivo ' + (ela === 'fran' ? 'da Fran' : 'do Bruno') : 'Baixar do meu outro aparelho'}</button>`) : `<button class="b leve g" data-a="poearq">${ic('arquivo')}Tenho o PDF ou ebook deste livro</button>`}
   ${secaoAud(id)}
   ${textoPrev(eu, id) ? `<p class="det dica">${ic('brilho')}<span>${textoPrev(eu, id)}</span></p>` : ''}
   <section><h3>Situação</h3><div class="ops">${Object.keys(STATUS).map(k => `<button class="op ${st === k ? 'on' : ''}" data-a="st" data-v="${k}" aria-pressed="${st === k}">${ic(SI[k])}${STATUS[k]}</button>`).join('')}</div>
   <div class="acoes"><button data-a="${naLista(eu, id) ? 'ltira' : 'lpoe'}" data-v="${id}">${ic(naLista(eu, id) ? 'certo' : 'alvo')}<span>${naLista(eu, id) ? 'Está na sua lista de ' + ANO + '. Tirar' : 'Pôr na minha lista de ' + ANO}</span></button>${st === 'lendo' ? `<button data-a="lihoje" ${(N.S.dias[eu] || {})[dia()] ? 'disabled' : ''}>${ic('fogo')}<span>${(N.S.dias[eu] || {})[dia()] ? 'Leitura de hoje registrada' : 'Li hoje'}</span></button>` : ''}${pos === 0 ? `<button disabled>${ic('marca')}<span>É o próximo da fila</span></button>` : `<button data-a="prox">${ic('marca')}<span>Marcar como próximo</span></button>`}${pos < 0 ? `<button data-a="nafila">${ic('fila')}<span>Pôr no fim da fila</span></button>` : `<button data-a="sfila">${ic('fecha')}<span>Tirar da fila</span></button>`}${st !== 'lido' || d.status !== 'lido' ? `<button data-a="plano" data-v="${id}">${ic('juntos')}<span>${np && np.livro === id ? 'Ajustar o plano de vocês' : 'Ler este livro juntos'}</span></button>` : ''}${tp ? `<button data-a="maisd" aria-expanded="${!!f.mais}">${ic('filtro')}<span>Capítulo, formato e datas</span>${ic(f.mais ? 'cima' : 'seta')}</button>` : ''}</div>
   ${av ? `<div class="par">${st === 'lido' ? campo('Página atual', `<input id="pagina" type="number" inputmode="numeric" min="0" value="${h(m.pagina || '')}">`) : ''}${campo('Capítulo atual', `<input id="capitulo" maxlength="30" value="${h(m.capitulo || '')}">`)}${!tp || !m.pagina ? campo('Progresso em %', `<input id="pct" type="number" inputmode="numeric" min="0" max="100" value="${h(m.pct == null ? '' : m.pct)}">`, 'para quando não há página') : ''}${campo('Formato', sel('formato', [['fisico', 'Físico'], ['ebook', 'eBook']], m.formato || 'fisico'))}</div><div class="par">${campo('Começou em', `<input id="inicio" type="date" value="${h(m.inicio || '')}">`)}${campo('Terminou em', `<input id="fim" type="date" value="${h(m.fim || '')}" ${st === 'lido' ? '' : 'disabled'}>`)}</div>` : ''}</section>
   <section class="outro">${avatar(ela)}<div><h3>${ela === 'fran' ? 'Leitura da Fran' : 'Leitura do Bruno'}</h3><p class="det">${[d.status === 'lido' ? 'terminou o livro' : '', d.formato === 'ebook' ? 'eBook' : d.status ? 'livro físico' : '', d.pagina && d.status !== 'lido' ? 'página ' + h(d.pagina) : '', d.capitulo ? 'capítulo ' + h(d.capitulo) : '', d.inicio ? 'começou em ' + fmtDia(d.inicio) : '', d.fim ? 'terminou em ' + fmtDia(d.fim) : ''].filter(Boolean).join(', ') || 'Ainda não começou.'}${textoPrev(ela, id) ? '<br>' + textoPrev(ela, id) : ''}</p></div></section></div>
  <div class="painelaba" data-aba="conversa" ${ab === 'conversa' ? '' : 'hidden'}><section id="conversa"><h3>Conversa, notas e citações</h3>
   <div class="ops">${[['nota', 'Nota'], ['citacao', 'Citação'], ['bilhete', 'Bilhete']].map(x => `<button class="op ${(f.tn || 'nota') === x[0] ? 'on' : ''}" data-a="tn" data-v="${x[0]}" aria-pressed="${(f.tn || 'nota') === x[0]}">${x[1]}</button>`).join('')}</div>
   ${f.tn === 'citacao' ? `<button class="b leve" data-a="ocr" ${f.ocr ? 'disabled' : ''}>${ic('camera')}<span data-ocr>${f.ocr || 'Ler de uma foto da página'}</span></button><div class="ops">${Object.keys(CORES).map(k => `<button class="op ${f.cor === k ? 'on' : ''}" data-a="cor" data-v="${k}" aria-pressed="${f.cor === k}"><em class="ponto" style="background:${CORES[k][1]}"></em>${CORES[k][0]}</button>`).join('')}</div>` : f.tn === 'bilhete' ? `<p class="det">${NOMES[ela]} só descobre o bilhete quando chegar na página. Você também não vê avisos sobre ele aqui.</p>` : ''}${campo(f.tn === 'bilhete' ? 'Bilhete para ' + (ela === 'fran' ? 'a Fran' : 'o Bruno') : 'Texto', '<textarea id="ntexto" rows="3" maxlength="4000"></textarea>')}${campo(f.tn === 'bilhete' ? 'Abre na página' : 'Página em que está', `<input id="npag" type="number" inputmode="numeric" min="1" value="${h(f.tn === 'bilhete' ? '' : m.pagina || '')}">`, f.tn === 'bilhete' ? 'escolha uma página mais à frente do que ' + (ela === 'fran' ? 'ela' : 'ele') + ' está' : `${NOMES[ela]} só vê depois de passar dessa página ou terminar o livro. Sem página, só quando terminar.`)}
   <button class="b" data-a="addnota">${ic('pena')}Guardar</button>
   ${conversa ? `<ul class="notas">${conversa}</ul>` : ''}
   ${pres > 0 ? `<p class="trava-s">${ic('cad')} ${pres} ${pres === 1 ? 'mensagem' : 'mensagens'} ${DE[ela]} mais à frente no livro.</p>` : ''}${Object.keys(di).some(k => di[k].b && vis.indexOf(k) < 0) ? `<p class="trava-s">${ic('bilhete')} Um bilhete ${DE[ela]} espera por você mais à frente.</p>` : ''}</section>
  ${blocoPerguntas(id, f)}
  <section><h3>Avaliação e resenha</h3>${st === 'lido' ? `${estrelas(rm.estrelas || 0, 1)}${campo('Sua resenha', `<textarea id="resenha" rows="4" maxlength="6000">${h(rm.texto || '')}</textarea>`)}` : '<p class="det">Você avalia quando marcar o livro como lido.</p>'}
   ${d.temResenha && d.status === 'lido' ? (st === 'lido' ? (rd ? `<div class="dela"><b>${NOMES[ela]}</b>${estrelas(rd.estrelas || 0)}<p>${h(rd.texto || '')}</p></div>` : '<p class="det">Buscando a resenha.</p>') : `<p class="trava-s">${ic('cad')} ${NOMES[ela]} já avaliou. Abre para você quando terminar o livro.</p>`) : ''}</section>
</div>
  <div class="painelaba" data-aba="livro" ${ab === 'livro' ? '' : 'hidden'}><section><h3>Arquivo do livro</h3>${ARQ[id] ? `<p class="det">${h(ARQ[id].nome)}, ${tamanho(ARQ[id].tam)}.</p><p class="det" data-passa="${id}">${situacao(id)}</p>${N.membro ? (situacaoEnvio(id) ? `<p class="det" data-passa=">${id}">${situacaoEnvio(id)}</p>` : '') + (ARQ[id].de || /já recebeu/.test(situacaoEnvio(id)) ? '' : querEnviar(id) ? '<button class="link" data-a="naoenvia">Não enviar este</button>' : `<button class="b g" data-a="enviaarq">${ic('envia')}Enviar para ${ela === 'fran' ? 'a Fran' : 'o Bruno'}</button>`) : ''}<div class="duo"><button class="b leve" data-a="poearq">Trocar arquivo</button><button class="b leve" data-a="xarq">${ic('lixo')}Remover daqui</button></div>${ARQ[id].nuvem ? '<button class="link" data-a="xarqt">Remover de todos os meus aparelhos</button>' : ''}` : naNuvem(id) ? `<p class="det">${h(naNuvem(id).nome)}, ${tamanho(naNuvem(id).tam)}. ${veioDoOutro(id) ? (ela === 'fran' ? 'A Fran' : 'O Bruno') + ' enviou para você.' : 'Está no seu outro aparelho.'}</p>${PASSA[id] ? `<p class="det" data-passa="${id}">${situacao(id)}</p>` : ''}<div class="duo"><button class="b leve" data-a="baixaarq">${ic('baixa')}Baixar aqui</button><button class="b leve" data-a="xarqt">${ic('lixo')}Remover de todos</button></div>` : `<p class="det">PDF, EPUB, MOBI, AZW3, FB2 ou TXT. Aparece em todos os aparelhos ligados à sua conta. ${ela === 'fran' ? 'Para a Fran' : 'Para o Bruno'}, só vai se você enviar.</p><button class="b leve g" data-a="poearq">${ic('arquivo')}Escolher arquivo</button>`}</section><section><h3>Compra</h3><div class="ops">${Object.keys(CASA).map(k => `<button class="op ${(l.casa || 'desejado') === k ? 'on' : ''}" data-a="casa" data-v="${k}" aria-pressed="${(l.casa || 'desejado') === k}">${CASA[k]}</button>`).join('')}</div>
   ${campo('Link de compra', `<input id="link" type="url" inputmode="url" placeholder="Cole o link da loja" value="${h(l.link || '')}">`, f.elink ? `<strong class="erro">${h(f.elink)}</strong>` : oc === 'loja' ? 'Lendo a página da loja…' : f.mlink ? h(f.mlink) : 'Ao colar, a capa e o preço são buscados sozinhos.')}
   ${lj && lj.url ? `<a class="b" href="${h(lj.url)}" target="_blank" rel="noopener noreferrer">${ic('compra')}Ver na loja · ${h(lj.dominio)}</a>` : `<a class="b leve" href="https://www.amazon.com.br/s?k=${encodeURIComponent(l.titulo + ' ' + l.autor)}&i=stripbooks" target="_blank" rel="noopener noreferrer">Pesquisar na Amazon</a>`}
   <div class="par">${campo('Preço', `<input id="preco" inputmode="decimal" placeholder="0,00" value="${l.preco ? h(real(l.preco).slice(3)) : ''}">`, l.preco ? h([l.precoLoja, l.precoData && 'conferido em ' + fmtDia(l.precoData), l.precoAuto && 'lido da página, confira na loja'].filter(Boolean).join(', ')) : '')}${lj && lj.url ? `<button class="b leve base" data-a="preco" ${oc ? 'disabled' : ''}>Conferir preço</button>` : ''}</div>
   <div class="par">${campo('Sugerido por', `<input id="sugerido" maxlength="60" value="${h(l.sugerido || '')}">`)}${campo('Exemplar com', `<input id="exemplar" maxlength="60" value="${h(l.exemplar || '')}">`)}</div>
   ${campo('Tags', `<input id="tags" maxlength="200" value="${h((l.tags || []).join(', '))}">`, 'separe por vírgula: casamento, teologia')}
   ${campo('Total de páginas', `<input id="paginas" type="number" inputmode="numeric" min="1" value="${h(l.paginas || '')}">`, h(l.fontePaginas ? 'fonte: ' + l.fontePaginas : l.paginas ? '' : 'não encontrado ainda'))}
   ${!l.paginas ? `<button class="b leve" data-a="procura" ${oc ? 'disabled' : ''}>${oc === 'busca' ? 'Procurando…' : 'Tentar buscar as páginas de novo'}</button>` : ''}</section>
  <section><h3>Capa</h3>${(l.capas || []).length ? `<div class="capas">${l.capas.map((c, i) => `<button data-a="capa" data-v="${i}" class="${c.url === l.capa ? 'on' : ''}" aria-pressed="${c.url === l.capa}"><img src="${h(c.url)}" alt="Capa ${i + 1}, ${h(c.fonte)}" referrerpolicy="no-referrer"><small>${h(c.fonte)}</small></button>`).join('')}</div>` : '<p class="det">Nenhuma capa encontrada ainda.</p>'}
   <button class="b leve" data-a="procura" ${oc ? 'disabled' : ''}>${oc === 'busca' ? 'Procurando…' : 'Buscar capas'}</button></section>
  <section><h3>Histórico</h3>${hist.length ? `<ul class="hist">${hist.slice(0, f.th ? 999 : 6).map(x => `<li><b>${NOMES[x.quem] || ''}</b> ${h(x.txt)}<small>${new Date(x.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></li>`).join('')}</ul>${hist.length > 6 && !f.th ? '<button class="link" data-a="th">Ver tudo</button>' : ''}` : '<p class="det">Nenhuma alteração ainda.</p>'}</section>
  <button class="b perigo" data-a="exclui">${ic('lixo')}Excluir livro</button></div>` };
};
FOLHAS.edita = f => {
  const l = f.id ? liv(f.id) : f.novo || {}; if (!l) return null; const x = f.id ? loc(l) : null;
  return { t: f.id ? 'Editar livro' : 'Confirmar livro', h: `${!f.id && l.capa ? `<div class="econf">${capa(l, 'm')}<p><b>Achei o livro.</b> Confira os dados e toque em Adicionar à estante.</p></div>` : ''}${campo('Título', `<input id="et" maxlength="160" value="${h(l.titulo || '')}">`)}${campo('Autor', `<input id="ea" maxlength="160" value="${h(l.autor || '')}">`)}${campo('Grupo', sel('eg', opLocal(), x ? x.g + '/' + x.s : lsv('ultg') || (porOrdem(grupos())[0] || '') + '/'))}${campo('Total de páginas', `<input id="ep" type="number" inputmode="numeric" min="1" value="${h(l.paginas || '')}">`, 'pode ficar em branco')}${campo('ISBN', `<input id="ei" inputmode="numeric" maxlength="17" value="${h(l.isbn || '')}">`, f.id ? 'opcional, ajuda a achar a capa certa' : '<span id="eiav" role="status">com o ISBN, os outros campos se preenchem sozinhos</span>')}${f.id ? '' : `<label class="liga"><input type="checkbox" id="eano"><span>Pôr também na minha lista de ${ANO}</span></label>`}<button class="b g" data-a="salvalivro">${f.id ? 'Salvar' : 'Adicionar à estante'}</button>` };
};
FOLHAS.add = f => ({ t: 'Adicionar livro', foco: '#aq', h: `${campo('Título, autor ou ISBN', `<input id="aq" type="search" enterkeyhint="search" value="${h(f.q || '')}" autocomplete="off">`)}<div class="duo"><button class="b" data-a="pesq" ${f.oc ? 'disabled' : ''}>${f.oc ? 'Pesquisando…' : 'Pesquisar'}</button><button class="b leve" data-a="camera">${ic('codigo')} Ler código</button></div>
  <div id="cam" hidden><video playsinline muted></video><p>Aponte para o código de barras no verso do livro.</p><button class="b leve" data-a="paracam">Parar câmera</button></div>
  ${f.msg ? `<p class="det" role="status">${h(f.msg)}</p>` : ''}
  <div class="res">${(f.res || []).map((r, i) => `<button data-a="pega" data-v="${i}">${capa(r, 'p')}<span><b>${h(r.titulo)}</b>${h(r.autor)}<small>${r.paginas ? r.paginas + ' páginas' : ''}</small></span></button>`).join('')}</div><button class="b leve g" data-a="importa">${ic('arquivo')}Tenho o PDF ou ebook</button><button class="link" data-a="manual">Digitar os dados à mão</button>` });
FOLHAS.grupos = () => ({ t: 'Grupos e subgrupos', h: `<div class="junto">${campo('Novo grupo', '<input id="ng" maxlength="60">')}<button class="b base" data-a="ng">Criar</button></div>
  ${porOrdem(grupos()).map((g, i, a) => { const G = grupos()[g], s = porOrdem(G.subs), q = Object.keys(livros()).filter(id => loc(liv(id)).g === g).length;
    const lin = (k, nome, qt, j, t, cls) => `<div class="gl ${cls}"><span><b>${h(nome)}</b><small>${qt} ${qt === 1 ? 'livro' : 'livros'}</small></span><span class="gb"><button data-a="sobe" data-v="${k}" ${j ? '' : 'disabled'} aria-label="Subir ${h(nome)}">${ic('cima')}</button><button data-a="desce" data-v="${k}" ${j < t - 1 ? '' : 'disabled'} aria-label="Descer ${h(nome)}">${ic('seta')}</button><button data-a="renomeia" data-v="${k}" aria-label="Renomear ${h(nome)}">${ic('lapis')}</button><button data-a="xgrupo" data-v="${k}" aria-label="Excluir ${h(nome)}">${ic('fecha')}</button></span></div>`;
    return `<div class="gcx">${lin(g, G.nome, q, i, a.length, '')}${s.map((x, j) => lin(g + '/' + x, G.subs[x].nome, Object.keys(livros()).filter(id => liv(id).grupo === g && liv(id).sub === x).length, j, s.length, 'gs')).join('')}<div class="junto">${campo('Novo subgrupo', `<input id="ns-${g}" maxlength="60">`)}<button class="b leve base" data-a="ns" data-v="${g}">Criar</button></div></div>`; }).join('')}` });
FOLHAS.renomeia = f => { const p = f.k.split('/'), G = grupos()[p[0]], x = p[1] ? G && G.subs && G.subs[p[1]] : G; return x && { t: p[1] ? 'Renomear subgrupo' : 'Renomear grupo', foco: '#rn', h: `${campo('Nome', `<input id="rn" maxlength="60" value="${h(x.nome)}">`)}<button class="b g" data-a="srn">Salvar nome</button>` }; };
FOLHAS.xgrupo = f => { const p = f.k.split('/'), G = grupos()[p[0]], x = p[1] ? G && G.subs && G.subs[p[1]] : G; if (!x) return null;
  const q = Object.keys(livros()).filter(id => liv(id).grupo === p[0] && (!p[1] || liv(id).sub === p[1])).length;
  const ops = opLocal().filter(o => p[1] ? o[0] !== f.k : o[0].split('/')[0] !== p[0]);
  return { t: 'Excluir “' + x.nome + '”', h: q ? `<p>${q === 1 ? 'Há 1 livro aqui. Ele não será apagado.' : 'Há ' + q + ' livros aqui. Eles não serão apagados.'}</p>${campo(q === 1 ? 'Mover o livro para' : 'Mover os livros para', sel('mv', ops, p[1] ? p[0] + '/' : '/'))}<button class="b perigo" data-a="cxg">Mover e excluir</button>` : `<p>Não há livros aqui.</p><button class="b perigo" data-a="cxg">Excluir</button>` }; };
const praFila = () => { const fl = fila(); return Object.keys(livros()).filter(id => fl.indexOf(id) < 0 && pes(N.eu, id).status !== 'lido'); };
FOLHAS.fila = () => { const fl = fila(), tem = praFila().length;
  return { t: 'Fila de leitura', h: `${tem ? `<button class="b g" data-a="fa">${ic('mais')}Adicionar livros</button>` : ''}${fl.length ? `<p class="det">${fl.length === 1 ? 'Um livro na fila.' : `${fl.length} livros na fila. Arraste pela alça para mudar a ordem.`}</p><ol class="fila" id="fila">${fl.map((id, i) => `<li data-id="${id}"><button class="alca" aria-label="Mover ${h(liv(id).titulo)}. Use as setas do teclado ou arraste">${ic('alca')}</button><button class="fl" data-a="abre" data-v="${id}">${capa(liv(id), 'p')}<span class="ft"><small>${i ? i + 1 + 'º' : 'Próximo'}</small><b>${h(liv(id).titulo)}</b><small>${h(liv(id).autor)}</small></span></button><span class="gb">${i ? `<button data-a="fs" data-v="${id}" aria-label="Pôr ${h(liv(id).titulo)} em primeiro">${ic('topo')}</button>` : ''}<button data-a="fx" data-v="${id}" aria-label="Tirar ${h(liv(id).titulo)} da fila">${ic('fecha')}</button></span></li>`).join('')}</ol>` : `<div class="nada">${ic('fila')}<b>A fila está vazia</b><p>Escolha os próximos livros e a ordem em que querem ler.</p></div>`}` }; };
FOLHAS.filtros = () => { const G = grupos()[F.grupo], t = tags(); return { t: 'Filtros', h: `${campo('Pessoa', sel('xp', [['', 'Os dois'], ['bruno', 'Bruno'], ['fran', 'Fran']], F.pessoa), 'sem status escolhido, mostra o que essa pessoa já começou')}${campo('Status', sel('xs', [['', 'Todos'], ['desejado', 'Desejado'], ['comprado', 'Comprado, aguardando leitura'], ['nao', 'Não começou'], ['lendo', 'Lendo'], ['pausado', 'Pausado'], ['abandonado', 'Abandonado'], ['lido', 'Lido'], ['fav', 'Favoritos']], F.st))}${campo('Grupo', sel('xg', [['', 'Todos']].concat(porOrdem(grupos()).map(g => [g, grupos()[g].nome]), [['-', 'Sem grupo']]), F.grupo))}${G && G.subs ? campo('Subgrupo', sel('xb', [['', 'Todos']].concat(porOrdem(G.subs).map(s => [s, G.subs[s].nome])), F.sub)) : ''}${campo('Quem adicionou', sel('xq', [['', 'Qualquer um'], ['bruno', 'Bruno'], ['fran', 'Fran']], F.por))}${campo('Tag', sel('xt', [['', 'Todas']].concat(t.map(x => [x, x])), F.tag), t.length ? '' : 'nenhum livro tem tag ainda')}<button class="b g" data-a="fecha">Ver ${porOrdem(livros()).filter(passa).length} livros</button><button class="link" data-a="limpa">Limpar filtros</button>` }; };
/* ---------- perfil, conquistas, álbum, cápsula e perguntas ---------- */
const CAPDIA = '2027-12-31', temAviso = nativo && typeof nativo.vigia === 'function';
const copia = t => { const ok = () => toast('Copiado.'), velho = () => { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy') ? ok() : toast('Não deu para copiar.'); } catch (e) {} a.remove(); }; try { navigator.clipboard.writeText(t).then(ok, velho); } catch (e) { velho(); } };
const medalhas = p => `<div class="medalhas">${conquistas(N.S, p).sort((a, b) => b.tem - a.tem || b.v / b.alvo - a.v / a.alvo).map(x => `<div class="md ${x.tem ? 'tem' : ''}"><span>${ic(x.ic)}</span><b>${x.nome}</b><small>${x.tem ? x.como : x.alvo > 1 ? x.v.toLocaleString('pt-BR') + ' de ' + x.alvo.toLocaleString('pt-BR') : x.como}</small></div>`).join('')}</div>`;
FOLHAS.perfil = f => {
  const p = f.p || N.eu, x = perfil(p), eu = p === N.eu, d = periodo(diasCheios(N.S, p), '2027-01-01', '2999-12-31'), ls = lidos(p).sort((a, b) => (pes(p, b).fim || '') < (pes(p, a).fim || '') ? -1 : 1), fv = x.fav && liv(x.fav), sq = sequencia(N.S.dias[p] || {});
  if (f.ed && eu) return { t: 'Editar perfil', h: `${campo('Frase', `<input id="pfrase" maxlength="120" value="${h(x.frase || '')}">`, 'algo que diga quem você é como leitor')}${campo('Versículo do ano', `<textarea id="pverso" rows="3" maxlength="400">${h(x.verso || '')}</textarea>`)}${campoLivro('pfav', 'Livro favorito', x.fav, { t: 'Livro favorito', nada: 'Ainda não escolhi' })}<button class="b g" data-a="salvaperfil">Guardar perfil</button>` };
  return { t: eu ? 'Meu perfil' : 'Perfil ' + DE[p], h: `<div class="perfil"><div class="pfoto">${avatar(p, 'xg')}${eu ? `<button class="bic" data-a="fotoperfil" aria-label="${x.foto ? 'Trocar foto' : 'Pôr foto'}">${ic('camera')}</button>` : ''}</div><h1>${NOMES[p]}</h1>${x.frase ? `<p class="pfr">${h(x.frase)}</p>` : eu ? '<p class="det">Ponha uma foto e escreva uma frase sua.</p>' : ''}
  <div class="pnum"><span><b>${ls.length}</b>${ls.length === 1 ? 'livro lido' : 'livros lidos'}</span><span><b>${d.p.toLocaleString('pt-BR')}</b>páginas</span><span><b>${sq}</b>${sq === 1 ? 'dia seguido' : 'dias seguidos'}</span></div></div>
  ${eu ? `<div class="duo"><button class="b leve" data-a="editaperfil">${ic('lapis')}Editar perfil</button>${x.foto ? '<button class="b leve" data-a="semfoto">Tirar foto</button>' : `<button class="b leve" data-a="fotoperfil">${ic('camera')}Pôr foto</button>`}</div>` : ''}
  ${x.verso ? `<section class="verso"><h3>Versículo do ano</h3><p>${h(x.verso)}</p></section>` : ''}${fv ? `<section><h3>Livro favorito</h3><button class="pcab" data-a="abre" data-v="${x.fav}">${capa(fv, 'm')}<span><b class="tit">${h(fv.titulo)}</b><small>${h(fv.autor)}</small></span></button></section>` : ''}
  <section><h3>Lista de ${ANO}: ${placar(p)}</h3>${prateleira(p)}<p class="det">${textoRitmo(p)}</p></section><section><h3>Conquistas</h3>${medalhas(p)}</section>${eu ? '' : ''}<button class="link" data-a="perfil" data-v="${outro(p)}">Ver o perfil ${DE[outro(p)]}${ic('dir')}</button>` };
};
/* Recorte: quem chama diz a proporção, o que fazer com a foto e para onde voltar. */
function pegaFoto(prop, t, usa, volta) { escolheFoto().then(url => { abre('recorta', { t, url, usa, volta }); const f = folha; ligaRecorte($('#corte'), prop).then(c => { if (folha !== f) return c.destroy(); f.corte = c; const b = $('[data-a=usafoto]'); if (b) b.disabled = false; }).catch(e => { toast(e.message, 6000); if (folha === f) abre(volta.tipo, volta); }); }).catch(e => toast(e.message, 5000)); }
FOLHAS.recorta = f => ({ t: f.t, h: `<div class="corte"><img id="corte" src="${f.url}" alt="Foto escolhida"></div><div class="duo"><button class="b leve" data-a="girafoto">${ic('desfaz')}Girar</button><button class="b leve" data-a="xfoto">Cancelar</button></div><button class="b g" data-a="usafoto" disabled>Usar foto</button>` });
FOLHAS.album = () => {
  const a = N.S.casa.album || {}, ids = Object.keys(a).filter(i => liv(i) && (a[i].bruno || a[i].fran)).sort((x, y) => Math.max(...Object.values(a[y]).map(z => z.em || 0)) - Math.max(...Object.values(a[x]).map(z => z.em || 0))), falta = lidos(N.eu).filter(i => !(a[i] || {})[N.eu]), im = (i, p) => { const x = a[i][p]; if (!x) return ''; const u = foto(p, i, x.em, () => { if (folha && folha.tipo === 'album') mexeu(); }); return `<figure style="--r:${(x.w || 1) / (x.h || 1)}">${u ? `<img src="${u}" alt="Foto ${DE[p]} com ${h(liv(i).titulo)}">` : '<span role="status">Buscando a foto…</span>'}<figcaption>${avatar(p, 'mm')}${p === N.eu ? `<input id="lg-${i}" maxlength="140" placeholder="Escreva uma legenda" aria-label="Legenda" value="${h(x.leg || '')}"><button class="link" data-a="legenda" data-v="${i}">Guardar</button>` : `<span>${h(x.leg || '')}</span>`}</figcaption>${p === N.eu ? `<button class="link" data-a="xfotolivro" data-v="${i}">Tirar foto</button>` : ''}</figure>`; };
  return { t: 'Álbum da leitura', h: `${ids.length ? ids.map(i => `<section class="alb"><h3>${h(liv(i).titulo)}</h3>${im(i, 'bruno')}${im(i, 'fran')}</section>`).join('') : `<div class="nada">${ic('album')}<b>O álbum começa no primeiro livro terminado</b><p>Ao marcar um livro como lido, guarde uma foto: vocês com ele, o café da manhã, o lugar onde terminaram. Ela pode entrar na retrospectiva do mês.</p></div>`}${falta.length ? `<section><h3>Lidos sem foto</h3><div class="fila-f">${falta.map(i => `<button class="convite" data-a="fotolivro" data-v="${i}">${capa(liv(i), 'p')}<span><b>${h(liv(i).titulo)}</b><small>Guardar uma foto</small></span>${ic('camera')}</button>`).join('')}</div></section>` : ''}` };
};
const capsula = p => (N.S.casa.capsula || {})[p];
function cartaoCapsula() {
  const eu = capsula(N.eu), o = capsula(outro(N.eu)), f = entre(dia(), CAPDIA); if (f > 320 && !eu) return `<button class="brinde" data-a="capsula">${ic('ampulheta')}<span><b>Cápsula do tempo</b><small>${o ? NOMES[outro(N.eu)] + ' já escreveu a carta. Falta a sua.' : 'Escreva hoje uma carta para abrir em 31 de dezembro'}</small></span>${ic('dir')}</button>`;
  return (eu || o) && f <= 0 && f > -30 ? `<button class="brinde" data-a="capsula">${ic('bilheteab')}<span><b>A cápsula do tempo abriu</b><small>Leiam juntos o que escreveram no começo do ano</small></span>${ic('dir')}</button>` : '';
}
FOLHAS.capsula = () => {
  const eu = N.eu, ela = outro(eu), a = capsula(eu), b = capsula(ela), f = entre(dia(), CAPDIA), ab = f <= 0, carta = (p, c) => `<section class="cartaa"><h3>${avatar(p, 'mm')}Carta ${DE[p]}</h3><small>escrita em ${fmtDia(dia(c.ts))}</small><p>${h(c.texto)}</p></section>`;
  if (ab && (a || b)) return { t: 'Cápsula do tempo', h: `${a && a.texto ? carta(eu, a) : ''}${b ? b.texto ? carta(ela, b) : `<p class="trava-s">${ic('cad')} A carta ${DE[ela]} abre quando ${NOMES[ela]} entrar no aplicativo.</p>` : ''}` };
  return { t: 'Cápsula do tempo', h: `<div class="capsula">${ic('ampulheta')}<b>${f} ${f === 1 ? 'dia' : 'dias'}</b><p>para abrir, em 31 de dezembro de 2027</p></div>${a ? `<div class="feito">${ic('cad')}<p><b>A sua carta está fechada</b>desde ${fmtDia(dia(a.ts))}. Nem você lê antes da hora.</p></div>` : `${campo('Carta para abrir no fim do ano', `<textarea id="captexto" rows="9" maxlength="8000">${h(lsv('capras') || '')}</textarea>`, 'O que você espera deste ano? O que quer agradecer, pedir, lembrar?')}<button class="b g" data-a="lacra">${ic('cad')}Fechar a cápsula</button>`}<p class="trava-s">${ic(b ? 'cad' : 'pena')} ${b ? `${NOMES[ela]} já fechou a carta ${ela === 'fran' ? 'dela' : 'dele'}.` : `${NOMES[ela]} ainda não escreveu.`}</p>${a ? '<button class="link" data-a="xcapsula">Apagar e escrever outra</button>' : ''}` };
};
function blocoPerguntas(id, f) {
  const eu = N.eu, ela = outro(eu), l = liv(id), m = pes(eu, id), fim = m.status === 'lido', em = (porcento(l, m) || 0) / 100, ps = perguntas(id, em, fim), mn = pega('notas/' + eu + '/' + id) || {}, di = pega('notasIdx/' + ela + '/' + id) || {}, dn = pega('notas/' + ela + '/' + id) || {};
  const fala = (p, t) => `<div class="dela"><b>${NOMES[p]}</b><p>${h(t)}</p></div>`, at = ps.find(p => p.livre && !mn[p.k]), px = ps.find(p => !p.livre), ja = ps.filter(p => p.livre && mn[p.k]).reverse();
  return `<section class="pergs"><h3>Perguntas para conversar</h3>${at ? `<p class="pq">${at.q}</p>${di[at.k] ? `<p class="trava-s">${ic('cad')} ${NOMES[ela]} já respondeu. Responda para ver.</p>` : ''}${campo('Sua resposta', '<textarea id="ptexto" rows="3" maxlength="4000"></textarea>')}<button class="b" data-a="responde" data-v="${at.k}">Responder</button>` : ''}${px ? `<p class="det">${at ? 'A próxima abre ' : 'A próxima pergunta abre '}${px.quando}.</p>` : ''}
  ${ja.map(p => { const v = di[p.k] && chegouLa(m, di[p.k]) && dn[p.k]; return `<div class="pqj"><p class="pq">${p.q}</p>${fala(eu, mn[p.k].texto)}${v ? fala(ela, v.texto) : `<p class="det">${di[p.k] ? NOMES[ela] + ' já respondeu, de um ponto mais à frente. Abre quando você chegar lá.' : 'Esperando a resposta ' + DE[ela] + '.'}</p>`}</div>`; }).join('')}</section>`;
}
/* Coisas que acontecem sozinhas: cápsula que abre, conquista nova, quadro da tela inicial e vigia de recados. */
let tRot, quadroAnt = '', vigiaAnt = '';
function rotina() { clearTimeout(tRot); tRot = setTimeout(() => { if (!N.eu) return;
  const c = pega('pref/' + N.eu + '/capsula'), a = capsula(N.eu); if (capsulaAberta(c) && a && !a.texto) { const u = {}; u['casa/capsula/' + N.eu + '/texto'] = c.texto; grava(u); }
  const t = conquistas(N.S, N.eu).filter(x => x.tem), v = lsv('selos'); if (!v) lsv('selos', Object.fromEntries(t.map(x => [x.id, 1]).concat([['ok', 1]]))); else { const n = t.filter(x => !v[x.id]); if (n.length && !ler) { n.forEach(x => { v[x.id] = 1; }); lsv('selos', v); if (!v.novo) toast('Conquista nova: ' + n.map(x => x.nome).join(', ') + '.', 5000); } }
  acertaTotais(); mandaQuadro(); vigia(); }, 900); }
function mandaQuadro(ja) {
  if (!temAviso || !N.eu) return; const c = crono(), pl = plano(), id = (c && c.l) || lendoDe(N.eu)[0] || (pl && pl.livro) || fila()[0], l = id && liv(id), o = { eu: N.eu, titulo: l ? l.titulo : '', autor: l ? l.autor : '', capa: l && /^https:/.test(l.capa || '') ? l.capa : '', p: {} };
  ['bruno', 'fran'].forEach(p => { const n = l ? porcento(l, pes(p, id)) : 0; o.p[p] = { nome: NOMES[p], pct: n || 0, foto: (perfil(p).foto || '').split(',')[1] || '' }; }); const t = JSON.stringify(o); if (t === quadroAnt && !ja) return; quadroAnt = t; try { nativo.quadro(t); } catch (e) {}
}
function vigia() {
  if (!temAviso) return; const c = lsv('avisos') && N.membro ? credencial() : null, o = outro(N.eu || 'bruno'), t = c ? JSON.stringify(Object.assign(c, { eu: N.eu, quem: o, nome: NOMES[o], livros: Object.fromEntries(Object.keys(livros()).map(i => [i, liv(i).titulo])) })) : '';
  if (!c && lsv('avisos') && N.membro) return; if (t === vigiaAnt) return; vigiaAnt = t; try { nativo.vigia(t); } catch (e) {}
}
function numeros() {
  const M = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], DU = ['bruno', 'fran'];
  const ano = String(Math.max(2027, new Date().getFullYear())), c = p => M.map((_, i) => lidos(p).filter(id => (pes(p, id).fim || '').slice(0, 7) === ano + '-' + String(i + 1).padStart(2, '0')).length), B = c('bruno'), Fr = c('fran'), mx = Math.max(1, ...B, ...Fr);
  const md = p => { const d = lidos(p).map(id => pes(p, id)).filter(x => x.inicio && x.fim && x.fim >= x.inicio).map(x => Math.round((deDia(x.fim) - deDia(x.inicio)) / 864e5) + 1); return d.length ? Math.round(d.reduce((a, b) => a + b, 0) / d.length) + (d.length === 1 && d[0] === 1 ? ' dia' : ' dias') : 'sem dados'; };
  const sq = p => { const n = sequencia(N.S.dias[p] || {}); return n + (n === 1 ? ' dia' : ' dias'); }, an = {}, chs = {}; DU.forEach(p => { an[p] = periodo(chs[p] = diasCheios(N.S, p), ano + '-01-01', ano + '-12-31'); });
  const anel = (p, r) => { const v = Math.min(100, feitos(p).length / Math.max(1, metaDe(p)) * 100); return `<circle cx="60" cy="60" r="${r}" class="tr"/>${v ? `<circle cx="60" cy="60" r="${r}" class="${p}" pathLength="100" stroke-dasharray="${v} 100" transform="rotate(-90 60 60)"/>` : ''}`; };
  const lin = (i, t, f) => `<tr><th scope="row">${ic(i)}${t}</th><td>${f('bruno')}</td><td>${f('fran')}</td></tr>`;
  return `<h1>Números de ${ano}</h1><section class="aneis"><svg viewBox="0 0 120 120" role="img" aria-label="Bruno: ${placar('bruno')}. Fran: ${placar('fran')}">${anel('bruno', 52)}${anel('fran', 36)}</svg><div>${DU.map(p => `<p class="${p}"><b>${feitos(p).length}<span> de ${metaDe(p)}</span></b>${NOMES[p]}<small>${textoRitmo(p)}</small></p>`).join('')}</div></section>
  <table class="tab"><tr><td></td><th scope="col">Bruno</th><th scope="col">Fran</th></tr>${lin('fogo', 'Dias seguidos', sq)}${lin('paginas', 'Páginas marcadas', p => an[p].p.toLocaleString('pt-BR'))}${lin('relogio', 'No cronômetro', p => an[p].min >= 1 ? horas(an[p].min) : '0 min')}${lin('aberto', 'Tempo por livro', md)}</table>
  <button class="brinde" data-a="retro">${ic('brilho')}<span><b>Retrospectiva do mês</b><small>Uma imagem pronta para Stories ou post</small></span>${ic('dir')}</button>
  <div class="dupla"><button class="brinde" data-a="album">${ic('album')}<span><b>Álbum da leitura</b><small>Uma foto por livro terminado</small></span>${ic('dir')}</button></div>
  ${nomeia('', 'Conquistas')}${DU.map(p => `<p class="cqn">${avatar(p, 'mm')}<b>${NOMES[p]}</b> ${conquistas(N.S, p).filter(x => x.tem).length} de ${conquistas(N.S, p).length}</p>${medalhas(p)}`).join('')}
  ${nomeia('', 'Dias de leitura')}${DU.map(p => `<div class="cal ${p}"><p>${avatar(p, 'mm')}<b>${NOMES[p]}</b> ${an[p].dias} ${an[p].dias === 1 ? 'dia' : 'dias'}</p><div role="img" aria-label="${NOMES[p]} leu em ${an[p].dias} dias de ${ano}">${M.map((m, i) => { const q = new Date(+ano, i + 1, 0).getDate(); return `<span><small>${m}</small>${Array.from({ length: 31 }, (_, j) => { if (j >= q) return '<i class="nd"></i>'; const k = ano + '-' + String(i + 1).padStart(2, '0') + '-' + String(j + 1).padStart(2, '0'); return `<i class="n${nivel(chs[p][k])}${k === dia() ? ' hj' : ''}"></i>`; }).join('')}</span>`; }).join('')}</div></div>`).join('')}<p class="cleg">menos <i class="n0"></i><i class="n1"></i><i class="n2"></i><i class="n3"></i><i class="n4"></i> mais páginas no dia</p>
  ${nomeia('', 'Livros terminados por mês')}${B.concat(Fr).some(Boolean) ? '' : `<p class="det">Nenhum livro terminado em ${ano} ainda. O primeiro aparece aqui.</p>`}<div class="graf" role="img" aria-label="Lidos por mês. Bruno: ${B.join(', ')}. Fran: ${Fr.join(', ')}.">${M.map((m, i) => `<div><span class="cols"><i class="cb" style="height:${B[i] / mx * 100}%">${B[i] ? `<b>${B[i]}</b>` : ''}</i><i class="cf" style="height:${Fr[i] / mx * 100}%">${Fr[i] ? `<b>${Fr[i]}</b>` : ''}</i></span><small>${m}</small></div>`).join('')}</div>`;
}
FOLHAS.conta = f => { const lb = !!(N.S.pref[N.eu] || {}).lembrete; let s;
  if (N.estado !== 'local') s = `<p>${N.estado === 'ligado' ? 'Este celular está ligado à lista compartilhada.' : 'Sem conexão agora. O que você mudar sobe quando a internet voltar.'}</p><p class="det">Conta: ${h(N.conta || 'desconectada')}</p>${N.recebi ? `<p class="det">Última novidade recebida às ${new Date(N.recebi).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.</p>` : ''}${N.conta ? '<button class="b" data-a="buscaagora">Buscar novidades agora</button><button class="link" data-a="sair">Desligar este aparelho</button>' : '<button class="b" data-a="google">Entrar com o Google</button>'}`;
  else if (!N.conta) s = `<p>${convite() ? 'Entre com a sua conta Google, ' + NOMES[N.eu] + '. O celular fica ligado na hora.' : 'Entre com a sua conta Google e digite o código da lista.'} ${NOMES[outro(N.eu)]} faz o mesmo no outro celular, com a própria conta.</p><button class="b g" data-a="google" ${f.oc ? 'disabled' : ''}>${f.oc ? 'Aguardando o Google…' : 'Entrar com o Google'}</button>`;
  else s = `<p>Conta ${h(N.conta)} pronta. ${convite() ? `Falta só prender esta conta a <b>${NOMES[N.eu]}</b>.</p><input id="cod" type="hidden" value="${h(convite())}">` : `Falta o código da lista, que prende esta conta a <b>${NOMES[N.eu]}</b>.</p>${campo('Código da lista', '<input id="cod" autocapitalize="characters" autocomplete="off" maxlength="40">')}`}<button class="b g" data-a="codigo" ${f.oc ? 'disabled' : ''}>${f.oc ? 'Conferindo…' : 'Ligar este celular'}</button><button class="link" data-a="sair">Usar outra conta</button>`;
  return { t: 'Conta e sincronização', h: `<button class="brinde" data-a="perfil" data-v="${N.eu}">${avatar(N.eu)}<span><b>Meu perfil</b><small>Foto, frase, versículo e conquistas</small></span>${ic('dir')}</button>${s}${f.erro ? `<p class="erro" role="alert">${h(f.erro)}</p>` : ''}
  <h3>Você</h3>${N.estado === 'local' ? `<div class="ops">${['bruno', 'fran'].map(p => `<button class="op ${N.eu === p ? 'on' : ''}" data-a="eu" data-v="${p}" aria-pressed="${N.eu === p}">${NOMES[p]}</button>`).join('')}</div>` : `<p>${NOMES[N.eu]}</p>`}
  <h3>Meus aparelhos</h3><p class="det">Entre com a mesma conta Google no celular e no tablet. A lista, o ponto da leitura e os livros em PDF ou ebook aparecem nos dois.</p><label class="liga"><input type="checkbox" id="passa" ${passaLigado() ? 'checked' : ''}><span>Passar meus PDFs e ebooks entre os meus aparelhos</span></label>${N.membro ? `<label class="liga"><input type="checkbox" id="enviatudo" ${enviaTudo() ? 'checked' : ''}><span>Enviar meus PDFs e ebooks para ${N.eu === 'bruno' ? 'a Fran' : 'o Bruno'} automaticamente, inclusive os que já estão aqui</span></label>` : ''}
  <h3>Lembrete</h3><label class="liga"><input type="checkbox" id="lembrete" ${lb ? 'checked' : ''}><span>Lembrar aqui no aplicativo quando eu ficar dois dias sem registrar leitura</span></label>${temAviso && N.membro ? `<h3>Avisos</h3><label class="liga"><input type="checkbox" id="avisos" ${lsv('avisos') ? 'checked' : ''}><span>Avisar neste aparelho quando ${N.eu === 'bruno' ? 'a Fran' : 'o Bruno'} deixar um recado, um bilhete ou terminar um livro</span></label>` : ''}${temAviso ? `<h3>Tela inicial</h3><button class="b leve" data-a="poequadro">${ic('quadro')}Pôr o livro atual na tela inicial</button>` : ''}${temVersao ? `<h3>Atualizações</h3><p>${nativo.podeInstalar() ? (nativo.instalaSozinho() ? 'As versões novas entram sozinhas.' : 'As versões novas baixam sozinhas e o Android pede a sua confirmação.') : 'A atualização automática está desligada.'} Versão ${nativo.nomeVersao ? nativo.nomeVersao() : nativo.versao()}.</p>${nativo.podeInstalar() ? '' : '<button class="b leve" data-a="versaopode">Permitir atualização automática</button>'}` : ''}` }; };
FOLHAS.plano = f => {
  const at = plano(); if (!f.pv) { const fl = fila().filter(i => ['bruno', 'fran'].some(p => pes(p, i).status !== 'lido')); f.pv = !f.v && at ? { livro: at.livro, ini: at.ini, fim: at.fim } : at && at.livro === f.v ? { livro: at.livro, ini: at.ini, fim: at.fim } : { livro: f.v || fl[0] || porOrdem(livros())[0], ini: dia(), fim: soma(dia(), 29) }; }
  const v = f.pv, l = liv(v.livro) || {}, ok = v.ini && v.fim && v.fim >= v.ini, n = ok ? entre(v.ini, v.fim) + 1 : 0, ed = at && at.livro === v.livro;
  const conta = p => { const o = ondeEsta(l, pes(p, v.livro)); return o == null ? `<b>${NOMES[p]}</b>: marque a página no livro para eu calcular.` : o >= l.paginas ? `<b>${NOMES[p]}</b> já terminou.` : `<b>${NOMES[p]}</b>: ${pag(Math.ceil((l.paginas - o) / Math.max(1, entre(v.ini > dia() ? v.ini : dia(), v.fim) + 1)))} por dia.`; };
  return { t: 'Ler juntos', h: `<p>Escolham um livro e até quando querem terminar. O aplicativo diz quanto ler por dia e mostra quem está na frente.</p>${campoLivro('plv', 'Livro', v.livro, { t: 'Ler juntos' })}${l.paginas ? '' : campo('Total de páginas do livro', `<input id="plpag" type="number" inputmode="numeric" min="1">`, 'preciso dele para dividir por dia')}
  <div class="par">${campo('Começar em', `<input id="plini" type="date" value="${h(v.ini)}">`)}${campo('Terminar até', `<input id="plfim" type="date" value="${h(v.fim)}">`)}</div><div class="ops">${[[14, '2 semanas'], [30, '30 dias'], [60, '60 dias']].map(x => `<button class="op ${n === x[0] ? 'on' : ''}" data-a="pldur" data-v="${x[0]}" aria-pressed="${n === x[0]}">${x[1]}</button>`).join('')}</div>
  ${!ok ? '<p class="erro">A data de terminar precisa ser depois da data de começar.</p>' : v.fim < dia() ? '<p class="erro">Essa data já passou.</p>' : l.paginas ? `<div class="dela"><p>${conta('bruno')}\n${conta('fran')}</p></div>` : ''}
  ${at && !ed ? `<p class="det">Este plano entra no lugar do atual, de “${h(liv(at.livro).titulo)}”.</p>` : ''}<button class="b g" data-a="splano">${ed ? 'Salvar plano' : 'Começar o plano'}</button>${at ? '<button class="b perigo" data-a="xplano">Encerrar o plano atual</button>' : ''}` };
};
FOLHAS.ler = () => {
  const pl = plano(), ja = {}, a = lendoDe(N.eu), b = [pl && pl.livro].concat(fila()).filter(i => i && !pes(N.eu, i).status), c = porOrdem(livros()).filter(i => !pes(N.eu, i).status), l = a.concat(b, a.length ? [] : c).filter(i => !ja[i] && (ja[i] = 1)).slice(0, 12);
  return { t: 'O que você vai ler agora?', h: `<div class="res">${l.map(i => { const m = pes(N.eu, i); return `<button data-a="crono" data-v="${i}">${capa(liv(i), 'p')}<span><b>${h(liv(i).titulo)}</b><small>${m.pagina ? 'parou na página ' + m.pagina : m.status === 'lendo' ? 'já começou' : h(liv(i).autor)}</small></span><i class="bt">${ic('toca', 'ch')}</i></button>`; }).join('')}</div><button class="link" data-a="m2" data-v="estante">${ic('estante')}Ver a estante toda</button>` };
};
FOLHAS.leitura = () => {
  const c = crono(); if (!c) return null; const l = liv(c.l), m = pes(N.eu, c.l), pl = plano(), x = pl && pl.livro === c.l ? noPlano(pl, l, m, N.eu) : null;
  return { t: 'Lendo ' + l.titulo, h: `<div class="imersa ${c.ini ? '' : 'parada'}">${cheio(l)}<div class="disco"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="104" class="tr"/><circle cx="110" cy="110" r="104" class="vz" data-anel pathLength="100" stroke-dasharray="100" style="stroke-dashoffset:${100 - corrido(c) / 600 % 100}" transform="rotate(-90 110 110)"/></svg>${capa(l, 'd')}</div><h1>${h(l.titulo)}</h1><p class="rel" data-rel role="timer">${relogio(corrido(c))}</p><p class="onde">${x && x.tipo === 'falta' ? 'Hoje, até a página ' + x.alvo : m.pagina ? 'Você parou na página ' + m.pagina : 'Boa leitura'}</p>
  <div class="ctl"><button data-a="pausa"><span>${ic(c.ini ? 'pausa' : 'toca', 'ch')}</span>${c.ini ? 'Pausar' : 'Continuar'}</button><button class="pr" data-a="parei"><span>${ic('para', 'ch')}</span>Parei de ler</button><button data-a="conversa" data-v="${c.l}"><span>${ic('pena')}</span>Anotar</button></div><p class="dz">Pode sair desta tela. O tempo continua contando.</p></div>` };
};
FOLHAS.fim = f => {
  const l = liv(f.id); if (!l) return null; const m = pes(N.eu, f.id), n = lidos(N.eu).filter(i => (pes(N.eu, i).fim || '') >= '2027').length, r = pega('resenhas/' + N.eu + '/' + f.id) || {}, o = pes(outro(N.eu), f.id).status === 'lido', dd = m.inicio && m.fim && m.fim >= m.inicio ? entre(m.inicio, m.fim) + 1 : 0;
  return { t: 'Livro terminado', h: `<div class="festa">${f.ja ? '' : `<div class="papel" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i * 53) % 900}ms;--g:${(i * 47) % 360}deg;--d:${(i % 2 ? 1 : -1) * (10 + i * 7 % 40)}px"></i>`).join('')}</div>`}<div class="pouso ${f.ja ? '' : 'cai'}">${capa(l, 'd')}</div><div class="tabua"></div><h1>Você terminou</h1><p class="ft1">${h(l.titulo)}</p><p class="onde">${[dd && dd + (dd === 1 ? ' dia' : ' dias'), l.paginas && l.paginas + ' páginas', n && n + 'º livro de 2027'].filter(Boolean).join(', ')}${o ? '<br>Agora os dois já leram. Dá para conversar sobre o livro todo.' : ''}</p>${estrelas(r.estrelas || 0, 1)}<button class="b ouro" data-a="resenhar">${ic('pena')}Escrever uma resenha</button><button class="b fosco" data-a="fotolivro" data-v="${f.id}">${ic('camera')}${(((N.S.casa.album || {})[f.id] || {})[N.eu]) ? 'Trocar a foto do álbum' : 'Guardar uma foto no álbum'}</button><button class="link" data-a="verlivro">Ver o livro</button></div>` };
};
FOLHAS.qual = f => {
  const d = f.d; return { t: 'De qual livro é este arquivo?', h: `<div class="feito">${ic('arquivo')}<p><b>${h(d.titulo)}</b>${h([d.autor, d.paginas && d.paginas + ' páginas', tamanho(f.file.size)].filter(Boolean).join(', '))}</p></div>${campoLivro('qlv', 'Livro da estante', f.melhor, { t: 'De qual livro é?', novo: 'Livro novo', nota: i => ARQ[i] && 'troca o arquivo que já tem' }, f.melhor && f.melhor === f.achei ? 'achei pelo título' : f.achei ? '' : 'não achei esse título na estante')}${N.membro ? `<label class="liga"><input type="checkbox" id="qenv" ${(f.env == null ? enviaTudo() : f.env) ? 'checked' : ''}><span>Enviar também para ${N.eu === 'bruno' ? 'a Fran' : 'o Bruno'}</span></label>` : ''}<button class="b g" data-a="squal">Guardar o livro</button>` };
};
FOLHAS.parei = f => {
  const c = crono(); if (!c) return null; const l = liv(c.l), m = pes(N.eu, c.l), mi = Math.max(1, Math.round(corrido(c) / 6e4));
  const arq = f.ate != null || f.pct != null, sp = !l.paginas && f.pct != null;
  return { t: 'Parei de ler', h: `<p><b>${h(l.titulo)}</b></p>${sp ? `<p>Você chegou a <b>${f.pct}%</b> do livro.</p>` : ''}<div class="par" ${sp ? 'hidden' : ''}>${campo('Comecei na página', `<input id="crde" type="number" inputmode="numeric" min="0" value="${h(f.de != null ? f.de : c.de || m.status !== 'lido' && m.pagina || '')}">`)}${campo('Parei na página', `<input id="crate" type="number" inputmode="numeric" min="0" value="${h(f.ate || '')}">`, l.paginas ? 'de ' + l.paginas + (f.aprox ? ', calculado pelo ponto do ebook' : '') : '')}</div>${campo('Minutos lendo', `<input id="crmin" type="number" inputmode="numeric" min="1" max="1440" value="${mi}">`, mi > 240 ? 'O cronômetro ficou ligado bastante tempo. Ajuste se esqueceu dele.' : 'pode corrigir')}<button class="b g" data-a="scrono">Guardar leitura</button><button class="b leve g" data-a="${arq ? 'lerarq' : 'leitura'}" data-v="${c.l}">Continuar lendo</button><button class="link" data-a="xcrono">Descartar este tempo</button>` };
};
FOLHAS.retro = f => {
  const q = f.quem || 'nos', quem = q === 'nos' ? ['bruno', 'fran'] : [N.eu], at = dia().slice(0, 7), ms = {}; ms[at] = 1;
  ['bruno', 'fran'].forEach(p => { Object.keys(N.S.dias[p] || {}).forEach(d => { ms[d.slice(0, 7)] = 1; }); Object.keys(N.S.pessoal[p] || {}).forEach(i => { const x = pes(p, i).fim; if (x) ms[x.slice(0, 7)] = 1; }); });
  const meses = Object.keys(ms).filter(x => x <= at).sort().reverse(); if (!f.mes) f.mes = meses.find(x => !doMes(N.S, x, quem).vazio && (x !== at || new Date().getDate() > 7 || meses.length < 2)) || meses.find(x => !doMes(N.S, x, quem).vazio) || at;
  const r = doMes(N.S, f.mes, quem), ct = r.citacoes, nm = x => NOMEMES[+x.slice(5) - 1] + ' de ' + x.slice(0, 4);
  const esc = f.cit === '-' ? null : ct.find(x => x.k === f.cit) || ct.slice().sort((a, b) => a.texto.length - b.texto.length)[0]; f.r = r; f.qm = quem; const alb = N.S.casa.album || {}, fts = []; r.lidos.forEach(x => x.quem.forEach(p => { if ((alb[x.id] || {})[p]) fts.push([x.id, p]); })); const fc = /^f:/.test(f.cit || '') ? f.cit.split(':') : null; f.ret = fc && fts.some(x => x[0] === fc[1] && x[1] === fc[2]) ? foto(fc[2], fc[1], alb[fc[1]][fc[2]].em, () => { if (folha === f) montaRetro(); }) || ' ' : null; f.esc = f.ret ? null : esc;
  return { t: 'Retrospectiva do mês', h: `<div class="par">${campo('Mês', sel('rtmes', meses.map(x => [x, nm(x)]), f.mes))}${campo('Quem', sel('rtq', [['nos', 'Os dois'], ['eu', 'Só ' + NOMES[N.eu]]], q))}</div>${r.vazio ? `<p class="vazio">Ainda não há leitura registrada em ${nm(f.mes)}. Marque páginas ou termine um livro e a imagem aparece aqui.</p>` : `<div class="rtimg ${f.fmt === 'p' ? 'post' : ''}">${f.img ? `<img src="${f.img}" alt="Retrospectiva de ${nm(f.mes)}">` : '<p role="status">Montando a imagem…</p>'}</div>
  <div class="duo rtb"><button class="b" data-a="partilha" ${f.img ? '' : 'disabled'}>Compartilhar</button><button class="b leve" data-a="guardaimg" ${f.img ? '' : 'disabled'}>Salvar imagem</button></div>
  <h3>Cores</h3><div class="rtt" role="group" aria-label="Cores">${Object.keys(RTEMAS).map(k => { const x = RTEMAS[k][1], on = (f.tema || 'capa') === k; return `<button data-a="rtema" data-v="${k}" aria-pressed="${on}"><em class="t-${k}" ${x ? `style="background:radial-gradient(circle at 50% 42%,${x.a},${x.b})"` : ''}></em>${RTEMAS[k][0]}</button>`; }).join('')}</div>
  <h3>Figurinhas</h3><div class="ops figs" role="group" aria-label="Figurinhas, até 4">${Object.keys(FIGURAS).map(k => `<button class="op ${(f.figs || []).indexOf(k) >= 0 ? 'on' : ''}" data-a="rfig" data-v="${k}" aria-pressed="${(f.figs || []).indexOf(k) >= 0}" aria-label="${FIGURAS[k][0]}">${ic(k)}</button>`).join('')}</div>
  <div class="par rtop">${campo('Formato', sel('rtf', [['s', 'Stories'], ['p', 'Post']], f.fmt || 's'))}${ct.length || fts.length ? campo('Destaque', sel('rtc', [['-', 'Só os livros']].concat(fts.map(x => ['f:' + x[0] + ':' + x[1], 'Foto de ' + NOMES[x[1]] + ': ' + liv(x[0]).titulo.slice(0, 34)]), ct.map(x => [x.k, NOMES[x.p] + ': ' + x.texto.slice(0, 48)])), f.ret ? f.cit : esc ? esc.k : '-')) : ''}</div>${ct.length ? '' : '<p class="det">As citações que vocês guardarem nos livros podem aparecer na imagem.</p>'}`}` };
};
async function montaRetro() {
  const f = folha; if (!f || f.tipo !== 'retro' || !f.r || f.r.vazio) return; const n = f.vez = (f.vez || 0) + 1; f.img = f.cv = null; pintaFolha();
  try { const cv = await desenhaRetro({ mes: f.mes, r: f.r, livros: livros(), quem: f.qm, citacao: f.esc, post: f.fmt === 'p', tema: f.tema, figuras: f.figs, retrato: f.ret && f.ret.trim() }); if (folha !== f || f.vez !== n) return; f.img = cv.toDataURL('image/jpeg', .93); pintaFolha(); } catch (e) { if (folha === f) toast('Não consegui montar a imagem.'); }
}
async function entrega(partilha) {
  const f = folha, nome = 'biblioteca-' + f.mes + '.jpg', b64 = f.img.split(',')[1];
  if (nativo) {
    if (typeof nativo.imagem !== 'function') return toast('Para isso, instale o aplicativo atualizado. Por enquanto, tire um print da imagem.', 6000);
    try { await pedeNativo('imagem', 30000, nome, b64, !!partilha); if (!partilha) toast('Imagem salva na galeria.'); } catch (e) { toast(e.message === 'tempo' ? 'O celular demorou a responder. Tente de novo.' : e.message); } return;
  }
  const bl = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/jpeg' }), a = new File([bl], nome, { type: 'image/jpeg' });
  if (partilha && navigator.canShare && navigator.canShare({ files: [a] })) { try { await navigator.share({ files: [a] }); } catch (e) { if (e.name !== 'AbortError') toast('Não consegui abrir o compartilhamento.'); } return; }
  const l = document.createElement('a'); l.href = URL.createObjectURL(bl); l.download = nome; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 20000); toast('Imagem salva nos downloads.');
}
FOLHAS.confirma = f => ({ t: f.t, h: `<p>${h(f.m)}</p><button class="b${f.bom ? '' : ' perigo'}" data-a="sim">${h(f.b)}</button><button class="b leve" data-a="nao">${f.bom ? 'Deixar como está' : 'Cancelar'}</button>` });

/* ---------- buscas ---------- */
async function completa(id, forca) {
  const l = liv(id); if (!l || ocup[id]) return null;
  ocup[id] = 'busca'; if (forca) pintaFolha();
  let r = null; try { r = await procura(l); } catch (e) {}
  delete ocup[id]; const a = liv(id); if (!a) return null;
  const u = {}, c = 'casa/livros/' + id + '/';
  if (r) {
    if (r.capas.length) { const v = {}; const tds = (a.capas || []).concat(r.capas).filter(x => !v[x.url] && (v[x.url] = 1)).slice(0, 10); if (JSON.stringify(tds) !== JSON.stringify(a.capas || [])) u[c + 'capas'] = tds; if (!a.capa) u[c + 'capa'] = r.capas[0].url; }
    if (!a.paginas && r.paginas) { u[c + 'paginas'] = r.paginas; u[c + 'fontePaginas'] = r.fontePaginas; }
    if (!a.isbn && r.isbn && !a.paginas === !!r.paginas) u[c + 'isbn'] = r.isbn;
    if (Object.keys(u).length) grava(u);
  }
  if (forca) { mexeu(true); toast(!r || !r.rede ? 'As fontes não responderam. Tente de novo daqui a pouco.' : Object.keys(u).length ? 'Encontrei informações novas.' : 'Nada novo encontrado.'); }
  return r;
}
async function faltantes(manual) {
  if (ocup.capas || navigator.onLine === false) { if (manual && navigator.onLine === false) toast('Sem internet agora.'); return; }
  const t = lsv('tent') || {}, lista = porOrdem(livros()).filter(id => (!liv(id).capa || !liv(id).paginas) && (manual || !(Date.now() - (t[id] || 0) < 216e5)));
  if (!lista.length) { if (manual) toast('Nenhuma capa ou página faltando.'); return; }
  let n = 0, seg = 0;
  for (let i = 0; i < lista.length; i++) {
    ocup.capas = (i + 1) + ' de ' + lista.length; if (!folha && aba === 'estante' && document.activeElement.id !== 'busca') desenha();
    const antes = !!(liv(lista[i]) || {}).capa, r = await completa(lista[i]);
    if (r && r.rede) { t[lista[i]] = Date.now(); seg = 0; } else if (++seg >= 4) break;
    if (!antes && (liv(lista[i]) || {}).capa) n++;
    await new Promise(z => setTimeout(z, 350));
  }
  lsv('tent', t); delete ocup.capas; mexeu(true);
  if (manual) toast(seg >= 4 ? 'As fontes de capas não responderam agora. O aplicativo tenta de novo sozinho.' : n ? n + (n === 1 ? ' capa nova.' : ' capas novas.') : 'Nenhuma capa nova desta vez.');
}
async function confere(id, url) {
  if (ocup[id]) return; ocup[id] = 'loja'; if (folha) { folha.mlink = ''; folha.elink = ''; } pintaFolha();
  const lj = loja(url); let r = null, caps = [];
  try { r = await lerLoja(url); if (r.isbn) { const p = await porIsbn(r.isbn); if (p) { r.capas = r.capas.concat(p.capas); r.paginas = p.paginas; r.fp = p.fontePaginas; } } caps = await boas(r.capas); } catch (e) {}
  delete ocup[id]; const a = liv(id); if (!a || a.link !== url) return;
  const u = {}, c = 'casa/livros/' + id + '/';
  if (r && r.preco) { u[c + 'preco'] = r.preco; u[c + 'precoLoja'] = lj.nome; u[c + 'precoData'] = dia(); u[c + 'precoAuto'] = true; }
  if (caps.length) { const v = {}; u[c + 'capas'] = caps.concat(a.capas || []).filter(x => !v[x.url] && (v[x.url] = 1)).slice(0, 10); if (!a.capa) u[c + 'capa'] = caps[0].url; }
  if (r && r.isbn && !a.isbn) u[c + 'isbn'] = r.isbn;
  if (r && r.paginas && !a.paginas) { u[c + 'paginas'] = r.paginas; u[c + 'fontePaginas'] = r.fp; }
  if (folha && folha.id === id) folha.mlink = r && r.preco ? 'Preço atualizado.' : 'A loja não deixou ler o preço. Digite o valor abaixo.';
  if (Object.keys(u).length) grava(u, r && r.preco ? { livro: id, txt: 'conferiu o preço: ' + real(r.preco) } : null);
  mexeu(true);
}

/* ---------- câmera ---------- */
let cam = null;
function paraCamera() { if (cam) { cam.fim = true; cam.s.getTracks().forEach(t => t.stop()); cam = null; } const c = $('#cam'); if (c) c.hidden = true; }
async function camera() {
  const diz = m => { folha.msg = m; folha.q = $('#aq') ? $('#aq').value : ''; pintaFolha(); const i = $('#aq'); if (i) i.focus(); };
  if (nativo) { try { const v = await pedeNativo('escanear'), i = isbn13(v); if (i) { folha.q = i; return pesq(i); } if (v) diz('Esse código não é de livro. O certo começa com 978 ou 979.'); } catch (e) { diz(e.message); } return; }
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) return diz('Este navegador não lê código de barras. Digite o ISBN no campo acima, são os 13 números embaixo do código.');
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const eu = cam = { s, fim: false }, v = $('#cam video'); if (!v) return paraCamera();
    $('#cam').hidden = false; v.srcObject = s; await v.play();
    const det = new window.BarcodeDetector({ formats: ['ean_13'] });
    while (!eu.fim) {
      const r = await det.detect(v).catch(() => []), i = r.map(x => isbn13(x.rawValue)).filter(Boolean)[0];
      if (i) { paraCamera(); folha.q = i; return pesq(i); }
      await new Promise(z => setTimeout(z, 250));
    }
  } catch (e) { paraCamera(); diz('Não consegui abrir a câmera. Libere a permissão no navegador ou digite o ISBN no campo acima.'); }
}
async function pesq(q) {
  if (!q.trim()) return; const f = folha; f.q = q; f.oc = true; f.msg = ''; f.res = []; pintaFolha();
  const i = isbn13(q); let r;
  if (i) { const x = await porIsbn(i); r = x && x.titulo ? [Object.assign(x, { capa: ((await boas(x.capas))[0] || {}).url })] : x && x.achou === false ? [] : null; }
  else r = await pesquisa(q);
  if (folha !== f) return; f.oc = false;
  if (!r) f.msg = 'As fontes não responderam. Tente de novo ou digite os dados à mão.'; else if (!r.length) f.msg = i ? 'ISBN não encontrado. Digite os dados à mão.' : 'Nada encontrado. Confira o título ou digite os dados à mão.'; else if (r.certo) f.msg = 'Mostrando resultados para “' + r.certo + '”.';
  f.res = r || []; f.isbnq = i; pintaFolha(); if (i && f.res.length) confirmaLivro(f.res[0], i);
}
/* Código lido e livro achado: vai direto para a ficha preenchida, com o botão de adicionar. */
function confirmaLivro(x, i) { const ja = Object.keys(livros()).find(k => isbn13(liv(k).isbn || '') === i); if (ja) { abre('livro', { id: ja }); return toast('Esse livro já está na estante.'); } abre('edita', { novo: Object.assign({}, x, { isbn: x.isbn || i }) }); }
document.addEventListener('input', e => { if (e.target.id === 'ei') { const v = e.target.value.replace(/[^0-9Xx]/g, ''), i = (v.length === 13 || v.length === 10) && isbn13(v); if (i) completaFicha(i); } });
/* ISBN digitado na própria ficha: completa só o que está em branco. */
async function completaFicha(i) {
  const f = folha; if (!f || f.tipo !== 'edita' || f.id || f.buscou === i) return; f.buscou = i; const av = $('#eiav'); if (av) av.textContent = 'Procurando os dados deste livro…'; const x = await porIsbn(i).catch(() => null), cp = x && x.titulo ? ((await boas(x.capas))[0] || {}).url : null; if (folha !== f || !$('#et')) return;
  if (!x || !x.titulo) { if (!x || x.achou !== false) f.buscou = ''; if ($('#eiav')) $('#eiav').textContent = x && x.achou === false ? 'Não achei este ISBN. Preencha à mão.' : 'As fontes não responderam. Preencha à mão ou tente de novo.'; return; }
  const v = { titulo: $('#et').value.trim() || x.titulo, autor: $('#ea').value.trim() || x.autor || '', paginas: $('#ep').value || x.paginas, isbn: i }; lsv('ultg', $('#eg').value); const ano = $('#eano') && $('#eano').checked; f.novo = Object.assign({}, x, v, { capa: cp }); pintaFolha(); if ($('#eano')) $('#eano').checked = !!ano;
}

/* ---------- ações ---------- */
function muda(id, c, v, txt) { const u = {}; u['casa/livros/' + id + '/' + c] = v; grava(u, txt && { livro: id, txt }); }
function mudaEu(id, o, txt, leu, np) { const u = {}; if ('pagina' in o) o = Object.assign({ mao: Date.now() }, o); Object.keys(o).forEach(k => { u['pessoal/' + N.eu + '/' + id + '/' + k] = o[k]; }); if (leu) { if (!(N.S.dias[N.eu] || {})[dia()]) u['dias/' + N.eu + '/' + dia()] = 1; somaPag(u, id, np); } const v0 = leu ? visiveis(id).length : 0; grava(u, txt && { livro: id, txt }); const v1 = leu ? visiveis(id).length - v0 : 0; if (v1 > 0) toast((v1 === 1 ? 'Uma mensagem' : v1 + ' mensagens') + ' ' + DE[outro(N.eu)] + (v1 === 1 ? ' abriu' : ' abriram') + ' para você.', 5000); }
const poeFila = (f, txt, id) => grava({ 'casa/fila': f.length ? f : null }, txt && { livro: id, txt });
function status(id, k) {
  const m = pes(N.eu, id), o = { status: k === 'nao' ? null : k };
  if (k === 'nao') { o.inicio = null; o.pagina = null; o.capitulo = null; o.pct = null; }
  if (k === 'lendo' && !m.inicio) o.inicio = dia();
  if (k === 'lido') { o.fim = m.fim || dia(); o.pct = 100; if (!m.inicio) o.inicio = null; } else { o.fim = null; if (m.status === 'lido' && !m.pagina) o.pct = null; else if (m.status === 'lido' && m.pagina && liv(id).paginas) o.pct = Math.min(100, Math.round(m.pagina / liv(id).paginas * 100)); }
  const tp = liv(id).paginas, hj = (pega('dias/' + N.eu + '/' + dia() + '/s/m' + id) || {}).p || 0, rest = tp && m.pagina ? Math.max(0, tp - m.pagina) : 0;
  const difPag = k === 'lido' && m.status !== 'lido' ? rest : k === 'lendo' && m.status === 'lido' && m.fim === dia() && hj >= rest ? -rest : 0;
  if (m.status === 'lido' && k !== 'lido') o.temResenha = m.temResenha || null;
  mudaEu(id, o, k === 'lido' ? 'terminou de ler' : k === 'nao' ? 'voltou para não começou' : k === 'lendo' ? (m.inicio ? 'voltou a ler' : 'começou a ler') : k === 'pausado' ? 'pausou a leitura' : 'abandonou a leitura', k === 'lido' || k === 'lendo', difPag);
  if (k === 'lido' && fila().indexOf(id) === 0) poeFila(fila().slice(1));
}
function mover(k, d) {
  const p = k.split('/'), o = p[1] ? grupos()[p[0]].subs : grupos(), ks = porOrdem(o), i = ks.indexOf(p[1] || p[0]), j = i + d; if (j < 0 || j >= ks.length) return;
  ks.splice(j, 0, ks.splice(i, 1)[0]); const u = {}; ks.forEach((x, n) => { u['casa/grupos/' + (p[1] ? p[0] + '/subs/' + x : x) + '/ordem'] = n + 1; }); grava(u);
}
/* No APK o código da lista já vem dentro, então basta escolher a conta. */
function comConvite() {
  const c = convite(), foi = () => { toast('Pronto. Este celular está ligado.'); if (folha && folha.tipo === 'conta') fecha(); };
  if (N.estado !== 'local') return nativo && foi();
  if (c && N.conta) return entraNaLista(c).then(foi);
}
function baixa(nome, txt, tipo) {
  if (nativo) return salvaNativo(nome, tipo, txt).then(() => toast('Arquivo ' + nome + ' salvo.'), e => toast(e.message));
  const b = new Blob([txt], { type: tipo }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); toast('Arquivo ' + nome + ' salvo nos downloads.');
}
let tPasso;
const A = {
  eu(v) { const nova = !N.eu; escolheEu(v); if (nova) { setTimeout(faltantes, 600); if (nativo && N.estado === 'local') { desenha(); return abre('conta'); } } if (folha) pintaFolha(); desenha(); }, abre(v) { abre('livro', { id: v }); }, fecha() { fecha(); }, conta() { abre('conta'); },
  perfil(v) { abre('perfil', { p: v || N.eu }); }, mperfil(v) { A.m('folha:perfil'); folha.p = v; pintaFolha(true); }, album() { abre('album'); }, capsula() { abre('capsula'); },
  fotoperfil() { pegaFoto(1, 'Foto do perfil', c => { const u = {}; u['casa/perfil/' + N.eu + '/foto'] = c.getCroppedCanvas({ width: 240, height: 240, imageSmoothingQuality: 'high' }).toDataURL('image/jpeg', .84); grava(u); abre('perfil', { p: N.eu }); toast('Foto trocada.'); }, { tipo: 'perfil', p: N.eu }); },
  semfoto() { const u = {}; u['casa/perfil/' + N.eu + '/foto'] = null; grava(u); pintaFolha(); },
  editaperfil() { folha.ed = 1; pintaFolha(); },
  salvaperfil() { const u = {}, b = 'casa/perfil/' + N.eu + '/'; u[b + 'frase'] = $('#pfrase').value.trim() || null; u[b + 'verso'] = $('#pverso').value.trim() || null; u[b + 'fav'] = $('#pfav').value || null; grava(u); folha.ed = 0; pintaFolha(); toast('Perfil guardado.'); },
  usafoto() { const f = folha; if (!f.corte) return; const c = f.corte; f.corte = null; f.usa(c); try { c.destroy(); } catch (e) {} }, girafoto() { if (folha.corte) folha.corte.rotate(90); }, xfoto() { const v = folha.volta; abre(v.tipo, v); },
  fotolivro(v) { const volta = folha.tipo === 'album' ? { tipo: 'album' } : folha.tipo === 'fim' ? { tipo: 'fim', id: v, ja: 1 } : { tipo: 'livro', id: v }; pegaFoto(0, 'Foto do álbum', c => { let w = c.getCroppedCanvas({ maxWidth: 1080, maxHeight: 1080, imageSmoothingQuality: 'high' }), q = .78, d = w.toDataURL('image/jpeg', q); while (d.length > 420000 && q > .4) { q -= .1; d = w.toDataURL('image/jpeg', q); } const em = Date.now(), u = {}; guardaFoto(N.eu, v, em, d).catch(() => toast('Não consegui guardar a foto neste aparelho.')); u['casa/album/' + v + '/' + N.eu] = { em, w: w.width, h: w.height }; grava(u, { livro: v, txt: 'guardou uma foto no álbum' }); abre(volta.tipo, volta); toast('Foto guardada no álbum.'); }, volta); },
  xfotolivro(v) { pergunta('Tirar a foto do álbum?', 'Ela some para os dois.', 'Tirar foto', () => { const u = {}; u['casa/album/' + v + '/' + N.eu] = null; grava(u); tiraFoto(v); abre('album'); }, () => abre('album')); },
  legenda(v) { const t = $('#lg-' + v).value.trim().slice(0, 140), u = {}; u['casa/album/' + v + '/' + N.eu + '/leg'] = t || null; grava(u); toast('Legenda guardada.'); },
  abrebilhete(k) { const b = abertos(); b[k] = 1; lsv('bilhetes', b); pintaFolha(); },
  cor(v) { const t = $('#ntexto').value, p = $('#npag').value; folha.cor = folha.cor === v ? '' : v; pintaFolha(); $('#ntexto').value = t; $('#npag').value = p; },
  ocr() { const id = folha.id, pg = $('#npag').value, ja = $('#ntexto').value, cor = folha.cor, volta = { tipo: 'livro', id, aba: 'conversa', tn: 'citacao', cor }; const vaiLa = (t, x) => { abre('livro', Object.assign({}, volta, x)); const q = $('.fc-corpo'); q.scrollTop = $('.abas').offsetTop - 64; $('#ntexto').value = t; $('#npag').value = pg; }; pegaFoto(0, 'Corte só o trecho', c => { const cv = c.getCroppedCanvas({ maxWidth: 2200, maxHeight: 2200 }); vaiLa(ja, { ocr: 'Lendo a foto…' }); const f = folha; textoDaFoto(cv, n => { const e = $('[data-ocr]'); if (e && folha === f) e.textContent = 'Lendo a foto… ' + n + '%'; }).then(t => { if (folha !== f) return; f.ocr = ''; const at = [$('#ntexto').value.trim(), t].filter(Boolean).join('\n\n'), p = $('#npag').value; pintaFolha(); $('#ntexto').value = at; $('#npag').value = p; toast(t ? 'Confira o texto antes de guardar.' : 'Não achei texto nessa foto. Tente mais perto e com mais luz.', 5000); }).catch(e => { if (folha === f) { f.ocr = ''; const at = $('#ntexto').value; pintaFolha(); $('#ntexto').value = at; } toast(e.message || 'Não consegui ler a foto.', 5000); }); }, volta); },
  responde(k) { const i = folha.id, t = $('#ptexto').value.trim(), m = pes(N.eu, i); if (!t) return toast('Escreva a sua resposta.'); const base = m.status === 'lido' ? {} : m.pagina ? { pagina: m.pagina } : m.pct ? { pct: m.pct } : {}, u = {}, ts = Date.now(); u['notas/' + N.eu + '/' + i + '/' + k] = Object.assign({ texto: t, tipo: 'pergunta', ts }, base); u['notasIdx/' + N.eu + '/' + i + '/' + k] = Object.assign({ ts, q: 1 }, base); $('#ptexto').value = ''; grava(u, { livro: i, txt: 'respondeu uma pergunta' }); pintaFolha(); },
  lacra() { const t = $('#captexto').value.trim(); if (t.length < 20) return toast('Escreva um pouco mais antes de fechar a cápsula.'); pergunta('Fechar a cápsula?', 'Nem você nem ' + NOMES[outro(N.eu)] + ' vão ler até ' + fmtDia(CAPDIA) + '. Dá para apagar e escrever outra, mas não para espiar.', 'Fechar cápsula', () => { const u = {}, ts = Date.now(); u['pref/' + N.eu + '/capsula'] = { texto: t, ts, abre: CAPDIA }; u['casa/capsula/' + N.eu] = { ts, abre: CAPDIA }; lsv('capras', null); grava(u, { txt: 'fechou a cápsula do tempo' }); abre('capsula'); }, () => abre('capsula')); lsv('capras', t); const s = $('#folha .b.perigo'); if (s) s.classList.remove('perigo'); },
  xcapsula() { pergunta('Apagar a sua carta?', 'O texto se perde. Depois você pode escrever outra.', 'Apagar carta', () => { const u = {}; u['pref/' + N.eu + '/capsula'] = null; u['casa/capsula/' + N.eu] = null; grava(u); abre('capsula'); }, () => abre('capsula')); },
  rtema(v) { folha.tema = v; montaRetro(); }, rfig(v) { const f = folha, a = f.figs || (f.figs = []), i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else if (a.length > 3) return toast('Até 4 figurinhas.'); else a.push(v); montaRetro(); },
  copiacor() { const c = lsv('fcv'), t = falas().filter(y => y.x.cor === c).map(y => '“' + y.x.texto + '”\n' + liv(y.id).titulo + ', ' + liv(y.id).autor + (y.x.pagina ? ', pág. ' + y.x.pagina : '')).join('\n\n'); copia(t); },
  poequadro() { mandaQuadro(true); if (!nativo.poeQuadro()) toast('Segure o dedo na tela inicial, toque em Widgets e escolha Biblioteca.', 7000); },
  menu() { if (menu) return fechaMenu(); menu = true; empurra({ menu: 1 }); pintaMenu(); elMenu.className = 'on'; document.body.classList.add('trava'); barras(); const b = elMenu.querySelector('button'); if (b) b.focus({ preventScroll: true }); },
  m(v) { const [t, x] = v.split(':'); menu = false; elMenu.className = ''; document.body.classList.remove('trava');
    if (t === 'aba') { const de = aba; aba = x; if (x === de) { ignora = true; history.back(); } else if (de === 'inicio') troca({ aba: 1 }); else { ignora = true; history.go(x === 'inicio' ? -2 : -1); } desenha(true); window.scrollTo(0, 0); }
    else if (t === 'folha') { troca({ folha: 1 }); folha = {}; abre(x); } else if (x === 'retro') { troca({ folha: 1 }); folha = {}; A.retro(); } else { ignora = true; history.back(); barras(); A[x](); } },
  m2(v) { const ir = () => vai(v); fecha(); setTimeout(ir, 260); }, tema(v) { lsv('tema', v); tema(); pintaMenu(); desenha(); }, aba(v) { vai(v); }, vista(v) { lsv('vista', v); desenha(); }, fcv(v) { lsv('fcv', v); desenha(); },
  ler() { abre(crono() ? 'leitura' : 'ler'); }, leitura() { abre('leitura'); }, la(v) { folha.aba = v; document.querySelectorAll('[data-aba]').forEach(e => { e.hidden = e.dataset.aba !== v; }); document.querySelectorAll('.abas [data-v]').forEach(e => { e.setAttribute('aria-selected', e.dataset.v === v); }); const q = $('.fc-corpo'), t = $('.abas').offsetTop - 64; if (q.scrollTop > t) q.scrollTop = t; },
  passo(v) { const e = $('#pagina'), n = Math.max(0, (parseInt(e.value, 10) || 0) + +v), mx = liv(folha.id).paginas; if (mx && n > mx) return; e.value = n || ''; const r = $('#desliza'); if (r) { r.value = n; r.style.setProperty('--v', n / r.max * 100 + '%'); } clearTimeout(tPasso); const f = folha; tPasso = setTimeout(() => { if (folha === f && e.isConnected) e.dispatchEvent(new Event('change', { bubbles: true })); }, 700); },
  maisd() { folha.mais = !folha.mais; pintaFolha(); }, resenhar() { const i = folha.id; abre('livro', { id: i, aba: 'conversa' }); const e = $('#resenha'); if (e) { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); } }, verlivro() { abre('livro', { id: folha.id }); }, grupos() { abre('grupos'); }, fila() { abre('fila'); }, filtros() { abre('filtros'); }, add() { abre('add'); }, faltam() { faltantes(true); },
  recolhe(v) { if (rec[v]) delete rec[v]; else rec[v] = 1; lsv('rec', rec); desenha(); },
  fst(v) { F.st = v; desenha(); }, limpa() { Object.keys(F).forEach(k => { F[k] = ''; }); if (folha) fecha(); else desenha(); }, lemb() { lsv('lemb', dia()); desenha(); },
  renomeia(v) { abre('renomeia', { k: v, de: folha && folha.tipo }); },
  srn() { const n = $('#rn').value.trim(); if (!n) return toast('Escreva um nome.'); const p = folha.k.split('/'), u = {}, ant = p[1] ? grupos()[p[0]].subs[p[1]].nome : grupos()[p[0]].nome; u['casa/grupos/' + (p[1] ? p[0] + '/subs/' + p[1] : p[0]) + '/nome'] = n; const de = folha.de; if (n !== ant) grava(u, { txt: 'renomeou “' + ant + '” para “' + n + '”' }); if (de === 'grupos') abre('grupos'); else fecha(); },
  ng() { const n = $('#ng').value.trim(); if (!n) return toast('Escreva o nome do grupo.'); const u = {}; u['casa/grupos/' + novoId('g')] = { nome: n, ordem: Math.max(0, ...Object.keys(grupos()).map(g => grupos()[g].ordem || 0)) + 1 }; grava(u, { txt: 'criou o grupo “' + n + '”' }); pintaFolha(); },
  ns(g) { const n = $('#ns-' + g).value.trim(); if (!n) return toast('Escreva o nome do subgrupo.'); const s = grupos()[g].subs || {}, u = {}; u['casa/grupos/' + g + '/subs/' + novoId('s')] = { nome: n, ordem: Math.max(0, ...Object.keys(s).map(x => s[x].ordem || 0)) + 1 }; grava(u, { txt: 'criou o subgrupo “' + n + '”' }); pintaFolha(); },
  sobe(v) { mover(v, -1); pintaFolha(); }, desce(v) { mover(v, 1); pintaFolha(); }, xgrupo(v) { abre('xgrupo', { k: v }); },
  cxg() { const p = folha.k.split('/'), u = {}, para = $('#mv') ? $('#mv').value.split('/') : ['', '']; Object.keys(livros()).forEach(id => { const l = liv(id); if (l.grupo === p[0] && (!p[1] || l.sub === p[1])) { u['casa/livros/' + id + '/grupo'] = para[0] || null; u['casa/livros/' + id + '/sub'] = para[1] || null; } }); const n = p[1] ? grupos()[p[0]].subs[p[1]].nome : grupos()[p[0]].nome; u['casa/grupos/' + (p[1] ? p[0] + '/subs/' + p[1] : p[0])] = null; if (F.grupo === p[0]) { F.grupo = ''; F.sub = ''; } folha.tipo = 'grupos'; grava(u, { txt: 'excluiu “' + n + '”' }); abre('grupos'); },
  st(v) { const i = folha.id, era = pes(N.eu, i).status; status(i, v); if (v === 'lido' && era !== 'lido') return abre('fim', { id: i }); pintaFolha(); }, casa(v) { muda(folha.id, 'casa', v, v === 'comprado' ? 'marcou como comprado' : 'marcou como desejado'); pintaFolha(); },
  fav() { const m = pes(N.eu, folha.id); mudaEu(folha.id, { fav: m.fav ? null : true }, m.fav ? 'tirou dos favoritos' : 'marcou como favorito'); pintaFolha(); },
  lihoje() { const u = {}; if (!(N.S.dias[N.eu] || {})[dia()]) u['dias/' + N.eu + '/' + dia()] = 1; grava(u); pintaFolha(); },
  versaopode() { nativo.pedeInstalar(); }, versaoja() { nativo.instalaJa(); }, versaonao() { lsv('semauto', 1); desenha(); },
  importa() { escolheArq(null); }, poearq() { escolheArq(folha.id); }, lerarq(v) { abreLeitor(v); },
  enviaarq() { marcaEnvio(folha.id, true); toast('Vai para ' + (N.eu === 'bruno' ? 'a Fran' : 'o Bruno') + '. Chega quando o aplicativo abrir lá.'); }, naoenvia() { marcaEnvio(folha.id, false); },
  baixaarq() { const i = folha.id; if (N.estado !== 'ligado') return toast('Precisa de internet para baixar do outro aparelho.'); baixaJa(i); },
  xarqt() { const i = folha.id; pergunta('Remover de todos?', 'O arquivo sai deste e dos seus outros aparelhos. O livro, o progresso e as citações continuam.', 'Remover de todos', () => { recusa(i); const u = foraDeTodos(i); if (Object.keys(u).length) grava(u); (ARQ[i] ? apagaArquivo(i) : Promise.resolve()).then(() => { lsv('lugar.' + i, null); toast('Arquivo removido de todos os seus aparelhos.'); abre('livro', { id: i, aba: 'livro' }); }, () => toast('Não consegui remover o arquivo.')); }, () => abre('livro', { id: i, aba: 'livro' })); },
  xarq() { const i = folha.id; pergunta('Remover o arquivo?', 'O arquivo sai só deste aparelho. O livro, o progresso e as citações continuam.', 'Remover arquivo', () => { tiraDaqui(i).then(() => { lsv('lugar.' + i, null); toast('Arquivo removido.'); abre('livro', { id: i, aba: 'livro' }); }, () => toast('Não consegui remover o arquivo.')); }, () => abre('livro', { id: i, aba: 'livro' })); },
  squal() { const v = $('#qlv').value, { file, d, env } = folha, marca = i => { if (env != null && env !== enviaTudo()) marcaEnvio(i, env); }; if (v) { marca(v); return guardaArq(v, file, d); } const id = novoId('l'), u = {}, g = (lsv('ultg') || '/').split('/'), o = { titulo: d.titulo.slice(0, 160), autor: (d.autor || '').slice(0, 160), ordem: Math.max(0, ...Object.keys(livros()).map(k => liv(k).ordem || 0)) + 1, casa: 'comprado', por: N.eu, em: Date.now() }; if (grupos()[g[0]]) o.grupo = g[0]; if (d.paginas) { o.paginas = d.paginas; o.fontePaginas = 'arquivo PDF'; } if (d.isbn) o.isbn = d.isbn; u['casa/livros/' + id] = o; grava(u, { livro: id, txt: 'adicionou o livro' }); marca(id); return guardaArq(id, file, d); },
  plano(v) { abre('plano', { v }); }, pldur(v) { const f = folha.pv; if (!f.ini) f.ini = dia(); f.fim = soma(f.ini, +v - 1); pintaFolha(); },
  splano() {
    const v = folha.pv, l = liv(v.livro), u = {}, t = $('#plpag') ? parseInt($('#plpag').value, 10) || 0 : l.paginas; if (!v.ini || !v.fim || v.fim < v.ini) return toast('A data de terminar precisa ser depois da data de começar.'); if (v.fim < dia()) return toast('Essa data já passou.'); if (!t) return toast('Digite o total de páginas do livro.');
    const at = plano(), de = {}; ['bruno', 'fran'].forEach(p => { de[p] = at && at.livro === v.livro && at.de && at.ini === v.ini ? at.de[p] || 0 : ondeEsta(Object.assign({}, l, { paginas: t }), pes(p, v.livro)) || 0; });
    u['casa/plano'] = { livro: v.livro, ini: v.ini, fim: v.fim, de }; if (!l.paginas) { u['casa/livros/' + v.livro + '/paginas'] = t; u['casa/livros/' + v.livro + '/fontePaginas'] = 'digitado'; }
    grava(u, { livro: v.livro, txt: 'combinou de ler junto até ' + fmtDia(v.fim) }); fecha(); if (aba === 'inicio') window.scrollTo(0, 0); toast('Plano pronto. Ele fica na tela Início.'); },
  xplano() { const p = plano(), fim = ['bruno', 'fran'].every(x => pes(x, p.livro).status === 'lido'), vai = () => { grava({ 'casa/plano': null }, { livro: p.livro, txt: fim ? 'concluiu o plano de leitura' : 'encerrou o plano de leitura' }); if (folha) fecha(); }; if (fim) return vai(); pergunta('Encerrar o plano?', 'As páginas que vocês já marcaram continuam guardadas.', 'Encerrar', vai, () => abre('plano')); },
  crono(v) { const at = crono(); if (at) { if (at.l !== v) toast('Você ainda está lendo “' + liv(at.l).titulo + '”. Pare essa leitura primeiro.', 5000); return abre('leitura'); } const m = pes(N.eu, v); lsv('crono', { l: v, quem: N.eu, ini: Date.now(), ac: 0 }); if (m.status !== 'lendo') status(v, 'lendo'); abre('leitura'); },
  pausa() { const c = crono(); if (!c) return; if (c.ini) { c.ac = corrido(c); c.ini = 0; } else c.ini = Date.now(); lsv('crono', c); if (folha) pintaFolha(); else desenha(); },
  parei() { abre('parei'); }, xcrono() { lsv('crono', null); toast('Tempo descartado.'); fecha(); },
  scrono() {
    const c = crono(), l = liv(c.l), m = pes(N.eu, c.l), de = parseInt($('#crde').value, 10) || 0, ate = parseInt($('#crate').value, 10) || 0, mi = parseInt($('#crmin').value, 10) || 0;
    if (!(mi > 0) || mi > 1440) return toast('Confira os minutos.'); if (ate && l.paginas && ate > l.paginas) return toast('O livro tem ' + l.paginas + ' páginas.'); if (ate && ate < de) return toast('A página em que parou vem antes da página em que começou.');
    if (c.arq && m.status !== 'lido' && m.status !== 'lendo') status(c.l, 'lendo'); const fpct = !l.paginas && folha.pct != null ? folha.pct : null;
    const u = {}, x = { l: c.l, min: mi }, b = 'pessoal/' + N.eu + '/' + c.l + '/', v0 = visiveis(c.l).length; if (ate) { x.p = ate - de; if (m.status !== 'lido') { u[b + 'pagina'] = ate; u[b + 'mao'] = Date.now(); u[b + 'pct'] = l.paginas ? Math.round(ate / l.paginas * 100) : null; } } else if (fpct && m.status !== 'lido') u[b + 'pct'] = fpct;
    u['dias/' + N.eu + '/' + dia() + '/s/' + novoId('t')] = x; grava(u, { livro: c.l, txt: 'leu por ' + horas(mi) + (ate ? ' e chegou à página ' + ate : '') }); lsv('crono', null);
    const v1 = visiveis(c.l).length - v0; if (ate && ate === l.paginas && m.status !== 'lido') { abre('livro', { id: c.l }); toast('Você chegou ao fim. Toque em “lido” para avaliar o livro.', 6000); } else { fecha(); toast(v1 > 0 ? 'Leitura guardada. ' + (v1 === 1 ? 'Uma mensagem' : v1 + ' mensagens') + ' ' + DE[outro(N.eu)] + (v1 === 1 ? ' abriu' : ' abriram') + ' para você.' : 'Leitura guardada.', 5000); } },
  conversa(v) { abre('livro', { id: v, aba: 'conversa' }); const q = $('.fc-corpo'), t = $('.abas'); if (q && t) q.scrollTop = t.offsetTop - 64; },
  reagir(k) { folha.reag = folha.reag === k ? '' : k; pintaFolha(); }, reage(v) { const i = folha.id, k = folha.reag, at = (pes(N.eu, i).reag || {})[k], u = {}; u['pessoal/' + N.eu + '/' + i + '/reag/' + k] = at === v ? null : v; folha.reag = ''; grava(u); pintaFolha(); },
  responder(k) { folha.resp = folha.resp === k ? '' : k; pintaFolha(); const t = $('#rtexto'); if (t) t.focus(); },
  envia() { const i = folha.id, k = folha.resp, t = $('#rtexto').value.trim(), o = pega('notas/' + N.eu + '/' + i + '/' + k) || pega('notas/' + outro(N.eu) + '/' + i + '/' + k); if (!t) return toast('Escreva a resposta.'); if (!o) return toast('Essa nota foi apagada.'); const base = o.pagina ? { pagina: o.pagina } : o.pct ? { pct: o.pct } : {}, n = novoId('n'), u = {}; u['notas/' + N.eu + '/' + i + '/' + n] = Object.assign({ texto: t, tipo: 'resposta', r: k, ts: Date.now() }, base); u['notasIdx/' + N.eu + '/' + i + '/' + n] = Object.assign({ ts: Date.now() }, base); folha.resp = ''; $('#rtexto').value = ''; grava(u, { livro: i, txt: 'respondeu uma nota' }); pintaFolha(); },
  retro() { abre('retro'); montaRetro(); }, partilha() { entrega(true); }, guardaimg() { entrega(false); },
  estv(v) { lsv('estv', v || null); folhaLista = ''; desenha(true); window.scrollTo(0, 0); }, irlista() { lsv('estv', 'ano'); folhaLista = ''; vai('estante'); }, listade(v) { folhaLista = v; desenha(); }, montalista() { montaLista(); },
  ltira(v) { guardaLista(listaAno(N.eu).filter(x => x !== v)); toast('Saiu da sua lista. Continua na estante.'); folha ? pintaFolha() : desenha(); }, lpoe(v) { guardaLista(listaAno(N.eu).concat([v])); toast('Entrou na sua lista de ' + ANO + '.'); folha ? pintaFolha() : desenha(); },
  lsobe(v) { const l = listaAno(N.eu), i = l.indexOf(v); if (i > 0) { l.splice(i - 1, 0, l.splice(i, 1)[0]); guardaLista(l); } desenha(); },
  vernovo(v) { const l = v.split('|'), x = lsv('livv') || {}; l.forEach(i => { x[i] = 1; }); lsv('livv', x); desenha(); abre('livro', { id: l[0] }); },
  buscaagora() { atualiza(); toast('Buscando novidades…'); setTimeout(() => { if (folha && folha.tipo === 'conta') pintaFolha(); }, 2500); },
  prox() { const i = folha.id; poeFila([i].concat(fila().filter(x => x !== i)), 'marcou como próximo da fila', i); pintaFolha(); },
  nafila() { poeFila(fila().concat([folha.id]), 'pôs na fila', folha.id); pintaFolha(); }, sfila() { poeFila(fila().filter(x => x !== folha.id), 'tirou da fila', folha.id); pintaFolha(); },
  pegaaudio() { escolheAudio(folha.id); },
  poeaudio() { if (podeOuvir()) abre('audio', { id: folha.id }); }, buscaaudio() { const l = liv(folha.id); window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent('audiobook ' + l.titulo + ' ' + (l.autor || '')), '_blank'); },
  guardaaudio() { const id = folha.id, t = $('#ytl').value.trim(), a = leLink(t); if (!a) { folha.erro = t ? 'Não reconheci esse link. Cole o link de um vídeo ou de uma playlist do YouTube.' : 'Cole o link primeiro.'; folha.link = t; return pintaFolha(); } const at = audDe(id); if (!at || chaveAud(at) !== chaveAud(a)) guardaAudio(id, a); abre('livro', { id }); toast('Audiobook guardado. Já dá para ouvir.'); },
  tiraaudio() { const id = folha.id, v = () => abre('livro', { id }); pergunta('Tirar o audiobook?', 'Ele some para vocês dois. O que já ouviram continua nos números.', 'Tirar audiobook', () => { const u = {}; u['casa/livros/' + id + '/audio'] = null; if (AUD[id]) apagaAudios(id).catch(() => {}); grava(u, { livro: id, txt: 'tirou o audiobook' }); v(); }, v); },
  ouve(v) { const [id, i, s] = v.split('|'); abreOuvir(id, s ? Object.assign({}, ondeAud(id), { i: +i, s: +s }) : null); }, ovsai() { fechaOuvir(); },
  ovtoca() { if (!ouv.pronto) return; try { ouv.toca ? ouv.p.pauseVideo() : ouv.p.playVideo(); } catch (e) {} }, ovpula(v) { if (!ouv.pronto) return; leOuvir(); ouv.buscou = true; ouv.s = Math.max(0, Math.min(ouv.d - 1, ouv.s + +v)); ouv.p.seekTo(ouv.s, true); avisaTocador(); },
  ovparte(v) { if (!ouv.pronto) return; salvaOuvir(); +v > 0 ? ouv.p.nextVideo() : ouv.p.previousVideo(); },
  ovvel() { ouv.vel = VELS[(VELS.indexOf(ouv.vel) + 1) % VELS.length]; lsv('ovvel', ouv.vel); $('#ovvel').textContent = String(ouv.vel).replace('.', ',') + 'x'; if (ouv.pronto) ouv.p.setPlaybackRate(ouv.vel); avisaTocador(); },
  ovdorme() { const r = ouv.dorme > 0 ? Math.ceil((ouv.dorme - Date.now()) / 6e4) : 0, n = r > 30 ? 0 : r > 15 ? 45 : r > 0 ? 30 : 15; ouv.dorme = n ? Date.now() + n * 6e4 : 0; dormeTxt(); toast(n ? 'O áudio para em ' + n + ' minutos.' : 'Não vai parar sozinho.'); },
  ovluz() { ouv.luz = !ouv.luz; luz(ouv.luz); const b = $('[data-a=ovluz]'); b.setAttribute('aria-pressed', ouv.luz); b.classList.toggle('on', ouv.luz); },
  ovnota() { const e = $('#ovn'); leOuvir(); if (e.innerHTML) { e.innerHTML = ''; return; } ouv.nota = { i: ouv.i, s: Math.floor(ouv.s), f: ouvido(ouv) }; e.innerHTML = `<label class="campo"><span>Nota em ${tempo(ouv.nota.s)}</span><textarea id="ovtexto" rows="3" maxlength="4000"></textarea></label><button class="b ouro g" data-a="ovguarda">Guardar nota</button>`; $('#ovtexto').focus(); },
  ovguarda() { const t = $('#ovtexto').value.trim(), id = ouv.id, x = ouv.nota, l = liv(id), pg = converte(l, { f: x.f }), base = pg ? { pagina: pg } : { pct: Math.max(1, Math.round(x.f * 100)) }, k = novoId('n'), u = {}; if (!t) return toast('Escreva o texto da nota.'); u['notas/' + N.eu + '/' + id + '/' + k] = Object.assign({ texto: t, tipo: 'nota', ts: Date.now(), aud: { i: x.i, s: x.s } }, base); u['notasIdx/' + N.eu + '/' + id + '/' + k] = Object.assign({ ts: Date.now() }, base); grava(u, { livro: id, txt: 'escreveu uma nota' }); $('#ovn').innerHTML = ''; toast('Nota guardada na conversa do livro.'); },
  ovjanela() { nativo.flutua(); },
  ovfora() { avisaJanela(false); leOuvir(); salvaOuvir(); try { if (ouv.toca) ouv.p.pauseVideo(); } catch (e) {} window.open(endereco(ouv.a, ouv.i, ouv.s), '_blank'); },
  pegal(id) { const o = PEGA[id], e = $('#' + id); escolheLivros(Object.assign({ t: 'Escolher livro' }, o, { ids: Object.keys(livros()), v: e.value, usa: v => { const x = $('#' + id); if (!x) return; x.value = v[0]; const c = document.createElement('div'); c.innerHTML = campoLivro(id, '', v[0], o); x.parentNode.querySelector('.pegal').replaceWith(c.querySelector('.pegal')); x.dispatchEvent(new Event('change', { bubbles: true })); } })); },
  xesc() { fechaEsc(); }, ef(v) { esc.f = v; elEsc.querySelectorAll('[data-a=ef]').forEach(b => { const k = b.dataset.v === v; b.classList.toggle('on', k); b.setAttribute('aria-pressed', k); }); listaEsc(); },
  ee(v) { const e = esc; if (!e.varios) return usaEsc([v]); const i = e.m.indexOf(v); i >= 0 ? e.m.splice(i, 1) : e.m.push(v); elEsc.querySelectorAll('.er').forEach(b => { const k = e.m.indexOf(b.dataset.v); b.classList.toggle('on', k >= 0); b.setAttribute('aria-pressed', k >= 0); b.querySelector('em').textContent = k >= 0 ? k + 1 : ''; }); peEsc(); },
  elimpa() { esc.m = []; listaEsc(); peEsc(); }, eusa() { if (esc.m.length || esc.livre) usaEsc(esc.m.slice()); },
  esorte() { const v = vistaEsc().filter(i => esc.m.indexOf(i) < 0); if (!v.length) return toast('Não há outro livro para sortear aqui.'); const i = v[Math.floor(Math.random() * v.length)]; A.ee(i); const b = elEsc.querySelector(`.er[data-v="${i}"]`); if (b) b.scrollIntoView({ block: 'center' }); toast('Sorteado: “' + liv(i).titulo + '”.'); },
  fa() { escolheLivros({ t: 'Pôr na fila', varios: 'Pôr na fila', sorte: 1, ids: praFila(), vazio: 'Todos os livros já estão na fila ou foram lidos.', usa: v => { poeFila(fila().concat(v.filter(i => fila().indexOf(i) < 0)), v.length > 1 ? 'pôs ' + v.length + ' livros na fila' : 'pôs na fila', v.length > 1 ? undefined : v[0]); pintaFolha(); } }); }, fx(v) { poeFila(fila().filter(x => x !== v), 'tirou da fila', v); pintaFolha(); }, fs(v) { const f = fila(), i = f.indexOf(v); if (i > 0) { f.splice(0, 0, f.splice(i, 1)[0]); poeFila(f); } pintaFolha(); },
  nota5(v) { const i = folha.id, u = {}; u['resenhas/' + N.eu + '/' + i + '/estrelas'] = +v; u['pessoal/' + N.eu + '/' + i + '/temResenha'] = true; grava(u, { livro: i, txt: 'avaliou o livro' }); if (folha.tipo === 'fim') folha.ja = 1; pintaFolha(); },
  tn(v) { const t = $('#ntexto').value, rr = $('#rtexto') && $('#rtexto').value, p = $('#npag').value; folha.tn = v; pintaFolha(); $('#ntexto').value = t; if (v !== 'bilhete') $('#npag').value = p; if (rr) $('#rtexto').value = rr; },
  addnota() { const i = folha.id, t = $('#ntexto').value.trim(), p = parseInt($('#npag').value, 10) || null, tp = folha.tn || 'nota', l = liv(i); if (!t) return toast('Escreva o texto da nota.'); if (tp === 'bilhete' && !p) return toast('Escolha a página em que o bilhete abre.'); if (p && l.paginas && p > l.paginas) return toast('O livro tem ' + l.paginas + ' páginas.'); const k = novoId('n'), u = {}, m = pes(N.eu, i), pc = !p && m.pct > 0 && m.status !== 'lido' && !m.pagina ? m.pct : null, base = p ? { pagina: p } : pc ? { pct: pc } : {}; u['notas/' + N.eu + '/' + i + '/' + k] = Object.assign({ texto: t, tipo: tp, ts: Date.now() }, tp === 'citacao' && folha.cor ? { cor: folha.cor } : {}, base); u['notasIdx/' + N.eu + '/' + i + '/' + k] = Object.assign({ ts: Date.now() }, tp === 'bilhete' ? { b: 1 } : tp === 'citacao' ? { c: 1 } : {}, base); grava(u, { livro: i, txt: tp === 'citacao' ? 'guardou uma citação' : tp === 'bilhete' ? 'deixou um bilhete' : 'escreveu uma nota' }); $('#ntexto').value = ''; if (tp === 'bilhete') { folha.tn = 'nota'; toast('Bilhete guardado na página ' + p + '. ' + NOMES[outro(N.eu)] + ' só descobre quando chegar lá.', 5000); } pintaFolha(); },
  xnota(k) { const i = folha.id; pergunta('Apagar nota?', 'Ela some para os dois.', 'Apagar', () => { const u = {}; u['notas/' + N.eu + '/' + i + '/' + k] = null; u['notasIdx/' + N.eu + '/' + i + '/' + k] = null; grava(u); abre('livro', { id: i }); }, () => abre('livro', { id: i })); },
  th() { folha.th = 1; pintaFolha(); }, capa(v) { const l = liv(folha.id); muda(folha.id, 'capa', l.capas[v].url, 'trocou a capa'); pintaFolha(); }, procura() { completa(folha.id, true); }, preco() { confere(folha.id, liv(folha.id).link); },
  edita() { abre('edita', { id: folha.id }); },
  exclui() { const i = folha.id; pergunta('Excluir livro?', '“' + liv(i).titulo + '” sai da lista dos dois, com o progresso, as notas e as resenhas. Não dá para desfazer.', 'Excluir livro', () => { const t = liv(i).titulo, u = {}; u['casa/livros/' + i] = null; if ((N.S.casa.plano || {}).livro === i) u['casa/plano'] = null; if ((crono() || {}).l === i) lsv('crono', null); if (fila().indexOf(i) >= 0) { const f = fila().filter(x => x !== i); u['casa/fila'] = f.length ? f : null; } ['pessoal', 'resenhas', 'notas', 'notasIdx'].forEach(k => { u[k + '/' + N.eu + '/' + i] = null; }); Object.assign(u, foraDeTodos(i)); grava(u, { txt: 'excluiu “' + t + '”' }); if (ARQ[i]) apagaArquivo(i).catch(() => {}); if (AUD[i]) apagaAudios(i).catch(() => {}); fecha(); }, () => abre('livro', { id: i })); },
  sim() { const f = folha.sim; f(); }, nao() { const f = folha.nao; f(); },
  salvalivro() { const t = $('#et').value.trim(), a = $('#ea').value.trim(), g = $('#eg').value.split('/'), p = parseInt($('#ep').value, 10) || null, iv = $('#ei').value.trim(), i = iv ? isbn13(iv) : null; if (!t) return toast('Preencha o título.'); if (iv && !i) return toast('Esse ISBN não confere. Verifique os números.'); lsv('ultg', g.join('/'));
    if (folha.id) { const id = folha.id, l = liv(id), u = {}, c = 'casa/livros/' + id + '/', mv = (l.grupo || '') !== g[0] || (l.sub || '') !== g[1]; u[c + 'titulo'] = t; u[c + 'autor'] = a; u[c + 'grupo'] = g[0] || null; u[c + 'sub'] = g[1] || null; if (p !== (l.paginas || null)) { u[c + 'paginas'] = p; u[c + 'fontePaginas'] = p ? 'digitado' : null; } u[c + 'isbn'] = i; grava(u, { livro: id, txt: mv ? 'moveu para “' + ($('#eg').selectedOptions[0].textContent) + '”' : 'editou o livro' }); abre('livro', { id }); }
    else { const rep = Object.keys(livros()).find(k => norm(liv(k).titulo) === norm(t)); if (rep && !folha.rep) { folha.rep = 1; return toast('Esse título já está na lista. Toque de novo para adicionar mesmo assim.', 5000); } const id = novoId('l'), n = folha.novo || {}, u = {}, o = { titulo: t, autor: a, grupo: g[0] || null, sub: g[1] || null, ordem: Math.max(0, ...Object.keys(livros()).map(k => liv(k).ordem || 0)) + 1, casa: 'desejado', paginas: p, isbn: i, por: N.eu, em: Date.now() }; if (p) o.fontePaginas = p === n.paginas ? n.fontePaginas || 'Google Books' : 'digitado'; if (n.capa) { o.capa = n.capa; o.capas = [{ url: n.capa, fonte: 'pesquisa' }]; } Object.keys(o).forEach(k => { if (o[k] == null) delete o[k]; }); u['casa/livros/' + id] = o; if ($('#eano') && $('#eano').checked) u['pessoal/' + N.eu + '/' + id + '/anos/' + ANO] = listaAno(N.eu).length + 1; grava(u, { livro: id, txt: 'adicionou o livro' }); abre('livro', { id }); completa(id).then(() => mexeu(true)); } },
  pesq() { pesq($('#aq').value); }, camera() { camera(); }, paracam() { paraCamera(); }, pega(v) { abre('edita', { novo: folha.res[v] }); }, manual() { const q = $('#aq').value, i = isbn13(q), f = folha; if (i && f.isbnq === i && (f.res || []).length) return confirmaLivro(f.res[0], i); abre('edita', { novo: { titulo: i ? '' : q, isbn: i } }); if (i && f.isbnq !== i) completaFicha(i); },
  google() { const f = folha; f.oc = 1; f.erro = ''; pintaFolha(); entrarGoogle().then(comConvite).catch(e => { f.erro = e.message; }).then(() => { f.oc = 0; if (folha === f) pintaFolha(); }); },
  codigo() { const f = folha, c = $('#cod').value; if (!c.trim()) return toast('Digite o código da lista.'); f.oc = 1; f.erro = ''; pintaFolha(); entraNaLista(c).then(() => toast('Pronto. Este celular está ligado.')).catch(e => { f.erro = e.message; }).then(() => { f.oc = 0; if (folha === f) pintaFolha(); }); },
  sair() { sairGoogle().then(() => { if (folha) pintaFolha(); }); },
  json() { const s = N.S; baixa('biblioteca-' + dia() + '.json', JSON.stringify({ aplicativo: 'Livros para Ler Juntos', versao: 1, exportadoEm: new Date().toISOString(), exportadoPor: N.eu, dados: s }, null, 2), 'application/json'); },
  csv() { const L = [['Título', 'Autor', 'Grupo', 'Subgrupo', 'Páginas', 'ISBN', 'Casa', 'Preço', 'Loja', 'Preço conferido em', 'Link', 'Sugerido por', 'Exemplar com', 'Tags'].concat(...['Bruno', 'Fran'].map(p => ['status', '%', 'página', 'capítulo', 'formato', 'favorito', 'início', 'término'].map(x => p + ': ' + x)))]; porOrdem(livros()).forEach(id => { const l = liv(id), x = loc(l), G = grupos()[x.g]; L.push([l.titulo, l.autor, G ? G.nome : 'Sem grupo', x.s ? G.subs[x.s].nome : '', l.paginas, l.isbn, CASA[l.casa || 'desejado'], l.preco ? real(l.preco).slice(3) : '', l.precoLoja, fmtDia(l.precoData), l.link, l.sugerido, l.exemplar, (l.tags || []).join(', ')].concat(...['bruno', 'fran'].map(p => { const m = pes(p, id); return [STATUS[m.status || 'nao'], porcento(l, m), m.pagina, m.capitulo, m.formato === 'ebook' ? 'eBook' : 'físico', m.fav ? 'sim' : '', fmtDia(m.inicio), fmtDia(m.fim)]; }))); }); baixa('biblioteca-' + dia() + '.csv', csv(L), 'text/csv;charset=utf-8'); }
};
function pergunta(t, m, b, sim, nao) { abre('confirma', { t, m, b, sim, nao }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) { try { if (nativo && typeof nativo.toque === 'function') nativo.toque(); } catch (x) {} A[b.dataset.a](b.dataset.v); } else if (e.target.id === 'folha') fecha(); else if (e.target.id === 'menu') fechaMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (ouv) fechaOuvir(); else if (ler) { if (!ler.ct || !ler.ct.voltar()) fechaLeitor(); } else if (menu) fechaMenu(); else if (esc) fechaEsc(); else if (folha) fecha(); } if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !elLer.contains(e.target)) { const m = { aq: 'pesq', rn: 'srn', ng: 'ng', cod: 'codigo' }[e.target.id]; if (m) A[m](); else e.target.blur(); } });
document.addEventListener('input', e => { if (e.target.id === 'ovbarra' && ouv && ouv.d) { ouv.mexe = true; const v = e.target.value / 1000; e.target.style.setProperty('--v', v * 100 + '%'); $('#ova').textContent = tempo(v * ouv.d); } });
document.addEventListener('change', e => { if (e.target.id === 'ovbarra' && ouv && ouv.pronto && ouv.d) { ouv.mexe = false; ouv.buscou = true; ouv.s = e.target.value / 1000 * ouv.d; ouv.p.seekTo(ouv.s, true); } });
let tb; document.addEventListener('input', e => { if (e.target.id === 'desliza') { const t = e.target; $('#pagina').value = +t.value || ''; t.style.setProperty('--v', t.value / t.max * 100 + '%'); return; } if (e.target.id === 'eq') { const t = e.target; clearTimeout(tb); tb = setTimeout(() => { if (esc) { esc.q = t.value; listaEsc(); } }, 90); return; } if (e.target.id === 'busca') { F.q = e.target.value; clearTimeout(tb); tb = setTimeout(desenha, 160); } if (e.target.id === 'link') { clearTimeout(tb); tb = setTimeout(() => salvaLink(e.target), 500); } });
function salvaLink(el) {
  if (!folha || !el.isConnected) return; const id = folha.id, v = el.value.trim(), ant = liv(id).link || '';
  if (v === ant) return;
  if (!v) { muda(id, 'link', null, 'tirou o link de compra'); folha.elink = folha.mlink = ''; el.blur(); pintaFolha(); return; }
  const r = loja(v); if (r.erro) { folha.elink = r.erro; const s = el.parentNode.querySelector('small'); if (s) s.innerHTML = `<strong class="erro">${h(r.erro)}</strong>`; return; }
  muda(id, 'link', r.url, 'colou o link de compra (' + r.nome + ')'); el.blur(); confere(id, r.url);
}
document.addEventListener('change', e => {
  const t = e.target, v = t.value, i = folha && folha.id;
  if (t.id === 'eord') { lsv('eord', v); return listaEsc(); } if (t.id === 'ordem') { lsv('ordem', v); t.blur(); return desenha(); }
  if (!folha) return;
  if (t.id === 'avisos') { if (!t.checked) { lsv('avisos', null); return vigia(); } return pedeNativo('pedeAviso').then(r => { if (r === 'sim') { lsv('avisos', 1); vigia(); toast('Pronto. Este aparelho avisa em até meia hora.', 5000); } else { toast('O Android não deixou avisar. Libere em Configurações, Apps, Biblioteca, Notificações.', 7000); } if (folha) pintaFolha(); }, e => toast(e.message)); }
  if (t.id === 'qlv' && folha) { folha.melhor = t.value; return pintaFolha(); }
  if (t.id === 'qenv' && folha) { folha.env = t.checked; return; }
  if (t.id === 'enviatudo') return marcaEnvio(null, t.checked);
  if (t.id === 'passa') return ligaPassa(t.checked);
  if (t.id === 'lembrete') { const u = {}; u['pref/' + N.eu + '/lembrete'] = t.checked || null; return grava(u); }
  const fx = { xp: 'pessoa', xs: 'st', xg: 'grupo', xb: 'sub', xt: 'tag', xq: 'por' }[t.id];
  if (fx) { F[fx] = v; if (fx === 'grupo') F.sub = ''; desenha(); return pintaFolha(); }
  if (folha.tipo === 'plano') { const k = { plv: 'livro', plini: 'ini', plfim: 'fim' }[t.id]; if (k) { folha.pv[k] = v; const pg = $('#plpag') && $('#plpag').value; pintaFolha(); if (k !== 'livro' && pg && $('#plpag')) $('#plpag').value = pg; } return; }
  if (folha.tipo === 'retro') { const k = { rtmes: 'mes', rtq: 'quem', rtf: 'fmt', rtc: 'cit' }[t.id]; if (!k) return; folha[k] = v; if (k === 'mes' || k === 'quem') folha.cit = ''; pintaFolha(); return montaRetro(); }
  if (folha.tipo !== 'livro') return;
  const l = liv(i), m = pes(N.eu, i), n = parseInt(v, 10), nn = n > 0 ? n : null;
  const comeca = o => { if (!m.status) { o.status = 'lendo'; if (!m.inicio) o.inicio = dia(); } return o; };
  if (t.id === 'desliza') { $('#pagina').dispatchEvent(new Event('change', { bubbles: true })); return; }
  if (t.id === 'pagina') { clearTimeout(tPasso); if (nn === (m.pagina || null)) return; if (nn && l.paginas && nn > l.paginas) { t.value = m.pagina || ''; return toast('O livro tem ' + l.paginas + ' páginas. Se a sua edição é outra, mude o total de páginas.', 5000); } mudaEu(i, nn ? comeca(m.status === 'lido' ? { pagina: nn } : { pagina: nn, pct: l.paginas ? Math.round(nn / l.paginas * 100) : null }) : { pagina: null, pct: m.status === 'lido' ? 100 : null }, nn && 'chegou à página ' + nn, !!nn, nn && m.pagina && m.status !== 'lido' ? nn - m.pagina : 0); }
  else if (t.id === 'capitulo') mudaEu(i, v.trim() ? comeca({ capitulo: v.trim() }) : { capitulo: null }, v.trim() && 'chegou ao capítulo ' + v.trim(), !!v.trim());
  else if (t.id === 'pct') { const p = v === '' ? null : Math.max(0, Math.min(100, n || 0)); mudaEu(i, p ? comeca({ pct: p }) : { pct: null }, p && 'chegou a ' + p + '%', !!p); }
  else if (t.id === 'formato') mudaEu(i, { formato: v });
  else if (t.id === 'inicio' || t.id === 'fim') { const a = t.id === 'inicio' ? v : m.inicio, b = t.id === 'fim' ? v : m.fim; if (a && b && b < a) { t.value = m[t.id] || ''; return toast('O término não pode ser antes do início.'); } const o = {}; o[t.id] = v || null; mudaEu(i, o, v && (t.id === 'inicio' ? 'ajustou o início para ' : 'ajustou o término para ') + fmtDia(v)); }
  else if (t.id === 'resenha') { const u = {}; u['resenhas/' + N.eu + '/' + i + '/texto'] = v.trim() || null; u['pessoal/' + N.eu + '/' + i + '/temResenha'] = !!(v.trim() || (pega('resenhas/' + N.eu + '/' + i) || {}).estrelas) || null; grava(u, { livro: i, txt: 'escreveu a resenha' }); }
  else if (t.id === 'preco') { const p = parseFloat(v.replace(/\./g, '').replace(',', '.')); const u = {}, c = 'casa/livros/' + i + '/', ok = p > 0; if (v.trim() && !ok) return toast('Escreva o preço assim: 49,90'); u[c + 'preco'] = ok ? p : null; u[c + 'precoData'] = ok ? dia() : null; u[c + 'precoAuto'] = null; u[c + 'precoLoja'] = ok && l.link ? loja(l.link).nome : null; grava(u, ok && { livro: i, txt: 'anotou o preço: ' + real(p) }); }
  else if (t.id === 'sugerido' || t.id === 'exemplar') muda(i, t.id, v.trim() || null, v.trim() && (t.id === 'sugerido' ? 'anotou “sugerido por ' : 'anotou “exemplar com ') + v.trim() + '”');
  else if (t.id === 'tags') { const k = {}, x = v.split(',').map(s => s.trim().toLowerCase()).filter(s => s && !k[s] && (k[s] = 1)).slice(0, 12); muda(i, 'tags', x.length ? x : null, 'mudou as tags'); }
  else if (t.id === 'paginas') { const u = {}; u['casa/livros/' + i + '/paginas'] = nn; u['casa/livros/' + i + '/fontePaginas'] = nn ? 'digitado' : null; if (nn && m.pagina && m.status !== 'lido') u['pessoal/' + N.eu + '/' + i + '/pct'] = Math.min(100, Math.round(m.pagina / nn * 100)); grava(u, { livro: i, txt: nn ? 'mudou o total para ' + nn + ' páginas' : 'apagou o total de páginas' }); }
  else return;
  setTimeout(() => mexeu(), 0);
});
document.addEventListener('error', e => { if (e.target.dataset && 'capa' in e.target.dataset) e.target.remove(); }, true);
document.addEventListener('load', e => { if (e.target.dataset && 'capa' in e.target.dataset && e.target.naturalWidth < 40) e.target.remove(); }, true);

/* Puxar a gaveta para baixo fecha; arrastar o menu para a esquerda também. */
(() => { let y0 = 0, x0 = 0, p = null, g = null;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; y0 = t.clientY; x0 = t.clientX; p = e.target.closest('.p0 .fc-topo') ? $('.painel') : null; g = menu ? $('.gaveta') : null; }, { passive: true });
  document.addEventListener('touchmove', e => { const t = e.touches[0]; if (p) p.style.transform = `translateY(${Math.max(0, t.clientY - y0)}px)`; if (g) { const d = Math.min(0, t.clientX - x0); if (d < -12 && Math.abs(d) > Math.abs(t.clientY - y0)) g.style.transform = `translateX(${d}px)`; } }, { passive: true });
  const fim = e => { const t = e.changedTouches[0]; if (p) { const d = t.clientY - y0; p.style.transform = ''; if (d > 90) fecha(); } if (g) { const d = t.clientX - x0; g.style.transform = ''; if (d < -80 && Math.abs(d) > Math.abs(t.clientY - y0) && menu) fechaMenu(); } p = g = null; };
  document.addEventListener('touchend', fim); document.addEventListener('touchcancel', fim); })();

/* ---------- leitor de PDF e ebook ---------- */
/* O ponto mais recente vale, tenha sido neste aparelho ou no outro. */
const lugarDe = id => { const a = lsv('lugar.' + id), b = pes(N.eu, id).lugar; return a && b ? ((b.em || 0) > (a.em || 0) ? b : a) : a || b || null; };
const semHora = o => { const x = Object.assign({}, o); delete x.em; delete x.t; return JSON.stringify(x, Object.keys(x).sort()); };
function sobeLugar(id, o) { if (!o || !liv(id) || semHora(pes(N.eu, id).lugar || {}) === semHora(o)) return; const u = {}; u['pessoal/' + N.eu + '/' + id + '/lugar'] = Object.assign({}, o, { em: Date.now() }); grava(u); }
const elLer = document.createElement('div'); elLer.id = 'leitor'; document.body.insertBefore(elLer, $('#toast')); let ler = null;
const converte = (l, o) => l.paginas ? (o.n === l.paginas ? o.p : Math.max(1, Math.min(l.paginas, Math.round(1 + o.f * (l.paginas - 1))))) : null;
const podeArq = () => { if (nativo && typeof nativo.falar !== 'function') { toast('Para abrir arquivos, instale o aplicativo atualizado (versão 2.1).', 6000); return false; } return true; };
function escolheArq(id) { if (!podeArq()) return; const e = document.createElement('input'); e.type = 'file'; e.id = 'arqin'; e.hidden = true; const v = $('#arqin'); if (v) v.remove(); document.body.appendChild(e); e.onchange = () => { const f = e.files[0]; e.remove(); if (f) recebe(f, id); }; e.click(); }
async function recebe(file, id) {
  toast('Lendo o arquivo…', 20000);
  try {
    const d = await (await leitor()).examina(file); $('#toast').classList.remove('on'); if (id && liv(id)) return guardaArq(id, file, d);
    const c = porOrdem(livros()).map(i => ({ i, n: Math.max(parecenca(d.titulo + ' ' + d.autor, liv(i)), parecenca(d.titulo, liv(i)), d.isbn && liv(i).isbn === d.isbn ? 2 : 0) })).sort((a, b) => b.n - a.n)[0]; { const i = c && c.n > .72 ? c.i : ''; abre('qual', { file, d, melhor: i, achei: i }); };
  } catch (e) { toast(e.claro || /internet/.test(e.message) ? e.message : 'Não consegui ler este arquivo.', 7000); }
}
/* ---------- total de páginas: quem lê em PDF conta pelas páginas do PDF ---------- */
/* O total é um só para os dois. Quando muda, cada um acerta a própria marcação e as próprias notas no seu aparelho. */
function usaTotalDoPdf(id, n, u) {
  const l = liv(id), de = l.paginas || null, c = 'casa/livros/' + id + '/', p = plano(); if (!n || de === n) return false; u[c + 'paginas'] = n; u[c + 'fontePaginas'] = 'arquivo PDF'; if (!de) return true;
  u[c + 'troca'] = { de, para: n, em: Date.now() }; if (p && p.livro === id && p.de) ['bruno', 'fran'].forEach(q => { if (p.de[q]) u['casa/plano/de/' + q] = Math.round(p.de[q] * n / de); }); return true;
}
function acertaTotais() {
  if (ler || !N.eu) return; const eu = N.eu;
  Object.keys(ARQ).forEach(id => { const l = liv(id), a = ARQ[id]; if (!l || !a || a.tipo !== 'pdf' || !a.paginas || l.paginas === a.paginas || /^(digitado|arquivo PDF)$/.test(l.fontePaginas || '')) return; const u = {}; if (usaTotalDoPdf(id, a.paginas, u)) grava(u, { livro: id, txt: 'ajustou o total para as ' + a.paginas + ' páginas do PDF' }); });
  Object.keys(livros()).forEach(id => {
    const t = liv(id).troca, m = pes(eu, id); if (!t || m.acerto === t.em) return; const u = {}, b = 'pessoal/' + eu + '/' + id + '/', k = x => Math.max(1, Math.min(t.para, Math.round(x * t.para / t.de)));
    if (m.pagina) { const g = lugarDe(id), pg = g && g.n === t.para && g.p ? g.p : k(m.pagina); u[b + 'pagina'] = pg; if (m.status !== 'lido') u[b + 'pct'] = Math.round(pg / t.para * 100); }
    ['notas', 'notasIdx'].forEach(r => { const x = pega(r + '/' + eu + '/' + id) || {}; Object.keys(x).forEach(n => { if (x[n] && x[n].pagina && (x[n].ts || 0) < t.em) u[r + '/' + eu + '/' + id + '/' + n + '/pagina'] = k(x[n].pagina); }); });
    if (Object.keys(u).length) { u[b + 'acerto'] = t.em; grava(u); }
  });
}
async function guardaArq(id, file, d) {
  try { await guardaArquivo(id, file, { tipo: d.tipo, paginas: d.paginas || null }); } catch (e) { return toast(/quota/i.test(e.name + e.message) ? 'Falta espaço no celular para guardar este livro.' : 'Não consegui guardar o arquivo. Tente de novo.', 6000); }
  lsv('lugar.' + id, null); const u = {}, l = liv(id); const ant = l.paginas, mudou_ = d.tipo === 'pdf' && usaTotalDoPdf(id, d.paginas, u); if (!l.isbn && d.isbn) u['casa/livros/' + id + '/isbn'] = d.isbn; if (pes(N.eu, id).formato !== 'ebook') u['pessoal/' + N.eu + '/' + id + '/formato'] = 'ebook'; if (Object.keys(u).length) grava(u);
  gira(); acertaTotais(); abre('livro', { id }); toast(mudou_ && ant ? 'Livro guardado. O total passou de ' + ant + ' para ' + d.paginas + ' páginas, como no PDF.' : 'Livro guardado. Já dá para abrir.', 5000); if (!l.capa) completa(id).then(() => mexeu(true));
}
function citaLeitor(id, texto, cfi, o, cor) { const l = liv(id), pg = converte(l, o), k = novoId('n'), base = pg ? { pagina: pg } : { pct: Math.max(1, Math.round(o.f * 100)) }, u = {}; u['notas/' + N.eu + '/' + id + '/' + k] = Object.assign({ texto, tipo: 'citacao', ts: Date.now() }, cfi ? { lugar: cfi } : {}, cor ? { cor } : {}, base); u['notasIdx/' + N.eu + '/' + id + '/' + k] = Object.assign({ ts: Date.now() }, base); grava(u, { livro: id, txt: 'guardou uma citação' }); toast(cor ? 'Guardado como “' + CORES[cor][0] + '” na conversa do livro.' : 'Citação guardada na conversa do livro.'); }
function trechos(id) { const o = outro(N.eu), ix = pega('notasIdx/' + o + '/' + id) || {}, m = pes(N.eu, id), r = []; [N.eu, o].forEach(p => { const n = pega('notas/' + p + '/' + id) || {}; Object.keys(n).forEach(k => { if (n[k] && n[k].lugar && (p === N.eu || ix[k] && chegouLa(m, ix[k]))) r.push({ cfi: n[k].lugar, texto: n[k].texto, cor: n[k].cor, eu: p === N.eu, quem: NOMES[p] }); }); }); return r; }
let corLer = null;
async function abreLeitor(id) {
  if (ler || !ARQ[id]) return; const l = liv(id), c = crono(); ler = { id, fecha: false }; if (c && c.l !== id) toast('O tempo continua contando em “' + liv(c.l).titulo + '”. Esta leitura não entra na conta.', 6000);
  $('#toast').classList.remove('on'); empurra({ leitor: 1 }); elLer.className = 'on'; elLer.innerHTML = '<div class="lt-espera" role="status">Abrindo o livro…</div>'; document.body.classList.add('trava'); const eu = ler;
  const api = { ic, toast, cores: CORES, significado, copia: t => { const ok = () => toast('Texto copiado.'); const velho = () => { const a = document.createElement('textarea'); a.value = t; elLer.appendChild(a); a.select(); try { document.execCommand('copy') ? ok() : toast('Não deu para copiar.'); } catch (e) {} a.remove(); }; try { navigator.clipboard.writeText(t).then(ok, velho); } catch (e) { velho(); } },
    lePrefs: () => lsv('leitor') || (ESC() ? { tema: 'escuro' } : {}), gravaPrefs: p => lsv('leitor', p), barras: (a, b) => { corLer = [a, b]; barras(); }, lugar: o => { lsv('lugar.' + id, Object.assign({}, o, { em: Date.now() })); if (ler === eu) andou(o); }, cita: (t, cfi, o, cor) => citaLeitor(id, t, cfi, o, cor), citacoes: () => trechos(id), fora: u => { window.open(u, '_blank'); }, sair: () => fechaLeitor(),
    fala: (t, v) => nativo ? pedeNativo('falar', 0, t, v) : new Promise((ok, no) => { if (!window.speechSynthesis) return no(new Error('Este navegador não lê em voz alta.')); const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.rate = v; u.onend = ok; u.onerror = e => /interrupted|canceled/.test(e.error) ? ok() : no(new Error('Não há voz em português neste aparelho.')); speechSynthesis.speak(u); }), cala: () => { try { nativo ? nativo.calar() : speechSynthesis.cancel(); } catch (e) {} } };
  const onde = ondeAbrir(id);
  try { const L = await leitor(), f = await leArquivo(id); if (ler !== eu) return; const ct = await L.abre(elLer, f, { titulo: l.titulo, autor: l.autor, tipo: ARQ[id].tipo }, onde.g, api); if (ler !== eu) return ct.fecha(); eu.ct = ct; if (onde.pg) toast('Abri na página ' + onde.pg + ', onde você marcou.', 4000); acesa(true); if (!crono()) lsv('crono', { l: id, quem: N.eu, ini: Date.now(), ac: 0, arq: 1, de: null }); else { const c = crono(); if (c.l === id && !c.ini) { c.ini = Date.now(); lsv('crono', c); } } }
  catch (e) { if (ler !== eu) return; fechaLeitor(); toast(e.message === 'sumiu' ? 'O arquivo não está mais neste aparelho. Escolha de novo.' : e.message, 7000); if (e.message === 'sumiu') apagaArquivo(id).then(() => mexeu()); }
}
/* ---------- leitura no aplicativo: página, porcentagem e tempo marcados sozinhos ---------- */
/* Só conta quem vai lendo em sequência. Um salto pelo sumário, pela busca ou pela barra não mexe na marcação
   (senão espiar o fim abriria as notas do outro), até a pessoa seguir lendo dali. */
const marcado = id => { const l = liv(id), m = pes(N.eu, id); return l.paginas && m.pagina ? (l.paginas > 1 ? (m.pagina - 1) / (l.paginas - 1) : 1) : (m.pct || 0) / 100; };
function andou(o) {
  const e = ler; if (!e || !liv(e.id)) return; const l = liv(e.id), T = Math.max(3.2 / (l.paginas || 250), o.n ? 3.2 / o.n : 0, 1.8 * (o.t || 0), 1.8 * (e.tl || 0)), M = marcado(e.id), t = Date.now();
  if (e.f == null) { e.segue = o.f <= M + T; e.n = 0; e.t = t; }
  else { const d = o.f - e.f; if (Math.abs(d) > T) { e.segue = o.f <= M + T; e.n = 0; e.t = t; } else if (d > 0 && !e.segue) { e.n++; if (e.n >= 3 && t - e.t > 20000 || t - e.t > 60000) e.segue = true; } }
  if (e.f != null && o.f > e.f) e.passos = (e.passos || 0) + 1;
  e.f = o.f; e.o = o; e.tl = o.t; clearTimeout(e.tm); if (t - (e.g || 0) > 15000) marcaLeitura(); else e.tm = setTimeout(() => { if (ler === e) marcaLeitura(); }, 2000);
}
/** Grava o que já foi lido nesta sessão. Um registro só por sessão, atualizado enquanto a leitura anda. */
function marcaLeitura(fim) {
  const e = ler, o = e && e.o; if (!o || !liv(e.id)) return; e.g = Date.now(); const id = e.id, l = liv(id), m = pes(N.eu, id), b = 'pessoal/' + N.eu + '/' + id + '/', u = {}, s = e.s || (e.s = { k: novoId('t'), d: dia(), p: 0, min: 0 }), c = crono(), ms = c && c.l === id ? corrido(c) : 0, v0 = visiveis(id).length; let mudou_ = false;
  if (m.status !== 'lido' && e.segue && e.passos) {
    if (l.paginas) { const pg = converte(l, o), a = m.pagina || 0; if (pg > a) { if (a || pg > 1) s.p += pg - (a || 1); u[b + 'pagina'] = pg; u[b + 'pct'] = Math.round(pg / l.paginas * 100); mudou_ = true; } }
    else { const pc = Math.min(100, Math.round(o.f * 100)); if (pc > (m.pct || 0)) { u[b + 'pct'] = pc; mudou_ = true; } }
  }
  const min = ms >= 45000 ? Math.max(1, Math.round(ms / 6e4)) : 0, sess = s.p !== s.pg || min !== s.min;
  if (m.status !== 'lido' && m.status !== 'lendo' && (mudou_ || min)) { u[b + 'status'] = 'lendo'; u[b + 'fim'] = null; if (!m.inicio) u[b + 'inicio'] = dia(); }
  if (sess && (s.p || min)) { const x = { l: id }; if (s.p) x.p = s.p; if (min) x.min = min; u['dias/' + N.eu + '/' + s.d + '/s/' + s.k] = x; s.pg = s.p; s.min = min; }
  const at = pes(N.eu, id).pagina || u[b + 'pagina'], txt = fim && (s.p || min) ? { livro: id, txt: (min ? 'leu por ' + horas(min) : 'leu') + (s.p ? ' e chegou à página ' + (u[b + 'pagina'] || at) : '') } : undefined;
  if (Object.keys(u).length || txt) grava(u, txt); const v1 = visiveis(id).length - v0; if (v1 > 0) toast((v1 === 1 ? 'Uma mensagem' : v1 + ' mensagens') + ' ' + DE[outro(N.eu)] + (v1 === 1 ? ' abriu' : ' abriram') + ' para você neste ponto.', 5000);
}
function fechaLeitor(semVoltar) {
  if (!ler) return; const e = ler, { id, ct } = e, o = ct && ct.posicao(), l = liv(id), tem = !!folha; if (o && l) { sobeLugar(id, o); andou(o); marcaLeitura(true); }
  clearTimeout(e.tm); const c = crono(); if (c && c.l === id && ct) lsv('crono', null); const s = e.s || {}, m = pes(N.eu, id), acabou = o && l && m.status !== 'lido' && e.segue && e.passos && o.f >= .985, T = 3.2 / ((l || {}).paginas || 250), saltou = o && l && !acabou && m.status !== 'lido' && !e.segue && o.f > marcado(id) + T, vai = acabou || saltou;
  ler = null; corLer = null; if (ct) { ct.fecha(); acesa(false); } elLer.className = ''; elLer.innerHTML = ''; document.body.classList.toggle('trava', !!folha);
  if (!semVoltar) { if (vai && !tem) { troca({ folha: 1 }); folha = {}; } else { ignora = true; history.back(); } } else if (vai && !tem) { empurra({ folha: 1 }); folha = {}; }
  const suave = () => { folha.bom = true; pintaFolha(); }, volta = () => abre('livro', { id });
  if (acabou) { pergunta('Terminou o livro?', 'Você chegou ao fim de “' + l.titulo + '”.', 'Terminei o livro', () => { abre('livro', { id }); A.st('lido'); }, volta); suave(); }
  else if (saltou) { const pg = converte(l, o), pc = Math.round(o.f * 100), at = m.pagina || 0; pergunta(pg ? 'Marcar a página ' + pg + '?' : 'Marcar ' + pc + '%?', 'Você saltou para esse ponto. ' + (at ? 'A sua marcação está na página ' + at + '.' : m.pct ? 'A sua marcação está em ' + m.pct + '%.' : 'Este livro ainda não tem página marcada.') + ' Se foi só uma espiada, deixe como está.', pg ? 'Estou na página ' + pg : 'Estou em ' + pc + '%', () => { mudaEu(id, Object.assign(pg ? { pagina: pg, pct: Math.round(pg / l.paginas * 100) } : { pct: pc }, m.status !== 'lendo' ? { status: 'lendo', fim: null, inicio: m.inicio || dia() } : {}), pg ? 'chegou à página ' + pg : 'chegou a ' + pc + '%', true, 0); volta(); }, volta); suave(); }
  else { if (folha) pintaFolha(); else desenha(); if (s.p || s.min) toast((m.pagina ? 'Página ' + m.pagina + (l.paginas ? ' de ' + l.paginas : '') + ' marcada.' : m.pct ? m.pct + '% marcado.' : 'Leitura guardada.') + (s.p || s.min ? ' Você leu ' + [s.p && (s.p === 1 ? '1 página' : s.p + ' páginas'), s.min && horas(s.min)].filter(Boolean).join(' em ') + '.' : ''), 5000); }
  barras();
}
/* Livro de papel e arquivo no mesmo ritmo: se a última marcação foi à mão, o arquivo abre naquela página. */
function ondeAbrir(id) {
  const g = lugarDe(id), l = liv(id), m = pes(N.eu, id), tp = l.paginas; if (!tp || !m.pagina || m.status === 'lido' || g && (m.mao || 0) <= (g.em || 0) || g && converte(l, g) === m.pagina) return { g };
  if (!g && m.pagina < 2) return { g }; const f = tp > 1 ? Math.min(1, (m.pagina - 1) / (tp - 1)) : 0, n = ARQ[id].tipo === 'pdf' && ARQ[id].paginas; return { g: Object.assign({ f }, n ? { n, p: Math.round(1 + f * (n - 1)) } : {}, g && g.texto ? { texto: g.texto } : {}), pg: m.pagina };
}
/* Tela apagada ou outro aplicativo na frente: guarda o que foi lido e o tempo do leitor para. */
document.addEventListener('visibilitychange', () => { const c = crono(), meu = ler && ler.ct && c && c.l === ler.id; if (document.hidden && ler && ler.ct) { const o = ler.ct.posicao(); sobeLugar(ler.id, o); if (o) andou(o); if (meu && c.ini) { c.ac = corrido(c); c.ini = 0; lsv('crono', c); } marcaLeitura(); } else if (meu && !c.ini) { c.ini = Date.now(); lsv('crono', c); } });
/* Se o aplicativo foi fechado no meio, a sessão já está gravada: só sobra o cronômetro para limpar. */
{ const c = crono(); if (c && c.arq) lsv('crono', null); }
/* ---------- audiobook do YouTube ---------- */
/* O link vale para os dois; o ponto em que cada um parou fica em pessoal/<pessoa>/<livro>/aud. O player fica sempre à vista e para quando a pessoa sai: são as regras do YouTube. */
let ouv = null; const elOuv = document.createElement('div'); elOuv.id = 'ouvir'; document.body.appendChild(elOuv);
const VELS = [1, 1.25, 1.5, 1.75, 2, .75], audDe = id => { const a = liv(id) && liv(id).audio; return a && (a.v || a.l || a.arq) ? a : null; }, chaveAud = a => a.arq ? 'arq/' + a.arq : (a.l || '') + '/' + (a.v || ''), audAqui = id => { const a = audDe(id); return !!a && (!a.arq || !!AUD[id] && AUD[id].k === a.arq); }, ondeAud = (id, p) => { const a = audDe(id), x = pes(p || N.eu, id).aud; return a && x && x.k === chaveAud(a) ? x : null; };
const textoAud = x => x ? (x.n > 1 ? 'parte ' + (x.i + 1) + ' de ' + x.n + ', ' : '') + tempo(x.s) + (x.d && x.n < 2 ? ' de ' + tempo(x.d) : '') : '';
const podeOuvir = () => { if (nativo && typeof nativo.brilho !== 'function') { toast('O audiobook chega com a versão 2.4. Saia do aplicativo por um minuto para ele se atualizar e volte.', 7000); return false; } return true; };
FOLHAS.audio = f => { const a = audDe(f.id), l = liv(f.id); if (!l) return null; const falta = a && a.arq && !audAqui(f.id); return { t: 'Audiobook', h: f.pc != null ? `<div class="nada">${ic('fone')}<b>Copiando o áudio, <span data-pc>${Math.round(f.pc * 100)}</span>%</b><p>Deixe esta tela aberta até terminar.</p></div>` : `${falta ? `<p>O audiobook deste livro é um arquivo: <b>${h(a.titulo)}</b>. Escolha o mesmo arquivo aqui e continue de onde você parou.</p>` : ''}${f.erro2 ? `<p class="erro" role="alert">${h(f.erro2)}</p>` : ''}<h3>Link do YouTube</h3>${campo('Vídeo ou playlist', `<input id="ytl" type="url" inputmode="url" autocomplete="off" placeholder="Cole o link do YouTube" value="${h(f.link || (a && !a.arq ? endereco(a) : ''))}">`, f.erro ? `<strong class="erro">${h(f.erro)}</strong>` : 'Aparece em todos os aparelhos, para vocês dois.')}<div class="duo"><button class="b" data-a="guardaaudio">Guardar link</button><button class="b leve" data-a="buscaaudio">${ic('lupa')}Procurar</button></div>
  <h3>Arquivo do aparelho</h3><p class="det">MP3, M4A ou M4B. Se vier em vários capítulos, escolha todos de uma vez. O arquivo fica só neste aparelho: no outro, é preciso escolher de novo, mas o ponto em que você parou é o mesmo.</p><button class="b ${falta ? '' : 'leve'} g" data-a="pegaaudio">${ic('fone')}${falta ? 'Escolher o arquivo aqui' : 'Escolher arquivo de áudio'}</button>${a ? '<button class="link" data-a="tiraaudio">Tirar o audiobook deste livro</button>' : ''}` }; };
function escolheAudio(id) { const e = document.createElement('input'), v = $('#audin'); if (v) v.remove(); e.type = 'file'; e.id = 'audin'; e.multiple = true; e.accept = 'audio/*,.mp3,.m4a,.m4b'; e.hidden = true; document.body.appendChild(e); e.onchange = () => { const fs = Array.from(e.files); e.remove(); if (fs.length) recebeAudio(id, fs); }; e.click(); }
async function recebeAudio(id, fs) {
  const bons = fs.filter(ehAudio), f = folha; if (!bons.length) { if (f) { f.erro2 = 'Esse arquivo não é de áudio. Escolha um MP3, M4A ou M4B.'; pintaFolha(); } return; }
  const a = audDe(id), mesmo = a && a.arq && !audAqui(id), k = mesmo ? a.arq : Date.now().toString(36); if (f) { f.pc = 0; f.erro2 = ''; pintaFolha(); }
  try { await guardaAudios(id, bons, k, p => { if (f) f.pc = p; const e = $('[data-pc]'); if (e) e.textContent = Math.round(p * 100); }); }
  catch (e) { if (f) { f.pc = null; f.erro2 = e.message; if (folha === f) pintaFolha(); } else toast(e.message); return; }
  if (!mesmo) { const u = {}; u['casa/livros/' + id + '/audio'] = { arq: k, titulo: bons.length > 1 ? bons.length + ' arquivos de áudio' : bons[0].name.slice(0, 160), n: bons.length }; grava(u, { livro: id, txt: 'pôs o audiobook' }); }
  else if (a.n && a.n !== bons.length) toast('Aqui são ' + bons.length + ' arquivos, e no outro aparelho eram ' + a.n + '. O ponto pode não bater.', 7000); else toast('Audiobook pronto. Já dá para ouvir.');
  if (folha === f && f) abre('livro', { id }); else mexeu();
}
function guardaAudio(id, a) { const u = {}, x = Object.assign({}, a); if (x.ini) { const s = x.ini; delete x.ini; u['pessoal/' + N.eu + '/' + id + '/aud'] = { k: chaveAud(x), i: 0, n: 1, s, em: Date.now() }; } u['casa/livros/' + id + '/audio'] = x; if (AUD[id]) apagaAudios(id).catch(() => {}); grava(u, { livro: id, txt: 'pôs o audiobook' }); }
function secaoAud(id) {
  const a = audDe(id), ela = outro(N.eu), x = ondeAud(id), y = ondeAud(id, ela); if (!a) return `<button class="b leve g" data-a="poeaudio">${ic('fone')}Pôr audiobook</button>`; const aq = audAqui(id);
  return `<section class="aud"><h3>Audiobook</h3>${a.titulo ? `<p class="det">${h(a.titulo)}</p>` : ''}${aq ? `<button class="b leve g" data-a="ouve" data-v="${id}">${ic('fone')}${x ? 'Continuar ouvindo' : 'Ouvir'}</button>` : `<p class="det">O arquivo está em outro aparelho.</p><button class="b leve g" data-a="poeaudio">${ic('fone')}Escolher o arquivo aqui</button>`}${x ? `<span class="bar"><i style="width:${x.pct || 0}%"></i></span>` : ''}<p class="det">${[x && 'Você parou em ' + textoAud(x) + '.', y && NOMES[ela] + ' parou em ' + textoAud(y) + '.'].filter(Boolean).join(' ')}</p><button class="link" data-a="poeaudio">Trocar o audiobook</button></section>`;
}
const partes = () => `${ouv.n > 1 ? `<div class="ov-p"><button data-a="ovparte" data-v="-1" ${ouv.i ? '' : 'disabled'} aria-label="Parte anterior">${ic('parteant')}</button><span>Parte ${ouv.i + 1} de ${ouv.n}</span><button data-a="ovparte" data-v="1" ${ouv.i < ouv.n - 1 ? '' : 'disabled'} aria-label="Próxima parte">${ic('parteprox')}</button></div>` : ''}`;
async function abreOuvir(id, alvo) {
  if (ouv || ler || !audDe(id) || !podeOuvir()) return; if (!audAqui(id)) return abre('audio', { id }); const a = audDe(id), l = liv(id), x = alvo || ondeAud(id) || { i: 0, s: 0, n: 1 }, e = ouv = { id, a, i: x.i || 0, n: x.n || 1, s: x.s || 0, d: x.d || 0, tocou: 0, vel: lsv('ovvel') || 1, dorme: 0 };
  $('#toast').classList.remove('on'); empurra({ ouvir: 1 }); document.body.classList.add('trava'); elOuv.className = 'on';
  elOuv.innerHTML = `<div class="ov"><header><button class="bic" data-a="ovsai" aria-label="Voltar">${ic('volta')}</button><div><b>${h(l.titulo)}</b><small>${h(l.autor || '')}</small></div>${temJanela() && !a.arq ? `<button class="bic ov-j" data-a="ovjanela" aria-label="Abrir na janelinha flutuante">${ic('janela')}</button>` : ''}</header><div class="ov-v ${a.arq ? 'arq' : ''}">${a.arq ? cheio(l) + capa(l, 'g') : ''}<div id="ytp"></div><p class="ov-e" role="status">${a.arq ? '' : 'Abrindo o YouTube…'}</p></div>
  <div class="ov-c"><p class="ov-x" id="overro" role="alert"></p><p class="ov-t" id="ovtit">${h(a.titulo || '')}</p><div id="ovpartes">${partes()}</div><input id="ovbarra" type="range" min="0" max="1000" value="${e.d ? e.s / e.d * 1000 : 0}" style="--v:${e.d ? e.s / e.d * 100 : 0}%" aria-label="Ponto do audiobook"><div class="ov-h"><span id="ova">${tempo(e.s)}</span><span id="ovd">${e.d ? tempo(e.d) : ''}</span></div>
  <div class="ov-b"><button data-a="ovpula" data-v="-15" aria-label="Voltar 15 segundos">${ic('volta15')}<small>15</small></button><button class="pr" data-a="ovtoca" id="ovtoca" aria-label="Tocar">${ic('toca', 'ch')}</button><button data-a="ovpula" data-v="30" aria-label="Avançar 30 segundos">${ic('vai30')}<small>30</small></button></div>
  <div class="ov-m"><button data-a="ovvel"><b id="ovvel">${String(e.vel).replace('.', ',')}x</b>Velocidade</button><button data-a="ovdorme">${ic('dorme')}<span id="ovdorme">Dormir</span></button>${nativo ? `<button data-a="ovluz" aria-pressed="false">${ic('penumbra')}Tela escura</button>` : ''}<button data-a="ovnota">${ic('pena')}Anotar</button></div><div id="ovn"></div>${a.arq ? '' : '<button class="link" data-a="ovfora">Abrir no YouTube</button>'}<p class="det">${a.arq ? (segueTocando() ? 'Pode apagar a tela ou abrir outro aplicativo: o áudio continua.' : 'O áudio toca enquanto o aplicativo estiver aberto.') : temJanela() ? 'Pode minimizar o aplicativo: o vídeo continua tocando numa janelinha por cima dos outros. Se a tela apagar, o áudio para.' : 'A tela fica acesa enquanto toca.'} Ao sair daqui, o ponto fica guardado.</p></div></div>`; barras();
  try {
    const evs = {
      onReady: () => { if (ouv !== e) return; e.pronto = true; $('.ov-e').textContent = ''; try { if (a.arq) e.p.playVideo(); else if (a.l && (e.i > 0 || e.s > 0)) e.p.loadPlaylist({ list: a.l, listType: 'playlist', index: e.i, startSeconds: e.s }); else e.p.playVideo(); } catch (x) {} },
      onStateChange: ev => { if (ouv !== e) return; const t = ev.data; e.toca = t === 1 || t === 3 && e.toca; if (t === 1) { $('#overro').textContent = ''; if (e.vel !== 1) e.p.setPlaybackRate(e.vel); leOuvir(); acesa(true); } else if (t === 2 || t === 0) { acesa(false); if (t === 0) e.fim = true; leOuvir(); salvaOuvir(); } botaoOuvir(); },
      onError: ev => { if (ouv !== e) return; e.toca = false; botaoOuvir(); $('.ov-e').textContent = ''; $('#overro').innerHTML = `<b>${h(a.arq ? 'Não consegui tocar este arquivo.' : ERROS[ev.data] || 'Não consegui tocar este vídeo aqui.')}</b><span>${a.arq ? 'Ele pode estar incompleto ou em um formato que o celular não lê. Escolha outro arquivo no livro.' : 'Use “Abrir no YouTube” ou troque o link no livro.'}</span>`; }
    };
    if (a.arq) e.p = tocadorArquivo($('#ytp'), id, { i: e.i, s: e.s }, { onReady: () => setTimeout(evs.onReady, 0), onStateChange: evs.onStateChange, onError: evs.onError });
    else { const YT = await player(); if (ouv !== e) return; const pv = { playsinline: 1, rel: 0, start: Math.floor(e.s), origin: location.origin, hl: 'pt' }; if (a.l) Object.assign(pv, { listType: 'playlist', list: a.l, index: e.i }); e.p = new YT.Player('ytp', Object.assign({ width: '100%', height: '100%', playerVars: pv, events: evs }, a.l ? {} : { videoId: a.v })); }
    e.rel = setInterval(() => { if (ouv !== e) return; const ag = Date.now(), dt = Math.min(3, (ag - (e.ant || ag)) / 1000); e.ant = ag; if (!e.toca) return; e.tocou += dt; leOuvir(); if (e.dorme > 0 && ag >= e.dorme) { e.dorme = 0; e.p.pauseVideo(); dormeTxt(); } if (e.tocou - (e.ult || 0) >= 20) salvaOuvir(); }, 1000);
  } catch (x) { if (ouv === e) $('.ov-e').textContent = x.message; }
}
const temJanela = () => !!nativo && typeof nativo.janelinha === 'function', avisaJanela = v => { try { if (temJanela()) nativo.janelinha(v); } catch (e) {} };
/* Chamados pelo Android: a janelinha abriu ou fechou, e os botões dela. */
window.__janela = v => { document.body.classList.toggle('janela', !!v && !!ouv); if (v && ouv) { luz(false); ouv.luz = false; const b = $('[data-a=ovluz]'); if (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', false); } } };
window.__controle = q => { if (!ouv) return; if (q === 'play') { if (!ouv.toca) A.ovtoca(); } else if (q === 'pausa') { if (ouv.toca) A.ovtoca(); } else if (/^ir:/.test(q)) { if (ouv.pronto) { ouv.buscou = true; ouv.s = +q.slice(3); ouv.p.seekTo(ouv.s, true); avisaTocador(); } } else if (q === 'toca') A.ovtoca(); else A.ovpula(q === 'volta' ? '-15' : '30'); };
const segueTocando = () => !nativo || typeof nativo.tocador === 'function';
/* Mostra o audiobook na notificação, no rádio do carro e nos botões do volante. */
const avisaTocador = () => { try { if (nativo && typeof nativo.tocador === 'function') nativo.tocador(ouv ? JSON.stringify({ toca: !!ouv.toca, segue: !!ouv.a.arq, titulo: liv(ouv.id).titulo, autor: liv(ouv.id).autor || '', capa: liv(ouv.id).capa || '', pos: Math.round(ouv.s * 1000), dur: Math.round(ouv.d * 1000), vel: ouv.vel }) : ''); } catch (e) {} };
const botaoOuvir = () => { avisaJanela(!!ouv.toca && !ouv.a.arq); avisaTocador(); const b = $('#ovtoca'); if (b) { b.innerHTML = ic(ouv.toca ? 'pausa' : 'toca', 'ch'); b.setAttribute('aria-label', ouv.toca ? 'Pausar' : 'Tocar'); } }, dormeTxt = () => { const e = $('#ovdorme'); if (e) e.textContent = ouv.dorme > 0 ? Math.ceil((ouv.dorme - Date.now()) / 6e4) + ' min' : 'Dormir'; };
/* Lê o ponto do player e pinta a tela. */
function leOuvir() {
  const e = ouv; if (!e || !e.pronto) return; try { const d = e.p.getDuration() || 0, s = e.p.getCurrentTime() || 0; if (d > 0) { e.d = d; e.s = s; } if (e.a.l || e.a.arq) { const l = e.p.getPlaylist(), i = e.p.getPlaylistIndex(), nn = (l || []).length || e.n; if (nn !== e.n || i >= 0 && i !== e.i) { e.n = nn; if (i >= 0) { if (i !== e.i) e.s = 0; e.i = i; } $('#ovpartes').innerHTML = partes(); } } const t = (e.p.getVideoData && e.p.getVideoData() || {}).title; if (t && t !== e.tit) { e.tit = t; $('#ovtit').textContent = t; if (!e.a.titulo && !e.a.l) { e.a = Object.assign({}, e.a, { titulo: t.slice(0, 160) }); const u = {}; u['casa/livros/' + e.id + '/audio/titulo'] = e.a.titulo; grava(u); } } } catch (x) { return; }
  const b = $('#ovbarra'); if (e.d && !e.mexe) { b.value = e.s / e.d * 1000; b.style.setProperty('--v', e.s / e.d * 100 + '%'); $('#ova').textContent = tempo(e.s); $('#ovd').textContent = tempo(e.d); } if (e.dorme > 0) dormeTxt();
}
const ouvido = e => e.d ? Math.min(1, (e.i + Math.min(1, e.s / e.d)) / Math.max(1, e.n)) : 0;
function salvaOuvir() {
  const e = ouv; if (!e || !liv(e.id) || !e.d || !(e.tocou > 0 || e.buscou)) return; e.ult = e.tocou; const id = e.id, b = 'pessoal/' + N.eu + '/' + id + '/', m = pes(N.eu, id), u = {}, min = e.tocou >= 45 ? Math.max(1, Math.round(e.tocou / 60)) : 0;
  u[b + 'aud'] = { k: chaveAud(e.a), i: e.i, n: e.n, s: Math.floor(e.s), d: Math.round(e.d), pct: Math.round(ouvido(e) * 100), em: Date.now() };
  if (min && min !== e.min) { e.min = min; e.k = e.k || novoId('t'); e.dia = e.dia || dia(); u['dias/' + N.eu + '/' + e.dia + '/s/' + e.k] = { l: id, min, a: 1 }; if (!m.status || m.status === 'nao') { u[b + 'status'] = 'lendo'; if (!m.inicio) u[b + 'inicio'] = dia(); } }
  grava(u);
}
function fechaOuvir(semVoltar) {
  const e = ouv; if (!e) return; leOuvir(); salvaOuvir(); clearInterval(e.rel); const id = e.id, l = liv(id), m = pes(N.eu, id), f = ouvido(e), tem = !!folha, acabou = l && m.status !== 'lido' && e.tocou >= 60 && f >= .985, perto = l && !acabou && m.status !== 'lido' && e.tocou >= 60 && f > marcado(id) + .01, vai = acabou || perto; if (e.min && l) grava({}, { livro: id, txt: 'ouviu por ' + horas(e.min) });
  ouv = null; avisaJanela(false); avisaTocador(); document.body.classList.remove('janela'); $('#toast').classList.remove('on'); try { e.p && e.p.destroy(); } catch (x) {} acesa(false); luz(false); elOuv.className = ''; elOuv.innerHTML = ''; document.body.classList.toggle('trava', !!folha);
  if (!semVoltar) { if (vai && !tem) { troca({ folha: 1 }); folha = {}; } else { ignora = true; history.back(); } } else if (vai && !tem) { empurra({ folha: 1 }); folha = {}; }
  const suave = () => { folha.bom = true; pintaFolha(); }, volta = () => abre('livro', { id });
  if (acabou) { pergunta('Terminou o livro?', 'O audiobook de “' + l.titulo + '” chegou ao fim.', 'Terminei o livro', () => { abre('livro', { id }); A.st('lido'); }, volta); suave(); }
  else if (perto) { const pg = converte(l, { f }), pc = Math.round(f * 100), at = m.pagina; pergunta(pg ? 'Marcar perto da página ' + pg + '?' : 'Marcar ' + pc + '%?', 'Você ouviu até ' + pc + '% do áudio.' + (at ? ' A sua marcação está na página ' + at + '.' : '') + ' É uma conta aproximada: o áudio não diz a página.', pg ? 'Marcar página ' + pg : 'Marcar ' + pc + '%', () => { mudaEu(id, Object.assign(pg ? { pagina: pg, pct: Math.round(pg / l.paginas * 100) } : { pct: pc }, m.status !== 'lendo' ? { status: 'lendo', fim: null, inicio: m.inicio || dia() } : {}), pg ? 'chegou à página ' + pg + ' ouvindo' : 'chegou a ' + pc + '% ouvindo', true, 0); volta(); }, volta); suave(); }
  else if (folha) pintaFolha(); else desenha(); barras();
}
const luz = v => { try { if (nativo && typeof nativo.brilho === 'function') nativo.brilho(v); } catch (e) {} };
document.addEventListener('visibilitychange', () => { if (document.hidden && ouv) { leOuvir(); salvaOuvir(); if (ouv.a.arq && segueTocando()) return; try { if (ouv.toca) ouv.p.pauseVideo(); } catch (e) {} } });
/* Link mandado pelo botão Compartilhar do YouTube. */
function linkDeFora() { if (!nativo || typeof nativo.linkRecebido !== 'function' || !N.eu) return; const t = nativo.linkRecebido(); if (!t) return; const a = leLink(t); if (!a) return toast('Esse link não é de um vídeo do YouTube.'); if (ler) fechaLeitor(); if (ouv) fechaOuvir(); setTimeout(() => { if (!folha) abre('audio', { id: Object.keys(livros())[0] }); escolheLivros({ t: 'De qual livro é o audiobook?', ids: Object.keys(livros()), nota: i => audDe(i) && 'troca o audiobook que já tem', usa: v => { guardaAudio(v[0], a); abre('livro', { id: v[0] }); toast('Audiobook guardado. Já dá para ouvir.'); } }); }, 250); }
/* Arquivo aberto de fora (WhatsApp, Downloads): o Android entrega pela ponte. */
async function chegou() { linkDeFora(); if (!nativo || typeof nativo.recebido !== 'function' || !N.eu) return; let r = nativo.recebido(); if (!r) return; try { r = JSON.parse(r); const b = await (await fetch(r.url)).blob(); if (ler) fechaLeitor(); recebe(new File([b], r.nome, { type: b.type })); } catch (e) { toast('Não consegui abrir o arquivo que veio de fora.'); } }
window.__chegou = () => { chegou(); };

/* arrastar na fila */
document.addEventListener('pointerdown', e => {
  const a = e.target.closest('.alca'); if (!a) return; e.preventDefault();
  const li = a.closest('li'), ol = li.parentNode; li.classList.add('arrasta');
  const q = $('.fc-corpo'); let y = e.clientY, vivo = true; const anda = () => { if (!vivo) return; const r = q.getBoundingClientRect(), k = y < r.top + 90 ? y - r.top - 90 : y > r.bottom - 90 ? y - r.bottom + 90 : 0; if (k) { q.scrollTop += k / 6; mv({ clientY: y }); } requestAnimationFrame(anda); };
  const mv = ev => { y = ev.clientY; const ls = Array.from(ol.children).filter(x => x !== li), d = ls.find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }); if (d !== li.nextSibling) ol.insertBefore(li, d || null); };
  requestAnimationFrame(anda);
  const fim = () => { vivo = false; document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', fim); document.removeEventListener('pointercancel', fim); poeFila(Array.from(ol.children).map(x => x.dataset.id), 'mudou a ordem da fila'); pintaFolha(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', fim); document.addEventListener('pointercancel', fim);
});

document.addEventListener('keydown', e => { const a = e.target.closest && e.target.closest('.alca'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!a || !d) return; e.preventDefault(); const id = a.closest('li').dataset.id, f = fila(), i = f.indexOf(id), j = i + d; if (j < 0 || j >= f.length) return; f.splice(j, 0, f.splice(i, 1)[0]); poeFila(f, 'mudou a ordem da fila'); pintaFolha(); const b = document.querySelector(`#fila [data-id="${id}"] .alca`); if (b) b.focus(); });

/* Redesenha sem atrapalhar quem está digitando. */
let pend = false;
/* Campos com botão de salvar: o que a pessoa escolheu ou digitou continua depois de redesenhar. */
function mantendo(f) {
  const v = Array.from(document.querySelectorAll('#folha input[id],#folha select[id]')).filter(x => /^(mv|ng|ns-.*|rn|cod|aq|et|ea|eg|ep|ei|npag|plpag|crde|crate|crmin)$/.test(x.id)).map(x => [x.id, x.value, x.dataset.m]).filter(x => x[2]);
  f(); v.forEach(([i, t]) => { const e = document.getElementById(i); if (!e || !$('#folha').contains(e)) return; const a = e.value; e.value = t; if (e.tagName === 'SELECT' && e.selectedIndex < 0) e.value = a; else e.dataset.m = 1; });
}
['input', 'change'].forEach(t => document.addEventListener(t, e => { if (e.target.id && e.target.closest('#folha')) e.target.dataset.m = 1; }, true));
function mexeu() {
  fotosPerfil(); rotina(); if (esc || ouv) { pend = true; return; }
  const a = document.activeElement, dig = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  if (folha) { const t = $('#ntexto'), r = $('#rtexto'); if (/^(recorta|capsula)$/.test(folha.tipo) || folha.ed || ($('#ptexto') && $('#ptexto').value) || (r && r.value) || (dig && $('#folha').contains(a)) || (t && t.value) || $('.arrasta') || cam) { pend = true; return; } pend = false; mantendo(pintaFolha); return; }
  if (menu) { pintaMenu(); return; }
  if (dig && a.id !== 'busca') { pend = true; return; }
  pend = false; desenha();
}
document.addEventListener('focusout', () => setTimeout(() => { if (pend) mexeu(); }, 60));

tema();
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { tema(); ultimo = ''; desenha(); }); } catch (e) {}
aoMudar(mexeu, toast);
desenha();
carregaArquivos().then(() => { comecaPassar(() => mexeu(), (id, p) => { if (!ler) toast(NOMES[p] + ' enviou o arquivo de “' + liv(id).titulo + '”. Já dá para abrir.', 7000); }); if (Object.keys(ARQ).length) mexeu(); });
carregaAudios().then(() => { if (Object.keys(AUD).length) mexeu(); });
setTimeout(chegou, 600);
window.__pronto = true;
ligaNuvem(); fotosPerfil();
setTimeout(() => { if (N.eu) faltantes(); }, 1800);
if ('serviceWorker' in navigator && !__TESTE__) navigator.serviceWorker.register('sw.js').catch(() => {});
