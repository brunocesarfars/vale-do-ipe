# Escolher livro com 300 livros na estante.
import json,subprocess,time,re,random
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8776','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
n=[0,0];S='/tmp/v/'
def ok(t,c,x=''): n[0 if c else 1]+=1;print(('ok    ' if c else 'FALHOU'),t,'' if c else str(x)[:400],flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);er=[]
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR');c.route(re.compile('^https://'),lambda r:r.abort());g=c.new_page();g.set_default_timeout(8000);g.on('pageerror',lambda e:er.append(str(e)));g.goto('http://127.0.0.1:8776/');g.wait_for_timeout(700)
    t=lambda s:(g.locator(s+':visible').first.click(),g.wait_for_timeout(300))
    t('[data-a=eu][data-v=bruno]');t('.nav [data-v=estante]');t('[data-a=abre][data-v=l05]');t('[data-a=fav]');g.wait_for_timeout(1200);random.seed(3)
    A=['Graça','Esperança','Casamento','Oração','Igreja','Silêncio','Jornada','Família','Verdade','Zelo','Kairós','Último Dia','Ética','Vocação','Nuvem','Hábito'];B=['do Peregrino','em Cristo','na Cidade','e a Cruz','para Hoje','sem Medo','do Coração'];N=['Ana Prado','João Lima','C. H. Dias','Élida Souza','Marta Reis','Zeca Moura']
    nv={f'x{i:03d}':{'titulo':random.choice(['','A ','O '])+A[i%16]+' '+B[i%7]+(f' {i//112+1}' if i>111 else ''),'autor':N[i%6],'ordem':100+i,'grupo':'','sub':''} for i in range(276)}
    g.goto('http://127.0.0.1:8776/manifest.webmanifest');
    g.evaluate("nv=>{const k='biblioteca.v1.base',b=JSON.parse(localStorage[k]);Object.assign(b.casa.livros,nv);const gs=Object.keys(b.casa.grupos);Object.keys(nv).forEach((i,j)=>b.casa.livros[i].grupo=gs[j%gs.length]);b.casa.fila=[];localStorage[k]=JSON.stringify(b)}",nv);g.goto('http://127.0.0.1:8776/');g.wait_for_timeout(900)
    tot=g.evaluate("Object.keys(JSON.parse(localStorage['biblioteca.v1.base']).casa.livros).length");print('   livros',tot)
    t('[data-a=menu]');t('[data-v="folha:fila"]');g.screenshot(path=S+'z0.png');z=time.time();t('#folha [data-a=fa]');print('   abriu em',round(time.time()-z-.3,2),'s')
    tit=lambda:g.evaluate("[...document.querySelectorAll('.er .ft b')].map(e=>e.textContent)")
    l=tit();ok('todos aparecem',len(l)==tot,len(l));ok('ordem alfabética',l==g.evaluate("l=>l.slice().sort((a,b)=>a.localeCompare(b,'pt-BR',{sensitivity:'base',numeric:true,ignorePunctuation:true}))",l),l[:8]);g.screenshot(path=S+'z1.png')
    bb=g.locator('#et i[data-l=N]').bounding_box();g.touchscreen.tap(bb['x']+15,bb['y']+8);g.wait_for_timeout(300);top=g.evaluate("(()=>{const q=document.querySelector('#es'),r=q.getBoundingClientRect();return [...q.querySelectorAll('h3')].filter(h=>h.getBoundingClientRect().top<=r.top+2).pop().textContent})()");ok('letra na lateral pula para a parte certa',top=='N',top);g.screenshot(path=S+'z2.png')
    z=time.time();g.fill('#eq','humilde');g.wait_for_timeout(250);l=tit();ok('busca acha por autor ou título',0<len(l)<4,l);g.fill('#eq','cristianisno');g.wait_for_timeout(250);ok('busca aceita erro de digitação','Cristianismo Puro e Simples' in tit(),tit());g.fill('#eq','lewis');g.wait_for_timeout(250);ok('busca por autor',len(tit())>=2,tit());t('#es .er');g.fill('#eq','oracao cruz');g.wait_for_timeout(250);ok('sem acento e com duas palavras',len(tit())>0 and all('Oração' in x and 'Cruz' in x for x in tit()),tit());t('#es .er');g.screenshot(path=S+'z3.png');ok('marca vários, com a contagem','2 livros' in g.inner_text('#ef'),g.inner_text('#ef'))
    g.fill('#eq','qqqq');g.wait_for_timeout(250);ok('sem resultado explica','Nenhum livro encontrado' in g.inner_text('#es'));g.fill('#eq','');g.wait_for_timeout(250);ok('o que foi marcado continua',g.locator('.er.on').count()==2)
    t('.fc[data-v^="g:"]');ok('filtro por grupo',len(tit())<tot and g.inner_text('#en').split()[0]==str(len(tit())),g.inner_text('#en'));g.select_option('#eord','autor');g.wait_for_timeout(200);ok('ordem por autor',g.locator('#es h3').count()>=3);g.select_option('#eord','az');t('.fc[data-v=""]');t('[data-a=esorte]');ok('sorteio marca um',g.locator('.er.on').count()==3)
    ok('sem rolagem lateral',g.evaluate("document.querySelector('#escolhe').scrollWidth")<=390);t('[data-a=eusa]');ok('os três foram para a fila',g.locator('#fila li').count()==3 and not g.locator('#escolhe.on').count());g.screenshot(path=S+'z4.png')
    a=g.locator('#fila li').nth(2).get_attribute('data-id');t('#fila li:nth-child(3) [data-a=fs]');ok('pôr em primeiro',g.locator('#fila li').nth(0).get_attribute('data-id')==a);g.locator('#fila .alca').first.focus();g.keyboard.press('ArrowDown');g.wait_for_timeout(200);ok('setas do teclado movem',g.locator('#fila li').nth(1).get_attribute('data-id')==a)
    t('#folha [data-a=fa]');ok('o que está na fila não aparece de novo',len(tit())==tot-3,len(tit()));
    for i in range(20): g.locator('.er').nth(i).click()
    t('[data-a=eusa]');q=g.locator('.fc-corpo');h=g.locator('#fila .alca').first.bounding_box();id0=g.locator('#fila li').first.get_attribute('data-id');g.mouse.move(h['x']+15,h['y']+20);g.mouse.down();g.mouse.move(h['x']+15,800,steps=6);g.mouse.move(h['x']+15,830,steps=2);g.wait_for_timeout(2500);g.mouse.up();g.wait_for_timeout(300);ps=g.evaluate("i=>[...document.querySelectorAll('#fila li')].findIndex(l=>l.dataset.id===i)",id0);ok('arrastar rola a fila longa',ps>12,ps)
    t('#folha [data-a=fa]');g.go_back();g.wait_for_timeout(300);ok('voltar do Android fecha só o seletor',not g.locator('#escolhe.on').count() and g.locator('#fila').count()==1);g.go_back();g.wait_for_timeout(300);ok('e depois a fila',not g.locator('#fila').count())
    t('.nav [data-v=estante]');g.select_option('#ordem','az');g.wait_for_timeout(300);l=g.evaluate("[...document.querySelectorAll('.lista .tit')].map(e=>e.textContent)");ok('estante em ordem alfabética',len(l)==tot and l[0].startswith('A '),l[:4]);g.screenshot(path=S+'z5.png');ok('sem erro de código',not er,er)
    g.evaluate("localStorage['biblioteca.v1.tema']='\"escuro\"'");g.reload();g.wait_for_timeout(700);t('[data-a=menu]');t('[data-v="folha:fila"]');g.screenshot(path=S+'z6.png');t('#folha [data-a=fa]');g.locator('.er').nth(1).click();g.wait_for_timeout(200);g.screenshot(path=S+'z7.png')
finally: srv.terminate();print('certos',n[0],'errados',n[1])
