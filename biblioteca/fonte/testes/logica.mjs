import { corrige as _cor, parecenca as _par, som as _som } from '../src/dados.js';
import { lerPreco as lerPreco } from '../src/dados.js';
import * as d from '../src/dados.js';import assert from 'assert';
const s=d.semente(),L=Object.values(s.livros);assert.equal(L.length,24);
const c=g=>L.filter(l=>l.grupo===g).length;assert.deepEqual([c('g1'),c('g2'),c('g3'),c('g4')],[3,2,15,4]);assert.equal(s.livros.l03.sub,'s1');
L.forEach(l=>l.isbn&&assert.equal(d.isbn13(l.isbn),l.isbn,l.titulo));
assert.equal(d.porcento({paginas:200},{pagina:50}),25);assert.equal(d.porcento({},{capitulo:'3'}),null);assert.equal(d.porcento({},{pagina:9}),null);assert.equal(d.porcento({},{status:'lido'}),100);
for(const u of['https://www.amazon.com.br/dp/8578601955','https://produto.mercadolivre.com.br/MLB-1','https://s.shopee.com.br/x','https://vidanova.com.br/a'])assert(d.loja(u).url,u);
for(const u of['http://www.amazon.com.br/x','https://amazon.com.br.golpe.com/x','https://falsaamazon.com.br/x','https://a@amazon.com.br/','javascript:alert(1)','https://amazon.com.br/x.pdf','abc'])assert(d.loja(u).erro,u);
assert.equal(d.loja('https://livropirata.net/x').erro,'Loja não reconhecida');
assert.equal(d.isbn13('8578601955'),'9788578601959');assert.equal(d.isbn10('9788578601959'),'8578601955');assert.equal(d.isbn13('9788578601950'),null);
assert.equal(d.lerPreco('Frete R$ 12,90 ... 3x de R$ 20,00 Preço R$ 1.044,90'),1044.9);assert.equal(d.lerPreco('De: R$ 69,90 Por R$ 45,30'),45.3);assert.equal(d.lerPreco('<meta property="product:price:amount" content="39.90">'),39.9);assert.equal(d.lerPreco('nada'),null);
assert(d.mesmoLivro({titulo:'Teologia Sistemática',autor:'Wayne Grudem'},'Teologia Sistemática (Grudem): 2ª ed',['Wayne A. Grudem']));assert(!d.mesmoLivro({titulo:'Teologia Sistemática',autor:'Wayne Grudem'},'Teologia sistemática ao alcance de todos',['Wayne Grudem']));assert(!d.mesmoLivro({titulo:'O Peregrino',autor:'John Bunyan'},'O Peregrino',['John Piper']));
assert.equal(d.ritmo([],24,'2026-12-31T12:00').tipo,'antes');assert.equal(d.ritmo(['2027-01-10'],24,'2027-01-31T12:00').tipo,'ok');assert.equal(d.sequencia({'2027-01-01':1,'2027-01-02':1},'2027-01-03'),2);
assert(d.csv([['=SOMA(1)','a"b']]).includes('"\'=SOMA(1)";"a""b"'));{ const e = (a, b) => { if (a !== b) { console.log('ERRO preço', a, b); process.exit(1); } };
  e(lerPreco('<html><span class="basis">De: <span class="a-offscreen">R$69,90</span></span><div class="twister-plus-buying-options-price-data">{"g":[{"displayPrice":"R$ 38,97","priceAmount":38.97}]}</div>'), 38.97);
  e(lerPreco('<html><span data-pricetopay-savings-label="{priceToPay} com {savings} de desconto" class="x"> R$&nbsp;38,97 com 44 por cento </span>'), 38.97);
  e(lerPreco('<div>De: <s><span>R$ 69,90</span></s></div><div>Por <b>R$</b>&nbsp;<b>41,50</b> ou 3x de <b>R$ 13,83</b></div>'), 41.5);
  e(lerPreco('<html><script>var a="R$ 9,99"</script><p>Frete R$ 12,00</p><p>R$ 1.234,56</p>'), 1234.56);
  e(lerPreco('Preço ~~R$ 80,00~~ R$ 55,00'), 55); }
{ const e = (a, b) => { if (a !== b) { console.log('ERRO pesquisa', a, '|', b); process.exit(1); } };
  const v = ['confissões de santo agostinho', 'a confiança no amor', 'configuração', 'augusto cury', 'teologia sistemática Wayne Grudem', 'cristianismo puro e simples C. S. Lewis', 'o peregrino John Bunyan', 'nietzsche', 'Dostoiévski crime e castigo'];
  e(_cor('Confiçoes de Santo Augostinho', v), 'confissões de santo agostinho'); e(_cor('confisoes agustinho', v), 'confissões agostinho');
  e(_cor('teolojia sistematica', v), 'teologia sistematica'); e(_cor('o pelegrino', v), 'o peregrino'); e(_cor('cristianismo puro e simplis luis', v), 'cristianismo puro e simples luis');
  e(_cor('crime e castigo dostoievisk', v), 'crime e castigo dostoiévski'); e(_cor('xyzw', v), 'xyzw');
  const q = 'confissões de santo agostinho'; if (!(_par(q, { titulo: 'Confissões', autor: 'Santo Agostinho' }) > _par(q, { titulo: 'Santa Mônica: mãe de Santo Agostinho', autor: 'A. Brugnolo' }))) { console.log('ERRO ordem'); process.exit(1); } }
console.log('contas: ok');
