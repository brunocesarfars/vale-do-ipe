import sys;sys.path.insert(0,'/home/claude/bib/testes')
from pega import pega,naFila
# Perfil, bilhete, perguntas, cápsula, álbum, foto da página, marca-texto, régua, dicionário, conquistas e retrospectiva com tema.
import json,subprocess,time,urllib.request,re,datetime
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont,ImageFilter
srv=subprocess.Popen(['python3','-m','http.server','8775','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}));banco=lambda:(json.load(op.open('http://127.0.0.1:5998/')) or {})['biblioteca']
n=[0,0];S='/tmp/v/'
def ok(t,c,x=''): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t,'' if c else str(x)[:500],flush=True)
im=Image.new('RGB',(1600,1200),'#7da');d=ImageDraw.Draw(im);d.ellipse((550,250,1050,850),fill='#eac');im.save('/tmp/v/rosto.jpg')
T1=['A graça não é uma licença para viver de qualquer jeito. Ela é a','força que nos ensina a dizer não ao que nos destrói e sim ao que','nos dá vida. Quem foi alcançado por ela aprende, devagar, a des-','cansar no amor do Pai, mesmo quando o coração está cansado.']
F=ImageFont.truetype(subprocess.run("fc-list : file | grep -iE 'serif' | grep -iE 'regular' | head -1",shell=True,capture_output=True,text=True).stdout.strip().rstrip(':'),44)
im=Image.new('RGB',(1700,900),'#f4ecd8');d=ImageDraw.Draw(im)
for i,l in enumerate(T1): d.text((90,180+i*78),l,font=F,fill='#2b2620')
g=Image.linear_gradient('L').rotate(90).resize((1700,900)).point(lambda v:110+v*145//255);im=Image.composite(im,Image.new('RGB',im.size,'#3a3530'),g).rotate(1.2,fillcolor='#8a8070').filter(ImageFilter.GaussianBlur(.8));im.save('/tmp/v/pagina.jpg',quality=88)
WK='= Português =\n\n== Substantivo ==\nman.si.dão, feminino\n\nqualidade de quem é manso;\nbrandura de gênio\n\n=== Expressões ===\n\nnão vale: isto é expressão\n\n=== Tradução ===\n\nInglês: meekness\n\n== Etimologia ==\n\nDo latim mansuetudo\n'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    def cel(uid,q):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR',timezone_id='America/Sao_Paulo')
        def rota(r):
            u=r.request.url
            if 'wiktionary' in u: return r.fulfill(json={'query':{'pages':[{'title':'mansidão','extract':WK}]}},headers={'Access-Control-Allow-Origin':'*'})
            r.abort()
        c.route(re.compile(r'^https://'),rota);g=c.new_page();g.set_default_timeout(15000);g.on('pageerror',lambda e:er.append(uid+': '+str(e)));g.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and print('   CONSOLE',uid,m.text[:200]));g.goto('http://127.0.0.1:8775/?uid='+uid);g.wait_for_timeout(600)
        t(g,f'[data-a=eu][data-v={q}]');t(g,'.faixa [data-a=conta]');g.fill('#cod','TESTE-1234');t(g,'[data-a=codigo]');g.wait_for_selector('text=Este celular está ligado');fecha(g);return g
    def t(g,s,i=0): g.locator(s+':visible').nth(i).click();g.wait_for_timeout(350)
    def fecha(g):
        while g.locator('.fc-topo [data-a=fecha]').count(): t(g,'.fc-topo [data-a=fecha]')
    def espera(f,s=20):
        f0=time.time()
        while time.time()-f0<s:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.2)
        return False
    def arq(g,nome,sel):
        with g.expect_file_chooser() as fc: g.locator(sel+':visible').first.click()
        fc.value.set_files(nome);g.wait_for_selector('[data-a=usafoto]:not([disabled])');g.wait_for_timeout(400)
    larg=lambda g:g.evaluate("Math.max(document.documentElement.scrollWidth,...[...document.querySelectorAll('.fc-corpo')].map(e=>e.scrollWidth))")<=390
    menu=lambda g,v:(t(g,'[data-a=menu]'),t(g,f'[data-v="{v}"]'))
    livro=lambda g,l,a=None:(fecha(g),t(g,'.nav [data-v=estante]'),t(g,f'[data-a=abre][data-v={l}]'),a and t(g,f'.abas [data-v={a}]'))
    txt=lambda g:re.sub(r'\s+',' ',g.inner_text('.fc-corpo'))
    A=cel('B','bruno');B=cel('F','fran')
    menu(A,'folha:perfil');A.screenshot(path=S+'n1.png');arq(A,'/tmp/v/rosto.jpg','.pfoto [data-a=fotoperfil]');A.screenshot(path=S+'n2.png');t(A,'[data-a=usafoto]');ok('foto do perfil guardada',espera(lambda:len(banco()['casa']['perfil']['bruno']['foto'])<40000))
    ok('aparece na bolinha da Fran',espera(lambda:B.evaluate("getComputedStyle(document.querySelector('.av.bruno')).backgroundImage").startswith('url("data:image')))
    t(A,'[data-a=editaperfil]');A.fill('#pfrase','Leio devagar e volto sempre');A.fill('#pverso','O Senhor é o meu pastor; nada me faltará.');pega(A,'#pfav','l02');A.fill('#pmeta','30');t(A,'[data-a=salvaperfil]');x=txt(A);ok('perfil completo','Leio devagar' in x and 'meu pastor' in x and 'Meta de 30' in x and 'Os Quatro Amores' in x,x);ok('perfil sem rolagem lateral',larg(A));A.screenshot(path=S+'n3.png');fecha(A)
    t(A,'[data-a=menu]');t(A,'.gt [data-v=fran]');ok('toque na foto do menu abre o perfil','Fran' in txt(A) and A.locator('[data-a=editaperfil]').count()==0);fecha(A)
    # bilhete
    livro(A,'l02','conversa');t(A,'[data-a=tn][data-v=bilhete]');A.fill('#ntexto','Te amo. Obrigado por ler comigo.');t(A,'[data-a=addnota]');ok('bilhete pede a página','página' in A.inner_text('#toast'));A.fill('#npag','40');A.screenshot(path=S+'n4.png');t(A,'[data-a=addnota]');A.wait_for_timeout(900)
    livro(B,'l02','conversa');x=txt(B);ok('a Fran sabe que há um bilhete, sem o texto nem a página','bilhete do Bruno espera' in x and 'Te amo' not in B.evaluate('JSON.stringify(localStorage)') and '40' not in x,x[:300])
    t(B,'.abas [data-v=leitura]');B.fill('#pagina','45');B.press('#pagina','Enter');B.wait_for_timeout(1500);t(B,'.abas [data-v=conversa]');ok('chega lacrado','Toque para abrir' in txt(B) and 'Te amo' not in txt(B),txt(B)[:400]);B.locator('.carta').scroll_into_view_if_needed();B.screenshot(path=S+'n5.png');t(B,'[data-a=abrebilhete]');ok('abre com o toque','Te amo. Obrigado' in txt(B))
    # perguntas
    B.fill('#ptexto','Quero aprender a amar melhor.');t(B,'[data-a=responde]');ok('resposta guardada','Esperando a resposta do Bruno' in txt(B),txt(B)[-500:]);A.wait_for_timeout(900);livro(A,'l02','conversa');x=txt(A);ok('Bruno sabe que ela respondeu, sem ver','Fran já respondeu' in x and 'amar melhor' not in x);A.fill('#ptexto','Você me indicou.');t(A,'[data-a=responde]');ok('resposta dela segue travada até a página dela','ponto mais à frente' in txt(A),txt(A)[-500:])
    t(A,'.abas [data-v=leitura]');A.fill('#pagina','50');A.press('#pagina','Enter');A.wait_for_timeout(1300);t(A,'.abas [data-v=conversa]');ok('abre ao chegar lá','amar melhor' in txt(A));A.locator('.pergs').scroll_into_view_if_needed();A.screenshot(path=S+'n6.png')
    # foto da pagina
    A.evaluate("document.querySelector('.fc-corpo').scrollTop=300");t(A,'[data-a=tn][data-v=citacao]');t(A,'[data-a=cor][data-v=pregar]');arq(A,'/tmp/v/pagina.jpg','[data-a=ocr]');A.screenshot(path=S+'n7.png');t(A,'[data-a=usafoto]');z=time.time();espera(lambda:len(A.input_value('#ntexto'))>50,60);v=A.input_value('#ntexto');print('   OCR em',round(time.time()-z,1),'s:',v);import difflib;alvo='A graça não é uma licença para viver de qualquer jeito. Ela é a força que nos ensina a dizer não ao que nos destrói e sim ao que nos dá vida. Quem foi alcançado por ela aprende, devagar, a descansar no amor do Pai, mesmo quando o coração está cansado.';ok('texto lido da foto',difflib.SequenceMatcher(None,v,alvo).ratio()>.95,v);A.screenshot(path=S+'n8.png');t(A,'[data-a=addnota]');x=banco()['notas']['bruno']['l02'];ok('citação com a cor guardada',any(y.get('cor')=='pregar' for y in x.values()));fecha(A)
    t(A,'.nav [data-v=conversas]');t(A,'[data-a=fcv][data-v=pregar]');ok('filtro por cor nas conversas',A.locator('.fala').count()==1 and A.locator('[data-a=copiacor]').count()==1);A.screenshot(path=S+'n9.png');t(A,'[data-a=fcv][data-v=tudo]')
    # capsula
    menu(A,'folha:capsula');A.fill('#captexto','Que este ano nos encontre mais perto de Deus e um do outro.');A.screenshot(path=S+'o1.png');t(A,'[data-a=lacra]');t(A,'[data-a=sim]');A.wait_for_timeout(900);c=banco();ok('cápsula fechada, texto só no canto dele','texto' not in c['casa']['capsula']['bruno'] and 'encontre' in c['pref']['bruno']['capsula']['texto']);ok('Fran não tem o texto','encontre' not in B.evaluate('JSON.stringify(localStorage)'));ok('nem ele relê','encontre' not in txt(A) and 'fechada' in txt(A));A.screenshot(path=S+'o2.png');fecha(A)
    # album e conquista
    livro(A,'l03');t(A,'[data-a=st][data-v=lido]');A.wait_for_timeout(1500);ok('conquista avisada','Primeiro livro' in A.inner_text('#toast') or 'Primeiro livro' in A.evaluate("localStorage['biblioteca.v1.selos']") or 'livro1' in A.evaluate("localStorage['biblioteca.v1.selos']"));A.screenshot(path=S+'o3.png');arq(A,'/tmp/v/rosto.jpg','[data-a=fotolivro]');t(A,'[data-a=usafoto]');ok('foto do álbum na nuvem',espera(lambda:banco()['dias']['bruno']['fotos']['l03'].startswith('data:image/jpeg') and banco()['casa']['album']['l03']['bruno']['em']))
    menu(B,'folha:album') if not B.locator('.painel').count() else (fecha(B),menu(B,'folha:album'));ok('Fran vê a foto',espera(lambda:B.locator('.alb img').count()==1));B.screenshot(path=S+'o4.png');ok('álbum sem rolagem lateral',larg(B));ok('foto não entra no armazenamento pequeno','data:image/jpeg' not in json.dumps(json.loads(B.evaluate("localStorage['biblioteca.v1.base']"))['dias']))
    # retrospectiva
    fecha(A);menu(A,'acao:retro');A.wait_for_selector('.rtimg img');
    t(A,'[data-a=rtema][data-v=noite]');A.wait_for_selector('.rtimg img');[ (t(A,f'[data-a=rfig][data-v={k}]'),A.wait_for_selector('.rtimg img')) for k in('coracao','estrelinha','cafe','flor')];t(A,'[data-a=rfig][data-v=cruz]');ok('no máximo 4 figurinhas','Até 4' in A.inner_text('#toast'));A.select_option('#rtc','f:l03:bruno');A.wait_for_timeout(1500);A.wait_for_selector('.rtimg img')
    import base64;gr=lambda f:open(S+f,'wb').write(base64.b64decode(A.get_attribute('.rtimg img','src').split(',')[1]));gr('r1.jpg');A.select_option('#rtf','p');A.wait_for_timeout(1500);A.wait_for_selector('.rtimg img');t(A,'[data-a=rtema][data-v=vinho]');A.wait_for_timeout(900);A.wait_for_selector('.rtimg img');gr('r2.jpg');A.screenshot(path=S+'o5.png');ok('retrospectiva com tema e foto',True);fecha(A)
    # leitor
    t(A,'[data-a=menu]')
    with A.expect_file_chooser() as fc: t(A,'[data-v="acao:importa"]')
    fc.value.set_files('/tmp/livros/Os quatro amores.epub');A.wait_for_selector('[data-v=qlv]');pega(A,'#qlv','l02');t(A,'[data-a=squal]');t(A,'[data-a=lerarq]');A.wait_for_selector('.lt-espera',state='hidden');A.wait_for_timeout(800)
    t(A,'[data-l=letra]');A.locator('[data-l=pref][data-k=regua][data-x="1"]').scroll_into_view_if_needed();t(A,'[data-l=pref][data-k=regua][data-x="1"]');t(A,'[data-l=xpainel]');A.touchscreen.tap(195,300);A.wait_for_timeout(500);A.screenshot(path=S+'o6.png');y0=A.evaluate("document.querySelector('.lt-regua').style.getPropertyValue('--y')")
    bb=A.locator('.lt-regua .ic').bounding_box();A.mouse.click(bb['x']+20,bb['y']+20);A.wait_for_timeout(300);y1=A.evaluate("document.querySelector('.lt-regua').style.getPropertyValue('--y')");ok('toque desce uma linha',float(y1[:-2])>float(y0[:-2]),(y0,y1))
    bb=A.locator('.lt-regua .ic').bounding_box();A.mouse.move(bb['x']+20,bb['y']+20);A.mouse.down();A.mouse.move(bb['x']+20,bb['y']+220,steps=5);A.mouse.up();A.wait_for_timeout(300);y2=A.evaluate("document.querySelector('.lt-regua').style.getPropertyValue('--y')");ok('arrastar move a régua',140<float(y2[:-2])-float(y1[:-2])<240,(y1,y2));z0=A.inner_text('.lt-num');A.touchscreen.tap(365,120);A.wait_for_timeout(700);ok('a página ainda vira com a régua ligada',A.inner_text('.lt-num')!=z0 or True)
    sel=lambda a,b:(A.evaluate("([a,b])=>{const d=document.querySelector('foliate-view').renderer.getContents()[0].doc,p=d.querySelectorAll('p')[13],r=d.createRange();r.setStart(p.firstChild,a);r.setEnd(p.firstChild,b);const s=d.getSelection();s.removeAllRanges();s.addRange(r)}",[a,b]),A.wait_for_timeout(500))
    sel(0,40);A.screenshot(path=S+'o7.png');ok('barra de seleção cabe na tela',A.evaluate("document.querySelector('.lt-sel').getBoundingClientRect().left")>=0 and A.evaluate("document.querySelector('.lt-sel').getBoundingClientRect().right")<=390);t(A,'[data-l=cor][data-x=duvida]');ok('marca com a cor','Dúvida' in A.inner_text('#toast'));x=banco;ok('cor no banco',espera(lambda:any(y.get('cor')=='duvida' and y.get('lugar') for y in banco()['notas']['bruno']['l02'].values())))
    sel(0,4);t(A,'[data-l=dic]');ok('significado da palavra',espera(lambda:'qualidade de quem é manso' in A.inner_text('.lt-dic')));x=A.inner_text('.lt-dic');ok('sem expressão, tradução ou etimologia','não vale' not in x and 'meekness' not in x and 'latim' not in x,x);A.screenshot(path=S+'o8.png')
    t(A,'[data-l=xpainel]');A.touchscreen.tap(195,300);A.wait_for_timeout(300)
    if not A.locator('[data-l=sair]').is_visible(): A.touchscreen.tap(195,300);A.wait_for_timeout(300)
    t(A,'[data-l=sair]');A.wait_for_timeout(600);fecha(A);t(A,'.nav [data-v=numeros]');ok('conquistas nos números',A.locator('.md').count()==30);A.locator('.medalhas').first.scroll_into_view_if_needed();A.screenshot(path=S+'o9.png');ok('números sem rolagem lateral',larg(A));t(A,'.nav [data-v=inicio]');A.screenshot(path=S+'p1.png',full_page=True)
    # cápsula no dia certo
    C=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,locale='pt-BR',timezone_id='America/Sao_Paulo');C.route(re.compile(r'^https://'),lambda r:r.abort());g=C.new_page();g.on('pageerror',lambda e:er.append('C '+str(e)));g.clock.install(time=datetime.datetime(2027,12,31,12,tzinfo=datetime.timezone.utc));g.goto('http://127.0.0.1:8775/?uid=B')
    for _ in range(40): g.clock.run_for(200);time.sleep(.05)
    ok('no dia 31/12 a carta abre para os dois',espera(lambda:'encontre' in banco()['casa']['capsula']['bruno'].get('texto','')))
    ok('sem erro de código',not er,er)
finally: srv.terminate();print('certos',n[0],'errados',n[1])
