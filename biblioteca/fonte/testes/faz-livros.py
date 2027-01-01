# Gera livros de teste: EPUB, EPUB travado, PDF com texto, PDF só de imagem, TXT.
import zipfile,os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A5
D='/tmp/livros/';os.makedirs(D,exist_ok=True)
fr=['A graça de Deus alcança quem já desistiu de si mesmo.','O coração humano procura descanso em muitos lugares, mas só encontra repouso quando volta para casa.','Quem ama se expõe, e quem se expõe pode se ferir.','A misericórdia não é um sentimento passageiro; é o modo como Deus decidiu tratar o seu povo.','Ninguém caminha sozinho quando caminha com a igreja.','Há uma alegria que não depende das circunstâncias do dia.']
def par(c,i): return ' '.join(fr[(c*3+i*5+j)%6] for j in range(5))
def epub(nome,trava=False,script=False):
    z=zipfile.ZipFile(D+nome,'w');z.writestr('mimetype','application/epub+zip',zipfile.ZIP_STORED)
    z.writestr('META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="O/c.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
    if trava: z.writestr('META-INF/rights.xml','<rights/>')
    n=8;z.writestr('O/c.opf','<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="i"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="i">urn:isbn:9788578601119</dc:identifier><dc:title>Os quatro amores</dc:title><dc:creator>C. S. Lewis</dc:creator><dc:language>pt-BR</dc:language></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'+''.join(f'<item id="c{i}" href="c{i}.xhtml" media-type="application/xhtml+xml"/>' for i in range(n))+'</manifest><spine>'+''.join(f'<itemref idref="c{i}"/>' for i in range(n))+'</spine></package>')
    z.writestr('O/nav.xhtml','<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>'+''.join(f'<li><a href="c{i}.xhtml">Capítulo {i+1}</a></li>' for i in range(n))+'</ol></nav></body></html>')
    for i in range(n): z.writestr(f'O/c{i}.xhtml',f'<html xmlns="http://www.w3.org/1999/xhtml"><head><title>c</title>'+('<script>parent.INVADIU=1;try{parent.Nativo.calar()}catch(e){}</script>' if script else '')+f'</head><body'+(' onload="parent.INVADIU=2"' if script else '')+f'><h1>Capítulo {i+1}</h1>'+''.join(f'<p>{par(i,k)}</p>' for k in range(14))+(f'<p>A palavra rara é jabuticabeira.</p>' if i==5 else '')+'</body></html>')
    z.close()
epub('Os quatro amores.epub');epub('travado.epub',True);epub('script.epub',script=True)
def pdf(nome,n,img=False):
    c=canvas.Canvas(D+nome,pagesize=A5);c.setTitle('O Peregrino');c.setAuthor('John Bunyan');W,H=A5
    for p in range(1,n+1):
        if p in(1,11,31): c.bookmarkPage(f'p{p}');c.addOutlineEntry(f'Parte {[1,11,31].index(p)+1}',f'p{p}')
        if img: c.rect(40,60,300,400,fill=1);c.showPage();continue
        c.setFont('Times-Italic',8);c.drawCentredString(W/2,H-28,'O PEREGRINO');c.setFont('Times-Roman',8);c.drawCentredString(W/2,22,str(p));y=H-60
        if p in(1,11,31): c.setFont('Times-Bold',17);c.drawString(45,y,f'Parte {[1,11,31].index(p)+1}');y-=34
        c.setFont('Times-Roman',11)
        k=0
        while y>60:
            ws=(f'Página {p}, parágrafo {k+1}. '+par(p,k)).split();l='';first=True;k+=1
            while ws and y>45:
                x=57 if first else 45
                while ws and c.stringWidth(l+' '+ws[0],'Times-Roman',11)<W-45-x: l=(l+' '+ws.pop(0)).strip()
                if ws and len(ws[0])>9 and c.stringWidth(l+' '+ws[0][:5]+'-','Times-Roman',11)<W-45-x: w=ws.pop(0);l+=' '+w[:5]+'-';ws.insert(0,w[5:])
                c.drawString(x,y,l);l='';y-=14;first=False
        c.showPage()
    c.save()
pdf('O Peregrino.pdf',40);pdf('escaneado.pdf',6,True)
open(D+'notas soltas.txt','w',encoding='windows-1252').write('Capítulo 1\n\n'+'\n\n'.join(par(1,i) for i in range(30))+'\n\nCapítulo 2\n\n'+'\n\n'.join(par(2,i) for i in range(30)))
open(D+'foto.jpg','wb').write(b'\xff\xd8\xff\xe0lixo'*50);open(D+'quebrado.epub','wb').write(b'PK\x03\x04'+b'x'*900)
b=bytearray(300);b[60:68]=b'BOOKMOBI';b[78:82]=(100).to_bytes(4,'big');b[112:114]=(2).to_bytes(2,'big');open(D+'kindle.azw','wb').write(b)
