import os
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
if os.path.exists('mais-uma.apk'):
    import hashlib
    H=hashlib.sha256(open('mais-uma.apk','rb').read()).hexdigest();V=lambda:sh('dumpsys package '+P+' | grep versionCode')
    tenta('inicio',lambda:toca('.nav [data-v=inicio]'));time.sleep(1);diz('VERSAO ANTES',V());tenta('FAIXA SEM PERMISSAO',lambda:js("[...document.querySelectorAll('.faixa')].map(e=>e.innerText.slice(0,70)).join(' # ')"));foto('v1-faixa')
    tenta('permitir',lambda:toca('[data-a=versaopode]'));time.sleep(3);foto('v2-android');diz('TELA DO ANDROID',sh('dumpsys window | grep mCurrentFocus'));sh('input keyevent 4');time.sleep(1);sh('appops set '+P+' REQUEST_INSTALL_PACKAGES allow');sh('mkdir -p /sdcard/Android/data/'+P+'/files');diz(adb('push','mais-uma.apk','/sdcard/Android/data/'+P+'/files/teste.apk').decode()[-90:])
    vivo('antes de atualizar');js("localStorage.setItem('prova','ficou')");js(f"Nativo.baixaVersao(10,'{'0'*64}')");time.sleep(5);tenta('ARQUIVO ERRADO',lambda:js("Nativo.estadoVersao()"));js(f"Nativo.baixaVersao(10,'{H}')");time.sleep(8);tenta('ESTADO',lambda:js("Nativo.estadoVersao()+' pode='+Nativo.podeInstalar()"));foto('v3-pronta')
    tenta('abre livro',lambda:toca('.nav [data-v=estante]'));time.sleep(1);tenta('livro',lambda:toca('[data-a=abre][data-v=l05]'));time.sleep(1);sh('input keyevent 3');time.sleep(9);diz('COM LIVRO ABERTO NAO TROCA',V());sh('am start -n '+P+'/.Tela');time.sleep(3);tenta('fecha',lambda:toca('.fc-topo [data-a=fecha]'));time.sleep(1)
    sh('input keyevent 3');time.sleep(16);diz('VERSAO DEPOIS DE SAIR',V());foto('v4-fora');abre();time.sleep(10);tenta('DADOS',lambda:js("localStorage.getItem('prova')+' eu='+localStorage.getItem('biblioteca.v1.eu')+' versao='+Nativo.versao()+' livros='+document.querySelectorAll('.nav').length"));foto('v5-aberta')
