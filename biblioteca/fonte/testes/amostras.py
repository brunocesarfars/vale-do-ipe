import subprocess,time,glob,base64
from playwright.sync_api import sync_playwright
s=subprocess.Popen(['python3','-m','http.server','8774','--bind','127.0.0.1'],cwd='/home/claude/bib/teste',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
with sync_playwright() as p:
    g=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']).new_context(viewport={'width':390,'height':800}).new_page();g.route('https://**',lambda r:r.abort());g.goto('http://127.0.0.1:8774/');g.add_script_tag(url='leitor/leitor.js')
    for a in sorted(glob.glob('/home/claude/bfabiszewski/libmobi/tests/samples/*')):
        r=g.evaluate("""async([n,b])=>{const f=new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n);try{const d=await Leitor.examina(f);const e=document.querySelector('#leitor');e.className='on';const c=await Leitor.abre(e,f,{titulo:'x',tipo:d.tipo},null,new Proxy({lePrefs:()=>({}),citacoes:()=>[],ic:()=>''},{get:(o,k)=>o[k]||(()=>{})}));await new Promise(r=>setTimeout(r,500));const t=e.querySelector('foliate-view').renderer.getContents()[0].doc.body.innerText.trim().slice(0,70);c.fecha();return [d.tipo,d.titulo,d.autor,t]}catch(x){return 'ERRO '+x.message}}""",[a.split('/')[-1],base64.b64encode(open(a,'rb').read()).decode()]);print(a.split('/')[-1],'=>',r)
s.kill()
