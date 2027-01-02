# PDF com mais páginas do que o cadastro: a contagem segue o PDF.
import sys;sys.path.insert(0,'/home/claude/bib/testes')
from pega import pega
import json,subprocess,time,re
from playwright.sync_api import sync_playwright
from reportlab.pdfgen import canvas
c=canvas.Canvas('/tmp/livros/prodigo173.pdf',pagesize=(420,620));c.setTitle('O Deus Pródigo');c.setAuthor('Timothy Keller')
for i in range(173):
    c.setFont('Helvetica',13)
    for k in range(24): c.drawString(40,570-k*22,f'Página {i+1}, linha {k+1} de texto para a leitura de teste.')
    c.showPage()
c.save()
srv=subprocess.Popen(['python3','-m','http.server','8778','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
n=[0,0]
def ok(t,c,x=''): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t,'' if c else str(x)[:400],flush=True)
VELHO='--velho' in sys.argv
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    c=b.new_context(viewport={'width':1280,'height':800},has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile('^https://'),lambda r:r.abort());g=c.new_page();g.set_default_timeout(9000);g.on('pageerror',lambda e:er.append(str(e)))
    g.add_init_script("{const o=Date.now.bind(Date);let d=+(sessionStorage.getItem('avanco')||0);Date.now=()=>o()+d;window.passa=s=>{d+=s*1000;sessionStorage.setItem('avanco',d)}}")
    U='http://127.0.0.1:8778/';g.goto(U);g.wait_for_timeout(600);t=lambda s:(g.locator(s+':visible').first.click(),g.wait_for_timeout(350))
    def base(): g.wait_for_timeout(1000);return json.loads(g.evaluate("localStorage['biblioteca.v1.base']||'{}'"))
    P=lambda:base()['pessoal']['bruno']['l06']
    def fecha():
        while g.locator('.fc-topo [data-a=fecha]:visible').count(): t('.fc-topo [data-a=fecha]')
    def pdf(pg): g.evaluate("n=>document.querySelector('.lt-pdf').scrollTop=document.querySelectorAll('.lt-pg')[n-1].offsetTop",pg);g.wait_for_timeout(850)
    def abre(): t('[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(900)
    def sai():
        if g.locator('#leitor.limpo').count(): g.touchscreen.tap(640,400);g.wait_for_timeout(700)
        t('[data-l=sair]');g.wait_for_timeout(500)
    t('[data-a=eu][data-v=bruno]');fecha();t('.nav [data-v=estante]');t('[data-a=abre][data-v=l06]');g.fill('#pagina','12');g.press('#pagina','Enter');g.wait_for_timeout(500)
    t('.abas [data-v=conversa]');g.fill('#ntexto','nota de antes');g.fill('#npag','12');t('[data-a=addnota]');fecha()
    t('[data-a=menu]')
    with g.expect_file_chooser() as fc: t('[data-v="acao:importa"]')
    fc.value.set_files('/tmp/livros/prodigo173.pdf');g.wait_for_selector('[data-v=qlv]');pega(g,'#qlv','l06');t('[data-a=squal]');g.wait_for_timeout(900)
    if not VELHO:
        x=base();l=x['casa']['livros']['l06'];ok('o total passa a ser o do PDF',l['paginas']==173 and '48 para 173' in g.inner_text('#toast'),(l,g.inner_text('#toast')));ok('a marcação antiga é convertida',x['pessoal']['bruno']['l06']['pagina']==43,x['pessoal']['bruno']['l06']);ok('e a página das notas também',[y['pagina'] for y in x['notas']['bruno']['l06'].values()]==[43])
    abre();n0=g.inner_text('.lt-num');print('   abriu em',n0)
    pdf(44);
    for i in(45,46,47): g.evaluate('passa(40)');pdf(i)
    g.wait_for_timeout(1500);pdf(45);sai();print('   ',P()['pagina'],P().get('pct'),g.input_value('#pagina') if g.locator('#pagina').count() else g.inner_text('#folha')[:80])
    if not VELHO:
        x=P();ok('página igual à do PDF',x['pagina']==47 and x['pct']==27,x);g.screenshot(path='/tmp/v/tot.png')
        # quem já tinha o PDF guardado antes da correção
        g.goto(U+'manifest.webmanifest');g.evaluate("()=>{const k='biblioteca.v1.base',b=JSON.parse(localStorage[k]),l=b.casa.livros.l06,m=b.pessoal.bruno.l06;l.paginas=48;delete l.fontePaginas;delete l.troca;delete m.acerto;m.pagina=48;m.pct=100;m.mao=Date.now();localStorage[k]=JSON.stringify(b)}");g.goto(U);g.wait_for_timeout(2500);x=base();ok('quem já tinha o PDF é acertado ao abrir o app',x['casa']['livros']['l06']['paginas']==173 and x['pessoal']['bruno']['l06']['pagina']==45,x['pessoal']['bruno']['l06'])
        t('.nav [data-v=estante]');t('[data-a=abre][data-v=l06]');t('.abas [data-v=livro]');g.fill('#paginas','171');g.press('#paginas','Enter');g.wait_for_timeout(1800);ok('total digitado à mão é respeitado',base()['casa']['livros']['l06']['paginas']==171 and P()['pagina']==45,P())
    ok('sem erro de código',not er,er)
finally: srv.terminate();print('certos',n[0],'errados',n[1])
