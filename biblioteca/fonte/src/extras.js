// Conquistas, perguntas para conversar, cores do marca-texto e dicionário. Sem tela.
import { dia, deDia } from './dados.js';
import { diasCheios, periodo } from './leitura.js';
export const CORES = { promessa: ['Promessa', '#E5BE6A'], duvida: ['Dúvida', '#8FB9E0'], pregar: ['Para pregar', '#85C7A2'] };
/* ---------- conquistas ---------- */
export function maiorSequencia(dias) { let m = 0, n = 0, ant = null; Object.keys(dias || {}).filter(d => /^\d{4}-/.test(d)).sort().forEach(d => { n = ant && Math.round((deDia(d) - deDia(ant)) / 864e5) === 1 ? n + 1 : 1; ant = d; if (n > m) m = n; }); return m; }
const SELOS = [
  ['livro1', 'trofeu', 'Primeiro livro', 'Terminar 1 livro', 1, x => x.lidos], ['livro3', 'estante', 'Estante nascendo', 'Terminar 3 livros', 3, x => x.lidos], ['livro6', 'estante', 'Meia dúzia', 'Terminar 6 livros', 6, x => x.lidos], ['livro12', 'estante', 'Um por mês', 'Terminar 12 livros', 12, x => x.lidos], ['livro24', 'trofeu', 'A lista inteira', 'Terminar 24 livros', 24, x => x.lidos],
  ['seq7', 'fogo', 'Semana firme', 'Ler 7 dias seguidos', 7, x => x.seq], ['seq30', 'fogo', 'Mês firme', 'Ler 30 dias seguidos', 30, x => x.seq], ['dias100', 'dias', 'Cem dias', 'Ler em 100 dias', 100, x => x.dias],
  ['pag1000', 'paginas', 'Mil páginas', 'Ler 1.000 páginas', 1000, x => x.p], ['pag5000', 'paginas', 'Cinco mil páginas', 'Ler 5.000 páginas', 5000, x => x.p], ['hora10', 'relogio', 'Dez horas', 'Ler 10 horas no cronômetro', 600, x => x.min],
  ['cit10', 'citacao', 'Caçador de frases', 'Guardar 10 citações', 10, x => x.cit], ['nota25', 'conversa', 'Boa conversa', 'Escrever 25 mensagens', 25, x => x.msg],
  ['junto1', 'juntos', 'Primeiro livro juntos', 'Os dois terminarem o mesmo livro', 1, x => x.juntos], ['junto6', 'coracao', 'Seis histórias em comum', 'Os dois terminarem 6 livros iguais', 6, x => x.juntos]
];
/** `cit` e `msg` contam só o que é da própria pessoa; do outro, vale o índice, sem o texto. */
export function conquistas(S, p) {
  const o = p === 'bruno' ? 'fran' : 'bruno', lido = q => Object.keys((S.pessoal || {})[q] || {}).filter(i => S.casa.livros[i] && S.pessoal[q][i].status === 'lido'), a = lido(p), b = lido(o), d = periodo(diasCheios(S, p), '2000-01-01', '2999-12-31'), ix = (S.notasIdx || {})[p] || {}; let msg = 0, cit = 0;
  Object.keys(ix).forEach(l => Object.keys(ix[l] || {}).forEach(k => { msg++; const n = (((S.notas || {})[p] || {})[l] || {})[k]; if (ix[l][k].c || n && n.tipo === 'citacao') cit++; }));
  const x = { lidos: a.length, juntos: a.filter(i => b.indexOf(i) >= 0).length, seq: maiorSequencia((S.dias || {})[p]), dias: d.dias, p: d.p, min: d.min, cit, msg };
  return SELOS.map(s => { const v = Math.min(s[4], Math.floor(s[5](x))); return { id: s[0], ic: s[1], nome: s[2], como: s[3], alvo: s[4], v, tem: v >= s[4] }; });
}
/* ---------- perguntas ---------- */
const COMECO = ['O que fez você querer ler este livro?', 'O que você espera encontrar nele?', 'Qual foi a primeira frase que te fez parar?', 'O que você já sabe deste assunto e pode estar errado?', 'Quem você gostaria que estivesse lendo com vocês?', 'O que este começo te lembrou da nossa história?'];
const MEIO = ['Qual ideia até aqui mais mexeu com você?', 'Com qual trecho você não concordou?', 'O que mudaria na nossa casa se vivêssemos isto?', 'Que passagem da Bíblia este livro te fez lembrar?', 'O que você queria me contar, mas ainda não contou, por causa deste livro?', 'O que está sendo difícil de aceitar?', 'Que hábito nosso este livro cutucou?', 'Se fosse resumir o que leu até aqui em uma frase, qual seria?'];
const FIM = ['Qual foi o melhor trecho do livro e por quê?', 'O que você vai fazer diferente a partir desta semana?', 'Para quem vocês dariam este livro, e com que dedicatória?', 'O que faltou o autor dizer?', 'Como este livro te ajuda a cuidar melhor de alguém?', 'Por qual assunto deste livro podemos orar juntos?', 'Daqui a um ano, o que você quer lembrar dele?', 'Se pudesse fazer uma pergunta ao autor, qual seria?'];
/** Cinco perguntas por livro, sempre as mesmas para os dois: no começo, no meio e no fim. `em` é o quanto do livro já foi lido, de 0 a 1. */
export function perguntas(id, em, fim) { let s = 0; for (const c of String(id)) s = (s * 31 + c.charCodeAt(0)) % 9973; const t = (l, n) => l[(s + n) % l.length]; return [[0, t(COMECO, 0)], [.25, t(MEIO, 0)], [.6, t(MEIO, 3)], [1, t(FIM, 0)], [1, t(FIM, 4)]].map((x, i) => ({ k: 'pq' + i, q: x[1], livre: fim || x[0] < 1 && em >= x[0], quando: x[0] === 1 ? 'no fim do livro' : 'com ' + Math.round(x[0] * 100) + '% do livro' })); }
/* ---------- dicionário ---------- */
/** Separa o verbete em português do texto que o Wikcionário devolve. */
export function verbete(t) {
  const pt = String(t || '').split(/^=\s*(?=[^=])/m).find(x => /^Portugu[êe]s\s*=/.test(x)) || ''; const r = []; let classe = '', pula = false, fundo = 9;
  pt.split('\n').slice(1).forEach(l => { const c = l.match(/^(=+)\s*(.*?)\s*=+$/); if (c) { const nv = c[1].length; if (nv <= fundo) pula = false; if (/^(Express|Tradu|Sin[ôo]n|Ant[ôo]n|Etimo|Pron|Deriv|Ver tam|Refer|Liga|Conjug|Flex|Na Wiki|No Comm|Wikis|Anagr|Fraseo|Coment|Cognat|Hip|Mer[ôo]|No Wiki|Verbetes|Palavras|Usos|Nota|Homó|Paró|Locu)/i.test(c[2])) { pula = true; fundo = nv; } else if (!pula) classe = c[2].replace(/[¹²³\d,.]+/g, '').trim(); return; }
    const s = l.replace(/\s+/g, ' ').trim(); if (pula || !classe || s.length < 3 || /^[\wà-ÿ-]+(\.[\wà-ÿ-]+)+(,|\s|$)/i.test(s) || /^(Singular|Plural|Masculino|Feminino)\b/.test(s)) return; r.push([classe, s]); });
  // Definição começa com minúscula ou com o assunto entre parênteses; frase com maiúscula é exemplo.
  const d = r.filter(x => /^[a-zà-ÿ(]/.test(x[1])); return (d.length ? d : r.slice(0, 3)).slice(0, 8);
}
const pede = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(u, { signal: c.signal, referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
const wiki = async (site, t) => { const j = await pede('https://pt.' + site + '.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&formatversion=2&origin=*' + (site === 'wikipedia' ? '&exintro=1&exsentences=3' : '') + '&titles=' + encodeURIComponent(t)); const p = ((j.query || {}).pages || [])[0]; return p && !p.missing ? { titulo: p.title, texto: p.extract || '' } : null; };
export async function significado(txt) {
  const p = txt.replace(/^[^\wà-ÿ]+|[^\wà-ÿ]+$/gi, '').replace(/\s+/g, ' '), b = p.toLowerCase(), t = [b]; if (!p) throw new Error('Escolha uma palavra.');
  if (/ões$/.test(b)) t.push(b.replace(/ões$/, 'ão')); if (/ais$/.test(b)) t.push(b.replace(/ais$/, 'al')); if (/ns$/.test(b)) t.push(b.replace(/ns$/, 'm')); if (/[rz]es$/.test(b)) t.push(b.replace(/es$/, '')); if (/s$/.test(b)) t.push(b.replace(/s$/, '')); if (/a$/.test(b)) t.push(b.replace(/a$/, 'o')); if (/as$/.test(b)) t.push(b.replace(/as$/, 'o')); if (/mente$/.test(b)) t.push(b.replace(/mente$/, ''), b.replace(/amente$/, 'o'));
  for (const x of t.slice(0, 4)) { const w = await wiki('wiktionary', x), v = w && verbete(w.texto); if (v && v.length) { const base = v.map(y => y[1].match(/(?:do verbo|plural de|feminino de|particípio (?:passado )?de)\s+([\wà-ÿ-]+)/i)).find(Boolean); if (base && base[1].toLowerCase() !== x) { const w2 = await wiki('wiktionary', base[1].toLowerCase()).catch(() => null), v2 = w2 && verbete(w2.texto); if (v2 && v2.length) return { titulo: w2.titulo, de: p, itens: v2, fonte: 'Wikcionário' }; } return { titulo: w.titulo, itens: v, fonte: 'Wikcionário' }; } }
  const e = await wiki('wikipedia', p); if (e && e.texto.length > 30) return { titulo: e.titulo, itens: [['', e.texto.slice(0, 600)]], fonte: 'Wikipédia' }; return null;
}
export const capsulaAberta = c => !!c && dia() >= c.abre;
