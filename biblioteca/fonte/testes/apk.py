# Dois celulares com o APK: a ponte do Android é imitada; escolha da pessoa, login, convite, sincronização, código de barras, arquivo e leitura de loja.
import json,subprocess,time,urllib.request,re
from playwright.sync_api import sync_playwright
import sys;sys.path.insert(0,"/home/claude/bib/testes")
from nav import Cel
srv=subprocess.Popen(['python3','-m','http.server','8770','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}));banco=lambda:json.load(op.open('http://127.0.0.1:5998/')) or {}
n=[0,0]
def ok(t,c): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t)
PONTE="""window.Nativo={convite:()=>%s,entrar:id=>setTimeout(()=>window.__cancela?__nativo(id,null,'A escolha da conta foi fechada antes de terminar.'):__nativo(id,'%s',null),80),
escanear:id=>setTimeout(()=>__nativo(id,'9786556894393',null),50),salvar:(a,b,c)=>{window.__arq=[a,b,c];setTimeout(()=>__nativo('salvo','ok',null),30)},
ler:(id,u)=>{(window.__lidas=window.__lidas||[]).push(u);setTimeout(()=>u.includes('amazon')?__nativo(id,'<span class="a-offscreen">R$ 47,90</span>',null):__nativo(id,null,'http 503'),50)}};"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    def cel(uid,conv="'TESTE-1234'"):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile(r'^https://'),lambda r:r.abort());c.add_init_script(PONTE%(conv,uid))
        g=Cel(c.new_page());g.on('pageerror',lambda e:er.append(uid+': '+str(e)));g.goto('http://127.0.0.1:8770/?login=1&uid='+uid);return c,g
    def toca(g,s,i=0): g.toca(s,i)
    cb,B=cel('B');toca(B,'[data-a=eu][data-v=bruno]');ok('escolheu Bruno, já pede a conta','Entrar com o Google' in B.inner_text('.fc-corpo') and 'código' not in B.inner_text('.fc-corpo').lower());B.wait_for_timeout(700);B.screenshot(path='/tmp/apk1.png')
    B.evaluate('window.__cancela=1');toca(B,'[data-a=google]');B.wait_for_selector('.fc-corpo .erro');ok('cancelar a conta avisa e deixa repetir','fechada' in B.inner_text('.fc-corpo .erro') and B.locator('[data-a=google]').is_enabled());B.evaluate('window.__cancela=0')
    toca(B,'[data-a=google]');B.wait_for_selector('.pt.ligado');B.wait_for_timeout(500);ok('Bruno ligado sem digitar código',banco()['biblioteca']['acesso']=={'bruno':'B'} and B.locator('.fc-corpo').count()==0)
    cf,F=cel('F');toca(F,'[data-a=eu][data-v=fran]');toca(F,'[data-a=google]');F.wait_for_selector('.pt.ligado');F.wait_for_timeout(500);ok('Fran ligada com a conta dela',banco()['biblioteca']['acesso']=={'bruno':'B','fran':'F'})
    def abre(g,l): toca(g,f'[data-v={l}][data-a=abre]')
    abre(F,'l02');toca(F,'[data-a=st][data-v=lendo]');toca(F,'[data-a=fecha]');B.wait_for_timeout(900);ok('o que a Fran marca aparece para o Bruno','Fran lendo' in re.sub(r'\s+',' ',B.inner_text('[data-v=l02][data-a=abre]')))
    abre(B,'l03');toca(B,'[data-a=st][data-v=lido]');toca(B,'[data-a=fecha]');F.wait_for_timeout(900);ok('o que o Bruno marca aparece para a Fran','Bruno lido' in re.sub(r'\s+',' ',F.inner_text('[data-v=l03][data-a=abre]')))
    d=banco()['biblioteca']['pessoal'];ok('cada um grava só no próprio nome',d['fran']['l02']['status']=='lendo' and 'l02' not in d.get('bruno',{}) and 'l03' not in d['fran'])
    abre(B,'l01');B.fill('#link','https://www.amazon.com.br/dp/6556894389');B.wait_for_timeout(2500);ok('preço lido pelo celular',banco()['biblioteca']['casa']['livros']['l01'].get('preco')==47.9);toca(B,'[data-a=fecha]')
    toca(B,'[data-a=add]');toca(B,'[data-a=camera]');B.wait_for_timeout(600);ok('leitor do Android preenche o ISBN',B.input_value('#aq')=='9786556894393');toca(B,'[data-a=fecha]')
    toca(B,'[data-a=json]');B.wait_for_timeout(300);a=B.evaluate('window.__arq');ok('backup vai para o Android salvar',a[0].endswith('.json') and len(json.loads(a[2])['dados']['casa']['livros'])==24)
    toca(B,'[data-a=csv]');B.wait_for_timeout(300);ok('CSV também','csv' in B.evaluate('window.__arq')[1])
    B.reload();B.wait_for_timeout(1200);ok('reabrir continua como Bruno','Bruno' in B.inner_text('.ola') and B.locator('.livro').count()==24)
    c2,B2=cel('B');toca(B2,'[data-a=eu][data-v=bruno]');toca(B2,'[data-a=google]');B2.wait_for_selector('.pt.ligado');B2.wait_for_timeout(900);ok('reinstalar e entrar recupera tudo','Fran lendo' in re.sub(r'\s+',' ',B2.inner_text('[data-v=l02][data-a=abre]')))
    c3,X=cel('X');toca(X,'[data-a=eu][data-v=fran]');toca(X,'[data-a=google]');X.wait_for_selector('.fc-corpo .erro');ok('terceira conta não entra','já está ligado' in X.inner_text('.fc-corpo .erro') and 'X' not in str(banco()['biblioteca']['acesso']))
    ok('nenhum erro de código',not er);print(er)
finally: srv.kill();print('certos',n[0],'errados',n[1])
