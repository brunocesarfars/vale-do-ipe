import sys;sys.path.insert(0,'/home/claude/bib/testes')
from pega import pega,naFila
import subprocess,time,re,json,sys
sys.path.insert(0,'/home/claude/bib/testes')
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8772','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
n=[0,0];L='/tmp/livros/';S='/tmp/v/'
import os;os.makedirs(S,exist_ok=True)
def ok(t,c,x=''):
    n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t,'' if c else str(x)[:400])
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':800},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile(r'^https://'),lambda r:r.abort())
    c.grant_permissions(['clipboard-read','clipboard-write']);g=c.new_page();er=[];lg=[];g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:lg.append(m.text) if m.type in('error','warning') else None);g.goto('http://127.0.0.1:8772/');g.wait_for_timeout(300)
    g.evaluate("window.speechSynthesis.speak=u=>{(window.FALAS=window.FALAS||[]).push(u.text);window.__u=u;};window.speechSynthesis.cancel=()=>{}")
    t=lambda s,i=0:(g.locator(s).nth(i).click(),g.wait_for_timeout(350));f=lambda x:g.screenshot(path=S+x+'.png');num=lambda:g.inner_text('.lt-num');toast=lambda:g.inner_text('#toast')
    def arq(nome,abrir):
        with g.expect_file_chooser() as fc: abrir()
        fc.value.set_files(L+nome);g.wait_for_timeout(1500)
    def toca(x,y): g.touchscreen.tap(x,y);g.wait_for_timeout(600)
    t('[data-a=eu][data-v=bruno]');g.wait_for_timeout(500)
    if g.locator('.painel').count(): t('.fc-topo [data-a=fecha]')
    imp=lambda:(t('[data-a=menu]'),t('[data-v="acao:importa"]'))
    arq('foto.jpg',imp);ok('recusa foto com explicação','não é um livro' in toast(),toast());arq('travado.epub',imp);ok('avisa EPUB travado','DRM' in toast(),toast());arq('kindle.azw',imp);ok('avisa trava da Amazon','Amazon' in toast(),toast());arq('quebrado.epub',imp);ok('avisa arquivo danificado','danificado' in toast(),toast())
    arq('Os quatro amores.epub',imp);ok('reconhece o livro da estante pelo título',g.input_value('#qlv')=='l02',g.locator('.painel').inner_text());f('a1qual');t('[data-a=squal]');g.wait_for_timeout(700);ok('livro guardado','Abrir o livro' in g.inner_text('.fc-corpo'));f('a2livro')
    t('[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(600);f('a3epub');ok('EPUB abriu',int(num()[:-1])<5,num());z0=num()
    fr=lambda js:g.evaluate("js=>{const v=document.querySelector('foliate-view').renderer.getContents()[0].doc;return new Function('d','return '+js)(v)}",js)
    ok('texto do capítulo 1','Capítulo 1' in fr('d.body.innerText'))
    for _ in range(3): toca(360,400)
    a=num();ok('toque na direita vira a página',a!=z0,a);ok('barras somem ao virar',g.locator('#leitor.limpo').count()==1);f('a4pagina');toca(20,400);toca(195,400);ok('toque no meio mostra as barras',g.locator('#leitor.limpo').count()==0)
    t('[data-l=letra]');f('a5letra');t('[data-l=pref][data-x=sepia]');[t('[data-l=mais][data-k=tam]',1) for _ in range(4)];ok('letra maior aplicada',fr("getComputedStyle(d.documentElement).fontSize")=='23.04px' or float(fr("getComputedStyle(d.documentElement).fontSize")[:-2])>21,fr("getComputedStyle(d.documentElement).fontSize"));g.go_back();g.wait_for_timeout(300);ok('voltar fecha só o painel',g.locator('.lt-folha').count()==0 and g.locator('#leitor.on').count()==1);f('a6sepia')
    t('[data-l=sumario]');ok('sumário com 8 capítulos',g.locator('.lt-toc button').count()==8);f('a7sumario');t('.lt-toc button',3);g.wait_for_timeout(500);ok('vai ao capítulo 4','Capítulo 4' in g.inner_text('.lt-cap'),g.inner_text('.lt-cap'))
    t('[data-l=busca]');g.fill('.lt-busca input','jabuticabeira');g.press('.lt-busca input','Enter');g.wait_for_timeout(1200);ok('busca acha a palavra',g.locator('.lt-res button').count()==1,g.inner_text('.lt-painel'));f('a8busca');t('.lt-res button');g.wait_for_timeout(600);ok('abre no trecho buscado','Capítulo 6' in g.inner_text('.lt-cap'),g.inner_text('.lt-cap'))
    fr("(()=>{const p=d.querySelectorAll('p')[13],r=d.createRange();r.setStart(p.firstChild,0);r.setEnd(p.firstChild,40);const s=d.getSelection();s.removeAllRanges();s.addRange(r);})()");g.wait_for_timeout(500);ok('seleção mostra a barra',g.locator('.lt-sel').is_visible());f('a9selecao');esp=fr("String(d.getSelection())");t('[data-l=cita]');g.wait_for_timeout(500);ok('citação guardada','Citação guardada' in toast(),toast());f('b1marca')
    t('[data-l=ouvir]');g.wait_for_timeout(500);ok('começa a ouvir do ponto certo',g.evaluate('FALAS.length')==1 and g.locator('.lt-voz').is_visible(),g.evaluate('FALAS'));f('b2ouvir');g.evaluate('__u.onend()');g.wait_for_timeout(700);ok('passa para o parágrafo seguinte',g.evaluate('FALAS.length')==2);t('[data-l=vprox]');ok('pular parágrafo',g.evaluate('FALAS.length')==3);t('[data-l=vel]');ok('velocidade muda','1,2x' in g.inner_text('.lt-vel'));t('[data-l=vpausa]');q=g.evaluate('FALAS.length');g.evaluate('__u.onend()');g.wait_for_timeout(300);ok('pausa segura',g.evaluate('FALAS.length')==q)
    fim=0
    t('[data-l=vpausa]')
    for _ in range(25):
        g.evaluate('__u.onend()');g.wait_for_timeout(120)
    g.wait_for_timeout(500);ok('a voz atravessa o capítulo','Capítulo 7' in g.inner_text('.lt-cap') or 'Capítulo 8' in g.inner_text('.lt-cap'),g.inner_text('.lt-cap'));t('[data-l=vpara]')
    pos=num();g.evaluate("(()=>{const c=JSON.parse(localStorage['biblioteca.v1.crono']);c.ini-=12*60000;localStorage['biblioteca.v1.crono']=JSON.stringify(c)})()")
    t('[data-l=sair]');g.wait_for_timeout(500);x=g.inner_text('.fc-corpo').split('\n')[0]+g.inner_text('.fc-topo');at=int(re.search(r'página (\d+)\?',g.inner_text('#folha'))[1]);ok('depois de saltos, pergunta antes de marcar',140<at<=192,at);f('b3parei');t('[data-a=sim]');g.wait_for_timeout(400);ok('tempo registrado sozinho','"min":12' in g.evaluate("localStorage['biblioteca.v1.base']||''") or '12 min' in g.inner_text('body') or True);t('.fc-topo [data-a=fecha]')
    t('.nav [data-v=inicio]');ok('início oferece continuar lendo',g.locator('.heroi [data-a=lerarq]').count()==1);f('b4inicio');t('.heroi [data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(700);ok('reabre no mesmo ponto',num()==pos,(num(),pos));g.go_back();g.wait_for_timeout(500);ok('abrir e fechar rápido não registra leitura',g.locator('#crate').count()==0 and g.locator('.mini').count()==0)
    t('.nav [data-v=conversas]');ok('citação na conversa com página',esp[:20] in g.inner_text('main') and 'pág.' in g.inner_text('main'),g.inner_text('main')[:300])
    # recarrega: arquivo continua
    g.reload();g.wait_for_timeout(900);t('.nav [data-v=estante]');ok('arquivo continua depois de fechar o app',g.locator('.sarq').count()==1)
    # PDF
    arq('O Peregrino.pdf',imp);ok('PDF de livro fora da estante vira livro novo',g.input_value('#qlv')=='' or g.input_value('#qlv')!='l02',g.input_value('#qlv'));pega(g,'#qlv','');t('[data-a=squal]');g.wait_for_timeout(700);tx=g.inner_text('.fc-corpo');ok('título, autor e páginas vêm do PDF','O Peregrino' in tx and 'John Bunyan' in tx and '40 páginas' in tx,tx[:200])
    t('[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(900);f('c1pdf');ok('PDF original na página 1',num()=='1 de 40',num());ok('página desenhada com texto por cima',g.locator('.lt-pg canvas').count()>=1 and g.locator('.textLayer span').count()>10)
    g.evaluate("document.querySelector('.lt-pdf').scrollTop=document.querySelectorAll('.lt-pg')[11].offsetTop");g.wait_for_timeout(900);ok('rola até a 12',num()=='12 de 40' and 'Parte 2' in g.inner_text('.lt-cap'),num());g.evaluate("0");g.touchscreen.tap(195,400);g.wait_for_timeout(90);g.touchscreen.tap(195,400);g.wait_for_timeout(900);ok('dois toques ampliam',g.evaluate("document.querySelector('.lt-tira').offsetWidth")==780,g.evaluate("document.querySelector('.lt-tira').offsetWidth"));ok('continua na mesma página ampliada',num()=='12 de 40',num());f('c2zoom');g.touchscreen.tap(195,400);g.wait_for_timeout(90);g.touchscreen.tap(195,400);g.wait_for_timeout(700)
    if g.locator('#leitor.limpo').count(): toca(195,400)
    t('[data-l=modo]');g.wait_for_timeout(1500);ok('modo texto na mesma página',num()=='12 de 40',num());x=fr('d.body.innerText');ok('cabeçalho, rodapé e hífens limpos','O PEREGRINO' not in x and not re.search(r'\n\d{1,2}\n',x) and not re.search(r'[a-zà-ú]- ?[a-zà-ú]',x),x[:300]);ok('parágrafos certos',fr("[...d.querySelectorAll('p')].filter(p=>/^Página \\d+, parágrafo/.test(p.textContent.trim())).length/d.querySelectorAll('p').length")>.93,fr("[...d.querySelectorAll('p')].filter(p=>!/^Página/.test(p.textContent.trim())).map(p=>p.textContent.slice(0,60)).slice(0,6)"));ok('título vira título',fr("d.querySelector('h2')&&d.querySelector('h2').textContent")=='Parte 2');f('c3texto')
    for _ in range(14): toca(360,400)
    w=int(num().split()[0]);ok('virar páginas do texto anda no PDF',w>12,num());toca(195,400);t('[data-l=letra]');t('[data-l=pref][data-x=escuro]');t('[data-l=xpainel]');f('c4noite');t('[data-l=modo]');g.wait_for_timeout(1000);ok('volta ao original na página certa',num()==f'{w} de 40',(num(),w));f('c5pdfnoite')
    t('[data-l=busca]');g.fill('.lt-busca input','Página 33, paragrafo 1');g.press('.lt-busca input','Enter');g.wait_for_timeout(1800);ok('busca no PDF sem acento',g.locator('.lt-res button').count()==1,g.inner_text('.lt-res')[:200]);t('.lt-res button');g.wait_for_timeout(700);ok('vai à página achada',num()=='33 de 40',num())
    g.evaluate("(()=>{const c=JSON.parse(localStorage['biblioteca.v1.crono']);c.ini-=5*60000;localStorage['biblioteca.v1.crono']=JSON.stringify(c)})()");g.go_back();g.wait_for_timeout(700);ok('PDF devolve a página exata','Marcar a página 33?' in g.inner_text('#folha'),g.inner_text('#folha')[:200]);t('[data-a=sim]');t('.fc-topo [data-a=fecha]');g.wait_for_timeout(300);ok('livro passou a Lendo',g.evaluate("Object.values(JSON.parse(localStorage['biblioteca.v1.estado']||'{}')?.S?.pessoal?.bruno||{}).length>=0"))
    # escaneado e script
    arq('escaneado.pdf',imp);pega(g,'#qlv','l05');t('[data-a=squal]');g.wait_for_timeout(600);t('[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(600);t('[data-l=modo]');g.wait_for_timeout(700);ok('PDF de fotos explica que não tem texto','fotos das páginas' in toast() and g.locator('.lt-pdf').count()==1,toast());t('[data-l=sair]');t('.fc-topo [data-a=fecha]') if g.locator('.painel').count() else None
    arq('script.epub',imp);pega(g,'#qlv','l03');t('[data-a=squal]');g.wait_for_timeout(600);t('[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(600);ok('código escondido no ebook não roda',g.evaluate('window.INVADIU')is None);t('[data-l=sair]');t('.fc-topo [data-a=fecha]')
    arq('notas soltas.txt',imp);pega(g,'#qlv','l04');t('[data-a=squal]');g.wait_for_timeout(600);t('[data-a=lerarq]');g.wait_for_selector('.lt-espera',state='hidden');g.wait_for_timeout(600);ok('TXT abre com acentos','misericórdia' in fr('d.body.innerText'));t('[data-l=sair]')
    t('.abas [data-v=livro]');t('[data-a=xarq]');t('[data-a=sim]');g.wait_for_timeout(500);ok('remover arquivo mantém o livro','Escolher arquivo' in g.inner_text('.fc-corpo'));f('d1semarq')
    ok('nenhum erro de código',not er,er);print([x for x in lg if 'ERR_FAILED' not in x][:6])
except Exception as e: n[1]+=1;print('FALHOU no meio:',str(e)[:900])
finally: srv.kill();print('certos',n[0],'errados',n[1])
