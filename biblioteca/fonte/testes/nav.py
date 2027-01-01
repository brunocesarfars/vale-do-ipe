# Anda pelo aplicativo como uma pessoa: troca de aba, abre o menu ou a aba do livro antes de tocar ou ler.
import re
MENU={'plano':'folha:plano','fila':'folha:fila','grupos':'folha:grupos','retro':'acao:retro','csv':'acao:csv','json':'acao:json','faltam':'acao:faltam','conta':'folha:conta'}
class Cel:
    def __init__(s,g): s.__dict__['g']=g
    def __getattr__(s,k): return getattr(s.g,k)
    def _v(s,q): 
        l=s.g.locator(q); return any(l.nth(i).is_visible() for i in range(min(l.count(),4)))
    def anda(s):
        try: s.g.clock.run_for(60)
        except Exception: pass
    def garante(s,q):
        g=s.g
        if s._v(q): return q
        m=re.search(r'data-a=(\w+)\]',q)
        if g.locator('.painel').count():
            if q.strip()=='#capitulo' or q in('#inicio','#fim','#formato','#pct'):
                if s._v('[data-a=maisd]'): g.locator('[data-a=maisd]').click();return q
            r=g.evaluate("q=>{const e=document.querySelector('#folha '+q);const a=e&&e.closest('[data-aba]');return a&&a.hidden?a.dataset.aba:null}",q.split(' ')[-1] if ' ' in q and not q.startswith('.painel') else q)
            if r: g.locator(f'.abas [data-v={r}]').click()
            return q
        if g.locator('.nav').count()==0: return q
        if m and m[1]=='stats': g.locator('.nav [data-v=numeros]').click();return None
        if m and m[1] in MENU and not (m[1]=='grupos'): g.locator('[data-a=menu]').click();g.wait_for_selector('#menu.on');g.wait_for_timeout(1);g.locator(f'[data-a=m][data-v="{MENU[m[1]]}"]').click();return None
        al='inicio' if re.match(r'^\.(meta|plano|faixa|convite|semana|heroi)',q) else 'numeros' if re.match(r'^\.(cal|graf|tab|aneis)',q) else 'estante'
        g.locator(f'.nav [data-v={al}]').click();s.anda();return q
    def toca(s,q,i=0):
        if q=='[data-a=fecha]':
            if s.g.locator('.painel').count()==0: return
            q='.fc-topo [data-a=fecha]'
        r=s.garante(q)
        if r is None: s.anda();return
        l=s.g.locator(q);k=[j for j in range(l.count()) if l.nth(j).is_visible()];l.nth(k[i] if k else i).click();s.anda()
        if q=='[data-a=st][data-v=lido]' and s.g.locator('.festa').count(): s.g.locator('[data-a=verlivro]').click()
    def fill(s,q,v): s.garante(q);s.g.fill(q,v)
    def press(s,q,v): s.g.press(q,v)
    def inner_text(s,q):
        if q=='.fc-corpo' and s.g.locator('.painel [data-aba]').count(): return s.g.evaluate("[...document.querySelectorAll('.ficha,[data-aba]')].map(e=>{const h=e.hidden;e.hidden=false;const t=e.innerText;e.hidden=h;return t}).join('\\n')")
        if 'data-a=abre]' in q and q.startswith('[data-v') and not s.g.locator('.painel').count(): s.garante('.livro');return s.g.inner_text('.livro'+q)
        if q in('.fc-corpo','main') or q.startswith(('.livro','[data-v','.meta','.plano','.faixa')): 
            if q!='.fc-corpo': s.garante('.livro' if q=='main' else q)
        elif s.g.locator('.painel').count(): s.garante(q)
        return s.g.inner_text(q)
    def locator(s,q):
        if q.startswith('.livro') and s.g.locator('.painel').count()==0 and s.g.locator('.nav').count(): s.garante('.livro') if s.g.locator('.livro').count()==0 and not s.g.locator('.nada').count() else None
        return s.g.locator(q)
