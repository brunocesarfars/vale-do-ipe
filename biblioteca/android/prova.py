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
def vivo(n):
    e=subprocess.run(['adb','get-state'],capture_output=True,timeout=20);diz('vivo',n,e.stdout.decode().strip(),e.stderr.decode().strip()[:80],'app',sh('pidof '+P))
abre=lambda: sh(f'am start -n {P}/.Tela')
toca=lambda s:js(f"(()=>{{const e=document.querySelector(`{s}`);if(!e)return 'nao achei';e.click();return 'ok'}})()")
diz(subprocess.run(['adb','install','-r','app/build/outputs/apk/debug/app-debug.apk'],capture_output=True,timeout=180).stdout.decode());adb('logcat','-c')
for _ in range(30):
    if '1 received' in sh('ping -c1 -W2 8.8.8.8') or 'bytes from' in sh('ping -c1 -W2 github.com') or 'VALIDATED' in sh('dumpsys connectivity | grep -m3 VALIDATED'): break
    time.sleep(2)
reg=subprocess.Popen(['adb','logcat','-v','time'],stdout=open('/tmp/log.txt','w'),stderr=subprocess.DEVNULL)
abre();time.sleep(1.2);foto('0-abertura');time.sleep(19);foto('1-abre')
tenta('ponte',lambda:js("typeof Nativo.entrar+' convite=['+Nativo.convite()+']'"))
tenta('agente',lambda:js('navigator.userAgent'))
vivo('antes');tenta('toque',lambda:js('Nativo.toque()'));time.sleep(2);vivo('depois do toque');tenta('barras',lambda:js("Nativo.barras('#F9F6EF','#FFFFFF')"));time.sleep(2);vivo('depois das barras');tenta('escolhe Bruno',lambda:toca('[data-a=eu][data-v=bruno]'));time.sleep(3);
time.sleep(4)
if not sh('pidof '+P):
    L=open('/tmp/log.txt',errors='replace').read().splitlines();k=[i for i,x in enumerate(L) if any(t in x for t in('FATAL','Fatal signal','F/DEBUG','crash','died','has died','lowmemorykiller','Abort message'))]
    diz('CAIU. linhas',len(L));[diz(L[i][:230]) for i in k[:90]];diz('--- fim do registro');[diz(x[:200]) for x in L[-40:]]
    raise SystemExit
foto('2-conta');vivo('depois de escolher');foto('2-conta')
tenta('entrar',lambda:toca('[data-a=google]'));time.sleep(10);foto('3-google');tenta('foco',lambda:sh('dumpsys window | grep mCurrentFocus'))
tenta('mensagem',lambda:js("(document.querySelector('.fc-corpo .erro')||{}).textContent||'sem erro'"))
sh('input keyevent 4');time.sleep(3);tenta('voltar fecha a folha e fica no app',lambda:str(js("!!document.querySelector('.fc-corpo')"))+' '+sh('dumpsys window | grep mCurrentFocus'));foto('5-lista')
tenta('estante',lambda:toca('.nav [data-v=estante]'));time.sleep(1);tenta('livros',lambda:js("document.querySelectorAll('.livro').length"))
for q in ['Confiçoes de Santo Augostinho','Timothy Keller']:
    tenta('estante',lambda:toca('.nav [data-v=estante]'));time.sleep(1);tenta('abre adicionar',lambda:toca('[data-a=add]'));time.sleep(1)
    tenta('PESQUISA '+q,lambda:js("(async()=>{const e=document.querySelector('#aq');e.value="+json.dumps(q)+";e.dispatchEvent(new Event('input',{bubbles:true}));const t=Date.now();document.querySelector('[data-a=pesq]').click();await new Promise(r=>setTimeout(r,300));while(/Pesquisando/.test(document.querySelector('[data-a=pesq]').textContent)&&Date.now()-t<40000)await new Promise(r=>setTimeout(r,300));return Math.round((Date.now()-t)/100)/10+'s '+((document.querySelector('.fc-corpo .det[role=status]')||{}).textContent||'')+' || '+[...document.querySelectorAll('.res button')].slice(0,5).map(b=>b.innerText.replace(/\\s+/g,' ')).join(' || ')})()",50000));time.sleep(2)
    if q.startswith(('Conf','xq')): foto('pesquisa-'+q[:4])
    sh('input keyevent 4');time.sleep(1)
