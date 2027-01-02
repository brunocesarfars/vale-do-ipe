import sys;sys.path.insert(0,'/home/claude/bib/testes')
from pega import pega,naFila
import json,subprocess,time,urllib.request,sys,re
from playwright.sync_api import sync_playwright
import sys;sys.path.insert(0,"/home/claude/bib/testes")
from nav import Cel
srv=subprocess.Popen(['python3','-m','http.server','8770','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
banco=lambda:json.load(op.open('http://127.0.0.1:5998/')) or {}
n=[0,0]
def ok(t,c):
    n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t)
U='http://127.0.0.1:8770/'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    er=[]
    def cel(uid):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR',timezone_id='America/Sao_Paulo',accept_downloads=True)
        c.route(re.compile(r'^https://'),lambda r:r.abort())
        g=Cel(c.new_page());g.on('pageerror',lambda e:er.append(uid+': '+str(e)));g.goto(U+'?uid='+uid);return c,g
    def toca(g,s,i=0): g.toca(s,i)
    def larg(g): return g.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.fc-corpo')].map(e=>e.scrollWidth))")<=390
    def liga(g,q):
        toca(g,f'[data-a=eu][data-v={q}]');ok(q+' vê 24 livros',g.locator('.livro').count()==24)
        g.screenshot(path=f'/tmp/s_{q}.png')
        toca(g,'.faixa [data-a=conta]');g.fill('#cod','errado');toca(g,'[data-a=codigo]');g.wait_for_selector('.fc-corpo .erro');ok(q+': código errado recusado','recusado' in g.inner_text('.fc-corpo .erro'))
        g.fill('#cod','teste-1234');toca(g,'[data-a=codigo]');g.wait_for_selector('text=Este celular está ligado');toca(g,'[data-a=fecha]')
    cb,B=cel('B')
    # Bruno mexe antes de ligar
    toca(B,'[data-a=eu][data-v=bruno]');toca(B,'[data-v=l05][data-a=abre]');toca(B,'[data-a=st][data-v=lendo]');B.fill('#pagina','72');B.press('#pagina','Enter');B.wait_for_timeout(300)
    ok('72 de 288 páginas dá 25%','25%' in B.inner_text('.num'));toca(B,'[data-a=fecha]');B.reload();B.wait_for_selector('.nav');ok('fechou e reabriu sem perder',"25%" in B.inner_text('[data-v=l05][data-a=abre]'))
    B.evaluate("localStorage.removeItem('biblioteca.v1.eu')");B.goto(U+'?uid=B');B.wait_for_selector('.quem-e')
    liga(B,'bruno');B.wait_for_timeout(1200);d=banco()['biblioteca'];ok('24 livros no banco',len(d['casa']['livros'])==24);ok('progresso feito antes de ligar subiu',d['pessoal']['bruno']['l05']['pagina']==72)
    cf,Fr=cel('F');liga(Fr,'fran');Fr.wait_for_timeout(900)
    ok('Fran vê o progresso do Bruno','25%' in Fr.inner_text('[data-v=l05][data-a=abre]'));ok('sem rolagem horizontal na lista',larg(Fr) and larg(B))
    # Fran termina livro, Bruno vê placar
    toca(Fr,'[data-v=l02][data-a=abre]');toca(Fr,'[data-a=lpoe]');toca(Fr,'[data-a=st][data-v=lido]');toca(Fr,'[data-a=nota5][data-v="5"]');Fr.fill('#resenha','SEGREDO final');Fr.press('#resenha','Tab');Fr.fill('#ntexto','NOTA150');Fr.fill('#npag','150');toca(Fr,'[data-a=addnota]')
    B.wait_for_timeout(1500);ok('placar do Bruno mostra a lista da Fran','Fran 1 de 1 lidos' in B.inner_text('.meta').replace('\n',' '));ok('lido ✓ aparece','lido ✓' in B.inner_text('[data-v=l02][data-a=abre]'))
    toca(B,'[data-v=l02][data-a=abre]');t=B.inner_text('.fc-corpo');arm=B.evaluate('JSON.stringify(localStorage)')
    ok('Bruno não recebe resenha nem nota (nem na memória do celular)','SEGREDO' not in t+arm and 'NOTA150' not in t+arm and 'Abre para você' in t and '1 mensagem' in t);B.screenshot(path='/tmp/s_trava.png')
    B.fill('#pagina','149');B.press('#pagina','Enter');B.wait_for_timeout(700);ok('na página 149 segue travada','NOTA150' not in B.inner_text('.fc-corpo'))
    B.fill('#pagina','150');B.press('#pagina','Enter');B.wait_for_timeout(1000);ok('na página 150 a nota abre','NOTA150' in B.inner_text('.fc-corpo') and 'SEGREDO' not in B.inner_text('.fc-corpo'))
    toca(B,'[data-a=st][data-v=lido]');B.wait_for_timeout(1000);ok('terminou, a resenha abre','SEGREDO' in B.inner_text('.fc-corpo'));ok('ficha sem rolagem horizontal',larg(B))
    toca(B,'[data-a=fecha]');ok('placar do Bruno muda','Bruno lista ainda vazia' in B.inner_text('.meta').replace('\n',' '))
    # grupos
    toca(B,'.grupo header [data-a=renomeia]');B.fill('#rn','Nossos três');toca(B,'[data-a=srn]');Fr.wait_for_timeout(900);toca(Fr,'[data-a=fecha]');ok('grupo renomeado pelo lápis aparece na Fran','Nossos três' in Fr.inner_text('main'))
    toca(B,'[data-a=grupos]');B.fill('#ns-g3','Piper');toca(B,'[data-a=ns][data-v=g3]');B.wait_for_timeout(300);B.screenshot(path='/tmp/s_grupos.png');ok('tela de grupos sem rolagem horizontal',larg(B));toca(B,'[data-a=fecha]')
    toca(B,'[data-v=l08][data-a=abre]');toca(B,'[data-a=edita]');B.select_option('#eg',label='Sugestões em aberto › Piper');toca(B,'[data-a=salvalivro]');toca(B,'[data-a=fecha]');Fr.wait_for_timeout(900);d=banco()['biblioteca']['casa'];s=[k for k,v in d['grupos']['g3']['subs'].items() if v['nome']=='Piper'][0];ok('livro foi para o subgrupo',d['livros']['l08']['sub']==s and 'Piper' in Fr.inner_text('main'))
    toca(B,'[data-a=grupos]');toca(B,f'[data-a=xgrupo][data-v="g3/{s}"]');toca(B,'[data-a=cxg]');toca(B,'[data-a=xgrupo][data-v=g2]');toca(B,'[data-a=cxg]');toca(B,'[data-a=fecha]');ok('excluir grupo não apaga livros',B.locator('.livro').count()==24 and 'Sem grupo' in B.inner_text('main'))
    # links
    toca(B,'[data-v=l01][data-a=abre]');B.fill('#link','https://livropirata.net/a');B.wait_for_timeout(800);ok('loja desconhecida recusada','Loja não reconhecida' in B.inner_text('.fc-corpo'));B.fill('#link','https://www.amazon.com.br/dp/6556894389');B.wait_for_timeout(1500);ok('botão mostra a loja','Ver na loja · amazon.com.br' in B.inner_text('.fc-corpo'));ok('sem leitura da loja, avisa','não deixou ler' in B.inner_text('.fc-corpo'));B.fill('#preco','59,90');B.press('#preco','Enter');B.fill('#tags','Graça, vida cristã');B.press('#tags','Enter');B.wait_for_timeout(300);toca(B,'[data-a=prox]');toca(B,'[data-a=fecha]')
    Fr.wait_for_timeout(900);d=banco()['biblioteca']['casa'];ok('preço, tags e fila no banco',d['livros']['l01']['preco']==59.9 and d['livros']['l01']['tags']==['graça','vida cristã'] and d['fila']==['l01'])
    # sincronizacao no meio da escolha nao pode desfazer o que ainda nao foi salvo
    toca(B,'[data-a=fila]');toca(B,'#folha [data-a=fa]');toca(B,'#escolhe [data-a=ee][data-v=l04]');toca(Fr,'[data-v=l12][data-a=abre]');toca(Fr,'[data-a=fav]');toca(Fr,'[data-a=fecha]');B.wait_for_timeout(1200);ok('escolha da fila resiste à sincronização','1 livro' in B.inner_text('#ef') and B.locator('.er.on').count()==1);toca(B,'[data-a=xesc]');toca(B,'[data-a=fecha]')
    toca(B,'[data-v=l08][data-a=abre]');toca(B,'[data-a=edita]');B.fill('#et','Título pela metade');B.evaluate("document.activeElement.blur()");toca(Fr,'[data-v=l12][data-a=abre]');toca(Fr,'[data-a=fav]');toca(Fr,'[data-a=fecha]');B.wait_for_timeout(1200);ok('título digitado resiste à sincronização',B.input_value('#et')=='Título pela metade');toca(B,'[data-a=fecha]')
    # fila: arrastar
    toca(B,'[data-a=fila]');naFila(B,'l04','l06');B.wait_for_timeout(700);a=B.locator('.alca').nth(2).bounding_box();z=B.locator('.fila li').nth(0).bounding_box();B.mouse.move(a['x']+15,a['y']+20);B.mouse.down();B.mouse.move(a['x']+15,z['y']+30,steps=5);B.mouse.move(a['x']+15,z['y']+4,steps=3);B.mouse.up();B.wait_for_timeout(900);ok('fila reordenada arrastando',banco()['biblioteca']['casa']['fila'][0]=='l06');B.screenshot(path='/tmp/s_fila.png');toca(B,'[data-a=fecha]')
    # capítulo sem %
    toca(Fr,'[data-v=l09][data-a=abre]');Fr.fill('#capitulo','3');Fr.press('#capitulo','Enter');Fr.wait_for_timeout(300);toca(Fr,'[data-a=fecha]');x=Fr.inner_text('[data-v=l09][data-a=abre]');ok('capítulo não inventa %','cap. 3' in x and '%' not in x)
    # offline
    cf.set_offline(True);Fr.wait_for_timeout(500);toca(Fr,'[data-v=l10][data-a=abre]');toca(Fr,'[data-a=st][data-v=lendo]');toca(Fr,'[data-a=fecha]');ok('sem rede, continua mostrando','lendo' in Fr.inner_text('[data-v=l10][data-a=abre]'))
    fl=Fr.evaluate("localStorage.getItem('biblioteca.v1.fila')");cf.set_offline(False);Fr.evaluate("[localStorage,sessionStorage].forEach(s=>Object.keys(s).filter(k=>k.includes('previous_websocket')).forEach(k=>s.removeItem(k)))");Fr.goto(U+'?uid=F');Fr.wait_for_timeout(2500);ok('subiu ao voltar a rede',banco()['biblioteca']['pessoal']['fran'].get('l10',{}).get('status')=='lendo')
    # filtros e busca
    B.fill('#busca','keller');B.wait_for_timeout(400);ok('busca por autor',B.locator('.livro').count()==5);toca(B,'[data-a=limpa]');toca(B,'[data-a=fst][data-v=lido]');ok('filtro lido',B.locator('.livro').count()==1);toca(B,'[data-a=limpa]');toca(B,'[data-a=filtros]');B.select_option('#xt','graça');toca(B,'.fc-corpo [data-a=fecha]');ok('filtro por tag',B.locator('.livro').count()==1);toca(B,'[data-a=limpa]')
    for k in('csv','json'):
        with B.expect_download() as dl: toca(B,f'[data-a={k}]')
        c=open(dl.value.path(),encoding='utf-8-sig',newline='').read();ok('exportou '+k,(c.count('\r\n')==24) if k=='csv' else len(json.loads(c)['dados']['casa']['livros'])==24)
    toca(B,'[data-a=stats]');B.wait_for_timeout(300);B.screenshot(path='/tmp/s_stats.png');ok('estatísticas sem rolagem horizontal',larg(B));toca(B,'[data-a=fecha]')
    toca(B,'[data-a=add]');toca(B,'[data-a=camera]');ok('sem leitor, pede ISBN','ISBN' in B.inner_text('.fc-corpo'));toca(B,'[data-a=manual]');B.fill('#et','Livro teste');B.fill('#ea','Alguém');toca(B,'[data-a=salvalivro]');B.wait_for_timeout(500);toca(B,'[data-a=exclui]');toca(B,'[data-a=nao]');toca(B,'[data-a=exclui]');toca(B,'[data-a=sim]');B.wait_for_timeout(400);ok('adicionar e excluir com confirmação',B.locator('.livro').count()==24)
    toca(B,'[data-v=l01][data-a=abre]');ok('histórico com quem e o quê','Bruno' in B.inner_text('.hist'));toca(B,'[data-a=fecha]')
    # estranho
    cx,X=cel('X');toca(X,'[data-a=eu][data-v=fran]');toca(X,'.faixa [data-a=conta]');X.fill('#cod','TESTE-1234');toca(X,'[data-a=codigo]');X.wait_for_selector('.fc-corpo .erro');ok('terceira conta não entra','outra conta' in X.inner_text('.fc-corpo .erro'))
    # tela branca
    c=b.new_context(viewport={'width':390,'height':844});g=c.new_page();g.route('**/app.js',lambda r:r.abort());g.goto(U);g.wait_for_selector('#rec');ok('falha ao carregar mostra Recarregar','não conseguiu abrir' in g.inner_text('body'));g.screenshot(path='/tmp/s_erro.png')
    c=b.new_context(viewport={'width':320,'height':640});g=c.new_page();g.goto(U);g.click('[data-v=fran]');g.wait_for_timeout(500);ok('320 px sem rolagem horizontal',g.evaluate('document.documentElement.scrollWidth')<=320);g.screenshot(path='/tmp/s_320.png')
    ok('nenhum erro de código',not er);print(er)
    # PWA com o pacote real
finally: srv.terminate()
print('certos',n[0],'errados',n[1])
