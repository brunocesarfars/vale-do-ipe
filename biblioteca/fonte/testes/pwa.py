import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8773','--bind','127.0.0.1'],cwd='/home/claude/bib/dist',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2);g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
    g.goto('http://127.0.0.1:8773/');g.click('[data-v=fran]');g.wait_for_timeout(2500);srv.terminate();srv.wait();g.reload();g.wait_for_selector('.nav',timeout=15000);g.click('.nav [data-v=estante]');g.wait_for_timeout(400);print('abre sem servidor:',g.locator('.livro').count(),'livros; erros',er)
    g.click('.topo [data-a=conta]');print(g.inner_text('.fc-corpo')[:120]);g.click('.fc-topo [data-a=fecha]');g.wait_for_timeout(400);g.evaluate("document.querySelector('.grupo').scrollIntoView()");g.screenshot(path='/tmp/s_lista.png')
