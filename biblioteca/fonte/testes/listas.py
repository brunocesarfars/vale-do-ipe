# Lista do ano de cada um, quem adicionou, escuta que religa e audiobook em arquivo.
import json,subprocess,time,urllib.request,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8791','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}));banco=lambda:(json.load(op.open('http://127.0.0.1:5998/')) or {})['biblioteca']
FALSO="""window.YT={Player:function(id,o){const e=document.getElementById(id),p=this,L=o.playerVars.list?['a','b','c','d']:null;window.__o=o;e.outerHTML='<iframe id="'+id+'"></iframe>';let t=o.playerVars.start||0,i=o.playerVars.index||0,st=-1,r=1;const ev=n=>{st=n;o.events.onStateChange({data:n})};window.__p=p;
setInterval(()=>{if(st===1)t=Math.min(3600,t+r*(window.__rapido||1))},1000);Object.assign(p,{playVideo(){ev(1)},pauseVideo(){ev(2)},seekTo(x){t=x},getCurrentTime:()=>t,getDuration:()=>3600,setPlaybackRate(x){r=x;window.__vel=x},getPlaylist:()=>L,getPlaylistIndex:()=>L?i:-1,nextVideo(){i++;t=0;ev(1)},previousVideo(){i--;t=0;ev(1)},loadPlaylist(x){st=-1;setTimeout(()=>{i=x.index;t=x.startSeconds;ev(1)},300)},getVideoData:()=>({title:'Audiobook de teste'}),destroy(){window.__fim=1}});
setTimeout(()=>window.__erro?o.events.onError({data:window.__erro}):o.events.onReady({}),200)}};onYouTubeIframeAPIReady()"""
n=[0,0];S='/tmp/v/'
def ok(t,c,x=''): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t,'' if c else str(x)[:400],flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    def cel(uid,q,w=390,h=844):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile('^https://'),lambda r:r.fulfill(body=FALSO,content_type='text/javascript') if 'iframe_api' in r.request.url else r.abort());g=c.new_page();g.set_default_timeout(9000);g.on('pageerror',lambda e:er.append(str(e)));g.add_init_script("{const o=Date.now.bind(Date);let d=0;Date.now=()=>o()+d;window.passa=s=>{d+=s*1000}}")
        g.goto('http://127.0.0.1:8791/?uid='+uid);g.wait_for_timeout(900);t(g,f'[data-a=eu][data-v={q}]') if g.locator('[data-a=eu]:visible').count() else None
        if g.locator('.faixa [data-a=conta]').count(): t(g,'.faixa [data-a=conta]');g.fill('#cod','TESTE-1234');t(g,'[data-a=codigo]');g.wait_for_selector('text=Este celular está ligado')
        fecha(g);return g
    def t(g,s,i=0): g.locator(s+':visible').nth(i).click();g.wait_for_timeout(350)
    def fecha(g):
        while g.locator('.fc-topo [data-a=fecha]:visible').count(): t(g,'.fc-topo [data-a=fecha]')
    def livro(g,l): fecha(g);t(g,'.nav [data-v=estante]');t(g,'[data-a=estv][data-v=""]');t(g,f'[data-a=abre][data-v={l}]')
    import wave,struct,math,os;os.makedirs('/tmp/au',exist_ok=True)
    for k,sg in (('2 - dois',40),('10 - dez',30),('1 - um',90)):
        w=wave.open(f'/tmp/au/{k}.wav','wb');w.setnchannels(1);w.setsampwidth(1);w.setframerate(8000);w.writeframes(bytes(128+int(20*math.sin(i/8)) for i in range(8000*sg)));w.close()
    A=cel('B','bruno');B=cel('F','fran');T=cel('B','bruno',800,1180);tx=lambda g,s='main':re.sub(r'\s+',' ',g.inner_text(s));espera=lambda f,s=9000:next((1 for _ in range(s//150) if f() or time.sleep(.15)),0)
    # lista do ano
    t(A,'.nav [data-v=inicio]');ok('ninguém começa com 24','de 24' not in tx(A) and 'lista ainda vazia' in tx(A,'.meta'),tx(A,'.meta'));t(A,'.meta');ok('o cartão leva à lista','Quais livros você quer ler em 2027' in tx(A));A.screenshot(path=S+'l1.png')
    t(A,'[data-a=montalista]');
    for l in('l05','l02','l09'): A.locator(f'#escolhe [data-a=ee][data-v="{l}"]').first.click()
    A.wait_for_timeout(300);A.screenshot(path=S+'l2.png');t(A,'[data-a=eusa]');A.wait_for_timeout(500);ok('lista com 3','0 de 3 lidos' in tx(A) and A.locator('.lan li').count()==3,tx(A));A.screenshot(path=S+'l3.png')
    an=lambda p:{k:v['anos']['2027'] for k,v in (banco().get('pessoal',{}).get(p) or {}).items() if 'anos' in v};ok('no banco, só na dele',espera(lambda:an('bruno')=={'l05':1,'l02':2,'l09':3}) and an('fran')=={},an('bruno'))
    t(A,'[data-a=lsobe][data-v=l09]');ok('muda a ordem',espera(lambda:an('bruno')=={'l05':1,'l09':2,'l02':3}),an('bruno'));t(A,'[data-a=ltira][data-v=l05]');ok('tira da lista sem tirar da estante',espera(lambda:an('bruno')=={'l09':1,'l02':2}) and 'l05' in banco()['casa']['livros'],an('bruno'))
    t(B,'.nav [data-v=estante]');t(B,'[data-a=estv][data-v=ano]');ok('a lista da Fran segue vazia','Quais livros' in tx(B));t(B,'[data-a=listade][data-v=bruno]');ok('ela vê a dele sem poder mexer',B.locator('.lan li').count()==2 and not B.locator('[data-a=ltira]').count());B.screenshot(path=S+'l4.png');t(B,'[data-a=lpoe][data-v=l09]');ok('e copia um para a dela',espera(lambda:an('fran')=={'l09':1}) and len(an('bruno'))==2)
    ok('tablet do Bruno mostra a mesma lista',espera(lambda:'0 de 2 lidos' in (t(T,'.nav [data-v=inicio]') or tx(T,'.meta'))));t(T,'.meta');T.screenshot(path=S+'l5.png')
    # quem adicionou
    t(B,'[data-a=estv][data-v=""]');t(B,'[data-a=add]');t(B,'[data-a=manual]');B.wait_for_timeout(300)
    B.screenshot(path=S+'l6.png')
    B.fill('#et','Livro da Fran');B.fill('#ea','Autora X');B.check('#eano');t(B,'[data-a=salvalivro]');B.wait_for_timeout(700);novo=[k for k,v in banco()['casa']['livros'].items() if v['titulo']=='Livro da Fran'];ok('guarda quem pôs e entra na lista dela',novo and banco()['casa']['livros'][novo[0]]['por']=='fran' and an('fran').get(novo[0])==2,an('fran'))
    fecha(A);t(A,'.nav [data-v=inicio]');ok('o Bruno é avisado',espera(lambda:'Fran pôs Livro da Fran na estante' in tx(A)),tx(A)[:400]);A.screenshot(path=S+'l7.png');t(A,'[data-a=vernovo]');ok('a ficha diz quem adicionou','Adicionado pela Fran' in tx(A,'.fc-corpo'));A.screenshot(path=S+'l8.png');fecha(A);t(A,'.nav [data-v=inicio]');ok('o aviso sai depois de ver',not A.locator('[data-a=vernovo]').count())
    t(A,'.nav [data-v=estante]');t(A,'[data-a=estv][data-v=""]');ok('a estante mostra quem pôs','Fran pôs na estante' in tx(A));A.screenshot(path=S+'l9.png')
    # link do YouTube chega aos outros aparelhos, o ponto só nos dele
    livro(A,'l05');t(A,'[data-a=poeaudio]');A.fill('#ytl','https://youtu.be/M7lc1UVf-VE?t=65');t(A,'[data-a=guardaaudio]');livro(T,'l05');ok('tablet recebe o link e o ponto',espera(lambda:T.locator('.aud').count() and 'Continuar ouvindo' in tx(T,'.aud') and '1:05' in tx(T,'.aud')));livro(B,'l05');ok('a Fran recebe o link com o progresso dela',espera(lambda:B.locator('.aud').count()) and 'Continuar ouvindo' not in tx(B,'.aud'),tx(B,'.fc-corpo')[:300])
    # banco recusa por um tempo: antes o aparelho ficava surdo até reabrir
    volta=lambda g:g.evaluate("()=>{const d=v=>Object.defineProperty(document,'hidden',{value:v,configurable:true});d(true);document.dispatchEvent(new Event('visibilitychange'));passa(30);d(false);document.dispatchEvent(new Event('visibilitychange'))}")
    fecha(T);op.open('http://127.0.0.1:5998/fecha').read();volta(T);T.wait_for_timeout(2500);op.open('http://127.0.0.1:5998/abre').read();livro(A,'l04');t(A,'[data-a=poeaudio]');A.fill('#ytl','https://youtu.be/AAAAAAAAAAA');t(A,'[data-a=guardaaudio]');livro(T,'l04');ok('a escuta religa sozinha',espera(lambda:T.locator('.aud').count(),25000),tx(T,'.fc-corpo')[:200])

    # arquivo
    W=lambda *k:[f'/tmp/au/{x}.wav' for x in k]
    def poe(g,fs):
        with g.expect_file_chooser() as c: g.locator('[data-a=pegaaudio]:visible').click()
        c.value.set_files(fs);g.wait_for_timeout(1500)
    fecha(T);livro(A,'l02');t(A,'[data-a=poeaudio]');A.screenshot(path=S+'l10.png');open('/tmp/au/x.txt','w').write('a');poe(A,['/tmp/au/x.txt']);ok('recusa o que não é áudio','não é de áudio' in tx(A,'.fc-corpo'));poe(A,W('10 - dez','2 - dois','1 - um'));ok('três arquivos viram três partes',banco()['casa']['livros']['l02']['audio'].get('n')==3,banco()['casa']['livros']['l02'].get('audio'))
    t(A,'[data-a=ouve]');A.wait_for_timeout(2500);x=tx(A,'#ouvir');ok('toca do aparelho, em ordem natural','Parte 1 de 3' in x and '1 - um' in x and A.get_attribute('#ovtoca','aria-label')=='Pausar',x);ok('anda de verdade',A.evaluate("document.querySelector('#ouvir audio').currentTime")>1);A.screenshot(path=S+'l11.png')
    t(A,'[data-a=ovpula][data-v="30"]');t(A,'[data-a=ovpula][data-v="30"]');A.wait_for_timeout(400);s0=A.evaluate("document.querySelector('#ouvir audio').currentTime");ok('avança 30 duas vezes',61<s0<68,s0);t(A,'[data-a=ovvel]');ok('velocidade no arquivo',A.evaluate("document.querySelector('#ouvir audio').playbackRate")==1.25);t(A,'[data-a=ovpula][data-v="30"]');A.wait_for_timeout(2500);x=tx(A,'#ouvir');ok('emenda na parte seguinte','Parte 2 de 3' in x and '2 - dois' in x and A.get_attribute('#ovtoca','aria-label')=='Pausar',x);ok('e guarda a velocidade',A.evaluate("document.querySelector('#ouvir audio').playbackRate")==1.25)
    t(A,'[data-a=ovsai]');t(A,'[data-a=nao]') if A.locator('[data-a=nao]:visible').count() else None;a=banco()['pessoal']['bruno']['l02']['aud'];ok('ponto do arquivo na nuvem',a['i']==1 and a['n']==3 and a['k'].startswith('arq/'),a)
    livro(T,'l02');ok('no tablet avisa que falta o arquivo','O arquivo está em outro aparelho' in tx(T,'.aud') and not T.locator('.aud [data-a=ouve]').count(),tx(T,'.aud'));t(T,'.aud [data-a=poeaudio]');T.screenshot(path=S+'l12.png');poe(T,W('1 - um','2 - dois','10 - dez'));t(T,'[data-a=ouve]');T.wait_for_timeout(1800);x=tx(T,'#ouvir');ok('escolhe lá e continua do mesmo ponto','Parte 2 de 3' in x and T.evaluate("document.querySelector('#ouvir audio').currentTime")>=a['s']-1,(x,a));T.screenshot(path=S+'l13.png');t(T,'[data-a=ovsai]');fecha(T)
    A.reload();A.wait_for_timeout(1200);livro(A,'l02');ok('o arquivo continua depois de fechar o aplicativo',A.locator('.aud [data-a=ouve]').count()==1);t(A,'.aud [data-a=poeaudio]');t(A,'[data-a=tiraaudio]');t(A,'[data-a=sim]');A.wait_for_timeout(500);ok('tirar apaga a cópia',A.evaluate("new Promise(o=>{const r=indexedDB.open('biblioteca-audios');r.onsuccess=()=>{const q=r.result.transaction('partes').objectStore('partes').count();q.onsuccess=()=>o(q.result)}})")==0)
    ok('sem rolagem lateral',A.evaluate('document.documentElement.scrollWidth')<=390);ok('sem erro de página',not er,er)
finally: srv.terminate();print('certos',n[0],'errados',n[1])
