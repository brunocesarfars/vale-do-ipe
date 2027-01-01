const t=require('targaryen'),fs=require('fs');const rules=JSON.parse(fs.readFileSync(__dirname+'/regras.json'));
const B={uid:'B'},F={uid:'F'},X={uid:'X'};
const mk=(pf,o)=>t.database(rules,{biblioteca:Object.assign({acesso:{bruno:'B',fran:'F'},pedidos:{B:'TESTE-1234',F:'TESTE-1234'},casa:{livros:{l01:{titulo:'a'}}},pessoal:{bruno:{l01:{status:'lido',pagina:200}},fran:{l01:pf}},resenhas:{bruno:{l01:{texto:'s'}},fran:{l01:{texto:'z'}}},notas:{bruno:{l01:{n1:{texto:'a',pagina:50},n2:{texto:'b',pagina:150},n3:{texto:'c'},n4:{texto:'d',pct:40}}}},historico:{h1:{quem:'bruno',txt:'x'}}},o||{})});
let ok=0,mau=0;const e=(n,v,q)=>{if(v===q)ok++;else{mau++;console.log('FALHOU',n,v)}};
const rd=(d,u,p)=>d.as(u).read('/biblioteca/'+p).allowed,wr=(d,u,p,v)=>d.as(u).write('/biblioteca/'+p,v).allowed;
let d=mk({status:'lendo',pagina:100,pct:44});
for(const[u,n]of[[null,'sem login'],[X,'estranho']]){for(const p of['casa','pessoal/bruno','resenhas/bruno','notas/bruno/l01/n1','historico','dias/bruno','notasIdx/bruno','pref/bruno'])e(n+' lê '+p,rd(d,u,p),false);for(const p of['casa/x','pessoal/bruno/l01/status','historico/h9','acesso/bruno','resenhas/fran/l01/texto'])e(n+' grava '+p,wr(d,u,p,'x'),false)}
e('raiz',t.database(rules,{}).as(B).read('/').allowed,false);
e('código errado',wr(d,X,'pedidos/X','ERRADO'),false);e('código certo',wr(d,X,'pedidos/X','TESTE-1234'),true);e('código por outro',wr(d,X,'pedidos/B','TESTE-1234'),false);e('ninguém lê códigos',rd(d,B,'pedidos'),false);
e('vaga ocupada, mesmo com código',wr(mk({}, {pedidos:{X:'TESTE-1234'}}),X,'acesso/fran','X'),false);
let v=mk({}, {acesso:{bruno:'B'},pedidos:{F:'TESTE-1234',B:'TESTE-1234'}});e('Fran entra',wr(v,F,'acesso/fran','F'),true);e('Bruno não ocupa a vaga da Fran',wr(v,B,'acesso/fran','B'),false);e('sem código não entra',wr(v,X,'acesso/fran','X'),false);e('terceira vaga',wr(v,F,'acesso/outro','F'),false);
e('casa B',rd(d,B,'casa')&&wr(d,F,'casa/livros/l01/preco',3),true);e('Fran não grava o do Bruno',wr(d,F,'pessoal/bruno/l01/status','lido'),false);e('Fran grava o dela',wr(d,F,'pessoal/fran/l01/pagina',9),true);
e('hist próprio',wr(d,F,'historico/h2',{quem:'fran',txt:'a'}),true);e('hist em nome do outro',wr(d,F,'historico/h2',{quem:'bruno',txt:'a'}),false);e('hist não se altera',wr(d,B,'historico/h1',null),false);
e('resenha travada',rd(d,F,'resenhas/bruno/l01'),false);e('coleção travada',rd(d,F,'resenhas/bruno'),false);e('notas em bloco travadas',rd(d,F,'notas/bruno/l01'),false);
e('nota pág 50',rd(d,F,'notas/bruno/l01/n1'),true);e('nota pág 150',rd(d,F,'notas/bruno/l01/n2'),false);e('nota sem página',rd(d,F,'notas/bruno/l01/n3'),false);e('nota 40%',rd(d,F,'notas/bruno/l01/n4'),true);
d=mk({status:'lido'});e('resenha livre',rd(d,F,'resenhas/bruno/l01'),true);['n1','n2','n3','n4'].forEach(n=>e('lido vê '+n,rd(d,F,'notas/bruno/l01/'+n),true));
d=mk({status:'lido'},{pessoal:{bruno:{l01:{status:'lendo'}},fran:{l01:{status:'lido'}}}});e('resenha de quem não terminou',rd(d,F,'resenhas/bruno/l01'),false);
d=mk(null);e('sem progresso',rd(d,F,'notas/bruno/l01/n1'),false);
d=mk(null,{pref:{bruno:{arq:{l01:{nome:'x'}},arqDados:{l01:{1:{0:'aaa'}}}}}});for(const c of['pref/bruno/arq','pref/bruno/arqDados/l01/1/0']){e('arquivo: dono lê '+c,rd(d,B,c),true);e('arquivo: a outra pessoa não lê '+c,rd(d,F,c),false);e('arquivo: estranho não lê '+c,rd(d,X,c),false);e('arquivo: a outra pessoa não grava '+c,wr(d,F,c,'z'),false);}
d=mk(null,{dias:{bruno:{envio:{l01:{nome:'x'}},envioDados:{l01:{1:{0:'aaa'}}}}}});for(const c of['dias/bruno/envio','dias/bruno/envioDados/l01/1/0']){e('envio: a outra pessoa lê '+c,rd(d,F,c),true);e('envio: a outra não grava '+c,wr(d,F,c,'z'),false);e('envio: estranho não lê '+c,rd(d,X,c),false);e('envio: sem login não lê '+c,rd(d,null,c),false);}
console.log('regras:',ok,'certas,',mau,'erradas');process.exit(mau?1:0);
