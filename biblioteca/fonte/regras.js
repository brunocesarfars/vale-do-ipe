const fs=require('fs');const cod=process.argv[2];
const A="root.child('biblioteca/acesso/";const de=p=>`${A}${p}').val() === auth.uid`;const P=p=>`root.child('biblioteca/pessoal/${p}/' + $l + '`;
const M=`auth != null && (${de('bruno')} || ${de('fran')})`,DONO="auth != null && root.child('biblioteca/acesso/' + $p).val() === auth.uid";
const cada=f=>['bruno','fran'].map(p=>`(${de(p)} && ${f(p)})`).join(' || ');
const s=fs.readFileSync(__dirname+'/regras.modelo.json','utf8').replace(/__LEU__/g,()=>cada(p=>`${P(p)}/status').val() === 'lido'`)).replace(/__PAG__/g,()=>cada(p=>`${P(p)}/pagina').isNumber() && ${P(p)}/pagina').val() >= data.child('pagina').val()`)).replace(/__PCT__/g,()=>cada(p=>`${P(p)}/pct').isNumber() && ${P(p)}/pct').val() >= data.child('pct').val()`)).replace(/__DONO__/g,()=>DONO).replace(/__M__/g,()=>M).replace(/__CODIGO__/g,()=>cod);
JSON.parse(s);process.stdout.write(s);