def poe(sel,v): return js("(()=>{const e=document.querySelector("+json.dumps(sel)+");if(!e)return 'nao achei';e.value="+json.dumps(v)+";e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 'ok'})()")
fe=lambda:tenta('fecha',lambda:toca('.fc-topo [data-a=fecha]'))
tenta('inicio',lambda:toca('.nav [data-v=inicio]'));time.sleep(3);foto('n1-inicio')
tenta('menu',lambda:toca('[data-a=menu]'));time.sleep(1);foto('n2-menu');sh('input keyevent 4');time.sleep(1);tenta('VOLTAR FECHA O MENU',lambda:str(js("!document.querySelector('#menu.on')"))+' '+sh('dumpsys window | grep mCurrentFocus')[-60:])
tenta('ler',lambda:toca('.nav [data-a=ler]'));time.sleep(1);tenta('cronometro',lambda:toca('.res [data-v=l05]'));time.sleep(5);foto('n3-leitura');tenta('TELA ACESA',lambda:sh('dumpsys window | grep -c KEEP_SCREEN_ON'));sh('input keyevent 4');time.sleep(1);foto('n4-mini');tenta('MINI',lambda:js("document.querySelector('.mini').innerText.replace(/\\s+/g,' ')"))
tenta('leitura',lambda:toca('.mini [data-a=leitura]'));time.sleep(1);tenta('parei',lambda:toca('[data-a=parei]'));time.sleep(1);tenta('de',lambda:poe('#crde','1'));tenta('ate',lambda:poe('#crate','30'));tenta('guarda',lambda:toca('[data-a=scrono]'));time.sleep(1)
tenta('plano',lambda:toca('.convite'));time.sleep(.5);tenta('livro',lambda:poe('#plv','l05'));tenta('duas semanas',lambda:toca('[data-a=pldur][data-v="14"]'));time.sleep(1);tenta('comeca',lambda:toca('[data-a=splano]'));time.sleep(1);tenta('PLANO',lambda:js("document.querySelector('.plano').innerText.replace(/\\s+/g,' ')"));time.sleep(3);foto('n5-inicio')
tenta('estante',lambda:toca('.nav [data-v=estante]'));time.sleep(4);js('scrollTo(0,470)');time.sleep(2);foto('n6-estante');tenta('CAPAS NA ESTANTE',lambda:js("[...document.querySelectorAll('.livro .capa')].map(e=>Math.round(e.offsetWidth)+'x'+Math.round(e.offsetHeight)).slice(0,4).join(' ')"));tenta('lista',lambda:toca('[data-a=vista][data-v=linhas]'));time.sleep(2);foto('n6b-lista');tenta('grade',lambda:toca('[data-a=vista][data-v=grade]'));time.sleep(1)
tenta('abre l05',lambda:toca('[data-a=abre][data-v=l05]'));time.sleep(2);foto('n7-livro');tenta('conversa',lambda:toca('.abas [data-v=conversa]'));tenta('citacao',lambda:toca('[data-a=tn][data-v=citacao]'));tenta('texto',lambda:poe('#ntexto','Creio no cristianismo como creio que o sol nasceu.'));tenta('guarda nota',lambda:toca('[data-a=addnota]'));time.sleep(1);fe();time.sleep(1)
for i in('l01','l03','l04','l16'):
    tenta('abre '+i,lambda:toca(f'[data-a=abre][data-v={i}]'));time.sleep(.8);tenta('lido',lambda:toca('[data-a=st][data-v=lido]'));time.sleep(.9)
    if i=='l01': foto('n8-festa')
    fe();time.sleep(.8)
