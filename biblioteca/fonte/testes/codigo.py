# Código de barras: lê, acha o livro e abre a ficha preenchida.
import json,subprocess,time,urllib.request,re
from playwright.sync_api import sync_playwright
import sys;sys.path.insert(0,"/home/claude/bib/testes")
from nav import Cel
srv=subprocess.Popen(['python3','-m','http.server','8770','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}));banco=lambda:json.load(op.open('http://127.0.0.1:5998/')) or {}
n=[0,0]
def ok(t,c): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t)
PONTE="""window.Nativo={convite:()=>%s,entrar:id=>setTimeout(()=>window.__cancela?__nativo(id,null,'A escolha da conta foi fechada antes de terminar.'):__nativo(id,'%s',null),80),
escanear:id=>setTimeout(()=>__nativo(id,'9788577424399',null),50),salvar:(a,b,c)=>{window.__arq=[a,b,c];setTimeout(()=>__nativo('salvo','ok',null),30)},
ler:(id,u)=>{(window.__lidas=window.__lidas||[]).push(u);setTimeout(()=>u.includes('amazon')?__nativo(id,'<span class="a-offscreen">R$ 47,90</span>',null):__nativo(id,null,'http 503'),50)}};"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    from PIL import Image;import io;_b=io.BytesIO();Image.new('RGB',(300,450),'#345').save(_b,'JPEG');H={'access-control-allow-origin':'*'}
    def CAT(r):
        u=r.request.url
        if 'brasilapi' in u and '9788577424399' in u: return r.fulfill(json={'title':'O Grande Eu Sou','authors':['Hernandes Dias Lopes'],'page_count':176,'cover_url':'https://capa.test/x.jpg'},headers=H)
        if 'capa.test' in u or 'openlibrary.org/b/' in u or 'media-amazon' in u: return r.fulfill(body=_b.getvalue(),headers={'content-type':'image/jpeg',**H})
        if 'googleapis.com/books' in u: return r.fulfill(json={'items':[]},headers=H)
        if 'openlibrary.org/api' in u: return r.fulfill(json={},headers=H)
        r.abort()
    def cel(uid,conv="'TESTE-1234'"):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile(r'^https://'),CAT);c.add_init_script(PONTE%(conv,uid))
        g=Cel(c.new_page());g.on('pageerror',lambda e:er.append(uid+': '+str(e)));g.goto('http://127.0.0.1:8770/?login=1&uid='+uid);return c,g
    def toca(g,s,i=0): g.toca(s,i)
    cb,B=cel('B');toca(B,'[data-a=eu][data-v=bruno]');ok('escolheu Bruno, já pede a conta','Entrar com o Google' in B.inner_text('.fc-corpo') and 'código' not in B.inner_text('.fc-corpo').lower());B.wait_for_timeout(700);B.screenshot(path='/tmp/apk1.png')
    B.evaluate('window.__cancela=1');toca(B,'[data-a=google]');B.wait_for_selector('.fc-corpo .erro');ok('cancelar a conta avisa e deixa repetir','fechada' in B.inner_text('.fc-corpo .erro') and B.locator('[data-a=google]').is_enabled());B.evaluate('window.__cancela=0')
    toca(B,'[data-a=google]');B.wait_for_selector('.pt.ligado');B.wait_for_timeout(500);ok('Bruno ligado sem digitar código',banco()['biblioteca']['acesso']=={'bruno':'B'} and B.locator('.fc-corpo').count()==0)
    cf,F=cel('F');toca(F,'[data-a=eu][data-v=fran]');toca(F,'[data-a=google]');F.wait_for_selector('.pt.ligado');F.wait_for_timeout(500);ok('Fran ligada com a conta dela',banco()['biblioteca']['acesso']=={'bruno':'B','fran':'F'})
    val=lambda:[B.input_value(x) for x in('#et','#ea','#ep','#ei')];CH=['O Grande Eu Sou','Hernandes Dias Lopes','176','9788577424399']
    toca(B,'[data-a=add]');toca(B,'[data-a=camera]');B.wait_for_selector('#et');B.wait_for_timeout(400);ok('ler o código abre a ficha toda preenchida',val()==CH);B.screenshot(path='/tmp/cod1.png');ok('com a capa',B.locator('.econf img').count()==1)
    toca(B,'[data-a=salvalivro]');B.wait_for_timeout(800);l=[v for v in banco()['biblioteca']['casa']['livros'].values() if v['titulo']=='O Grande Eu Sou'];ok('um toque e está na estante',len(l)==1 and l[0]['paginas']==176 and l[0]['isbn']==CH[3] and l[0]['por']=='bruno' and 'capa' in l[0])
    while B.locator('[data-a=fecha]:visible').count(): toca(B,'[data-a=fecha]')
    toca(B,'[data-a=add]');toca(B,'[data-a=camera]');B.wait_for_timeout(1500);ok('ler de novo abre o que já existe','já está na estante' in B.inner_text('#toast') and not B.locator('#et').count())
    toca(F,'[data-a=add]');toca(F,'[data-a=manual]');F.fill('#ei',CH[3]);F.wait_for_timeout(1500);ok('digitar o ISBN na ficha preenche o resto',[F.input_value(x) for x in('#et','#ea','#ep','#ei')]==CH);F.fill('#et','');toca(F,'[data-a=salvalivro]');ok('sem título, pede',"Preencha o título" in F.inner_text('#toast'))
    F.fill('#et','Sem autor');F.fill('#ea','');F.fill('#ei','');toca(F,'[data-a=salvalivro]');F.wait_for_timeout(700);ok('autor em branco não trava',any(v['titulo']=='Sem autor' for v in banco()['biblioteca']['casa']['livros'].values()));ok('sem erro de código',not er)
finally: srv.kill();print('certos',n[0],'errados',n[1])