tenta('DICIONARIO',lambda:js("(async()=>{const r=[];for(const t of ['mansidão','cordeiros','amou','graça','vulnerável']){const j=await(await fetch('https://pt.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&formatversion=2&origin=*&titles='+encodeURIComponent(t))).json();r.push(t+' >>> '+JSON.stringify(j.query.pages[0].extract||j).slice(0,1500))}return r.join('\\n')})()"))
tenta('quadro',lambda:js("Nativo.quadro(JSON.stringify({eu:'bruno',titulo:'Manso e Humilde',autor:'Dane Ortlund',capa:document.querySelector('img[data-capa]')?.src||'',p:{bruno:{nome:'Bruno',pct:62,foto:''},fran:{nome:'Fran',pct:35,foto:''}}}));Nativo.poeQuadro()"));time.sleep(4);foto('q1-pede')
def achaT(*ts):
    for _ in range(4):
        sh('uiautomator dump /sdcard/u.xml');x=sh('cat /sdcard/u.xml')
        import re as r_
        for t in ts:
            m=r_.search(r'(?:text|content-desc)="'+t+r'"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
            if m: a=list(map(int,m.groups()));sh(f'input tap {(a[0]+a[2])//2} {(a[1]+a[3])//2}');return 'tocou '+t
        time.sleep(1)
    return 'nao achei '+str(ts)
diz('POE QUADRO',achaT('Add to home screen','Add automatically','Add','Adicionar à tela inicial'));time.sleep(3);sh('input keyevent 3');time.sleep(4);foto('q2-tela');diz('QUADROS',sh('dumpsys appwidget | grep -c "biblioteca/.Quadro"'));abre();time.sleep(4)
sh('pm grant '+P+' android.permission.POST_NOTIFICATIONS');tenta('AVISO',lambda:js("new Promise(r=>{const a=window.__nativo;window.__nativo=(i,v,e)=>{r(i+' '+v);window.__nativo=a};Nativo.pedeAviso('x1')})"))
tenta('vigia',lambda:js("Nativo.vigia(JSON.stringify({eu:'bruno',quem:'fran',nome:'Fran',livros:{l02:'Os Quatro Amores'},teste:{h1:{quem:'fran',txt:'deixou um bilhete',livro:'l02',ts:Date.now()+600000},h2:{quem:'bruno',txt:'escreveu uma nota',livro:'l02',ts:Date.now()+600000},h3:{quem:'fran',txt:'chegou à página 30',livro:'l02',ts:Date.now()+600000}}}))"));sh('input keyevent 3');time.sleep(2);diz(sh('cmd jobscheduler run -f '+P+' 77'));time.sleep(5);diz('NOTIFICACAO',sh('dumpsys notification --noredact | grep -E "android.(title|text)=" | grep -iE "fran|bilhete|nota"'));sh('cmd statusbar expand-notifications');time.sleep(2);foto('q3-aviso');sh('cmd statusbar collapse')
abre();time.sleep(3);tenta('vigia real',lambda:js("Nativo.vigia(JSON.stringify({eu:'bruno',quem:'fran',nome:'Fran',livros:{},chave:'AIzaSyDjvXwqfwHSgEIxHiDKS3ATEH0-tmSmdAI',renova:'invalido',db:'https://biblioteca-bruno-e-fran-default-rtdb.firebaseio.com'}))"));sh('input keyevent 3');time.sleep(2);sh('cmd jobscheduler run -f '+P+' 77');time.sleep(6);diz('REDE DO VIGIA',sh('logcat -d -s Biblioteca:W | tail -3'));abre();time.sleep(3);tenta('desliga',lambda:js("Nativo.vigia('')"))
tenta('FOTO VIRA TEXTO',lambda:js("(async()=>{const b=new URL('ocr/',document.baseURI).href;await new Promise((ok,no)=>{const s=document.createElement('script');s.src=b+'tesseract.min.js';s.onload=ok;s.onerror=()=>no(new Error('script'));document.head.appendChild(s)});const t0=Date.now(),w=await Tesseract.createWorker('por',1,{workerPath:b+'worker.min.js',corePath:b+'tesseract-core-simd-lstm.wasm.js',langPath:b.slice(0,-1),workerBlobURL:false,gzip:true}),c=document.createElement('canvas');c.width=1200;c.height=220;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1200,220);x.fillStyle='#222';x.font='44px serif';x.fillText('A graça não é uma licença para viver',30,80);x.fillText('de qualquer jeito, mas coração novo.',30,150);const r=await w.recognize(c);return r.data.text+' em '+(Date.now()-t0)+' ms'})().catch(e=>'ERRO '+(e&&e.message||e))",90000))
sh("am start -n "+P+"/.Tela -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Veja https://youtu.be/xXjatimIIWE?si=abc'");time.sleep(5);foto('y1-compartilha');tenta('COMPARTILHAR DO YOUTUBE',lambda:js("document.querySelector('#escolhe.on h2')?.textContent"));tenta('livro do audio',lambda:toca('#escolhe [data-a=ee][data-v=l05]'));time.sleep(2);foto('y2-livro')
tenta('ouvir',lambda:js("(()=>{const r=document.querySelector('#folha [data-a=ouve]').getBoundingClientRect();return 'ok'})()"));tenta('ouvir toque',lambda:toca('#folha [data-a=ouve]'));time.sleep(16);foto('y3-player');tenta('PLAYER',lambda:js("JSON.stringify({erro:document.querySelector('#overro')?.textContent,tit:document.querySelector('#ovtit')?.textContent,t:document.querySelector('#ova')?.textContent,d:document.querySelector('#ovd')?.textContent,ref:document.querySelector('#ouvir iframe')?.referrerPolicy})"));time.sleep(6);tenta('ANDOU',lambda:js("document.querySelector('#ova')?.textContent"));tenta('escura',lambda:toca('[data-a=ovluz]'));time.sleep(1);diz('BRILHO',sh('dumpsys window | grep -o "sbrt=[0-9.]*" | head -1'));diz('ANDROID YOUTUBE',sh("logcat -d | grep -iE 'chromium|cr_' | grep -i youtube | tail -5")[:1500])
foto('y3b-player');som="(()=>{const n=8000*120,b=new ArrayBuffer(44+n),v=new DataView(b),w=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);const a=window.__som=new Audio(URL.createObjectURL(new Blob([b],{type:'audio/wav'})));return a.play().then(()=>'tocando',e=>String(e))})()"
est="JSON.stringify({vis:document.visibilityState,janela:document.body.classList.contains('janela'),larg:innerWidth,alt:innerHeight,som:__som.currentTime,parado:__som.paused})"
modo=lambda:sh("dumpsys activity activities | grep -iE 'mode=pinned|windowingMode=pinned|mInPictureInPictureMode=true' | head -2")
tenta('SOM',lambda:js(som));tenta('ARMA',lambda:js("Nativo.janelinha(true)"));time.sleep(2);sh('input keyevent KEYCODE_HOME');time.sleep(6);diz('JANELA',modo());tenta('NA JANELA',lambda:js(est));foto('z1-janela');sh('am start -a android.settings.SETTINGS');time.sleep(6);tenta('POR CIMA DE OUTRO APP',lambda:js(est));foto('z2-por-cima');abre();time.sleep(4);tenta('DE VOLTA',lambda:js(est));foto('z3-volta');tenta('DESARMA',lambda:js("Nativo.janelinha(false)"));time.sleep(1);sh('input keyevent KEYCODE_HOME');time.sleep(4);diz('SEM TOCAR NAO VIRA JANELA','['+modo()+']');abre();time.sleep(4);tenta('BOTAO',lambda:toca('[data-a=ovjanela]'));time.sleep(4);diz('JANELA PELO BOTAO',modo());tenta('ESTADO',lambda:js(est));foto('z4-botao');abre();time.sleep(4)
tenta('sai do audio',lambda:toca('[data-a=ovsai]'));time.sleep(2);tenta('PARADO EM',lambda:js("document.querySelector('.aud')?.innerText"));foto('y4-depois');tenta('fecha audio',lambda:toca('.fc-topo [data-a=fecha]'));time.sleep(1)
poe="""(async()=>{const n=8000*240,b=new ArrayBuffer(44+n),v=new DataView(b),w=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);for(let i=0;i<n;i++)v.setUint8(44+i,128+20*Math.sin(i/8));
const d=await new Promise(o=>{const r=indexedDB.open('biblioteca-audios',1);r.onupgradeneeded=()=>{r.result.createObjectStore('info');r.result.createObjectStore('partes')};r.onsuccess=()=>o(r.result)});await new Promise(o=>{const t=d.transaction(['info','partes'],'readwrite');t.objectStore('partes').put(new Blob([b],{type:'audio/wav'}),'l05/0');t.objectStore('info').put({k:'z1',tam:n,partes:[{nome:'teste.wav',tam:n}]},'l05');t.oncomplete=o});
const K='biblioteca.v1.base',s=JSON.parse(localStorage.getItem(K));s.casa.livros.l05.audio={arq:'z1',titulo:'teste.wav',n:1};window.addEventListener('pagehide',()=>localStorage.setItem(K,JSON.stringify(s)));localStorage.setItem(K,JSON.stringify(s));setTimeout(()=>location.reload(),300);return 'posto'})()"""
mid=lambda:sh("dumpsys media_session | grep -A14 'Biblioteca com.brunoces' | grep -iE 'state=|description' | head -3")
pt=lambda:js("document.querySelector('#ova')?.textContent+' '+document.visibilityState+' '+document.querySelector('#ovtoca')?.ariaLabel")
tenta('ARQUIVO DE AUDIO',lambda:js(poe));time.sleep(9);tenta('estante',lambda:toca('.nav [data-v=estante]'));time.sleep(1);tenta('livro',lambda:toca('[data-a=abre][data-v=l05]'));time.sleep(1);tenta('ouve',lambda:toca('#folha [data-a=ouve]'));time.sleep(5);foto('a1-arquivo');tenta('TOCANDO ARQUIVO',pt);diz('SESSAO',mid())
sh('input keyevent KEYCODE_HOME');time.sleep(8);tenta('COM OUTRO APP NA FRENTE',pt);sh('cmd statusbar expand-notifications');time.sleep(3);foto('a2-notificacao');sh('cmd statusbar collapse');sh('input keyevent KEYCODE_POWER');time.sleep(25);tenta('TELA APAGADA',pt);diz('tela',sh('dumpsys power | grep mWakefulness= | head -1'))
sh('input keyevent KEYCODE_MEDIA_PAUSE');time.sleep(3);tenta('BOTAO DO VOLANTE PAUSA',pt);sh('input keyevent KEYCODE_MEDIA_PLAY');time.sleep(3);tenta('BOTAO DO VOLANTE TOCA',pt);sh('input keyevent KEYCODE_MEDIA_NEXT');time.sleep(3);tenta('BOTAO AVANCA 30',pt)
sh('input keyevent KEYCODE_WAKEUP');sh('wm dismiss-keyguard');time.sleep(2);abre();time.sleep(3);tenta('sai do arquivo',lambda:toca('[data-a=ovsai]'));time.sleep(2);diz('SERVICO DEPOIS DE SAIR','['+sh('dumpsys activity services '+P+' | grep -c Toca')+']');tenta('nao',lambda:toca('[data-a=nao]'));time.sleep(1);tenta('ponto guardado',lambda:js("document.querySelector('.aud')?.innerText"));tenta('fecha',lambda:toca('.fc-topo [data-a=fecha]'));time.sleep(1);tenta('inicio',lambda:toca('.nav [data-v=inicio]'));time.sleep(1)
tenta('perfil',lambda:toca('[data-a=conta]'));time.sleep(1);tenta('perfil2',lambda:toca('.fc-corpo [data-a=perfil]'));time.sleep(1);tenta('foto',lambda:toca('[data-a=fotoperfil]'));time.sleep(4);foto('q4-foto');sh('input keyevent 4');time.sleep(2);foto('q5-perfil');sh('input keyevent 4');time.sleep(1)
import re as _re
adb('push','amostras/quatro-amores.epub','/sdcard/Download/quatro-amores.epub');adb('push','amostras/peregrino.pdf','/sdcard/Download/peregrino.pdf');sh('content call --method scan_volume --uri content://media --arg external_primary')
def acha(t):
    for _ in range(6):
        sh('uiautomator dump /sdcard/u.xml');x=sh('cat /sdcard/u.xml');m=_re.search(r'(?:text|content-desc)="[^"]*'+t+r'[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
        if m: a=list(map(int,m.groups()));sh(f'input tap {(a[0]+a[2])//2} {(a[1]+a[3])//2}');return 'tocou'
        time.sleep(2)
    return 'nao achei '+t
NUM="document.querySelector('.lt-num')?.textContent+' | '+document.querySelector('.lt-cap')?.textContent+' | limpo='+!!document.querySelector('#leitor.limpo')+' passo='+document.querySelector('#leitor').dataset.passo"
def tap(x,y): sh(f'input tap {x} {y}');time.sleep(1.2)
tenta('inicio',lambda:toca('.nav [data-v=inicio]'));time.sleep(1);tenta('menu',lambda:toca('[data-a=menu]'));time.sleep(.6);tenta('importa',lambda:toca('[data-v="acao:importa"]'));time.sleep(4);foto('e1-escolha')
r=acha('quatro-amores')
if r!='tocou': sh('input swipe 20 1200 800 1200 300');time.sleep(1);acha('Downloads');time.sleep(2);r=acha('quatro-amores')
diz('ESCOLHEU',r);time.sleep(6);foto('e2-qual');tenta('QUAL',lambda:js("document.querySelector('.pegal')?.innerText+' / '+document.querySelector('#toast').textContent"));tenta('guarda',lambda:toca('[data-a=squal]'));time.sleep(3);tenta('abre',lambda:toca('[data-a=lerarq]'));time.sleep(6);foto('e3-epub');tenta('EPUB',lambda:js(NUM))
tap(1000,1200);tap(1000,1200);tenta('EPUB VIROU 2',lambda:js(NUM));foto('e4-epub');tap(540,1200);tenta('ouvir',lambda:toca('[data-l=ouvir]'));time.sleep(7);tenta('VOZ',lambda:js("document.querySelector('.lt-voz').hidden+' '+document.querySelector('#toast').textContent"));tenta('TOCANDO',lambda:sh('dumpsys media.audio_flinger | grep -c "Standby: no"'));foto('e5-voz');tenta('para',lambda:toca('[data-l=vpara]'))
sh('input swipe 300 900 300 900 900');time.sleep(2);foto('e6-selecao');tenta('SELECAO',lambda:js("document.querySelector('.lt-sel').hidden"));tenta('cita',lambda:toca('[data-l=cita]'));time.sleep(1);tenta('CITOU',lambda:js("document.querySelector('#toast').textContent"));sh('input keyevent 4');time.sleep(2);tenta('VOLTAR DO LEITOR',lambda:js("(document.querySelector('.fc-topo h2')?.textContent)+' ate='+document.querySelector('#crate')?.value"));foto('e7-parei');tenta('guarda leitura',lambda:toca('[data-a=scrono]'));time.sleep(1)
ID=_re.search(r'_id=(\d+)',sh("content query --uri content://media/external/file --projection _id --where \"_display_name='peregrino.pdf'\""));diz('pdf id',ID and ID[1])
if ID: diz(sh(f'am start -a android.intent.action.VIEW -t application/pdf -d content://media/external/file/{ID[1]} --grant-read-uri-permission -n {P}/.Tela'))
time.sleep(9);tenta('ABRIR COM',lambda:js("document.querySelector('.painel')?.innerText.slice(0,90)+' / '+document.querySelector('#toast').textContent"));tenta('novo',lambda:poe('#qlv',''));tenta('guarda',lambda:toca('[data-a=squal]'));time.sleep(3);tenta('abre pdf',lambda:toca('[data-a=lerarq]'));time.sleep(8);foto('f1-pdf');tenta('PDF',lambda:js(NUM+"+' telas='+document.querySelectorAll('.lt-pg canvas').length"));tenta('texto',lambda:toca('[data-l=modo]'));time.sleep(4);foto('f2-texto');tenta('PDF TEXTO',lambda:js(NUM));tenta('letra',lambda:toca('[data-l=letra]'));time.sleep(.6);tenta('noite',lambda:toca('[data-l=pref][data-x=escuro]'));time.sleep(1);foto('f3-letra');sh('input keyevent 4');time.sleep(1);tenta('VOLTAR SO FECHA O PAINEL',lambda:js("!!document.querySelector('#leitor.on')+' '+!!document.querySelector('.lt-folha')"));tenta('sair',lambda:toca('[data-l=sair]'));time.sleep(1);tenta('descarta',lambda:toca('[data-a=xcrono]'));time.sleep(1)
sh('am force-stop '+P);time.sleep(1);abre();time.sleep(8);tenta('estante',lambda:toca('.nav [data-v=estante]'));time.sleep(1);tenta('ARQUIVOS DEPOIS DE REABRIR',lambda:js("document.querySelectorAll('.sarq').length"));tenta('conversas',lambda:toca('.nav [data-v=conversas]'));time.sleep(1);tenta('CITACAO',lambda:js("document.querySelector('.fala')?.innerText.slice(0,160)"))
tenta('inicio',lambda:toca('.nav [data-v=inicio]'));time.sleep(1)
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
