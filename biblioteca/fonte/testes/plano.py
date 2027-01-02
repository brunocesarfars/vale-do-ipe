# O caso do Bruno: ele começou o livro do plano, a Fran está em outro.
import subprocess,time,json,urllib.request,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8781','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1);n=[0,0]
def ok(t,c,x=''): n[0 if c else 1]+=1;print('ok    ' if c else 'FALHOU',t,'' if c else x)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);G={}
    def t(g,s,i=0): g.locator(s+':visible').nth(i).click();g.wait_for_timeout(350)
    def fecha(g):
        while g.locator('.fc-topo [data-a=fecha]:visible').count(): t(g,'.fc-topo [data-a=fecha]')
    for u,q in(('B','bruno'),('F','fran')):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,locale='pt-BR',color_scheme='dark');c.route(re.compile('^https://'),lambda r:r.abort());g=G[u]=c.new_page();g.set_default_timeout(9000);g.goto('http://127.0.0.1:8781/?uid='+u);g.wait_for_timeout(700);t(g,f'[data-a=eu][data-v={q}]');t(g,'.faixa [data-a=conta]');g.fill('#cod','TESTE-1234');t(g,'[data-a=codigo]');g.wait_for_selector('text=Este celular está ligado');fecha(g)
    B,F=G['B'],G['F'];T=lambda g:re.sub(r'\s+',' ',g.inner_text('.plano'))
    def livro(g,l): fecha(g);t(g,'.nav [data-v=estante]');t(g,f'[data-a=abre][data-v={l}]')
    livro(B,'l05');t(B,'[data-a=plano]');t(B,'[data-a=splano]');livro(B,'l05');t(B,'[data-a=st][data-v=lendo]');fecha(B);livro(F,'l02');t(F,'[data-a=st][data-v=lendo]');fecha(F)
    for g in(B,F): t(g,'.nav [data-v=inicio]');g.wait_for_timeout(500)
    for nome,g in(('do Bruno',B),('da Fran',F)): x=T(g);ok('no aparelho '+nome+', só o Bruno tem meta','Bruno página ainda não marcada' in x and x.count('Meta de hoje')==1 and 'Fran ainda não começou' in x and 'Lendo agora: Os Quatro Amores' in x,x)
    livro(B,'l05');B.fill('#pagina','12');B.press('#pagina','Enter');B.wait_for_timeout(600);fecha(B);t(B,'.nav [data-v=inicio]');F.wait_for_timeout(600)
    for g in(B,F): x=T(g);ok('marcar a página muda só o Bruno','Bruno está na página 12' in x and 'Fran ainda não começou' in x,x)
    B.locator('.plano').scroll_into_view_if_needed();B.locator('.plano').screenshot(path='/tmp/v/plano.png')
finally: srv.kill();print('certos',n[0],'errados',n[1])
