# Conduz o aplicativo num Android emulado e fotografa cada passo.
import json,subprocess,time,urllib.request,websocket,os
os.makedirs('saida',exist_ok=True);P='com.brunocesarfars.biblioteca';log=open('saida/prova.txt','w')
def diz(*a): print(*a,flush=True);print(*a,file=log,flush=True)
def adb(*a):
    try: return subprocess.run(['adb',*a],capture_output=True,timeout=45).stdout
    except subprocess.TimeoutExpired: diz('PRAZO',a[:3]);return b''
def sh(c): return adb('shell',c).decode(errors='replace').strip()
def foto(n): open(f'saida/{n}.png','wb').write(adb('exec-out','screencap','-p'))
def js(e,ms=35000):
    pid=sh('pidof '+P).split()[0];adb('forward','tcp:9333',f'localabstract:webview_devtools_remote_{pid}')
    t=[x for x in json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=15)) if x['type']=='page'][0]
    w=websocket.create_connection(t['webSocketDebuggerUrl'],timeout=ms/1000,suppress_origin=True)
    w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':e,'awaitPromise':True,'returnByValue':True,'userGesture':True}}))
    fim=time.time()+ms/1000
    while time.time()<fim:
        r=json.loads(w.recv())
        if r.get('id')==1: w.close();return r['result'].get('result',{}).get('value',r)
def tenta(n,f):
    try: diz(n,'=>',f())
    except Exception as e: diz(n,'=> ERRO',repr(e)[:300])
abre=lambda: sh(f'am start -n {P}/.Tela')
toca=lambda s:js(f"(()=>{{const e=document.querySelector(`{s}`);if(!e)return 'nao achei';e.click();return 'ok'}})()")
diz(subprocess.run(['adb','install','-r','app/build/outputs/apk/debug/app-debug.apk'],capture_output=True,timeout=180).stdout.decode());adb('logcat','-c')
abre();time.sleep(20);foto('1-abre')
tenta('ponte',lambda:js("typeof Nativo.entrar+' convite=['+Nativo.convite()+']'"))
tenta('agente',lambda:js('navigator.userAgent'))
tenta('escolhe Bruno',lambda:toca('[data-a=eu][data-v=bruno]'));time.sleep(3);foto('2-conta')
tenta('entrar',lambda:toca('[data-a=google]'));time.sleep(10);foto('3-google');tenta('foco',lambda:sh('dumpsys window | grep mCurrentFocus'))
tenta('mensagem',lambda:js("(document.querySelector('.fc-corpo .erro')||{}).textContent||'sem erro'"))
sh('input keyevent 4');time.sleep(3);tenta('voltar fecha a folha e fica no app',lambda:str(js("!!document.querySelector('.fc-corpo')"))+' '+sh('dumpsys window | grep mCurrentFocus'));foto('5-lista')
tenta('livros',lambda:js("document.querySelectorAll('.livro').length"))
for q in ['Confiçoes de Santo Augostinho','Timothy Keller']:
    tenta('abre adicionar',lambda:toca('[data-a=add]'));time.sleep(1)
    tenta('PESQUISA '+q,lambda:js("(async()=>{const e=document.querySelector('#aq');e.value="+json.dumps(q)+";e.dispatchEvent(new Event('input',{bubbles:true}));const t=Date.now();document.querySelector('[data-a=pesq]').click();await new Promise(r=>setTimeout(r,300));while(/Pesquisando/.test(document.querySelector('[data-a=pesq]').textContent)&&Date.now()-t<40000)await new Promise(r=>setTimeout(r,300));return Math.round((Date.now()-t)/100)/10+'s '+((document.querySelector('.fc-corpo .det[role=status]')||{}).textContent||'')+' || '+[...document.querySelectorAll('.res button')].slice(0,5).map(b=>b.innerText.replace(/\\s+/g,' ')).join(' || ')})()",50000));time.sleep(2)
    if q.startswith(('Conf','xq')): foto('pesquisa-'+q[:4])
    sh('input keyevent 4');time.sleep(1)
