import sys;sys.path.insert(0,'/home/claude/bib/testes')
from pega import pega,naFila
# Dois celulares: plano a dois, cronômetro, conversa com trava de spoiler, calendário e retrospectiva.
import json,subprocess,time,urllib.request,re,base64,io,datetime
from playwright.sync_api import sync_playwright
import sys;sys.path.insert(0,"/home/claude/bib/testes")
from nav import Cel
srv=subprocess.Popen(['python3','-m','http.server','8770','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}));banco=lambda:(json.load(op.open('http://127.0.0.1:5998/')) or {})['biblioteca']
n=[0,0]
def ok(t,c): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t)
PX=base64.b64decode('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    def cel(uid,q):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR',timezone_id='America/Sao_Paulo',accept_downloads=True);c.route(re.compile(r'^https://'),lambda r:r.abort())
        g=Cel(c.new_page());g.on('pageerror',lambda e:er.append(uid+': '+str(e)));g.clock.install(time=datetime.datetime(2027,1,10,15,0,tzinfo=datetime.timezone.utc));g.goto('http://127.0.0.1:8770/?uid='+uid);g.clock.run_for(500)
        toca(g,f'[data-a=eu][data-v={q}]');toca(g,'.faixa [data-a=conta]');g.fill('#cod','TESTE-1234');toca(g,'[data-a=codigo]');es(g,'text=Este celular está ligado');toca(g,'[data-a=fecha]');return c,g
    def toca(g,s,i=0): g.toca(s,i)
    def es(g,s):
        for _ in range(60):
            g.clock.run_for(100);time.sleep(.05)
            if g.locator(s).count(): return
        raise Exception('não apareceu '+s)
    def anda(*gs,ms=1200):
        for _ in range(6):
            for g in gs: g.clock.run_for(ms//6)
            time.sleep(.15)
    def larg(g): return g.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.fc-corpo')].map(e=>e.scrollWidth))")<=390
    T=lambda g,s='.fc-corpo':re.sub(r'\s+',' ',g.inner_text(s) if s!='.tela' else g.g.inner_text(s))
    def fecha(g): toca(g,'[data-a=fecha]')
    cb,B=cel('B','bruno');cf,F=cel('F','fran')
    # plano
    toca(B,'.convite');pega(B,'#plv','l02');toca(B,'[data-a=pldur][data-v="14"]');t=T(B);ok('plano calcula páginas por dia (192 em 14 = 14)','Bruno: 14 páginas por dia' in t and 'Fran: 14 páginas por dia' in t);ok('plano sem rolagem horizontal',larg(B));B.screenshot(path='/tmp/j_plano.png')
    toca(B,'[data-a=splano]');anda(B,F);pl=banco()['casa']['plano'];ok('plano no banco',pl['livro']=='l02' and pl['ini']=='2027-01-10' and pl['fim']=='2027-01-23' and pl['de']=={'bruno':0,'fran':0});ok('plano aparece para a Fran','Os Quatro Amores' in T(F,'.plano') and T(F,'.plano').count('ainda não começou')==2 and 'hoje vão até a página 14' in T(F,'.plano'))
    # cronometro
    toca(F,'.nav [data-a=ler]');toca(F,'.res [data-a=crono][data-v=l02]');ok('cronômetro aberto e livro em leitura','Os Quatro Amores' in T(F,'.imersa'));F.clock.run_for(65000);ok('conta o tempo',re.match(r'1:0\d',F.inner_text('[data-rel]')) is not None);toca(F,'[data-a=pausa]');x=F.inner_text('[data-rel]');F.clock.run_for(60000);ok('pausa segura o tempo',F.inner_text('[data-rel]')==x);toca(F,'[data-a=pausa]');F.clock.run_for(19*60000);F.screenshot(path='/tmp/j_crono.png')
    F.reload();F.clock.run_for(1500);ok('cronômetro sobrevive a fechar o app',F.locator('.mini').count()==1 and F.inner_text('[data-rel]').startswith('20:'))
    toca(F,'.mini [data-a=leitura]');toca(F,'[data-a=parei]');ok('sugere os minutos',F.input_value('#crmin')=='20');F.fill('#crde','30');F.fill('#crate','20');toca(F,'[data-a=scrono]');ok('página invertida recusada','antes da página' in F.inner_text('#toast'));F.fill('#crate','999');toca(F,'[data-a=scrono]');ok('página além do livro recusada','192 páginas' in F.inner_text('#toast'));F.fill('#crde','1');F.fill('#crate','21');F.screenshot(path='/tmp/j_parei.png');toca(F,'[data-a=scrono]');anda(F,B)
    D=banco()['dias']['fran']['2027-01-10'];s=list(D['s'].values());ok('leitura gravada com páginas e minutos',s==[{'l':'l02','min':20,'p':20}] and banco()['pessoal']['fran']['l02']['pagina']==21);ok('só a Fran leu: cada um com a sua situação','Fran está na página 21' in T(B,'.plano') and 'Em dia, com 7 páginas de folga' in T(B,'.plano') and 'Bruno ainda não começou' in T(B,'.plano') and 'à frente' not in T(B,'.plano'))
    # pagina digitada soma ao dia; correção desconta
    toca(F,'[data-v=l02][data-a=abre]');F.fill('#pagina','31');F.press('#pagina','Enter');anda(F);F.fill('#pagina','26');F.press('#pagina','Enter');anda(F,B);sm=sum(v['p'] for v in banco()['dias']['fran']['2027-01-10']['s'].values());ok('digitar e corrigir página soma certo (25)',sm==25);toca(F,'[data-a=lihoje]') if F.locator('[data-a=lihoje]:not([disabled])').count() else None;fecha(F)
    # conversa
    toca(F,'[data-v=l02][data-a=abre]');F.fill('#ntexto','Achei lindo esse trecho');F.fill('#npag','20');toca(F,'[data-a=addnota]');F.fill('#ntexto','Amar é ser vulnerável');F.fill('#npag','25');toca(F,'[data-a=tn][data-v=citacao]');toca(F,'[data-a=addnota]');fecha(F);anda(F,B)
    ok('antes da página, nada aparece ao Bruno',B.locator('.faixa [data-a=conversa]').count()==0 and 'lindo' not in B.evaluate('JSON.stringify(localStorage)'))
    toca(B,'[data-v=l02][data-a=abre]');ok('avisa que há mensagens à frente','2 mensagens da Fran mais à frente' in T(B));B.fill('#pagina','22');B.press('#pagina','Enter');B.clock.run_for(50);ok('avisa quando abre','abriu para você' in B.inner_text('#toast'));anda(B);t=T(B);ok('abriu só a da página 20','Achei lindo' in t and 'vulnerável' not in t and '1 mensagem da Fran mais à frente' in t)
    ok('marcada como nova','nova' in T(B,'.notas'));toca(B,'[data-a=responder]');B.fill('#rtexto','Também gostei');ok('lembra do spoiler','Evite contar' in T(B,'.notas'));toca(B,'[data-a=envia]');toca(B,'[data-a=reagir]');toca(B,'[data-a=reage][data-v=amei]');B.evaluate("document.querySelector('#conversa .notas').scrollIntoView()");B.screenshot(path='/tmp/j_conversa.png');ok('conversa sem rolagem horizontal',larg(B));fecha(B);anda(B,F)
    ok('Fran recebe o aviso de resposta','Bruno escreveu em Os Quatro Amores' in T(F,'.faixa'));toca(F,'[data-a=conversa]');t=T(F,'.notas');ok('resposta e reação na nota certa',t.index('Achei lindo')<t.index('Bruno: Amei')<t.index('Também gostei'));F.screenshot(path='/tmp/j_conversa_f.png');toca(F,'.resp [data-a=reagir]');toca(F,'[data-a=reage][data-v=amem]');fecha(F);ok('depois de lida, o aviso some',F.locator('.faixa [data-a=conversa]').count()==0);anda(F,B);toca(B,'[data-v=l02][data-a=abre]');ok('reação na resposta volta ao Bruno','Fran: Amém' in T(B,'.notas'));fecha(B)
    nb=banco()['notas']['bruno']['l02'];ok('resposta herda a página da nota',list(nb.values())[0]['pagina']==20)
    # resposta a nota sem página fica trancada até terminar
    toca(F,'[data-v=l02][data-a=abre]');k=[k for k,v in banco()['notas']['fran']['l02'].items() if v['tipo']=='nota'][0];toca(F,f'[data-a=xnota][data-v={k}]');toca(F,'[data-a=sim]');anda(F,B);ok('apagar a nota não derruba a resposta do outro','Também gostei' in T(F,'.notas'));fecha(F)
    # previsao no dia seguinte
    for g in(B,F): g.clock.set_fixed_time(datetime.datetime(2027,1,11,15,0,tzinfo=datetime.timezone.utc));g.goto('http://127.0.0.1:8770/?uid='+('B' if g is B else 'F'));time.sleep(1.2)
    toca(F,'[data-v=l02][data-a=abre]');ok('um dia só não prevê','aparece depois de dois dias' in T(F));F.fill('#pagina','51');F.press('#pagina','Enter');time.sleep(.5);ok('previsão: 25 por dia, 141 restantes, 17/01','No ritmo de 25 por dia, termina em 17/01/2027' in T(F));fecha(F)
    # calendario
    toca(F,'.nav [data-v=numeros]');ok('calendário com 2 dias e páginas','Fran 2 dias' in T(F,'.tela') and F.locator('.cal.fran .n2, .cal.fran .n3').count()==2 and F.locator('.cal.fran i:not(.nd)').count()==365 and '20 min' in T(F,'.tela'));ok('calendário sem rolagem horizontal',larg(F));F.evaluate("document.querySelector('.cal').scrollIntoView()");F.screenshot(path='/tmp/j_cal.png');fecha(F)
    # terminar juntos
    toca(B,'[data-v=l02][data-a=abre]');toca(B,'[data-a=st][data-v=lido]');time.sleep(.3);m=banco()['dias']['bruno']['2027-01-11'];ok('terminar soma o resto do livro',list(m['s'].values())[0]['p']==170);toca(B,'[data-a=st][data-v=lendo]');time.sleep(.4);ok('desfazer tira as páginas',list(banco()['dias']['bruno']['2027-01-11']['s'].values())[0]['p']==0);toca(B,'[data-a=st][data-v=lido]');fecha(B);toca(F,'[data-v=l02][data-a=abre]');toca(F,'[data-a=st][data-v=lido]');fecha(F);time.sleep(.8);ok('os dois terminaram','Os dois terminaram' in T(B,'.plano') and 'terminaram juntos' in T(B,'.plano'))
    toca(B,'[data-a=xplano]');time.sleep(.5);ok('concluir tira o plano','plano' not in banco()['casa'] and F.locator('.plano').count()==0)
    # retrospectiva
    for g,nm in((F,'f'),(B,'b')): 
        toca(g,'[data-a=retro]');g.wait_for_selector('.rtimg img',timeout=25000);src=g.get_attribute('.rtimg img','src');open(f'/tmp/retro_{nm}.jpg','wb').write(base64.b64decode(src.split(',')[1]))
    ok('mês certo e citação dos dois','janeiro de 2027' in T(F) and 'vulnerável' in T(F));F.select_option('#rtf','p');time.sleep(.5);F.wait_for_selector('.rtimg img',timeout=25000);open('/tmp/retro_post.jpg','wb').write(base64.b64decode(F.get_attribute('.rtimg img','src').split(',')[1]));F.screenshot(path='/tmp/j_retro.png');ok('retrospectiva sem rolagem horizontal',larg(F))
    with F.expect_download() as dl: toca(F,'[data-a=guardaimg]')
    ok('salva a imagem',dl.value.suggested_filename=='biblioteca-2027-01.jpg');fecha(F);F.screenshot(path='/tmp/j_casa.png')
    ok('nenhum erro de código',not er);print(er)
except Exception as e: n[1]+=1;print('FALHOU no meio:',str(e)[:600])
finally: srv.kill();print('certos',n[0],'errados',n[1])