sh('input keyevent 4');time.sleep(1);tenta('VOLTAR VAI AO INICIO',lambda:js("document.querySelector('.nav [aria-current]').innerText")+' '+sh('dumpsys window | grep mCurrentFocus')[-60:])
tenta('numeros',lambda:toca('.nav [data-v=numeros]'));time.sleep(2);foto('n9-numeros');tenta('retro',lambda:toca('.brinde'));time.sleep(14);tenta('IMAGEM',lambda:js("(document.querySelector('.rtimg img')||{src:'sem'}).src.length"));tenta('salva galeria',lambda:toca('[data-a=guardaimg]'));time.sleep(3);tenta('AVISO',lambda:js("document.querySelector('#toast').textContent"));fe();time.sleep(1)
tenta('menu',lambda:toca('[data-a=menu]'));tenta('escuro',lambda:toca('[data-a=tema][data-v=escuro]'));time.sleep(.5);tenta('vai',lambda:toca('[data-a=m][data-v="aba:inicio"]'));time.sleep(3);foto('na-escuro');tenta('menu',lambda:toca('[data-a=menu]'));tenta('claro',lambda:toca('[data-a=tema][data-v=claro]'));tenta('vai',lambda:toca('[data-a=m][data-v="aba:estante"]'));time.sleep(1)
L="new Promise(ok=>{const a=window.__nativo;window.__nativo=(i,v,e)=>{if(i!=='zz')return a(i,v,e);window.__nativo=a;ok(e?'ERRO '+e:v.length+' letras; '+F(v))};Nativo.ler('zz','%s')})"
tenta('loja desconhecida',lambda:js("(()=>{const F=v=>v.slice(0,50);return "+L%'https://example.com/'+"})()"))
tenta('Martins Fontes',lambda:js("(()=>{const F=v=>{try{const j=JSON.parse(v);return j.length+' livros, '+j[0].productName+', R$ '+j[0].items[0].sellers[0].commertialOffer.Price}catch(e){return v.slice(0,80)}};return "+L%'https://www.martinsfontespaulista.com.br/api/catalog_system/pub/products/search/manso%20e%20humilde?_from=0&_to=2'+"})()"))
tenta('Amazon',lambda:js("(()=>{const F=v=>(v.match(/R\\$[^<]{1,12}/g)||[]).slice(0,4).join('|')+' pagar='+(v.match(/priceAmount.:[\\d.]+/g)||[]).slice(0,3).join('|')+' titulo='+(v.match(/<title[^>]*>([^<]*)/)||[])[1];return "+L%'https://www.amazon.com.br/dp/6556894389'+"})()"))
for u in ['https://www.amazon.com.br/dp/6556894389','https://www.amazon.com.br/dp/8578276280','https://www.martinsfontespaulista.com.br/manso-e-humilde-928284/p']:
    tenta('abre livro',lambda:toca('[data-v=l01][data-a=abre]'));time.sleep(1)
    tenta('aba livro',lambda:toca('.abas [data-v=livro]'));tenta('cola link',lambda:js("(()=>{const e=document.querySelector('#link');e.value='"+u+"';e.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()"));time.sleep(22)
    tenta('preco no app',lambda:u+' => '+js("document.querySelector('#preco').value+' '+(document.querySelector('.fc-corpo').innerText.match(/Preço atualizado|não deixou ler|não reconhecida/)||[''])[0]"));foto('preco-'+u[-12:].replace('/','_'));sh('input keyevent 4');time.sleep(2)
tenta('menu',lambda:toca('[data-a=menu]'));tenta('salvar backup',lambda:toca('[data-v="acao:json"]'));time.sleep(4);foto('6-salvar');tenta('foco',lambda:sh('dumpsys window | grep mCurrentFocus'));sh('input keyevent 4');time.sleep(2)
if 'biblioteca/' not in sh('dumpsys window | grep mCurrentFocus'): abre();time.sleep(3)
tenta('adicionar',lambda:toca('[data-a=add]'));time.sleep(1);tenta('ler codigo',lambda:toca('[data-a=camera]'));time.sleep(12);foto('7-codigo');sh('input keyevent 4');time.sleep(3);foto('7b-codigo');abre()
sh(f'am force-stop {P}');sh('svc wifi disable');sh('svc data disable');time.sleep(5);abre();time.sleep(10);foto('8-sem-internet');tenta('estante',lambda:toca('.nav [data-v=estante]'));time.sleep(1);tenta('livros sem internet',lambda:js("document.querySelectorAll('.livro').length"))
sh(f'pm clear {P}');time.sleep(3);abre();time.sleep(15);foto('9-primeira-vez-sem-internet');diz('processo',sh('pidof '+P))
sh('svc wifi enable');sh('svc data enable');time.sleep(20);diz('processo',sh('pidof '+P));foto('9b-internet-voltou')
tenta('pagina',lambda:js("location.href+' '+document.body.innerText.slice(0,40)"));tenta('recarregar',lambda:toca('a'));time.sleep(15);foto('10-recarregou')
tenta('abriu',lambda:js("document.querySelector('h1').textContent"));tenta('escolhe Fran',lambda:toca('[data-a=eu][data-v=fran]'));time.sleep(2);sh('input keyevent 4');time.sleep(3);tenta('voltar depois de recarregar',lambda:str(js("!!document.querySelector('.fc-corpo')"))+' '+sh('dumpsys window | grep mCurrentFocus'))
r=adb('logcat','-d').decode(errors='replace').splitlines();diz('--- falhas do aplicativo');[diz(x[:260]) for x in r if ('FATAL' in x or 'Process: '+P in x or 'Uncaught' in x or ('Killing' in x and P in x) or ('ANR' in x and P in x))][:30]
