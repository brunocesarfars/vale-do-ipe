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
toca=lambda s:js(f"(()=>{{const e=document.querySelector(`{s}`);if(!e)return 'nao achei';e.click();return 'ok'}})()")

def quadro():
    pid=sh('pidof '+P).split()[0];adb('forward','tcp:9333',f'localabstract:webview_devtools_remote_{pid}')
    L=json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=15));t=[x for x in L if x['type']=='page'][0];diz('alvos',[(x['type'],x['url'][:60]) for x in L])
    w=websocket.create_connection(t['webSocketDebuggerUrl'],timeout=30,suppress_origin=True);n=[0]
    def c(m,**p):
        n[0]+=1;w.send(json.dumps({'id':n[0],'method':m,'params':p}))
        while True:
            r=json.loads(w.recv())
            if r.get('id')==n[0]: return r.get('result',r)
    T=c('Page.getFrameTree')['frameTree'].get('childFrames',[]);o=[]
    for f in T:
        f=f['frame'];x=c('Page.createIsolatedWorld',frameId=f['id'])
        e="JSON.stringify({ref:document.referrer,loc:location.href.slice(0,300),txt:document.body.innerText.slice(0,500),cls:document.querySelector('#movie_player,.html5-video-player')?.className.slice(0,300),v:(v=>v&&[v.readyState,v.networkState,v.currentTime,v.paused,v.error&&v.error.message])(document.querySelector('video'))})"
        o.append(c('Runtime.evaluate',expression=e,contextId=x.get('executionContextId'),returnByValue=True) if 'executionContextId' in x else x)
    w.close();return json.dumps(o,ensure_ascii=False)[:2500]
diz(subprocess.run(['adb','install','-r','app/build/outputs/apk/debug/app-debug.apk'],capture_output=True,timeout=180).stdout.decode());adb('logcat','-c')

sh('am start -n '+P+'/.Tela');time.sleep(20);tenta('eu',lambda:toca('[data-a=eu][data-v=bruno]'));time.sleep(3)
poe="""(async()=>{const n=8000*240,b=new ArrayBuffer(44+n),v=new DataView(b),w=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);for(let i=0;i<n;i++)v.setUint8(44+i,128+20*Math.sin(i/8));
const d=await new Promise(o=>{const r=indexedDB.open('biblioteca-audios',1);r.onupgradeneeded=()=>{r.result.createObjectStore('info');r.result.createObjectStore('partes')};r.onsuccess=()=>o(r.result)});await new Promise(o=>{const t=d.transaction(['info','partes'],'readwrite');t.objectStore('partes').put(new Blob([b],{type:'audio/wav'}),'l05/0');t.objectStore('info').put({k:'z1',tam:n,partes:[{nome:'teste.wav',tam:n}]},'l05');t.oncomplete=o});
const K='biblioteca.v1.base',s=JSON.parse(localStorage.getItem(K));s.casa.livros.l05.audio={arq:'z1',titulo:'teste.wav',n:1};window.addEventListener('pagehide',()=>localStorage.setItem(K,JSON.stringify(s)));localStorage.setItem(K,JSON.stringify(s));setTimeout(()=>location.reload(),300);return 'posto'})()"""
mid=lambda:sh("dumpsys media_session | grep -A14 'Biblioteca com.brunoces' | grep -iE 'state=|description' | head -3")
pt=lambda:js("document.querySelector('#ova')?.textContent+' '+document.visibilityState+' '+document.querySelector('#ovtoca')?.ariaLabel")
for q in('.nav [data-v=estante]','[data-a=abre][data-v=l05]','[data-a=st][data-v=lendo]','.fc-topo [data-a=fecha]'): tenta(q,lambda:toca(q));time.sleep(1.5)
tenta('ARQUIVO DE AUDIO',lambda:js(poe));time.sleep(9);tenta('estante',lambda:toca('.nav [data-v=estante]'));time.sleep(1);tenta('livro',lambda:toca('[data-a=abre][data-v=l05]'));time.sleep(1);tenta('ouve',lambda:toca('#folha [data-a=ouve]'));time.sleep(5);foto('a1-arquivo');tenta('TOCANDO ARQUIVO',pt);diz('SESSAO',mid())

def passo(n,f):
    a=time.time();r=f();time.sleep(4);tenta(n+' %.1fs %s'%(time.time()-a-4,r),pt)
for onde in ('TELA ACESA','TELA APAGADA'):
    if onde=='TELA APAGADA': sh('input keyevent KEYCODE_HOME');time.sleep(2);sh('input keyevent KEYCODE_POWER');time.sleep(8)
    diz('---',onde);tenta('antes',pt)
    passo('sessao pausa',lambda:sh('cmd media_session dispatch pause'));passo('sessao toca',lambda:sh('cmd media_session dispatch play'));passo('sessao avanca',lambda:sh('cmd media_session dispatch next'))
    passo('tecla pausa',lambda:sh('input keyevent KEYCODE_MEDIA_PAUSE'));passo('tecla toca',lambda:sh('input keyevent KEYCODE_MEDIA_PLAY'));passo('tecla play/pause',lambda:sh('input keyevent KEYCODE_MEDIA_PLAY_PAUSE'));passo('tecla play/pause',lambda:sh('input keyevent KEYCODE_MEDIA_PLAY_PAUSE'))
diz(sh("dumpsys media_session | head -60"));diz(adb('logcat','-d','-s','Biblioteca:*','MediaSessionService:*').decode(errors='replace')[-4000:])
