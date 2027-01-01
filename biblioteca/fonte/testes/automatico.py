# Página, porcentagem e tempo marcados sozinhos ao ler no aplicativo; à mão no livro de papel.
import sys;sys.path.insert(0,'/home/claude/bib/testes')
from pega import pega
import json,subprocess,time,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8777','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
n=[0,0]
def ok(t,c,x=''): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t,'' if c else str(x)[:400],flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile('^https://'),lambda r:r.abort());g=c.new_page();g.set_default_timeout(9000);g.on('pageerror',lambda e:er.append(str(e)))
    g.add_init_script("{const o=Date.now.bind(Date);let d=+(sessionStorage.getItem('avanco')||0);Date.now=()=>o()+d;window.passa=s=>{d+=s*1000;sessionStorage.setItem('avanco',d)}}")
    g.goto('http://127.0.0.1:8777/');g.wait_for_timeout(600)
    t=lambda s:(g.locator(s+':visible').first.click(),g.wait_for_timeout(350))
    def base():
        g.wait_for_timeout(900);return json.loads(g.evaluate("localStorage['biblioteca.v1.base']||'{}'"))
    def sess():
        r=[]
        for d,v in base()['dias']['bruno'].items():
            if isinstance(v,dict): r+=list(v['s'].values())
        return r
    fl=lambda:g.inner_text('#folha') if g.locator('#folha.on, .painel').count() else ''
    def importa(nome,l):
        t('[data-a=menu]')
        with g.expect_file_chooser() as fc: t('[data-v="acao:importa"]')
        fc.value.set_files('/tmp/livros/'+nome);g.wait_for_selector('[data-v=qlv]');pega(g,'#qlv',l);t('[data-a=squal]');g.wait_for_timeout(500)
    def abre(): t('[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(900)
    def pdf(pg): g.evaluate("n=>document.querySelector('.lt-pdf').scrollTop=document.querySelectorAll('.lt-pg')[n-1].offsetTop",pg);g.wait_for_timeout(950)
    def sai():
        if g.locator('#leitor.limpo').count(): g.touchscreen.tap(195,400);g.wait_for_timeout(700)
        t('[data-l=sair]');g.wait_for_timeout(500)
    pag=lambda:g.input_value('#pagina')
    t('[data-a=eu][data-v=bruno]')
    while g.locator('.fc-topo [data-a=fecha]').count(): t('.fc-topo [data-a=fecha]')
    importa('O Peregrino.pdf','');L=[k for k,v in base()['casa']['livros'].items() if v['titulo']=='O Peregrino'][-1];print('   livro',L);P=lambda:base()['pessoal']['bruno'].get(L,{})
    abre()
    for i in range(2,7): g.evaluate('passa(40)');pdf(i)
    x=P();ok('página e porcentagem andam com o livro aberto',x.get('pagina')==6 and x.get('pct')==15 and x.get('status')=='lendo',x);sai()
    ok('fecha sem perguntar nada','Parei' not in fl() and not re.search(r'Marcar (a página )?\d+%?\?',fl()),fl()[:200]);ok('avisa o que marcou','Página 6 de 40' in g.inner_text('#toast') and '5 páginas em 3 min' in g.inner_text('#toast'),g.inner_text('#toast'));ok('tela do livro já mostra',pag()=='6');g.screenshot(path='/tmp/v/au1.png');s=sess();ok('uma sessão só, com páginas e minutos',len(s)==1 and s[0]['p']==5 and s[0]['min']==3,s)
    abre();pdf(35);sai();ok('salto pergunta antes de marcar','Marcar a página 35?' in fl() and 'página 6' in fl(),fl()[:300]);g.screenshot(path='/tmp/v/au2.png');t('[data-a=nao]');ok('deixar como está não muda',P()['pagina']==6 and pag()=='6',P())
    abre();pdf(20)
    for i in range(21,25): g.evaluate('passa(30)');pdf(i)
    ok('quem salta e segue lendo passa a contar',P()['pagina']==24,P());sai();ok('sem contar o pedaço pulado',sum(y.get('p',0) for y in sess())<=5+18,sess())
    # livro de papel
    g.evaluate('passa(60)');g.fill('#pagina','30');g.press('#pagina','Enter');g.wait_for_timeout(400);abre();ok('depois do papel, o arquivo abre na página marcada',g.inner_text('.lt-num')=='30 de 40' and 'página 30' in g.inner_text('#toast'),(g.inner_text('.lt-num'),g.inner_text('#toast')));g.evaluate('passa(40)');pdf(31);pdf(32);g.wait_for_timeout(2200);ok('e continua sozinho dali',P()['pagina']==32,P())
    g.reload();g.wait_for_timeout(900);ok('fechar o aplicativo no meio não perde nada',P()['pagina']==32 and g.locator('.mini').count()==0,P())
    t('.nav [data-v=estante]');t(f'[data-a=abre][data-v={L}]');g.evaluate('passa(60)');g.fill('#pagina','28');g.press('#pagina','Enter');g.wait_for_timeout(400);ok('corrigir para trás à mão vale',P()['pagina']==28);abre();ok('e reabre ali',g.inner_text('.lt-num')=='28 de 40',g.inner_text('.lt-num'))
    for i in range(29,41): g.evaluate('passa(30)');pdf(i)
    g.evaluate("(()=>{const q=document.querySelector('.lt-pdf');q.scrollTop=q.scrollHeight})()");g.wait_for_timeout(1000);sai();ok('no fim pergunta se terminou','Terminou o livro?' in fl(),fl()[:200]);t('[data-a=sim]');g.wait_for_timeout(500);ok('e marca como lido',P().get('status')=='lido',P())
    while g.locator('[data-a=fecha]:visible').count(): t('[data-a=fecha]')
    # epub, livro com total de páginas do livro impresso
    importa('Os quatro amores.epub','l02');abre()
    for _ in range(6): g.evaluate('passa(40)');g.touchscreen.tap(360,400);g.wait_for_timeout(950)
    g.wait_for_timeout(1500);print('   ',g.inner_text('.lt-num'));x=base()['pessoal']['bruno'].get('l02',{});ok('ebook marca a página do livro impresso',x.get('pagina',0)>1 and x.get('pct',0)>=1,x);sai();ok('ebook fecha sem perguntar',not re.search(r'Marcar (a página )?\d+%?\?',fl()),fl()[:200])
    t('[data-a=crono]') if g.locator('[data-a=crono]:visible').count() else None;ok('cronômetro do livro de papel continua',g.locator('[data-a=parei]').count()==1);t('[data-a=parei]');g.fill('#crate','60');t('[data-a=scrono]');ok('e marca à mão',base()['pessoal']['bruno']['l02']['pagina']==60)
    ok('sem erro de código',not er,er)
finally: srv.terminate();print('certos',n[0],'errados',n[1])
