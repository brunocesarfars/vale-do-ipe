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
tenta('escolhe Bruno',lambda:toca('[data-a=eu][data-v=bruno]'));time.sleep(2);sh('input keyevent 4');time.sleep(2)
F="const F=v=>{const o=[];for(const k of ['corePriceDisplay_desktop','corePrice_','corePriceDisplay_mobile','priceToPay','apex-pricetopay','buyingPrice','twister-plus-buying','\\\"price\\\"','a-offscreen','tmm-grid','kindle','slot-price']){const i=v.indexOf(k);o.push(k+' @'+i+': '+(i<0?'':v.slice(i,i+1200).replace(/<[^>]*>/g,' ').replace(/\\s+/g,' ').slice(0,260)))}return o.join('\\n')}"
tenta('Amazon trechos',lambda:js("(()=>{"+F+";return new Promise(ok=>{const a=window.__nativo;window.__nativo=(i,v,e)=>{if(i!=='zz')return a(i,v,e);window.__nativo=a;ok(e?'ERRO '+e:F(v))};Nativo.ler('zz','https://www.amazon.com.br/dp/6556894389')})})()"))
for u in ['https://www.amazon.com.br/dp/6556894389','https://www.amazon.com.br/dp/8578276280']:
    tenta('abre livro',lambda:toca('[data-v=l01][data-a=abre]'));time.sleep(1)
    tenta('cola link',lambda:js("(()=>{const e=document.querySelector('#link');e.value='"+u+"';e.dispatchEvent(new Event('input',{bubbles:true}));return 'ok'})()"));time.sleep(25)
    tenta('preco no app',lambda:js("document.querySelector('#preco').value+' | '+document.querySelector('#link').closest('section,div').innerText.slice(0,300)"));foto('preco-'+u[-10:]);sh('input keyevent 4');time.sleep(2)
r=adb('logcat','-d').decode(errors='replace').splitlines();diz('--- falhas do aplicativo');[diz(x[:260]) for x in r if ('FATAL' in x or 'Process: '+P in x or 'Uncaught' in x or ('Killing' in x and P in x) or ('ANR' in x and P in x))][:30]