def poe(sel,v): return js("(()=>{const e=document.querySelector("+json.dumps(sel)+");if(!e)return 'nao achei';e.value="+json.dumps(v)+";e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 'ok'})()")
tenta('plano',lambda:toca('.duo [data-a=plano]'));tenta('livro',lambda:poe('#plv','l05'));tenta('duas semanas',lambda:toca('[data-a=pldur][data-v="14"]'));time.sleep(1);foto('n1-plano');tenta('comeca plano',lambda:toca('[data-a=splano]'));time.sleep(1)
tenta('CARTAO DO PLANO',lambda:js("document.querySelector('.plano').innerText.replace(/\\s+/g,' ')"));tenta('cronometro',lambda:toca('.plano [data-a=crono]'));time.sleep(4);foto('n2-casa');tenta('RELOGIO',lambda:js("document.querySelector('[data-rel]').textContent"))
tenta('parei',lambda:toca('[data-a=parei]'));time.sleep(1);tenta('de',lambda:poe('#crde','1'));tenta('ate',lambda:poe('#crate','30'));tenta('guarda',lambda:toca('[data-a=scrono]'));time.sleep(1);tenta('PLANO DEPOIS',lambda:js("document.querySelector('.plano').innerText.replace(/\\s+/g,' ')"))
tenta('abre l05',lambda:toca('.plano [data-a=abre]'));time.sleep(1);tenta('citacao',lambda:toca('[data-a=tn][data-v=citacao]'));tenta('texto',lambda:poe('#ntexto','Creio no cristianismo como creio que o sol nasceu.'));tenta('guarda nota',lambda:toca('[data-a=addnota]'));time.sleep(1);tenta('fecha',lambda:toca('.fc-topo [data-a=fecha]'));time.sleep(1)
for i in('l01','l03','l04','l16'): tenta('lido '+i,lambda:toca(f'[data-a=abre][data-v={i}]'));time.sleep(.6);tenta('marca',lambda:toca('[data-a=st][data-v=lido]'));time.sleep(.4);tenta('fecha',lambda:toca('.fc-topo [data-a=fecha]'));time.sleep(.6)
tenta('retro',lambda:toca('.duo [data-a=retro]'));time.sleep(14);tenta('IMAGEM',lambda:js("(document.querySelector('.rtimg img')||{src:'sem'}).src.length"));foto('n3-retro')
import base64
tenta('guarda jpg',lambda:open('saida/retro.jpg','wb').write(base64.b64decode(js("document.querySelector('.rtimg img').src.split(',')[1]"))))
tenta('sem citacao',lambda:poe('#rtc','-'));time.sleep(9);tenta('guarda jpg2',lambda:open('saida/retro2.jpg','wb').write(base64.b64decode(js("document.querySelector('.rtimg img').src.split(',')[1]"))))
tenta('salva galeria',lambda:toca('[data-a=guardaimg]'));time.sleep(3);tenta('AVISO',lambda:js("document.querySelector('#toast').textContent"));tenta('GALERIA',lambda:sh('ls -la /sdcard/Pictures/Biblioteca'))
tenta('compartilha',lambda:toca('[data-a=partilha]'));time.sleep(5);foto('n4-compartilha');tenta('FOCO',lambda:sh('dumpsys window | grep mCurrentFocus'));sh('input keyevent 4');time.sleep(2);sh('input keyevent 4');time.sleep(2);abre();time.sleep(2);tenta('stats',lambda:toca('.meta'));time.sleep(1);foto('n5-calendario');tenta('fecha',lambda:toca('.fc-topo [data-a=fecha]'));time.sleep(1)
L="new Promise(ok=>{const a=window.__nativo;window.__nativo=(i,v,e)=>{if(i!=='zz')return a(i,v,e);window.__nativo=a;ok(e?'ERRO '+e:v.length+' letras; '+F(v))};Nativo.ler('zz','%s')})"
tenta('loja desconhecida',lambda:js("(()=>{const F=v=>v.slice(0,50);return "+L%'https://example.com/'+"})()"))
tenta('Martins Fontes',lambda:js("(()=>{const F=v=>{try{const j=JSON.parse(v);return j.length+' livros, '+j[0].productName+', R$ '+j[0].items[0].sellers[0].commertialOffer.Price}catch(e){return v.slice(0,80)}};return "+L%'https://www.martinsfontespaulista.com.br/api/catalog_system/pub/products/search/manso%20e%20humilde?_from=0&_to=2'+"})()"))
tenta('Amazon',lambda:js("(()=>{const F=v=>(v.match(/R\\$[^<]{1,12}/g)||[]).slice(0,4).join('|')+' pagar='+(v.match(/priceAmount.:[\\d.]+/g)||[]).slice(0,3).join('|')+' titulo='+(v.match(/<title[^>]*>([^<]*)/)||[])[1];return "+L%'https://www.amazon.com.br/dp/6556894389'+"})()"))
for u in ['https://www.amazon.com.br/dp/6556894389','https://www.amazon.com.br/dp/8578276280','https://www.martinsfontespaulista.com.br/manso-e-humilde-928284/p']:
    tenta('abre livro',lambda:toca('[data-v=l01][data-a=abre]'));time.sleep(1)
    tenta('cola link',lambda:js("(()=>{const e=document.querySelector('#link');e.value='"+u+"';e.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()"));time.sleep(22)
    tenta('preco no app',lambda:u+' => '+js("document.querySelector('#preco').value+' '+(document.querySelector('.fc-corpo').innerText.match(/Preço atualizado|não deixou ler|não reconhecida/)||[''])[0]"));foto('preco-'+u[-12:].replace('/','_'));sh('input keyevent 4');time.sleep(2)
