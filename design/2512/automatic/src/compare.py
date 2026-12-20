import pypdf as pdf,json
frames=pdf.PdfReader('frame.pdf')
out=pdf.PdfWriter()
idx=0
for a,f,title,l,r,pairs in json.load(open('pages.json')):
 src=[pdf.PdfReader('poc/'+a+'.pdf'),pdf.PdfReader('candidate/'+f+'.pdf')]
 it=pdf.PdfWriter()
 for k,n in enumerate([l,r]):
  assert set(x[k] for x in pairs)==set(range(1,n+1)) and len(src[k].pages)==n
 for i,j,topic in pairs:
  page=frames.pages[idx]
  for doc,num,left in zip(src,[i,j],[13,621]):
   s=doc.pages[num-1]
   s.pop('/Annots',None)
   assert abs(float(s.mediabox.width)-596)<2 and abs(float(s.mediabox.height)-842)<2
   page.merge_translated_page(s,left,15)
  it.add_page(page)
  out.add_page(page)
  if topic=='冒頭':parent=out.add_outline_item(title,idx)
  out.add_outline_item(topic,idx,parent=parent)
  it.add_outline_item(topic,len(it.pages)-1)
  idx+=1
 it.write(f+'-compare.pdf')
assert len(frames.pages)==idx
out.write('compare.pdf')
print(idx, 'pages',len(pdf.PdfReader('compare.pdf').pages))
