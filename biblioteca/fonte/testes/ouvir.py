# Audiobook do YouTube com um player de mentira: link, ponto, tempo, página sugerida, notas, playlist e erros.
import json,subprocess,time,urllib.request,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8779','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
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
        g.goto('http://127.0.0.1:8779/?uid='+uid);g.wait_for_timeout(700);t(g,f'[data-a=eu][data-v={q}]')
        if g.locator('.faixa [data-a=conta]').count(): t(g,'.faixa [data-a=conta]');g.fill('#cod','TESTE-1234');t(g,'[data-a=codigo]');g.wait_for_selector('text=Este celular está ligado')
        fecha(g);return g
    def t(g,s,i=0): g.locator(s+':visible').nth(i).click();g.wait_for_timeout(350)
    def fecha(g):
        while g.locator('.fc-topo [data-a=fecha]:visible').count(): t(g,'.fc-topo [data-a=fecha]')
    def livro(g,l): fecha(g);t(g,'.nav [data-v=estante]');t(g,f'[data-a=abre][data-v={l}]')
    A=cel('B','bruno');B=cel('F','fran')
    livro(A,'l05');t(A,'[data-a=poeaudio]');A.fill('#ytl','https://vimeo.com/123');t(A,'[data-a=guardaaudio]');ok('recusa link que não é do YouTube','Não reconheci' in A.inner_text('#folha'));A.screenshot(path=S+'ov1.png');A.fill('#ytl','olha esse https://youtu.be/M7lc1UVf-VE?si=xyz&t=1m5s');t(A,'[data-a=guardaaudio]');ok('link guardado','Continuar ouvindo' in A.inner_text('.aud') and '1:05' in A.inner_text('.aud'),A.inner_text('.fc-corpo')[:300])
    livro(B,'l05');ok('a Fran vê o audiobook, do começo dela','Ouvir' in B.inner_text('.aud') and '1:05' in B.inner_text('.aud') and 'Bruno parou' in B.inner_text('.aud'),B.inner_text('.aud'))
    t(A,'[data-a=ouve]');A.wait_for_timeout(1500);ok('começa no ponto do link',A.evaluate('__o.playerVars.start')==65 and A.evaluate('__o.videoId')=='M7lc1UVf-VE');ok('mostra título e botão de pausa','Audiobook de teste' in A.inner_text('#ovtit') and A.get_attribute('#ovtoca','aria-label')=='Pausar');A.screenshot(path=S+'ov2.png');ok('sem rolagem lateral',A.evaluate("document.querySelector('#ouvir').scrollWidth")<=390)
    t(A,'[data-a=ovvel]');ok('velocidade',A.evaluate('__vel')==1.25);a=A.evaluate('__p.getCurrentTime()');t(A,'[data-a=ovpula][data-v="-15"]');ok('volta 15 segundos',A.evaluate('__p.getCurrentTime()')<a-10)
    A.evaluate('__rapido=20')
    for _ in range(40): A.evaluate('passa(2)');A.wait_for_timeout(1000) if _<36 else None
    t(A,'[data-a=ovnota]');A.fill('#ovtexto','Trecho bonito do áudio');t(A,'[data-a=ovguarda]');t(A,'[data-a=ovsai]');x=A.inner_text('#folha');ok('sugere a página aproximada','Marcar perto da página' in x and 'aproximada' in x,x[:300]);A.screenshot(path=S+'ov3.png');pg=int(re.search(r'perto da página (\d+)',x)[1]);t(A,'[data-a=sim]');A.wait_for_timeout(700);d=banco();m=d['pessoal']['bruno']['l05'];ok('página confirmada e ponto guardado',m['pagina']==pg and m['aud']['s']>500 and m['aud']['d']==3600,m);ok('tempo ouvido entra nos números',any(isinstance(v,dict) and any(s.get('a')==1 and s['min']>=1 for s in v['s'].values()) for v in d['dias']['bruno'].values()),d['dias']);ok('player destruído ao sair',A.evaluate('window.__fim')==1)
    t(A,'.abas [data-v=conversa]');ok('nota com o minuto do áudio','Ouvir este trecho' in A.inner_text('.fc-corpo'));t(A,'[data-a=ouve]');A.wait_for_timeout(900);s0=next(iter(banco()['notas']['bruno']['l05'].values()))['aud']['s'];ok('e toca daquele ponto',abs(A.evaluate('__o.playerVars.start')-s0)<2);A.go_back();A.wait_for_timeout(500);ok('voltar do Android fecha só o player',not A.locator('#ouvir.on').count() and A.locator('.painel').count()==1)
    # aba escondida pausa
    livro(A,'l05');t(A,'[data-a=ouve]');A.wait_for_timeout(1200);A.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))");A.wait_for_timeout(300);ok('sair do aplicativo pausa',A.get_attribute('#ovtoca','aria-label')=='Tocar');A.evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true})");t(A,'[data-a=ovsai]');t(A,'[data-a=nao]') if A.locator('[data-a=nao]:visible').count() else None
    fecha(A);t(A,'.nav [data-v=inicio]');ok('início oferece continuar ouvindo',A.locator('.heroi [data-a=ouve]').count()>=1);A.screenshot(path=S+'ov4.png')
    # playlist
    livro(B,'l04');t(B,'[data-a=poeaudio]');B.fill('#ytl','https://www.youtube.com/playlist?list=PLabcdefghijklmnop');t(B,'[data-a=guardaaudio]');t(B,'[data-a=ouve]');B.wait_for_timeout(1500);ok('playlist mostra as partes','Parte 1 de 4' in B.inner_text('#ovpartes'),B.inner_text('#ouvir'));t(B,'[data-a=ovparte][data-v="1"]');B.wait_for_timeout(1200);ok('próxima parte','Parte 2 de 4' in B.inner_text('#ovpartes'));B.evaluate('passa(2)');B.wait_for_timeout(1500);t(B,'[data-a=ovsai]');ok('guarda a parte','parte 2 de 4' in B.inner_text('.aud'),B.inner_text('.aud'));t(B,'[data-a=ouve]');B.wait_for_timeout(1200);ok('reabre na parte certa e tocando','Parte 2 de 4' in B.inner_text('#ovpartes') and B.get_attribute('#ovtoca','aria-label')=='Pausar');t(B,'[data-a=ovsai]')
    B.evaluate('__erro=150');t(B,'[data-a=ouve]');B.wait_for_timeout(700);ok('vídeo bloqueado explica','não deixou tocar este vídeo' in B.inner_text('#overro'),B.inner_text('#overro'));B.screenshot(path=S+'ov5.png');t(B,'[data-a=ovsai]')
    t(B,'[data-a=poeaudio]');t(B,'[data-a=tiraaudio]');t(B,'[data-a=sim]');ok('tirar o audiobook',B.locator('.aud').count()==0 and 'audio' not in banco()['casa']['livros']['l04'])
    A.set_viewport_size({'width':1280,'height':800});livro(A,'l05');t(A,'[data-a=ouve]');A.wait_for_timeout(1200);A.screenshot(path=S+'ov6.png');bb=A.locator('#ovtoca').bounding_box();ok('no tablet o botão de tocar cabe na tela',bb['y']+bb['height']<800,bb)
    ok('sem erro de código',not er,er)
finally: srv.terminate();print('certos',n[0],'errados',n[1])
