#!/usr/bin/env python3
"""PDF to Word fidelity score. Usage: python3 scripts/fidelity.py source.pdf converted.docx
Renders the .docx with LibreOffice, then compares it with the source PDF:
  text recall     share of the PDF's words (multiset) found in the docx
  text precision  share of the docx's words that exist in the PDF
  image recall    pictures in the docx vs distinct pictures in the PDF (repeating logos/headers excluded)
  page ratio      PDF pages / docx pages (1.0 = same length)
  order score     longest-common-subsequence share of the PDF word order kept in the docx
Needs: soffice, pdftotext, pdfimages, pdfinfo (poppler). Prints a table and one JSON line."""
import sys,os,re,subprocess,tempfile,zipfile,json,collections,difflib
def run(*a):return subprocess.run(a,capture_output=True,text=True).stdout
def words(t):return re.findall(r"[\w']+",t.lower())
src,docx=sys.argv[1],sys.argv[2]
tmp=tempfile.mkdtemp();d=os.path.join(tmp,'o.docx');open(d,'wb').write(open(docx,'rb').read())
subprocess.run(['soffice','--headless','--convert-to','pdf','--outdir',tmp,d],capture_output=True,timeout=300)
out=os.path.join(tmp,'o.pdf')
sw=words(run('pdftotext','-layout',src,'-'));dw=words(run('pdftotext','-layout',out,'-'))
cs,cd=collections.Counter(sw),collections.Counter(dw);inter=sum((cs&cd).values())
recall=inter/max(1,len(sw));prec=inter/max(1,len(dw))
pg=lambda f:int(re.search(r'Pages:\s+(\d+)',run('pdfinfo',f)).group(1))
ps,pd=pg(src),pg(out)
# distinct source pictures (same size and position on 3+ pages = running header/footer)
lst=[l.split() for l in run('pdfimages','-list',src).splitlines()[2:] if l.strip()]
pics=[l for l in lst if l[2]=='image'];cnt=collections.Counter((l[3],l[4]) for l in pics)
distinct=sum(1 for l in pics if cnt[(l[3],l[4])]<3)
z=zipfile.ZipFile(docx);dimg=len([n for n in z.namelist() if re.match(r'word/media/.+\.(png|jpe?g)$',n)])
ximg=min(1.0,dimg/distinct) if distinct else 1.0
# word order on a sample to stay fast
a,b=sw[:6000],dw[:7000];sm=difflib.SequenceMatcher(None,a,b,autojunk=False);order=sum(m.size for m in sm.get_matching_blocks())/max(1,len(a))
score=round(100*(0.35*recall+0.15*prec+0.2*ximg+0.15*min(ps,pd)/max(ps,pd)+0.15*order),1)
r=dict(text_recall=round(recall,3),text_precision=round(prec,3),pdf_images_distinct=distinct,docx_images=dimg,image_recall=round(ximg,3),pdf_pages=ps,docx_pages=pd,order=round(order,3),score=score)
for k,v in r.items():print(f'{k:20}{v}')
print(json.dumps(r))
