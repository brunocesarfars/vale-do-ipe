# Gera a retrospectiva em vários casos, com capas inventadas, para conferir olhando.
import subprocess,json,io,base64,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from playwright.sync_api import sync_playwright
O='/tmp/rt/'
def capa(n):
    random.seed(n);pal=[((178,52,38),(240,196,120)),((24,60,92),(214,226,232)),((238,232,218),(40,40,44)),((44,92,70),(235,205,140)),((226,160,44),(60,30,20)),((92,52,110),(240,214,226)),((250,250,250),(190,40,40))][n%7]
    i=Image.new('RGB',(600,900),pal[0]);d=ImageDraw.Draw(i)
    for k in range(6): x,y,t=random.randint(0,600),random.randint(250,900),random.randint(60,230);d.ellipse([x-t,y-t,x+t,y+t],fill=tuple((a*2+b)//3 for a,b in zip(*pal)) if k%2 else pal[0])
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',74);d.multiline_text((50,70),['O Jardim\nSecreto','Cartas\ndo Norte','Quase\nInverno','A Casa\nVerde','Sol de\nAgosto','Noites\nClaras','O Sal da\nTerra'][n%7],fill=pal[1],font=f,spacing=10);b=io.BytesIO();i.save(b,'JPEG');return b.getvalue()
subprocess.run("npx esbuild src/retro.js --bundle --global-name=R --define:__TESTE__=true --outfile=/tmp/rt/retro.js --log-level=error",shell=True,check=True,cwd='/home/claude/bib')
foto=Image.linear_gradient('L').resize((1200,900));fb=io.BytesIO();Image.merge('RGB',(foto,foto.rotate(90,expand=False).resize((1200,900)),foto)).save(fb,'JPEG');FT='data:image/jpeg;base64,'+base64.b64encode(fb.getvalue()).decode()
L={f'x{n}':{'titulo':t,'autor':'Ana Prado','capa':'' if n in(7,8) else f'https://c/{n}.jpg'} for n,t in enumerate(['a','b','c','d','e','f','g','As Extraordinárias Circunstâncias do Amor','Confissões'])}
def R(l,le=0,p=348,d=12,m=420,q=None): x=[{'id':i,'quem':(q or ['bruno'])} for i in l];return {'lidos':[] if le else x,'lendo':x if le else [],'p':p,'dias':d,'min':m,'citacoes':[],'vazio':False}
C={'id':'x0','texto':'Ler a dois é descobrir que a mesma frase pode morar em duas casas ao mesmo tempo.'};CL={'id':'x1','texto':' '.join(['Há livros que a gente termina e há livros que continuam lendo a gente muito depois da última página.']*4)};DS=['bruno','fran']
casos={'1':dict(r=R(['x0'])),'2':dict(r=R(['x1','x4'],q=DS),quem=DS,citacao=C),'3':dict(r=R(['x3','x0','x1'],q=DS),quem=DS),'3lendo':dict(r=R(['x0','x3','x7'],le=1,p=61,d=2,m=0),mes='2027-02'),'4':dict(r=R(['x2','x5','x4','x0']),tema='vinho'),'5':dict(r=R(['x0','x1','x2','x3','x4'],p=12480),tema='noite',mes='2027-05'),'8':dict(r=R(['x0','x1','x2','x3','x4','x5','x6','x8'],q=DS,m=3000),quem=DS,tema='ceu',mes='2027-09'),'sem':dict(r=R(['x7','x8'],m=0)),'claro':dict(r=R(['x2','x1','x4']),tema='papel',citacao=CL,figuras=['coracao','cafe','estrelinha','flor']),'foto':dict(r=R(['x0','x1']),retrato=FT),'nada':dict(r=R([],p=40,d=1,m=0))}
with sync_playwright() as p:
    g=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']).new_page()
    def rota(r):
        u=r.request.url
        if 'wsrv' in u: n=int(u.split('%2F')[-1].split('.')[0]);return r.fulfill(body=capa(n),headers={'content-type':'image/jpeg','access-control-allow-origin':'*'})
        if u=='https://a.test/': return r.fulfill(body='<style>@font-face{font-family:Literata;src:url(/literata.woff2);font-weight:200 900}@font-face{font-family:Figtree;src:url(/figtree.woff2);font-weight:300 900}</style>',headers={'content-type':'text/html'})
        r.fulfill(path='/home/claude/bib/pub/fontes/'+u.split('/')[-1])
    g.route(__import__('re').compile('^https:'),rota);g.goto('https://a.test/');g.add_script_tag(path=O+'retro.js')
    for post in (0,1):
        q=[]
        for k,v in casos.items():
            a=dict(mes='2027-01',quem=['bruno'],livros=L,post=bool(post));a.update(v);b=g.evaluate("a=>R.desenha(a).then(c=>c.toDataURL('image/jpeg',.9))",a);i=Image.open(io.BytesIO(base64.b64decode(b.split(',')[1])));i.save(f'{O}{"p" if post else "s"}-{k}.jpg');q.append(i.resize((360,640 if not post else 450)))
        h=q[0].height;m=Image.new('RGB',(360*6+50,h*2+10),'white');[m.paste(x,((n%6)*370,(n//6)*(h+10))) for n,x in enumerate(q)];m.save(f'{O}{"posts" if post else "stories"}.png')
