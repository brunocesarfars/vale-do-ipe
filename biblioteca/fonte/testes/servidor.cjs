const FS=require('firebase-server'),fs=require('fs');const s=new FS({port:5999,host:'127.0.0.1'},'127.0.0.1',null);s.setRules(JSON.parse(fs.readFileSync(__dirname+'/regras.json')));
require('http').createServer(async(q,r)=>{r.end(JSON.stringify(await s.getValue()))}).listen(5998,'127.0.0.1');console.log('no ar');
