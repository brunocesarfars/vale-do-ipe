import sys;sys.path.insert(0,'/home/claude/bib/testes')
from pega import pega,naFila
import subprocess,time
from playwright.sync_api import sync_playwright
s=subprocess.Popen(['python3','-m','http.server','8776','--bind','127.0.0.1'],cwd='/home/claude/bib/dist',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
with sync_playwright() as p:
    c=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']).new_context(viewport={'width':390,'height':800});c.set_default_timeout(9000);c.route('https://**',lambda r:r.abort());g=c.new_page();g.goto('http://127.0.0.1:8776/');g.evaluate('navigator.serviceWorker.ready.then(()=>1)');g.wait_for_timeout(1500);g.click('[data-v=bruno]');g.wait_for_timeout(500);print('guardados',g.evaluate('caches.keys()'),flush=True);g.click('[data-a=menu]');g.wait_for_timeout(400)
    with g.expect_file_chooser() as f: g.click('[data-v="acao:importa"]')
    f.value.set_files('/tmp/livros/O Peregrino.pdf');g.wait_for_timeout(2500);pega(g,'#qlv','');g.click('[data-a=squal]');g.wait_for_timeout(1000);s.kill();s.wait();print('caiu o servidor',flush=True);g.reload(wait_until='commit');g.wait_for_timeout(6000);g.click('.nav [data-v=estante]');g.wait_for_timeout(500);g.locator('.livro:has(.sarq)').click();g.wait_for_timeout(500);g.click('[data-a=lerarq]');g.wait_for_timeout(3000);print('SEM INTERNET:',g.inner_text('.lt-num'),g.locator('.lt-pg canvas').count(),'telas')
