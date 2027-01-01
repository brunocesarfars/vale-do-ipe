import { NOMES, STATUS, CASA, META, outro, norm, porcento, dia, deDia, fmtDia, ritmo, sequencia, loja, isbn13, real, csv } from './dados.js';
import { N, pega, grava, novoId, escolheEu, aoMudar, ligaNuvem, entrarGoogle, sairGoogle, entraNaLista, chegouLa } from './nuvem.js';
import { nativo, pedeNativo, salvaNativo, convite } from './nativo.js';
import { soma, entre, doDia, periodo, previsao, noPlano, ondeEsta, horas, nivel, relogio, doMes, NOMEMES } from './leitura.js';
import { desenha as desenhaRetro } from './retro.js';
import { porIsbn, procura, pesquisa, lerLoja, boas } from './busca.js';

const $ = s => document.querySelector(s), app = $('#app');
const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const IC = { lapis: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', seta: 'M6 9l6 6 6-6', fecha: 'M6 6l12 12M18 6L6 18', lupa: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4', cima: 'M6 15l6-6 6 6', cad: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', alca: 'M5 9h14M5 15h14', filtro: 'M4 6h16M7 12h10M10 18h4', codigo: 'M4 6v12M8 6v12M11 6v12M15 6v12M17 6v12M20 6v12', mais: 'M12 5v14M5 12h14' };
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const estrela = c => `<svg class="ic est ${c ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/></svg>`;
const lsv = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('biblioteca.v1.' + k)); localStorage.setItem('biblioteca.v1.' + k, JSON.stringify(v)); } catch (e) { return null; } };

