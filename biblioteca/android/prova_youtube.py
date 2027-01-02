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
for v in ['xXjatimIIWE','b6NzCQ2BhEs']:
    sh("am start -n "+P+"/.Tela -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'https://youtu.be/"+v+"'");time.sleep(6);tenta('livro',lambda:toca('#escolhe [data-a=ee][data-v=l05]'));time.sleep(2);tenta('ouvir',lambda:toca('#folha [data-a=ouve]'))
    for k in range(4):
        time.sleep(12);tenta('QUADRO',quadro);tenta('TELA',lambda:js("[document.querySelector('#overro')?.textContent,document.querySelector('#ova')?.textContent,document.querySelector('#ovtoca')?.ariaLabel].join('|')"));foto('yt-%s-%d'%(v,k))
        if k==1: sh('input tap 540 590')
    tenta('sai',lambda:toca('[data-a=ovsai]'));time.sleep(2);tenta('nao',lambda:toca('[data-a=nao]'));time.sleep(1)
