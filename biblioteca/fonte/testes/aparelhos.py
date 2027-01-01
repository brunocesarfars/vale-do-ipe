# A mesma pessoa no celular e no tablet: o arquivo e o ponto da leitura passam de um para o outro; a outra pessoa não recebe.
import json,subprocess,time,urllib.request,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8774','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}));banco=lambda:(json.load(op.open('http://127.0.0.1:5998/')) or {})['biblioteca']
n=[0,0];S='/tmp/v/'
def ok(t,c,x=''): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t,'' if c else str(x)[:400],flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    def cel(uid,q,w=390,h=844,novo=True):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1,has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile(r'^https://'),lambda r:r.abort())
        g=c.new_page();g.on('console',lambda m:'arquivo' in m.text and print('   CONSOLE',w,m.text));g.on('pageerror',lambda e:er.append(uid+': '+str(e)));g.goto('http://127.0.0.1:8774/?uid='+uid);g.wait_for_timeout(700)
        if g.locator(f'[data-a=eu][data-v={q}]').count(): t(g,f'[data-a=eu][data-v={q}]')
        if novo: t(g,'.faixa [data-a=conta]');g.fill('#cod','TESTE-1234');t(g,'[data-a=codigo]');g.wait_for_selector('text=Este celular está ligado')
        while g.locator('.fc-topo [data-a=fecha]').count(): t(g,'.fc-topo [data-a=fecha]')
        return g
    def t(g,s,i=0): g.locator(s).nth(i).click();g.wait_for_timeout(400)
    def espera(f,s=25):
        f0=time.time()
        while time.time()-f0<s:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.2)
        return False
    arqs=lambda g:g.evaluate("new Promise(r=>{const q=indexedDB.open('biblioteca-arquivos',1);q.onsuccess=()=>{const a=q.result.transaction('dados').objectStore('dados'),k=a.getAllKeys(),v=a.getAll();v.onsuccess=()=>r(Object.fromEntries(k.result.map((x,i)=>[x,v.result[i].size])))}})")
    def poe(g,nome,livro,antes=None):
        t(g,'[data-a=menu]')
        with g.expect_file_chooser() as fc: t(g,'[data-v="acao:importa"]')
        fc.value.set_files(nome);g.wait_for_selector('#qlv');g.select_option('#qlv',livro);antes and antes();t(g,'[data-a=squal]')
    def fecha(g):
        while g.locator('.fc-topo [data-a=fecha]').count(): t(g,'.fc-topo [data-a=fecha]')
    A=cel('B','bruno');F=cel('F','fran');A.set_default_timeout(15000)
    import os;ep='/tmp/livros/Os quatro amores.epub';tam=os.path.getsize(ep);poe(A,ep,'l02');ok('livro subiu',espera(lambda:banco()['pref']['bruno']['arq']['l02']['tam']==tam));A.wait_for_timeout(500);t(A,'[data-a=aba][data-v=livro]') if A.locator('[data-a=aba][data-v=livro]').count() else None;A.screenshot(path=S+'ap1.png');fecha(A)
    T=cel('B','bruno',1280,800,False);ok('tablet entra com a mesma conta, sem código',espera(lambda:T.evaluate("localStorage['biblioteca.v1.membro']")=='true'))
    ok('arquivo apareceu no tablet, inteiro',espera(lambda:arqs(T)=={'l02':tam}),arqs(T));T.wait_for_timeout(600);T.screenshot(path=S+'ap2-inicio.png')
    ok('a Fran não recebeu o arquivo nem a lista',arqs(F)=={} and 'quatro amores.epub' not in F.evaluate('JSON.stringify(localStorage)'))
    # le no celular e continua no tablet
    def abre(g): t(g,'.nav [data-v=estante]');t(g,'[data-a=abre][data-v=l02]');t(g,'[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(900)
    abre(A);t(A,'[data-l=sumario]');t(A,'.lt-toc button',4);A.wait_for_timeout(600);ca=A.inner_text('.lt-cap');t(A,'[data-l=sair]');A.wait_for_timeout(900);fecha(A);T.wait_for_timeout(800)
    abre(T);ok('tablet abre onde o celular parou',T.inner_text('.lt-cap')==ca and 'Capítulo 5' in ca,(ca,T.inner_text('.lt-cap')));T.screenshot(path=S+'ap3-leitor.png');t(T,'[data-l=sumario]');t(T,'.lt-toc button',6);T.wait_for_timeout(600);ct=T.inner_text('.lt-cap');t(T,'[data-l=sair]');T.wait_for_timeout(900);fecha(T);A.wait_for_timeout(800)
    abre(A);ok('e a volta: celular abre onde o tablet parou',A.inner_text('.lt-cap')==ct and ct!=ca,(ct,A.inner_text('.lt-cap')));t(A,'[data-l=sair]');A.wait_for_timeout(600);fecha(A)
    # do tablet para o celular, PDF maior que um pedaço
    g=open('/tmp/livros/grande.pdf','wb');d=open('/home/claude/vale-do-ipe/biblioteca/android/amostras/peregrino.pdf','rb').read();g.write(d+b'\n%'+os.urandom(3000000).replace(b'\n',b' ').replace(b'\r',b' ')+b'\n'+d[d.rfind(b'startxref'):]);g.close();tg=os.path.getsize('/tmp/livros/grande.pdf')
    poe(T,'/tmp/livros/grande.pdf','l05');ok('PDF de 3 MB do tablet chega ao celular',espera(lambda:arqs(A).get('l05')==tg,40),(tg,arqs(A)));fecha(T)
    # remover so daqui, baixar de novo, remover de todos
    def aba(g,l): fecha(g);t(g,'.nav [data-v=estante]');t(g,f'[data-a=abre][data-v={l}]');t(g,'.abas [data-v=livro]') if g.locator('.abas [data-v=livro]').count() else None
    aba(A,'l05');t(A,'[data-a=xarq]');t(A,'.fc-corpo button:has-text("Remover arquivo")');A.wait_for_timeout(4000);ok('remover daqui não mexe no tablet nem volta sozinho','l05' not in arqs(A) and 'l05' in arqs(T),(arqs(A),arqs(T)));A.screenshot(path=S+'ap4-baixar.png')
    t(A,'[data-a=baixaarq]:visible');ok('baixa de novo ao tocar',espera(lambda:arqs(A).get('l05')==tg));fecha(A)
    aba(T,'l05');t(T,'[data-a=xarqt]');t(T,'.fc-corpo button:has-text("Remover de todos")');ok('remover de todos tira do celular',espera(lambda:'l05' not in arqs(A)),arqs(A));x=banco()['pref']['bruno'];ok('e libera o espaço na nuvem','l05' not in x['arqDados'] and 'fora' in x['arq']['l05']);fecha(T)
    # troca de arquivo, sem internet no meio
    poe(A,'/tmp/livros/grande.pdf','l02',lambda:A.context.set_offline(True));A.wait_for_timeout(1500);A.context.set_offline(False);z=time.time();ok('arquivo trocado sem internet chega depois',espera(lambda:arqs(T).get('l02')==tg,45),(arqs(T),arqs(A),A.evaluate("[document.querySelector('.bola,.av')?.className,[...document.querySelectorAll('[data-passa]')].map(e=>e.textContent)+'',localStorage['biblioteca.v1.fila'],localStorage['biblioteca.v1.subindo.l02'],navigator.onLine]"),{k:list(v) for k,v in banco()['pref']['bruno']['arqDados'].items()},banco()['pref']['bruno']['arq']));print('levou',round(time.time()-z),'s');ok('versão antiga sai da nuvem',espera(lambda:len(banco()['pref']['bruno']['arqDados']['l02'])==1))
    fecha(A);T.set_viewport_size({'width':800,'height':1280})
    for i,(a,w) in enumerate([('inicio',0),('estante',0)]): t(T,f'.nav [data-v={a}]');T.screenshot(path=S+f'ap5-{a}.png')
    t(T,'[data-a=abre][data-v=l02]');T.screenshot(path=S+'ap6-livro.png');fecha(T)
    ok('sem erro de código',not er,er)
finally: srv.terminate();print('certos',n[0],'errados',n[1])