tenta('salvar backup',lambda:toca('[data-a=json]'));time.sleep(4);foto('6-salvar');tenta('foco',lambda:sh('dumpsys window | grep mCurrentFocus'));sh('input keyevent 4');time.sleep(2)
if 'biblioteca/' not in sh('dumpsys window | grep mCurrentFocus'): abre();time.sleep(3)
tenta('adicionar',lambda:toca('[data-a=add]'));time.sleep(1);tenta('ler codigo',lambda:toca('[data-a=camera]'));time.sleep(12);foto('7-codigo');sh('input keyevent 4');time.sleep(3);foto('7b-codigo');abre()
sh(f'am force-stop {P}');sh('svc wifi disable');sh('svc data disable');time.sleep(5);abre();time.sleep(10);foto('8-sem-internet');tenta('livros sem internet',lambda:js("document.querySelectorAll('.livro').length"))
sh(f'pm clear {P}');time.sleep(3);abre();time.sleep(15);foto('9-primeira-vez-sem-internet');diz('processo',sh('pidof '+P))
sh('svc wifi enable');sh('svc data enable');time.sleep(20);diz('processo',sh('pidof '+P));foto('9b-internet-voltou')
tenta('pagina',lambda:js("location.href+' '+document.body.innerText.slice(0,40)"));tenta('recarregar',lambda:toca('a'));time.sleep(15);foto('10-recarregou')
tenta('abriu',lambda:js("document.querySelector('h1').textContent"));tenta('escolhe Fran',lambda:toca('[data-a=eu][data-v=fran]'));time.sleep(2);sh('input keyevent 4');time.sleep(3);tenta('voltar depois de recarregar',lambda:str(js("!!document.querySelector('.fc-corpo')"))+' '+sh('dumpsys window | grep mCurrentFocus'))
r=adb('logcat','-d').decode(errors='replace').splitlines();diz('--- falhas do aplicativo');[diz(x[:260]) for x in r if ('FATAL' in x or 'Process: '+P in x or 'Uncaught' in x or ('Killing' in x and P in x) or ('ANR' in x and P in x))][:30]