const F = { q: '', st: '', pessoa: '', grupo: '', sub: '', tag: '' };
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
  const txt = st === 'lido' ? '<strong class="lido">lido ✓</strong>' : n == null ? (x.capitulo ? 'cap. ' + h(x.capitulo) : 'pág. ' + h(x.pagina)) : n > 0 ? n + '%' + (st !== 'lendo' && st !== 'nao' ? ', ' + STATUS[st] : '') : STATUS[st];
  return `<div class="linha"><span class="quem">${NOMES[p]}${x.fav ? estrela(1) : ''}</span><span class="txt">${txt}</span><span class="bar" role="img" aria-label="${NOMES[p]}: ${n == null ? 'sem porcentagem' : n + '%'}"><i style="width:${n || 0}%"></i></span></div>`;
}
function cartao(id) {
  const l = liv(id), prox = fila()[0] === id;
  return `<button class="livro" data-a="abre" data-v="${id}">${capa(l)}<span class="corpo"><span class="tit">${h(l.titulo)}</span><span class="aut">${h(l.autor)}</span>
  ${barra('bruno', id)}${barra('fran', id)}
  <span class="chips">${prox ? '<span class="chip ouro">próximo</span>' : ''}<span class="chip">${l.casa === 'comprado' ? 'comprado' : 'desejado'}</span>${l.paginas ? `<span class="chip">${l.paginas} pág.</span>` : ''}${(l.tags || []).slice(0, 3).map(t => `<span class="chip">${h(t)}</span>`).join('')}</span></span></button>`;
}
function passa(id) {
  const l = liv(id), x = loc(l), q = norm(F.q);
  if (q && norm(l.titulo + ' ' + l.autor).indexOf(q) < 0) return false;
  if (F.grupo && (F.grupo === '-' ? x.g : x.g !== F.grupo)) return false;
  if (F.sub && x.s !== F.sub) return false;
  if (F.tag && (l.tags || []).indexOf(F.tag) < 0) return false;
  if (F.st === 'desejado' || F.st === 'comprado') return (l.casa || 'desejado') === F.st && (!F.pessoa || (pes(F.pessoa, id).status || 'nao') !== 'nao');
  if (F.st === 'fav') return (F.pessoa ? [F.pessoa] : ['bruno', 'fran']).some(p => pes(p, id).fav);
  if (F.st) return (F.pessoa ? [F.pessoa] : ['bruno', 'fran']).some(p => (pes(p, id).status || 'nao') === F.st);
  if (F.pessoa) return (pes(F.pessoa, id).status || 'nao') !== 'nao';
  return true;
}
function prateleira(p) {
  const n = lidos(p).length, alt = [82, 94, 74, 100, 88, 78, 96, 84, 92, 72, 98, 86];
  let s = ''; for (let i = 0; i < META; i++) s += `<i class="${i < n ? 'on' : ''}" style="height:${alt[(i * 5 + (p === 'fran' ? 3 : 0)) % 12]}%"></i>`;
  return `<div class="prat" role="img" aria-label="${NOMES[p]}: ${n} de ${META} lidos">${s}</div>`;
}
function textoRitmo(p) {
  const r = ritmo(lidos(p).map(id => pes(p, id).fim || ''), META);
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
function linhaPlano(p) {
  const pl = plano(), l = liv(pl.livro), x = noPlano(pl, l, pes(p, pl.livro), p);
  const t = { terminou: 'terminou o livro', sem: l.paginas ? 'falta marcar a página' : 'falta o total de páginas do livro', antes: `vão ser ${x.porDia} por dia`, passou: `faltam ${pag(x.falta)}`, emdia: x.dif > 0 ? `em dia, com ${pag(x.dif)} de folga` : 'em dia', falta: `hoje, até a página ${x.alvo}: ${x.dif === -1 ? 'falta 1' : 'faltam ' + -x.dif}` }[x.tipo];
  const n = porcento(l, pes(p, pl.livro)) || 0, al = x.alvo ? Math.min(100, x.alvo / l.paginas * 100) : 0;
  return `<div class="linha"><span class="quem">${NOMES[p]}</span><span class="txt ${x.tipo === 'emdia' || x.tipo === 'terminou' ? 'bom' : ''}">${t}</span><span class="bar" role="img" aria-label="${NOMES[p]}: ${n}%">${al && al < 100 ? `<em style="left:${al}%"></em>` : ''}<i style="width:${n}%"></i></span></div>`;
}
function frente() {
  const pl = plano(), l = liv(pl.livro), b = ondeEsta(l, pes('bruno', pl.livro)), f = ondeEsta(l, pes('fran', pl.livro));
  if (b == null || f == null || !(b + f)) return ''; if (b === f) return b === l.paginas ? 'Vocês terminaram juntos.' : 'Vocês estão na mesma página.';
  return (b > f ? 'Bruno' : 'Fran') + ' está ' + pag(Math.abs(b - f)) + ' à frente.';
}
function cartaoPlano() {
  const pl = plano(); if (!pl) return ''; const l = liv(pl.livro), h0 = dia(), r = entre(h0, pl.fim), os2 = ['bruno', 'fran'].every(p => pes(p, pl.livro).status === 'lido'), c = crono();
  const q = os2 ? 'Os dois terminaram' : h0 < pl.ini ? 'Começa em ' + fmtDia(pl.ini) : r < 0 ? 'O prazo era ' + fmtDia(pl.fim) : r === 0 ? 'Termina hoje' : 'Até ' + fmtDia(pl.fim) + ', ' + (r === 1 ? 'falta 1 dia' : 'faltam ' + r + ' dias');
  return `<section class="plano"><button class="pcab" data-a="abre" data-v="${pl.livro}">${capa(l, 'm')}<span><small>Lendo juntos</small><b class="tit">${h(l.titulo)}</b><small>${q}</small></span></button>${linhaPlano('bruno')}${linhaPlano('fran')}${frente() ? `<p class="det">${frente()}</p>` : ''}<div class="duo">${os2 ? '<button class="b" data-a="xplano">Concluir plano</button>' : pes(N.eu, pl.livro).status !== 'lido' && !c ? `<button class="b" data-a="crono" data-v="${pl.livro}">Começar a ler</button>` : ''}<button class="b leve" data-a="plano">Ajustar plano</button></div></section>`;
}
const crono = () => { const c = lsv('crono'); return c && c.quem === N.eu && liv(c.l) ? c : null; };
const corrido = c => c.ac + (c.ini ? Date.now() - c.ini : 0);
function faixaCrono(c) {
  return `<section class="cron"><button class="pcab" data-a="abre" data-v="${c.l}"><span><small>${c.ini ? 'Lendo agora' : 'Em pausa'}</small><b class="tit">${h(liv(c.l).titulo)}</b></span></button><p class="rel" data-rel>${relogio(corrido(c))}</p><div class="duo"><button class="b leve" data-a="pausa">${c.ini ? 'Pausar' : 'Continuar'}</button><button class="b" data-a="parei">Parei de ler</button></div></section>`;
}
setInterval(() => { const c = crono(); if (c && c.ini) document.querySelectorAll('[data-rel]').forEach(e => { e.textContent = relogio(corrido(c)); }); }, 1000);
/* Novidades: o que o outro escreveu, já passou pela trava de spoiler e ainda não foi visto neste celular. */
if (!lsv('desde')) lsv('desde', Date.now());
function visiveis(id) { const o = outro(N.eu), i = pega('notasIdx/' + o + '/' + id) || {}, m = pes(N.eu, id); return Object.keys(i).filter(k => chegouLa(m, i[k])).map(k => [k, i[k]]); }
const novas = id => { const v = lsv('visto') || {}, d = lsv('desde') || 0; return visiveis(id).filter(x => (x[1].ts || 0) > d && !v[x[0]]).map(x => x[0]); };
function viu(id) { const n = liv(id) ? novas(id) : []; if (!n.length) return; const v = lsv('visto') || {}; n.forEach(k => { v[k] = 1; }); lsv('visto', v); }
function faixaNovas() {
  const o = outro(N.eu), l = Object.keys(livros()).map(id => [id, novas(id).length]).filter(x => x[1]); if (!l.length) return ''; const [id, n] = l[0];
  return `<div class="faixa"><p><b>${NOMES[o]}</b> escreveu em <b>${h(liv(id).titulo)}</b>${n > 1 ? ', ' + n + ' mensagens novas' : ''}${l.length > 1 ? ` e em mais ${l.length - 1} ${l.length === 2 ? 'livro' : 'livros'}` : ''}.</p><button class="b" data-a="conversa" data-v="${id}">Ler</button></div>`;
}
/* Soma páginas ao dia de hoje sem apagar o que já foi registrado. */
function somaPag(u, id, n) { const c = 'dias/' + N.eu + '/' + dia(), a = pega(c + '/s/m' + id) || {}; if (!n) return; delete u[c]; u[c + '/s/m' + id] = { l: id, p: (a.p || 0) + n }; }
function textoPrev(p, id) {
  const l = liv(id), m = pes(p, id), o = ondeEsta(l, m); if (m.status !== 'lendo' || !l.paginas || o == null) return '';
  const r = previsao(N.S.dias[p], id, l.paginas - o), t = r.minutos ? ', cerca de ' + horas(r.minutos) + ' de leitura' : '';
  return r.data ? `No ritmo de ${Math.max(1, Math.round(r.porDia))} por dia, termina em ${fmtDia(r.data)}${t}.` : p === N.eu ? 'A previsão de término aparece depois de dois dias com páginas marcadas.' : '';
}

/* ---------- tela principal ---------- */
function desenha() {
  if (!N.eu) {
    app.innerHTML = `<main class="quem-e"><p class="marca">Biblioteca</p><h1>Quem é você?</h1><p>A escolha fica guardada neste celular.</p><button class="b g" data-a="eu" data-v="bruno">Bruno</button><button class="b g" data-a="eu" data-v="fran">Fran</button></main>`; return;
  }
  const ids = porOrdem(livros()), ok = ids.filter(passa), filtra = !!(F.q || F.st || F.pessoa || F.grupo || F.sub || F.tag);
  const chips = [['', 'Todos'], ['desejado', 'Desejado'], ['comprado', 'Comprado'], ['lendo', 'Lendo'], ['lido', 'Lido'], ['pausado', 'Pausado'], ['fav', 'Favoritos']];
  const outros = [F.pessoa && NOMES[F.pessoa], F.grupo && (F.grupo === '-' ? 'Sem grupo' : (grupos()[F.grupo] || {}).nome), F.sub && F.grupo && ((grupos()[F.grupo] || {}).subs || {})[F.sub] && grupos()[F.grupo].subs[F.sub].nome, F.tag, F.st && !chips.some(c => c[0] === F.st) && STATUS[F.st]].filter(Boolean);
  let sec = '';
  porOrdem(grupos()).concat(['']).forEach(g => {
    const G = grupos()[g], meus = ok.filter(id => loc(liv(id)).g === g), subs = G ? porOrdem(G.subs) : [];
    if (!meus.length && (filtra || !G)) return;
    const f = !!rec[g] && !filtra;
    sec += `<section class="grupo"><header><button class="nome" data-a="recolhe" data-v="${g}" aria-expanded="${!f}">${ic('seta')}<span><h2>${h(G ? G.nome : 'Sem grupo')}</h2>${G && G.nota ? `<small>${h(G.nota)}</small>` : ''}</span><em>${meus.length}</em></button>${G ? `<button class="lapis" data-a="renomeia" data-v="${g}" aria-label="Renomear ${h(G.nome)}">${ic('lapis')}</button>` : ''}</header>`;
    if (!f) {
      sec += `<div class="lista">${meus.filter(id => !loc(liv(id)).s).map(cartao).join('')}</div>`;
      subs.forEach(s => {
        const m = meus.filter(id => loc(liv(id)).s === s), k = g + '/' + s, fs = !!rec[k] && !filtra; if (!m.length && filtra) return;
        sec += `<div class="sub"><button class="nome" data-a="recolhe" data-v="${k}" aria-expanded="${!fs}">${ic('seta')}<h3>${h(G.subs[s].nome)}</h3><em>${m.length}</em></button><button class="lapis" data-a="renomeia" data-v="${k}" aria-label="Renomear ${h(G.subs[s].nome)}">${ic('lapis')}</button></div>`;
        if (!fs) sec += m.length ? `<div class="lista">${m.map(cartao).join('')}</div>` : '<p class="vazio">Nenhum livro neste subgrupo.</p>';
      });
      if (!meus.length && !subs.length) sec += '<p class="vazio">Nenhum livro neste grupo.</p>';
    }
    sec += '</section>';
  });
  const foco = document.activeElement && document.activeElement.id === 'busca' ? document.activeElement.selectionStart : -1;
  app.innerHTML = `<div class="topo"><button class="link" data-a="conta"><span class="pt ${N.estado}"></span>${ligacao()}</button><button class="link" data-a="conta">${NOMES[N.eu]}</button></div>
  <main><h1>A prateleira de vocês <span>— ${ids.length} ${ids.length === 1 ? 'livro' : 'livros'}</span></h1>
  ${crono() ? faixaCrono(crono()) : ''}${faixaNovas()}${cartaoPlano()}
  <button class="meta" data-a="stats"><span class="mt"><b>Meta 2027</b><small>ver estatísticas</small></span>${['bruno', 'fran'].map(p => `<span class="pl"><span class="pn"><b>${NOMES[p]}</b> ${lidos(p).length} de ${META} lidos</span>${prateleira(p)}<small>${textoRitmo(p)}</small></span>`).join('')}</button>
  ${N.estado === 'local' ? `<div class="faixa"><p><b>Este celular ainda não está ligado ao outro.</b> O que você marcar fica guardado aqui e sobe quando ligar.</p><button class="b" data-a="conta">Ligar os dois celulares</button></div>` : N.aviso ? `<div class="faixa"><p>${h(N.aviso)}</p><button class="b" data-a="conta">Resolver</button></div>` : ''}
  ${lembrete()}
  <label class="busca">${ic('lupa')}<input id="busca" type="search" placeholder="Buscar por título ou autor" aria-label="Buscar por título ou autor" value="${h(F.q)}" autocomplete="off"></label>
  <button class="b add" data-a="add">＋ Adicionar livro</button>
  <button class="blocog" data-a="grupos"><b>Grupos e subgrupos</b><small>renomear, criar e organizar</small></button>
  <div class="duo"><button class="b leve" data-a="fila">Fila de leitura</button><button class="b leve" data-a="faltam" ${ocup.capas ? 'disabled' : ''}>${ocup.capas ? 'Buscando ' + ocup.capas : 'Buscar capas que faltam'}</button>${plano() ? '' : '<button class="b leve" data-a="plano">Ler um livro juntos</button>'}<button class="b leve" data-a="retro">Retrospectiva do mês</button></div>
  <div class="filtros">${chips.map(c => `<button class="fc ${F.st === c[0] ? 'on' : ''}" data-a="fst" data-v="${c[0]}" aria-pressed="${F.st === c[0]}">${c[1]}</button>`).join('')}<button class="fc ${outros.length ? 'on' : ''}" data-a="filtros">${ic('filtro')}${outros.length ? h(outros.join(', ')) : 'Mais filtros'}</button></div>
  ${filtra ? `<p class="achou">${ok.length} ${ok.length === 1 ? 'livro encontrado' : 'livros encontrados'} <button class="link" data-a="limpa">Limpar filtros</button></p>` : ''}
  ${sec || '<p class="vazio">Nenhum livro com esses filtros.</p>'}
  <footer><button class="b leve" data-a="csv">Exportar CSV</button><button class="b leve" data-a="json">Backup em JSON</button></footer></main>`;
  if (foco >= 0) { const b = $('#busca'); b.focus(); try { b.setSelectionRange(foco, foco); } catch (e) {} }
}

/* ---------- folhas (telas por cima) ---------- */
function abre(tipo, dados) { if (folha && folha.tipo === 'livro' && N.eu) viu(folha.id); if (!folha) { try { history.pushState({ folha: 1 }, ''); } catch (e) {} } folha = Object.assign({ tipo }, dados); pintaFolha(true); }
function fecha(semVoltar) { if (!folha) return; paraCamera(); if (folha.tipo === 'livro' && N.eu) viu(folha.id); folha = null; $('#folha').className = ''; $('#folha').innerHTML = ''; document.body.classList.remove('trava'); if (!semVoltar && history.state && history.state.folha) { ignora = true; history.back(); } desenha(); }
let ignora = false;
window.addEventListener('popstate', () => { if (ignora) { ignora = false; return; } if (folha) fecha(true); });
const FOLHAS = {};
function pintaFolha(topo) {
  const e = $('#folha'); if (!folha) return;
  const c = FOLHAS[folha.tipo](folha); if (!c) return fecha();
  const y = topo ? 0 : (e.querySelector('.fc-corpo') || {}).scrollTop;
  e.innerHTML = `<div class="painel" role="dialog" aria-modal="true" aria-label="${h(c.t)}"><div class="fc-topo"><h2>${h(c.t)}</h2><button class="x" data-a="fecha" aria-label="Fechar">${ic('fecha')}</button></div><div class="fc-corpo">${c.h}</div></div>`;
  e.className = 'on'; document.body.classList.add('trava'); e.querySelector('.fc-corpo').scrollTop = y || 0;
  if (topo && c.foco) { const f = $(c.foco); if (f) f.focus(); }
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
  const fala = (k, x, minha, resp) => `<li class="${resp ? 'resp' : ''} ${minha ? '' : 'dela-n'}"><small><b>${NOMES[minha ? eu : ela]}</b>${resp ? '' : `, ${x.tipo === 'citacao' ? 'citação' : 'nota'}, ${ponto(x)}`}${!minha && nv.indexOf(k) >= 0 ? ' <span class="chip ouro">nova</span>' : ''}</small><p class="${x.tipo === 'citacao' ? 'cit' : ''}">${h(x.texto)}</p>${minha && RG[rdel[k]] ? `<small class="reag">${NOMES[ela]}: ${RG[rdel[k]]}</small>` : ''}
    <div class="acs">${minha ? '' : `<button class="link" data-a="reagir" data-v="${k}" aria-expanded="${f.reag === k}">${RG[rmeu[k]] || 'Reagir'}</button>`}${resp ? '' : `<button class="link" data-a="responder" data-v="${k}">Responder</button>`}${minha ? `<button class="link" data-a="xnota" data-v="${k}">Apagar</button>` : ''}</div>${!minha && f.reag === k ? `<div class="ops">${Object.keys(RG).map(r => `<button class="op ${rmeu[k] === r ? 'on' : ''}" data-a="reage" data-v="${r}" aria-pressed="${rmeu[k] === r}">${RG[r]}</button>`).join('')}</div>` : ''}</li>`;
  const vis = Object.keys(dn).filter(k => di[k] && chegouLa(m, di[k])), pres = Object.keys(di).length - vis.length;
  const msgs = Object.keys(mn).map(k => [k, mn[k], 1]).concat(vis.map(k => [k, dn[k], 0])), raiz = msgs.filter(x => !x[1].r), rs = k => msgs.filter(x => x[1].r === k).sort((a, b) => a[1].ts - b[1].ts), ult = x => Math.max(x[1].ts || 0, ...rs(x[0]).map(y => y[1].ts || 0));
  const orf = msgs.filter(x => x[1].r && !raiz.some(y => y[0] === x[1].r));
  const caixa = x => { const o = pes(ela, id), pp = x[1].pagina; return `<li class="resp">${campo('Sua resposta', '<textarea id="rtexto" rows="2" maxlength="4000"></textarea>', pp ? `${NOMES[ela]} ${chegouLa(o, x[1]) ? 'já passou' : 'ainda vai chegar'} na página ${pp}. Evite contar o que vem depois dela.` : chegouLa(o, x[1]) ? '' : `${NOMES[ela]} só vê quando chegar lá.`)}<div class="duo"><button class="b" data-a="envia">Enviar resposta</button><button class="b leve" data-a="responder" data-v="">Cancelar</button></div></li>`; };
  const conversa = raiz.sort((a, b) => ult(b) - ult(a)).map(x => fala(x[0], x[1], x[2]) + rs(x[0]).map(y => fala(y[0], y[1], y[2], 1)).join('') + (f.resp === x[0] ? caixa(x) : '')).join('') + orf.map(x => fala(x[0], Object.assign({}, x[1], { texto: x[1].texto }), x[2], 1)).join('');
  const lj = l.link ? loja(l.link) : null, oc = ocup[id];
  const hist = Object.keys(N.S.historico).map(k => N.S.historico[k]).filter(x => x.livro === id).sort((a, b) => b.ts - a.ts);
  return { t: l.titulo, h: `
  <div class="ficha">${capa(l, 'g')}<div><p class="aut">${h(l.autor)}</p><p>${h(nomeLocal(l))}</p>${n != null ? `<p class="num">${n}%</p>` : ''}
   <button class="b leve" data-a="edita">${ic('lapis')} Editar livro</button>
   <button class="b leve" data-a="fav" aria-pressed="${!!m.fav}">${estrela(m.fav)} ${m.fav ? 'Favorito' : 'Favoritar'}</button>
   ${pos === 0 ? '<p class="chip ouro">próximo da fila</p>' : `<button class="b leve" data-a="prox">Marcar como próximo</button>`}
   ${pos < 0 ? '<button class="link" data-a="nafila">Pôr no fim da fila</button>' : '<button class="link" data-a="sfila">Tirar da fila</button>'}</div></div>
  <section><h3>Sua leitura</h3><div class="ops">${Object.keys(STATUS).map(k => `<button class="op ${st === k ? 'on' : ''}" data-a="st" data-v="${k}" aria-pressed="${st === k}">${STATUS[k]}${k === 'lido' && st === k ? ' ✓' : ''}</button>`).join('')}</div>
   <div class="par">${campo('Página atual', `<input id="pagina" type="number" inputmode="numeric" min="0" value="${h(m.pagina || '')}">`, l.paginas ? 'de ' + l.paginas : 'total de páginas ainda em branco')}${campo('Capítulo atual', `<input id="capitulo" maxlength="30" value="${h(m.capitulo || '')}">`)}</div>
   <div class="par">${!l.paginas || !m.pagina ? campo('Progresso em %', `<input id="pct" type="number" inputmode="numeric" min="0" max="100" value="${h(m.pct == null ? '' : m.pct)}">`, 'para quando não há página') : ''}${campo('Formato', sel('formato', [['fisico', 'Físico'], ['ebook', 'eBook']], m.formato || 'fisico'))}</div>
   <div class="par">${campo('Começou em', `<input id="inicio" type="date" value="${h(m.inicio || '')}">`)}${campo('Terminou em', `<input id="fim" type="date" value="${h(m.fim || '')}" ${st === 'lido' ? '' : 'disabled'}>`)}</div>
 ${cr && cr.l === id ? faixaCrono(cr) : st !== 'lido' && !cr ? `<button class="b g" data-a="crono" data-v="${id}">Começar a ler</button>` : ''}${textoPrev(eu, id) ? `<p class="det">${textoPrev(eu, id)}</p>` : ''}
   ${st === 'lendo' ? `<button class="b leve" data-a="lihoje" ${(N.S.dias[eu] || {})[dia()] ? 'disabled' : ''}>${(N.S.dias[eu] || {})[dia()] ? 'Leitura de hoje registrada' : 'Li hoje'}</button>` : ''}</section>
  <section><h3>${ela === 'fran' ? 'Leitura da Fran' : 'Leitura do Bruno'}</h3>${barra(ela, id)}<p class="det">${[d.formato === 'ebook' ? 'eBook' : d.status ? 'livro físico' : '', d.pagina ? 'página ' + h(d.pagina) : '', d.capitulo ? 'capítulo ' + h(d.capitulo) : '', d.inicio ? 'começou em ' + fmtDia(d.inicio) : '', d.fim ? 'terminou em ' + fmtDia(d.fim) : ''].filter(Boolean).join(', ') || 'Ainda não começou.'}</p>${textoPrev(ela, id) ? `<p class="det">${textoPrev(ela, id)}</p>` : ''}${st !== 'lido' || d.status !== 'lido' ? `<button class="b leve" data-a="plano" data-v="${id}">${np && np.livro === id ? 'Ajustar o plano de vocês' : 'Ler este livro juntos'}</button>` : ''}</section>
  <section><h3>Avaliação e resenha</h3>${st === 'lido' ? `${estrelas(rm.estrelas || 0, 1)}${campo('Sua resenha', `<textarea id="resenha" rows="4" maxlength="6000">${h(rm.texto || '')}</textarea>`)}` : '<p class="det">Você avalia quando marcar o livro como lido.</p>'}
   ${d.temResenha && d.status === 'lido' ? (st === 'lido' ? (rd ? `<div class="dela"><b>${NOMES[ela]}</b>${estrelas(rd.estrelas || 0)}<p>${h(rd.texto || '')}</p></div>` : '<p class="det">Buscando a resenha.</p>') : `<p class="trava-s">${ic('cad')} ${NOMES[ela]} já avaliou. Abre para você quando terminar o livro.</p>`) : ''}</section>
  <section id="conversa"><h3>Conversa, notas e citações</h3>
   <div class="ops">${[['nota', 'Nota'], ['citacao', 'Citação']].map(x => `<button class="op ${(f.tn || 'nota') === x[0] ? 'on' : ''}" data-a="tn" data-v="${x[0]}" aria-pressed="${(f.tn || 'nota') === x[0]}">${x[1]}</button>`).join('')}</div>
   ${campo('Texto', '<textarea id="ntexto" rows="3" maxlength="4000"></textarea>')}${campo('Página em que está', `<input id="npag" type="number" inputmode="numeric" min="1" value="${h(m.pagina || '')}">`, `${NOMES[ela]} só vê depois de passar dessa página ou terminar o livro. Sem página, só quando terminar.`)}
   <button class="b" data-a="addnota">Guardar</button>
   ${conversa ? `<ul class="notas">${conversa}</ul>` : ''}
   ${pres > 0 ? `<p class="trava-s">${ic('cad')} ${pres} ${pres === 1 ? 'mensagem' : 'mensagens'} ${DE[ela]} mais à frente no livro.</p>` : ''}</section>
  <section><h3>Da casa</h3><div class="ops">${Object.keys(CASA).map(k => `<button class="op ${(l.casa || 'desejado') === k ? 'on' : ''}" data-a="casa" data-v="${k}" aria-pressed="${(l.casa || 'desejado') === k}">${CASA[k]}</button>`).join('')}</div>
   ${campo('Link de compra', `<input id="link" type="url" inputmode="url" placeholder="Cole o link da loja" value="${h(l.link || '')}">`, f.elink ? `<strong class="erro">${h(f.elink)}</strong>` : oc === 'loja' ? 'Lendo a página da loja…' : f.mlink ? h(f.mlink) : 'Ao colar, a capa e o preço são buscados sozinhos.')}
   ${lj && lj.url ? `<a class="b" href="${h(lj.url)}" target="_blank" rel="noopener noreferrer">Ver na loja · ${h(lj.dominio)}</a>` : `<a class="b leve" href="https://www.amazon.com.br/s?k=${encodeURIComponent(l.titulo + ' ' + l.autor)}&i=stripbooks" target="_blank" rel="noopener noreferrer">Pesquisar na Amazon</a>`}
   <div class="par">${campo('Preço', `<input id="preco" inputmode="decimal" placeholder="0,00" value="${l.preco ? h(real(l.preco).slice(3)) : ''}">`, l.preco ? h([l.precoLoja, l.precoData && 'conferido em ' + fmtDia(l.precoData), l.precoAuto && 'lido da página, confira na loja'].filter(Boolean).join(', ')) : '')}${lj && lj.url ? `<button class="b leve base" data-a="preco" ${oc ? 'disabled' : ''}>Conferir preço</button>` : ''}</div>
   <div class="par">${campo('Sugerido por', `<input id="sugerido" maxlength="60" value="${h(l.sugerido || '')}">`)}${campo('Exemplar com', `<input id="exemplar" maxlength="60" value="${h(l.exemplar || '')}">`)}</div>
   ${campo('Tags', `<input id="tags" maxlength="200" value="${h((l.tags || []).join(', '))}">`, 'separe por vírgula: casamento, teologia')}
   ${campo('Total de páginas', `<input id="paginas" type="number" inputmode="numeric" min="1" value="${h(l.paginas || '')}">`, h(l.fontePaginas ? 'fonte: ' + l.fontePaginas : l.paginas ? '' : 'não encontrado ainda'))}
   ${!l.paginas ? `<button class="b leve" data-a="procura" ${oc ? 'disabled' : ''}>${oc === 'busca' ? 'Procurando…' : 'Tentar buscar as páginas de novo'}</button>` : ''}</section>
  <section><h3>Capa</h3>${(l.capas || []).length ? `<div class="capas">${l.capas.map((c, i) => `<button data-a="capa" data-v="${i}" class="${c.url === l.capa ? 'on' : ''}" aria-pressed="${c.url === l.capa}"><img src="${h(c.url)}" alt="Capa ${i + 1}, ${h(c.fonte)}" referrerpolicy="no-referrer"><small>${h(c.fonte)}</small></button>`).join('')}</div>` : '<p class="det">Nenhuma capa encontrada ainda.</p>'}
   <button class="b leve" data-a="procura" ${oc ? 'disabled' : ''}>${oc === 'busca' ? 'Procurando…' : 'Buscar capas'}</button></section>
  <section><h3>Histórico</h3>${hist.length ? `<ul class="hist">${hist.slice(0, f.th ? 999 : 6).map(x => `<li><b>${NOMES[x.quem] || ''}</b> ${h(x.txt)}<small>${new Date(x.ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></li>`).join('')}</ul>${hist.length > 6 && !f.th ? '<button class="link" data-a="th">Ver tudo</button>' : ''}` : '<p class="det">Nenhuma alteração ainda.</p>'}</section>
  <button class="b perigo" data-a="exclui">Excluir livro</button>` };
};
FOLHAS.edita = f => {
  const l = f.id ? liv(f.id) : f.novo || {}; if (!l) return null; const x = f.id ? loc(l) : null;
  return { t: f.id ? 'Editar livro' : 'Confirmar livro', h: `${campo('Título', `<input id="et" maxlength="160" value="${h(l.titulo || '')}">`)}${campo('Autor', `<input id="ea" maxlength="160" value="${h(l.autor || '')}">`)}${campo('Grupo', sel('eg', opLocal(), x ? x.g + '/' + x.s : lsv('ultg') || (porOrdem(grupos())[0] || '') + '/'))}${campo('Total de páginas', `<input id="ep" type="number" inputmode="numeric" min="1" value="${h(l.paginas || '')}">`, 'pode ficar em branco')}${campo('ISBN', `<input id="ei" inputmode="numeric" maxlength="17" value="${h(l.isbn || '')}">`, 'opcional, ajuda a achar a capa certa')}<button class="b g" data-a="salvalivro">${f.id ? 'Salvar' : 'Adicionar livro'}</button>` };
};
FOLHAS.add = f => ({ t: 'Adicionar livro', foco: '#aq', h: `${campo('Título, autor ou ISBN', `<input id="aq" type="search" enterkeyhint="search" value="${h(f.q || '')}" autocomplete="off">`)}<div class="duo"><button class="b" data-a="pesq" ${f.oc ? 'disabled' : ''}>${f.oc ? 'Pesquisando…' : 'Pesquisar'}</button><button class="b leve" data-a="camera">${ic('codigo')} Ler código</button></div>
  <div id="cam" hidden><video playsinline muted></video><p>Aponte para o código de barras no verso do livro.</p><button class="b leve" data-a="paracam">Parar câmera</button></div>
  ${f.msg ? `<p class="det" role="status">${h(f.msg)}</p>` : ''}
  <div class="res">${(f.res || []).map((r, i) => `<button data-a="pega" data-v="${i}">${capa(r, 'p')}<span><b>${h(r.titulo)}</b>${h(r.autor)}<small>${r.paginas ? r.paginas + ' páginas' : ''}</small></span></button>`).join('')}</div><button class="link" data-a="manual">Digitar os dados à mão</button>` });
FOLHAS.grupos = () => ({ t: 'Grupos e subgrupos', h: `<div class="junto">${campo('Novo grupo', '<input id="ng" maxlength="60">')}<button class="b base" data-a="ng">Criar</button></div>
  ${porOrdem(grupos()).map((g, i, a) => { const G = grupos()[g], s = porOrdem(G.subs), q = Object.keys(livros()).filter(id => loc(liv(id)).g === g).length;
    const lin = (k, nome, qt, j, t, cls) => `<div class="gl ${cls}"><span><b>${h(nome)}</b><small>${qt} ${qt === 1 ? 'livro' : 'livros'}</small></span><span class="gb"><button data-a="sobe" data-v="${k}" ${j ? '' : 'disabled'} aria-label="Subir ${h(nome)}">${ic('cima')}</button><button data-a="desce" data-v="${k}" ${j < t - 1 ? '' : 'disabled'} aria-label="Descer ${h(nome)}">${ic('seta')}</button><button data-a="renomeia" data-v="${k}" aria-label="Renomear ${h(nome)}">${ic('lapis')}</button><button data-a="xgrupo" data-v="${k}" aria-label="Excluir ${h(nome)}">${ic('fecha')}</button></span></div>`;
    return `<div class="gcx">${lin(g, G.nome, q, i, a.length, '')}${s.map((x, j) => lin(g + '/' + x, G.subs[x].nome, Object.keys(livros()).filter(id => liv(id).grupo === g && liv(id).sub === x).length, j, s.length, 'gs')).join('')}<div class="junto">${campo('Novo subgrupo', `<input id="ns-${g}" maxlength="60">`)}<button class="b leve base" data-a="ns" data-v="${g}">Criar</button></div></div>`; }).join('')}` });
FOLHAS.renomeia = f => { const p = f.k.split('/'), G = grupos()[p[0]], x = p[1] ? G && G.subs && G.subs[p[1]] : G; return x && { t: p[1] ? 'Renomear subgrupo' : 'Renomear grupo', foco: '#rn', h: `${campo('Nome', `<input id="rn" maxlength="60" value="${h(x.nome)}">`)}<button class="b g" data-a="srn">Salvar nome</button>` }; };
FOLHAS.xgrupo = f => { const p = f.k.split('/'), G = grupos()[p[0]], x = p[1] ? G && G.subs && G.subs[p[1]] : G; if (!x) return null;
  const q = Object.keys(livros()).filter(id => liv(id).grupo === p[0] && (!p[1] || liv(id).sub === p[1])).length;
  const ops = opLocal().filter(o => p[1] ? o[0] !== f.k : o[0].split('/')[0] !== p[0]);
  return { t: 'Excluir “' + x.nome + '”', h: q ? `<p>${q === 1 ? 'Há 1 livro aqui. Ele não será apagado.' : 'Há ' + q + ' livros aqui. Eles não serão apagados.'}</p>${campo(q === 1 ? 'Mover o livro para' : 'Mover os livros para', sel('mv', ops, p[1] ? p[0] + '/' : '/'))}<button class="b perigo" data-a="cxg">Mover e excluir</button>` : `<p>Não há livros aqui.</p><button class="b perigo" data-a="cxg">Excluir</button>` }; };
FOLHAS.fila = () => { const fl = fila(), fora = porOrdem(livros()).filter(id => fl.indexOf(id) < 0 && pes(N.eu, id).status !== 'lido');
  return { t: 'Fila de leitura', h: `${fl.length ? `<p class="det">O primeiro é o próximo. Arraste pela alça para mudar a ordem.</p><ol class="fila" id="fila">${fl.map((id, i) => `<li data-id="${id}"><span class="alca" aria-hidden="true">${ic('alca')}</span>${capa(liv(id), 'p')}<span class="ft"><b>${h(liv(id).titulo)}</b><small>${i ? h(liv(id).autor) : 'próximo'}</small></span><span class="gb"><button data-a="fs" data-v="${id}" ${i ? '' : 'disabled'} aria-label="Subir ${h(liv(id).titulo)}">${ic('cima')}</button><button data-a="fx" data-v="${id}" aria-label="Tirar ${h(liv(id).titulo)} da fila">${ic('fecha')}</button></span></li>`).join('')}</ol>` : '<p class="vazio">A fila está vazia. Escolha abaixo o próximo livro.</p>'}${fora.length ? `<div class="junto">${campo('Pôr na fila', sel('fa', fora.map(i => [i, liv(i).titulo]), ''))}<button class="b base" data-a="fa">Adicionar</button></div>` : ''}` }; };
FOLHAS.filtros = () => { const G = grupos()[F.grupo], t = tags(); return { t: 'Filtros', h: `${campo('Pessoa', sel('xp', [['', 'Os dois'], ['bruno', 'Bruno'], ['fran', 'Fran']], F.pessoa), 'sem status escolhido, mostra o que essa pessoa já começou')}${campo('Status', sel('xs', [['', 'Todos'], ['desejado', 'Desejado'], ['comprado', 'Comprado, aguardando leitura'], ['nao', 'Não começou'], ['lendo', 'Lendo'], ['pausado', 'Pausado'], ['abandonado', 'Abandonado'], ['lido', 'Lido'], ['fav', 'Favoritos']], F.st))}${campo('Grupo', sel('xg', [['', 'Todos']].concat(porOrdem(grupos()).map(g => [g, grupos()[g].nome]), [['-', 'Sem grupo']]), F.grupo))}${G && G.subs ? campo('Subgrupo', sel('xb', [['', 'Todos']].concat(porOrdem(G.subs).map(s => [s, G.subs[s].nome])), F.sub)) : ''}${campo('Tag', sel('xt', [['', 'Todas']].concat(t.map(x => [x, x])), F.tag), t.length ? '' : 'nenhum livro tem tag ainda')}<button class="b g" data-a="fecha">Ver ${porOrdem(livros()).filter(passa).length} livros</button><button class="link" data-a="limpa">Limpar filtros</button>` }; };
FOLHAS.stats = () => { const M = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const ano = String(Math.max(2027, new Date().getFullYear())), c = p => M.map((_, i) => lidos(p).filter(id => (pes(p, id).fim || '').slice(0, 7) === ano + '-' + String(i + 1).padStart(2, '0')).length), B = c('bruno'), Fr = c('fran'), mx = Math.max(1, ...B, ...Fr);
  const md = p => { const d = lidos(p).map(id => pes(p, id)).filter(x => x.inicio && x.fim && x.fim >= x.inicio).map(x => Math.round((deDia(x.fim) - deDia(x.inicio)) / 864e5) + 1); return d.length ? Math.round(d.reduce((a, b) => a + b, 0) / d.length) + (d.length === 1 && d[0] === 1 ? ' dia' : ' dias') : 'ainda sem dados'; };
  const sq = p => { const n = sequencia(N.S.dias[p] || {}); return n + (n === 1 ? ' dia' : ' dias'); };
  const an = {}; ['bruno', 'fran'].forEach(p => { an[p] = periodo(N.S.dias[p], ano + '-01-01', ano + '-12-31'); });
  return { t: 'Estatísticas', h: `<table class="tab"><tr><th></th><th>Bruno</th><th>Fran</th></tr><tr><td>Lidos</td><td>${lidos('bruno').length} de ${META}</td><td>${lidos('fran').length} de ${META}</td></tr><tr><td>Tempo médio por livro</td><td>${md('bruno')}</td><td>${md('fran')}</td></tr><tr><td>Dias seguidos lendo</td><td>${sq('bruno')}</td><td>${sq('fran')}</td></tr><tr><td>Ritmo</td><td>${textoRitmo('bruno')}</td><td>${textoRitmo('fran')}</td></tr><tr><td>Páginas em ${ano}</td><td>${an.bruno.p.toLocaleString('pt-BR')}</td><td>${an.fran.p.toLocaleString('pt-BR')}</td></tr><tr><td>Tempo no cronômetro</td><td>${an.bruno.min >= 1 ? horas(an.bruno.min) : 'nenhum ainda'}</td><td>${an.fran.min >= 1 ? horas(an.fran.min) : 'nenhum ainda'}</td></tr></table>
  <h3>Dias de leitura em ${ano}</h3>${['bruno', 'fran'].map(p => `<div class="cal ${p}"><p><b>${NOMES[p]}</b> ${an[p].dias} ${an[p].dias === 1 ? 'dia' : 'dias'}</p><div role="img" aria-label="${NOMES[p]} leu em ${an[p].dias} dias de ${ano}">${M.map((m, i) => { const q = new Date(+ano, i + 1, 0).getDate(); return `<span><small>${m}</small>${Array.from({ length: 31 }, (_, j) => { if (j >= q) return '<i class="nd"></i>'; const k = ano + '-' + String(i + 1).padStart(2, '0') + '-' + String(j + 1).padStart(2, '0'); return `<i class="n${nivel((N.S.dias[p] || {})[k])}${k === dia() ? ' hj' : ''}"></i>`; }).join('')}</span>`; }).join('')}</div></div>`).join('')}<p class="cleg">menos <i class="n0"></i><i class="n1"></i><i class="n2"></i><i class="n3"></i><i class="n4"></i> mais páginas no dia</p>
  <button class="b leve" data-a="retro">Retrospectiva do mês</button>
  <h3>Livros lidos por mês em ${ano}</h3>${B.concat(Fr).some(Boolean) ? '' : `<p class="det">Nenhum livro terminado em ${ano} ainda.</p>`}<p class="leg"><span><i class="cb"></i>Bruno</span><span><i class="cf"></i>Fran</span></p><div class="graf" role="img" aria-label="Lidos por mês. Bruno: ${B.join(', ')}. Fran: ${Fr.join(', ')}.">${M.map((m, i) => `<div><span class="cols"><i class="cb" style="height:${B[i] / mx * 100}%">${B[i] ? `<b>${B[i]}</b>` : ''}</i><i class="cf" style="height:${Fr[i] / mx * 100}%">${Fr[i] ? `<b>${Fr[i]}</b>` : ''}</i></span><small>${m}</small></div>`).join('')}</div>` }; };
FOLHAS.conta = f => { const lb = !!(N.S.pref[N.eu] || {}).lembrete; let s;
  if (N.estado !== 'local') s = `<p>${N.estado === 'ligado' ? 'Este celular está ligado à lista compartilhada.' : 'Sem conexão agora. O que você mudar sobe quando a internet voltar.'}</p><p class="det">Conta: ${h(N.conta || 'desconectada')}</p>${N.conta ? '<button class="b leve" data-a="sair">Desligar este celular</button>' : '<button class="b" data-a="google">Entrar com o Google</button>'}`;
  else if (!N.conta) s = `<p>${convite() ? 'Entre com a sua conta Google, ' + NOMES[N.eu] + '. O celular fica ligado na hora.' : 'Entre com a sua conta Google e digite o código da lista.'} ${NOMES[outro(N.eu)]} faz o mesmo no outro celular, com a própria conta.</p><button class="b g" data-a="google" ${f.oc ? 'disabled' : ''}>${f.oc ? 'Aguardando o Google…' : 'Entrar com o Google'}</button>`;
  else s = `<p>Conta ${h(N.conta)} pronta. ${convite() ? `Falta só prender esta conta a <b>${NOMES[N.eu]}</b>.</p><input id="cod" type="hidden" value="${h(convite())}">` : `Falta o código da lista, que prende esta conta a <b>${NOMES[N.eu]}</b>.</p>${campo('Código da lista', '<input id="cod" autocapitalize="characters" autocomplete="off" maxlength="40">')}`}<button class="b g" data-a="codigo" ${f.oc ? 'disabled' : ''}>${f.oc ? 'Conferindo…' : 'Ligar este celular'}</button><button class="link" data-a="sair">Usar outra conta</button>`;
  return { t: 'Conta e sincronização', h: `${s}${f.erro ? `<p class="erro" role="alert">${h(f.erro)}</p>` : ''}
  <h3>Você</h3>${N.estado === 'local' ? `<div class="ops">${['bruno', 'fran'].map(p => `<button class="op ${N.eu === p ? 'on' : ''}" data-a="eu" data-v="${p}" aria-pressed="${N.eu === p}">${NOMES[p]}</button>`).join('')}</div>` : `<p>${NOMES[N.eu]}</p>`}
  <h3>Lembrete</h3><label class="liga"><input type="checkbox" id="lembrete" ${lb ? 'checked' : ''}><span>Lembrar aqui no aplicativo quando eu ficar dois dias sem registrar leitura</span></label>` }; };
FOLHAS.plano = f => {
  const at = plano(); if (!f.pv) { const fl = fila().filter(i => ['bruno', 'fran'].some(p => pes(p, i).status !== 'lido')); f.pv = !f.v && at ? { livro: at.livro, ini: at.ini, fim: at.fim } : at && at.livro === f.v ? { livro: at.livro, ini: at.ini, fim: at.fim } : { livro: f.v || fl[0] || porOrdem(livros())[0], ini: dia(), fim: soma(dia(), 29) }; }
  const v = f.pv, l = liv(v.livro) || {}, ok = v.ini && v.fim && v.fim >= v.ini, n = ok ? entre(v.ini, v.fim) + 1 : 0, ed = at && at.livro === v.livro;
  const conta = p => { const o = ondeEsta(l, pes(p, v.livro)); return o == null ? `<b>${NOMES[p]}</b>: marque a página no livro para eu calcular.` : o >= l.paginas ? `<b>${NOMES[p]}</b> já terminou.` : `<b>${NOMES[p]}</b>: ${pag(Math.ceil((l.paginas - o) / Math.max(1, entre(v.ini > dia() ? v.ini : dia(), v.fim) + 1)))} por dia.`; };
  return { t: 'Ler juntos', h: `<p>Escolham um livro e até quando querem terminar. O aplicativo diz quanto ler por dia e mostra quem está na frente.</p>${campo('Livro', sel('plv', porOrdem(livros()).map(i => [i, liv(i).titulo]), v.livro))}${l.paginas ? '' : campo('Total de páginas do livro', `<input id="plpag" type="number" inputmode="numeric" min="1">`, 'preciso dele para dividir por dia')}
  <div class="par">${campo('Começar em', `<input id="plini" type="date" value="${h(v.ini)}">`)}${campo('Terminar até', `<input id="plfim" type="date" value="${h(v.fim)}">`)}</div><div class="ops">${[[14, '2 semanas'], [30, '30 dias'], [60, '60 dias']].map(x => `<button class="op ${n === x[0] ? 'on' : ''}" data-a="pldur" data-v="${x[0]}" aria-pressed="${n === x[0]}">${x[1]}</button>`).join('')}</div>
  ${!ok ? '<p class="erro">A data de terminar precisa ser depois da data de começar.</p>' : v.fim < dia() ? '<p class="erro">Essa data já passou.</p>' : l.paginas ? `<div class="dela"><p>${conta('bruno')}\n${conta('fran')}</p></div>` : ''}
  ${at && !ed ? `<p class="det">Este plano entra no lugar do atual, de “${h(liv(at.livro).titulo)}”.</p>` : ''}<button class="b g" data-a="splano">${ed ? 'Salvar plano' : 'Começar o plano'}</button>${at ? '<button class="b perigo" data-a="xplano">Encerrar o plano atual</button>' : ''}` };
};
FOLHAS.parei = f => {
  const c = crono(); if (!c) return null; const l = liv(c.l), m = pes(N.eu, c.l), mi = Math.max(1, Math.round(corrido(c) / 6e4));
  return { t: 'Parei de ler', h: `<p><b>${h(l.titulo)}</b></p><div class="par">${campo('Comecei na página', `<input id="crde" type="number" inputmode="numeric" min="0" value="${h(f.de != null ? f.de : m.status !== 'lido' && m.pagina || '')}">`)}${campo('Parei na página', `<input id="crate" type="number" inputmode="numeric" min="0" value="">`, l.paginas ? 'de ' + l.paginas : '')}</div>${campo('Minutos lendo', `<input id="crmin" type="number" inputmode="numeric" min="1" max="1440" value="${mi}">`, mi > 240 ? 'O cronômetro ficou ligado bastante tempo. Ajuste se esqueceu dele.' : 'pode corrigir')}<button class="b g" data-a="scrono">Guardar leitura</button><button class="b leve" data-a="fecha">Continuar lendo</button><button class="link" data-a="xcrono">Descartar este tempo</button>` };
};
FOLHAS.retro = f => {
  const q = f.quem || 'nos', quem = q === 'nos' ? ['bruno', 'fran'] : [N.eu], at = dia().slice(0, 7), ms = {}; ms[at] = 1;
  ['bruno', 'fran'].forEach(p => { Object.keys(N.S.dias[p] || {}).forEach(d => { ms[d.slice(0, 7)] = 1; }); Object.keys(N.S.pessoal[p] || {}).forEach(i => { const x = pes(p, i).fim; if (x) ms[x.slice(0, 7)] = 1; }); });
  const meses = Object.keys(ms).filter(x => x <= at).sort().reverse(); if (!f.mes) f.mes = meses.find(x => !doMes(N.S, x, quem).vazio && (x !== at || new Date().getDate() > 7 || meses.length < 2)) || meses.find(x => !doMes(N.S, x, quem).vazio) || at;
  const r = doMes(N.S, f.mes, quem), ct = r.citacoes, nm = x => NOMEMES[+x.slice(5) - 1] + ' de ' + x.slice(0, 4);
  const esc = f.cit === '-' ? null : ct.find(x => x.k === f.cit) || ct.slice().sort((a, b) => a.texto.length - b.texto.length)[0]; f.r = r; f.qm = quem; f.esc = esc;
  return { t: 'Retrospectiva do mês', h: `<div class="par">${campo('Mês', sel('rtmes', meses.map(x => [x, nm(x)]), f.mes))}${campo('Quem', sel('rtq', [['nos', 'Os dois'], ['eu', 'Só ' + NOMES[N.eu]]], q))}</div>${r.vazio ? `<p class="vazio">Ainda não há leitura registrada em ${nm(f.mes)}. Marque páginas ou termine um livro e a imagem aparece aqui.</p>` : `<div class="par">${campo('Formato', sel('rtf', [['s', 'Stories'], ['p', 'Post']], f.fmt || 's'))}${ct.length ? campo('Citação', sel('rtc', [['-', 'Sem citação']].concat(ct.map(x => [x.k, NOMES[x.p] + ': ' + x.texto.slice(0, 48)])), esc ? esc.k : '-')) : ''}</div>${ct.length ? '' : '<p class="det">As citações que vocês guardarem nos livros podem aparecer na imagem.</p>'}
  <div class="rtimg">${f.img ? `<img src="${f.img}" alt="Retrospectiva de ${nm(f.mes)}">` : '<p role="status">Montando a imagem…</p>'}</div>${f.img ? `<button class="b g" data-a="partilha">Compartilhar</button><button class="b leve" data-a="guardaimg">Salvar imagem</button>` : ''}`}` };
};
async function montaRetro() {
  const f = folha; if (!f || f.tipo !== 'retro' || !f.r || f.r.vazio) return; const n = f.vez = (f.vez || 0) + 1; f.img = f.cv = null; pintaFolha();
  try { const cv = await desenhaRetro({ mes: f.mes, r: f.r, livros: livros(), quem: f.qm, citacao: f.esc, post: f.fmt === 'p' }); if (folha !== f || f.vez !== n) return; f.img = cv.toDataURL('image/jpeg', .93); pintaFolha(); } catch (e) { if (folha === f) toast('Não consegui montar a imagem.'); }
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
FOLHAS.confirma = f => ({ t: f.t, h: `<p>${h(f.m)}</p><button class="b perigo" data-a="sim">${h(f.b)}</button><button class="b leve" data-a="nao">Cancelar</button>` });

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
    ocup.capas = (i + 1) + ' de ' + lista.length; if (!folha && document.activeElement.id !== 'busca') desenha();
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
  f.res = r || []; f.isbnq = i; pintaFolha();
}

/* ---------- ações ---------- */
function muda(id, c, v, txt) { const u = {}; u['casa/livros/' + id + '/' + c] = v; grava(u, txt && { livro: id, txt }); }
function mudaEu(id, o, txt, leu, np) { const u = {}; Object.keys(o).forEach(k => { u['pessoal/' + N.eu + '/' + id + '/' + k] = o[k]; }); if (leu) { if (!(N.S.dias[N.eu] || {})[dia()]) u['dias/' + N.eu + '/' + dia()] = 1; somaPag(u, id, np); } const v0 = leu ? visiveis(id).length : 0; grava(u, txt && { livro: id, txt }); const v1 = leu ? visiveis(id).length - v0 : 0; if (v1 > 0) toast((v1 === 1 ? 'Uma mensagem' : v1 + ' mensagens') + ' ' + DE[outro(N.eu)] + (v1 === 1 ? ' abriu' : ' abriram') + ' para você.', 5000); }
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
const A = {
  eu(v) { const nova = !N.eu; escolheEu(v); if (nova) { setTimeout(faltantes, 600); if (nativo && N.estado === 'local') { desenha(); return abre('conta'); } } if (folha) pintaFolha(); desenha(); }, abre(v) { abre('livro', { id: v }); }, fecha() { fecha(); }, conta() { abre('conta'); }, stats() { abre('stats'); }, grupos() { abre('grupos'); }, fila() { abre('fila'); }, filtros() { abre('filtros'); }, add() { abre('add'); }, faltam() { faltantes(true); },
  recolhe(v) { if (rec[v]) delete rec[v]; else rec[v] = 1; lsv('rec', rec); desenha(); },
  fst(v) { F.st = v; desenha(); }, limpa() { Object.keys(F).forEach(k => { F[k] = ''; }); if (folha) fecha(); else desenha(); }, lemb() { lsv('lemb', dia()); desenha(); },
  renomeia(v) { abre('renomeia', { k: v, de: folha && folha.tipo }); },
  srn() { const n = $('#rn').value.trim(); if (!n) return toast('Escreva um nome.'); const p = folha.k.split('/'), u = {}, ant = p[1] ? grupos()[p[0]].subs[p[1]].nome : grupos()[p[0]].nome; u['casa/grupos/' + (p[1] ? p[0] + '/subs/' + p[1] : p[0]) + '/nome'] = n; const de = folha.de; if (n !== ant) grava(u, { txt: 'renomeou “' + ant + '” para “' + n + '”' }); if (de === 'grupos') abre('grupos'); else fecha(); },
  ng() { const n = $('#ng').value.trim(); if (!n) return toast('Escreva o nome do grupo.'); const u = {}; u['casa/grupos/' + novoId('g')] = { nome: n, ordem: Math.max(0, ...Object.keys(grupos()).map(g => grupos()[g].ordem || 0)) + 1 }; grava(u, { txt: 'criou o grupo “' + n + '”' }); pintaFolha(); },
  ns(g) { const n = $('#ns-' + g).value.trim(); if (!n) return toast('Escreva o nome do subgrupo.'); const s = grupos()[g].subs || {}, u = {}; u['casa/grupos/' + g + '/subs/' + novoId('s')] = { nome: n, ordem: Math.max(0, ...Object.keys(s).map(x => s[x].ordem || 0)) + 1 }; grava(u, { txt: 'criou o subgrupo “' + n + '”' }); pintaFolha(); },
  sobe(v) { mover(v, -1); pintaFolha(); }, desce(v) { mover(v, 1); pintaFolha(); }, xgrupo(v) { abre('xgrupo', { k: v }); },
  cxg() { const p = folha.k.split('/'), u = {}, para = $('#mv') ? $('#mv').value.split('/') : ['', '']; Object.keys(livros()).forEach(id => { const l = liv(id); if (l.grupo === p[0] && (!p[1] || l.sub === p[1])) { u['casa/livros/' + id + '/grupo'] = para[0] || null; u['casa/livros/' + id + '/sub'] = para[1] || null; } }); const n = p[1] ? grupos()[p[0]].subs[p[1]].nome : grupos()[p[0]].nome; u['casa/grupos/' + (p[1] ? p[0] + '/subs/' + p[1] : p[0])] = null; if (F.grupo === p[0]) { F.grupo = ''; F.sub = ''; } folha.tipo = 'grupos'; grava(u, { txt: 'excluiu “' + n + '”' }); abre('grupos'); },
  st(v) { status(folha.id, v); pintaFolha(); }, casa(v) { muda(folha.id, 'casa', v, v === 'comprado' ? 'marcou como comprado' : 'marcou como desejado'); pintaFolha(); },
  fav() { const m = pes(N.eu, folha.id); mudaEu(folha.id, { fav: m.fav ? null : true }, m.fav ? 'tirou dos favoritos' : 'marcou como favorito'); pintaFolha(); },
  lihoje() { const u = {}; if (!(N.S.dias[N.eu] || {})[dia()]) u['dias/' + N.eu + '/' + dia()] = 1; grava(u); pintaFolha(); },
  plano(v) { abre('plano', { v }); }, pldur(v) { const f = folha.pv; if (!f.ini) f.ini = dia(); f.fim = soma(f.ini, +v - 1); pintaFolha(); },
  splano() {
    const v = folha.pv, l = liv(v.livro), u = {}, t = $('#plpag') ? parseInt($('#plpag').value, 10) || 0 : l.paginas; if (!v.ini || !v.fim || v.fim < v.ini) return toast('A data de terminar precisa ser depois da data de começar.'); if (v.fim < dia()) return toast('Essa data já passou.'); if (!t) return toast('Digite o total de páginas do livro.');
    const at = plano(), de = {}; ['bruno', 'fran'].forEach(p => { de[p] = at && at.livro === v.livro && at.de && at.ini === v.ini ? at.de[p] || 0 : ondeEsta(Object.assign({}, l, { paginas: t }), pes(p, v.livro)) || 0; });
    u['casa/plano'] = { livro: v.livro, ini: v.ini, fim: v.fim, de }; if (!l.paginas) { u['casa/livros/' + v.livro + '/paginas'] = t; u['casa/livros/' + v.livro + '/fontePaginas'] = 'digitado'; }
    grava(u, { livro: v.livro, txt: 'combinou de ler junto até ' + fmtDia(v.fim) }); fecha(); window.scrollTo(0, 0); },
  xplano() { const p = plano(), fim = ['bruno', 'fran'].every(x => pes(x, p.livro).status === 'lido'), vai = () => { grava({ 'casa/plano': null }, { livro: p.livro, txt: fim ? 'concluiu o plano de leitura' : 'encerrou o plano de leitura' }); if (folha) fecha(); }; if (fim) return vai(); pergunta('Encerrar o plano?', 'As páginas que vocês já marcaram continuam guardadas.', 'Encerrar', vai, () => abre('plano')); },
  crono(v) { const m = pes(N.eu, v); lsv('crono', { l: v, quem: N.eu, ini: Date.now(), ac: 0 }); if (m.status !== 'lendo') status(v, 'lendo'); if (folha) pintaFolha(); else { desenha(); window.scrollTo(0, 0); } },
  pausa() { const c = crono(); if (!c) return; if (c.ini) { c.ac = corrido(c); c.ini = 0; } else c.ini = Date.now(); lsv('crono', c); if (folha) pintaFolha(); else desenha(); },
  parei() { abre('parei'); }, xcrono() { lsv('crono', null); toast('Tempo descartado.'); fecha(); },
  scrono() {
    const c = crono(), l = liv(c.l), m = pes(N.eu, c.l), de = parseInt($('#crde').value, 10) || 0, ate = parseInt($('#crate').value, 10) || 0, mi = parseInt($('#crmin').value, 10) || 0;
    if (!(mi > 0) || mi > 1440) return toast('Confira os minutos.'); if (ate && l.paginas && ate > l.paginas) return toast('O livro tem ' + l.paginas + ' páginas.'); if (ate && ate < de) return toast('A página em que parou vem antes da página em que começou.');
    const u = {}, x = { l: c.l, min: mi }, b = 'pessoal/' + N.eu + '/' + c.l + '/', v0 = visiveis(c.l).length; if (ate) { x.p = ate - de; if (m.status !== 'lido') { u[b + 'pagina'] = ate; u[b + 'pct'] = l.paginas ? Math.round(ate / l.paginas * 100) : null; } }
    u['dias/' + N.eu + '/' + dia() + '/s/' + novoId('t')] = x; grava(u, { livro: c.l, txt: 'leu por ' + horas(mi) + (ate ? ' e chegou à página ' + ate : '') }); lsv('crono', null);
    const v1 = visiveis(c.l).length - v0; if (ate && ate === l.paginas && m.status !== 'lido') { abre('livro', { id: c.l }); toast('Você chegou ao fim. Toque em “lido” para avaliar o livro.', 6000); } else { fecha(); toast(v1 > 0 ? 'Leitura guardada. ' + (v1 === 1 ? 'Uma mensagem' : v1 + ' mensagens') + ' ' + DE[outro(N.eu)] + (v1 === 1 ? ' abriu' : ' abriram') + ' para você.' : 'Leitura guardada.', 5000); } },
  conversa(v) { abre('livro', { id: v }); const e = $('#conversa'); if (e) e.scrollIntoView(); },
  reagir(k) { folha.reag = folha.reag === k ? '' : k; pintaFolha(); }, reage(v) { const i = folha.id, k = folha.reag, at = (pes(N.eu, i).reag || {})[k], u = {}; u['pessoal/' + N.eu + '/' + i + '/reag/' + k] = at === v ? null : v; folha.reag = ''; grava(u); pintaFolha(); },
  responder(k) { folha.resp = folha.resp === k ? '' : k; pintaFolha(); const t = $('#rtexto'); if (t) t.focus(); },
  envia() { const i = folha.id, k = folha.resp, t = $('#rtexto').value.trim(), o = pega('notas/' + N.eu + '/' + i + '/' + k) || pega('notas/' + outro(N.eu) + '/' + i + '/' + k); if (!t) return toast('Escreva a resposta.'); if (!o) return toast('Essa nota foi apagada.'); const base = o.pagina ? { pagina: o.pagina } : o.pct ? { pct: o.pct } : {}, n = novoId('n'), u = {}; u['notas/' + N.eu + '/' + i + '/' + n] = Object.assign({ texto: t, tipo: 'resposta', r: k, ts: Date.now() }, base); u['notasIdx/' + N.eu + '/' + i + '/' + n] = Object.assign({ ts: Date.now() }, base); folha.resp = ''; $('#rtexto').value = ''; grava(u, { livro: i, txt: 'respondeu uma nota' }); pintaFolha(); },
  retro() { abre('retro'); montaRetro(); }, partilha() { entrega(true); }, guardaimg() { entrega(false); },
  prox() { const i = folha.id; poeFila([i].concat(fila().filter(x => x !== i)), 'marcou como próximo da fila', i); pintaFolha(); },
  nafila() { poeFila(fila().concat([folha.id]), 'pôs na fila', folha.id); pintaFolha(); }, sfila() { poeFila(fila().filter(x => x !== folha.id), 'tirou da fila', folha.id); pintaFolha(); },
  fa() { const i = $('#fa').value; if (i) poeFila(fila().concat([i]), 'pôs na fila', i); pintaFolha(); }, fx(v) { poeFila(fila().filter(x => x !== v), 'tirou da fila', v); pintaFolha(); }, fs(v) { const f = fila(), i = f.indexOf(v); if (i > 0) { f.splice(i - 1, 0, f.splice(i, 1)[0]); poeFila(f); } pintaFolha(); },
  nota5(v) { const i = folha.id, u = {}; u['resenhas/' + N.eu + '/' + i + '/estrelas'] = +v; u['pessoal/' + N.eu + '/' + i + '/temResenha'] = true; grava(u, { livro: i, txt: 'avaliou o livro' }); pintaFolha(); },
  tn(v) { const t = $('#ntexto').value, rr = $('#rtexto') && $('#rtexto').value, p = $('#npag').value; folha.tn = v; pintaFolha(); $('#ntexto').value = t; $('#npag').value = p; if (rr) $('#rtexto').value = rr; },
  addnota() { const i = folha.id, t = $('#ntexto').value.trim(), p = parseInt($('#npag').value, 10) || null, tp = folha.tn || 'nota', l = liv(i); if (!t) return toast('Escreva o texto da nota.'); if (p && l.paginas && p > l.paginas) return toast('O livro tem ' + l.paginas + ' páginas.'); const k = novoId('n'), u = {}, m = pes(N.eu, i), pc = !p && m.pct > 0 && m.status !== 'lido' && !m.pagina ? m.pct : null, base = p ? { pagina: p } : pc ? { pct: pc } : {}; u['notas/' + N.eu + '/' + i + '/' + k] = Object.assign({ texto: t, tipo: tp, ts: Date.now() }, base); u['notasIdx/' + N.eu + '/' + i + '/' + k] = Object.assign({ ts: Date.now() }, base); grava(u, { livro: i, txt: tp === 'citacao' ? 'guardou uma citação' : 'escreveu uma nota' }); $('#ntexto').value = ''; pintaFolha(); },
  xnota(k) { const i = folha.id; pergunta('Apagar nota?', 'Ela some para os dois.', 'Apagar', () => { const u = {}; u['notas/' + N.eu + '/' + i + '/' + k] = null; u['notasIdx/' + N.eu + '/' + i + '/' + k] = null; grava(u); abre('livro', { id: i }); }, () => abre('livro', { id: i })); },
  th() { folha.th = 1; pintaFolha(); }, capa(v) { const l = liv(folha.id); muda(folha.id, 'capa', l.capas[v].url, 'trocou a capa'); pintaFolha(); }, procura() { completa(folha.id, true); }, preco() { confere(folha.id, liv(folha.id).link); },
  edita() { abre('edita', { id: folha.id }); },
  exclui() { const i = folha.id; pergunta('Excluir livro?', '“' + liv(i).titulo + '” sai da lista dos dois, com o progresso, as notas e as resenhas. Não dá para desfazer.', 'Excluir livro', () => { const t = liv(i).titulo, u = {}; u['casa/livros/' + i] = null; if ((N.S.casa.plano || {}).livro === i) u['casa/plano'] = null; if ((crono() || {}).l === i) lsv('crono', null); if (fila().indexOf(i) >= 0) { const f = fila().filter(x => x !== i); u['casa/fila'] = f.length ? f : null; } ['pessoal', 'resenhas', 'notas', 'notasIdx'].forEach(k => { u[k + '/' + N.eu + '/' + i] = null; }); grava(u, { txt: 'excluiu “' + t + '”' }); fecha(); }, () => abre('livro', { id: i })); },
  sim() { const f = folha.sim; f(); }, nao() { const f = folha.nao; f(); },
  salvalivro() { const t = $('#et').value.trim(), a = $('#ea').value.trim(), g = $('#eg').value.split('/'), p = parseInt($('#ep').value, 10) || null, iv = $('#ei').value.trim(), i = iv ? isbn13(iv) : null; if (!t || !a) return toast('Preencha título e autor.'); if (iv && !i) return toast('Esse ISBN não confere. Verifique os números.'); lsv('ultg', g.join('/'));
    if (folha.id) { const id = folha.id, l = liv(id), u = {}, c = 'casa/livros/' + id + '/', mv = (l.grupo || '') !== g[0] || (l.sub || '') !== g[1]; u[c + 'titulo'] = t; u[c + 'autor'] = a; u[c + 'grupo'] = g[0] || null; u[c + 'sub'] = g[1] || null; if (p !== (l.paginas || null)) { u[c + 'paginas'] = p; u[c + 'fontePaginas'] = p ? 'digitado' : null; } u[c + 'isbn'] = i; grava(u, { livro: id, txt: mv ? 'moveu para “' + ($('#eg').selectedOptions[0].textContent) + '”' : 'editou o livro' }); abre('livro', { id }); }
    else { const rep = Object.keys(livros()).find(k => norm(liv(k).titulo) === norm(t)); if (rep && !folha.rep) { folha.rep = 1; return toast('Esse título já está na lista. Toque de novo para adicionar mesmo assim.', 5000); } const id = novoId('l'), n = folha.novo || {}, u = {}, o = { titulo: t, autor: a, grupo: g[0] || null, sub: g[1] || null, ordem: Math.max(0, ...Object.keys(livros()).map(k => liv(k).ordem || 0)) + 1, casa: 'desejado', paginas: p, isbn: i }; if (p) o.fontePaginas = p === n.paginas ? n.fontePaginas || 'Google Books' : 'digitado'; if (n.capa) { o.capa = n.capa; o.capas = [{ url: n.capa, fonte: 'pesquisa' }]; } Object.keys(o).forEach(k => { if (o[k] == null) delete o[k]; }); u['casa/livros/' + id] = o; grava(u, { livro: id, txt: 'adicionou o livro' }); abre('livro', { id }); completa(id).then(() => mexeu(true)); } },
  pesq() { pesq($('#aq').value); }, camera() { camera(); }, paracam() { paraCamera(); }, pega(v) { abre('edita', { novo: folha.res[v] }); }, manual() { abre('edita', { novo: { titulo: isbn13($('#aq').value) ? '' : $('#aq').value, isbn: isbn13($('#aq').value) } }); },
  google() { const f = folha; f.oc = 1; f.erro = ''; pintaFolha(); entrarGoogle().then(comConvite).catch(e => { f.erro = e.message; }).then(() => { f.oc = 0; if (folha === f) pintaFolha(); }); },
  codigo() { const f = folha, c = $('#cod').value; if (!c.trim()) return toast('Digite o código da lista.'); f.oc = 1; f.erro = ''; pintaFolha(); entraNaLista(c).then(() => toast('Pronto. Este celular está ligado.')).catch(e => { f.erro = e.message; }).then(() => { f.oc = 0; if (folha === f) pintaFolha(); }); },
  sair() { sairGoogle().then(() => { if (folha) pintaFolha(); }); },
  json() { const s = N.S; baixa('biblioteca-' + dia() + '.json', JSON.stringify({ aplicativo: 'Livros para Ler Juntos', versao: 1, exportadoEm: new Date().toISOString(), exportadoPor: N.eu, dados: s }, null, 2), 'application/json'); },
  csv() { const L = [['Título', 'Autor', 'Grupo', 'Subgrupo', 'Páginas', 'ISBN', 'Casa', 'Preço', 'Loja', 'Preço conferido em', 'Link', 'Sugerido por', 'Exemplar com', 'Tags'].concat(...['Bruno', 'Fran'].map(p => ['status', '%', 'página', 'capítulo', 'formato', 'favorito', 'início', 'término'].map(x => p + ': ' + x)))]; porOrdem(livros()).forEach(id => { const l = liv(id), x = loc(l), G = grupos()[x.g]; L.push([l.titulo, l.autor, G ? G.nome : 'Sem grupo', x.s ? G.subs[x.s].nome : '', l.paginas, l.isbn, CASA[l.casa || 'desejado'], l.preco ? real(l.preco).slice(3) : '', l.precoLoja, fmtDia(l.precoData), l.link, l.sugerido, l.exemplar, (l.tags || []).join(', ')].concat(...['bruno', 'fran'].map(p => { const m = pes(p, id); return [STATUS[m.status || 'nao'], porcento(l, m), m.pagina, m.capitulo, m.formato === 'ebook' ? 'eBook' : 'físico', m.fav ? 'sim' : '', fmtDia(m.inicio), fmtDia(m.fim)]; }))); }); baixa('biblioteca-' + dia() + '.csv', csv(L), 'text/csv;charset=utf-8'); }
};
function pergunta(t, m, b, sim, nao) { abre('confirma', { t, m, b, sim, nao }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && A[b.dataset.a]) A[b.dataset.a](b.dataset.v); else if (e.target.id === 'folha') fecha(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && folha) fecha(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') { const m = { aq: 'pesq', rn: 'srn', ng: 'ng', cod: 'codigo' }[e.target.id]; if (m) A[m](); else e.target.blur(); } });
let tb; document.addEventListener('input', e => { if (e.target.id === 'busca') { F.q = e.target.value; clearTimeout(tb); tb = setTimeout(desenha, 160); } if (e.target.id === 'link') { clearTimeout(tb); tb = setTimeout(() => salvaLink(e.target), 500); } });
function salvaLink(el) {
  if (!folha || !el.isConnected) return; const id = folha.id, v = el.value.trim(), ant = liv(id).link || '';
  if (v === ant) return;
  if (!v) { muda(id, 'link', null, 'tirou o link de compra'); folha.elink = folha.mlink = ''; el.blur(); pintaFolha(); return; }
  const r = loja(v); if (r.erro) { folha.elink = r.erro; const s = el.parentNode.querySelector('small'); if (s) s.innerHTML = `<strong class="erro">${h(r.erro)}</strong>`; return; }
  muda(id, 'link', r.url, 'colou o link de compra (' + r.nome + ')'); el.blur(); confere(id, r.url);
}
document.addEventListener('change', e => {
  const t = e.target, v = t.value, i = folha && folha.id;
  if (!folha) return;
  if (t.id === 'lembrete') { const u = {}; u['pref/' + N.eu + '/lembrete'] = t.checked || null; return grava(u); }
  const fx = { xp: 'pessoa', xs: 'st', xg: 'grupo', xb: 'sub', xt: 'tag' }[t.id];
  if (fx) { F[fx] = v; if (fx === 'grupo') F.sub = ''; desenha(); return pintaFolha(); }
  if (folha.tipo === 'plano') { const k = { plv: 'livro', plini: 'ini', plfim: 'fim' }[t.id]; if (k) { folha.pv[k] = v; const pg = $('#plpag') && $('#plpag').value; pintaFolha(); if (k !== 'livro' && pg && $('#plpag')) $('#plpag').value = pg; } return; }
  if (folha.tipo === 'retro') { const k = { rtmes: 'mes', rtq: 'quem', rtf: 'fmt', rtc: 'cit' }[t.id]; if (!k) return; folha[k] = v; if (k === 'mes' || k === 'quem') folha.cit = ''; pintaFolha(); return montaRetro(); }
  if (folha.tipo !== 'livro') return;
  const l = liv(i), m = pes(N.eu, i), n = parseInt(v, 10), nn = n > 0 ? n : null;
  const comeca = o => { if (!m.status) { o.status = 'lendo'; if (!m.inicio) o.inicio = dia(); } return o; };
  if (t.id === 'pagina') { if (nn && l.paginas && nn > l.paginas) { t.value = m.pagina || ''; return toast('O livro tem ' + l.paginas + ' páginas. Se a sua edição é outra, mude o total de páginas.', 5000); } mudaEu(i, nn ? comeca(m.status === 'lido' ? { pagina: nn } : { pagina: nn, pct: l.paginas ? Math.round(nn / l.paginas * 100) : null }) : { pagina: null, pct: m.status === 'lido' ? 100 : null }, nn && 'chegou à página ' + nn, !!nn, nn && m.pagina && m.status !== 'lido' ? nn - m.pagina : 0); }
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

/* arrastar na fila */
document.addEventListener('pointerdown', e => {
  const a = e.target.closest('.alca'); if (!a) return; e.preventDefault();
  const li = a.closest('li'), ol = li.parentNode; li.classList.add('arrasta');
  const mv = ev => { const ls = Array.from(ol.children).filter(x => x !== li), d = ls.find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }); if (d !== li.nextSibling) ol.insertBefore(li, d || null); };
  const fim = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', fim); document.removeEventListener('pointercancel', fim); poeFila(Array.from(ol.children).map(x => x.dataset.id), 'mudou a ordem da fila'); pintaFolha(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', fim); document.addEventListener('pointercancel', fim);
});

/* Redesenha sem atrapalhar quem está digitando. */
let pend = false;
/* Campos com botão de salvar: o que a pessoa escolheu ou digitou continua depois de redesenhar. */
function mantendo(f) {
  const v = Array.from(document.querySelectorAll('#folha input[id],#folha select[id]')).filter(x => /^(fa|mv|ng|ns-.*|rn|cod|aq|et|ea|eg|ep|ei|npag|plpag|crde|crate|crmin)$/.test(x.id)).map(x => [x.id, x.value, x.dataset.m]).filter(x => x[2]);
  f(); v.forEach(([i, t]) => { const e = document.getElementById(i); if (!e || !$('#folha').contains(e)) return; const a = e.value; e.value = t; if (e.tagName === 'SELECT' && e.selectedIndex < 0) e.value = a; else e.dataset.m = 1; });
}
['input', 'change'].forEach(t => document.addEventListener(t, e => { if (e.target.id && e.target.closest('#folha')) e.target.dataset.m = 1; }, true));
function mexeu() {
  const a = document.activeElement, dig = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  if (folha) { const t = $('#ntexto'), r = $('#rtexto'); if ((r && r.value) || (dig && $('#folha').contains(a)) || (t && t.value) || $('.arrasta') || cam) { pend = true; return; } pend = false; mantendo(pintaFolha); return; }
  if (dig && a.id !== 'busca') { pend = true; return; }
  pend = false; desenha();
}
document.addEventListener('focusout', () => setTimeout(() => { if (pend) mexeu(); }, 60));

aoMudar(mexeu, toast);
desenha();
window.__pronto = true;
ligaNuvem();
setTimeout(() => { if (N.eu) faltantes(); }, 1800);
if ('serviceWorker' in navigator && !__TESTE__) navigator.serviceWorker.register('sw.js').catch(() => {});
