// Create a page map by matching the shared capture index and section titles.
// Include every page even if the other design has no equivalent section.
const fs=require('fs'),path=require('path'),cheerio=require('cheerio'),{chromium}=require('./capture.cjs'),{safe}=require('./model.cjs')
const dir=path.resolve(process.argv[2]||'generated')
const read=(v,n,ext)=>fs.readFileSync(path.join(dir,v,n+'.'+ext),'utf8')
function pair(n){
 const a=JSON.parse(read('poc',n,'json')),b=JSON.parse(read('candidate',n,'json'))
 const $=cheerio.load(read('poc',n,'html'))
 const title=$('title').text()
 const pairs=[],seen=new Set()
 function add(i,j,t){
  if(!i||!j||seen.has(i+':'+j))return
  pairs.push([i,j,t]);seen.add(i+':'+j)
 }
 add(1,1,'冒頭')
 let i=0
 $('article').each((k,e)=>$(e).find('figure img').each(()=>{add(k+1,b.targets['fig'+(++i)],'画面図・表示例')}))
 if(i!==b.figCount)throw Error('Source figure count mismatch '+n)
 for(let [t,start,end] of a.refs){
  if(t==='画面図・表示例')continue
  let label=t.split('　／')[0]
  const clean=label.replace('項目・入力条件','画面項目').replace('標準表示で変わる配置','標準図の比較')
  let matches=b.titles.flatMap((l,j)=>l.some(v=>v.startsWith(clean))?[j+1]:[])
  if(!matches.length&&b.refs[t])matches=b.sectionsByPage.flatMap((s,j)=>s.includes(t)?[j+1]:[])
  if(!matches.length)continue
  for(let k=0;k<Math.max(end-start+1,matches.length);k++){
   const left=Math.min(start+k,end),right=matches[Math.min(k,matches.length-1)]
   if(pairs.some(x=>x[0]===left)&&pairs.some(x=>x[1]===right))continue
   add(left,right,'関連する節')
  }
 }
 for(let k=1;k<=a.pages;k++)if(!pairs.some(x=>x[0]===k))add(k,Math.ceil(k*b.pages/a.pages),'ページ順')
 for(let k=1;k<=b.pages;k++)if(!pairs.some(x=>x[1]===k))add(Math.ceil(k*a.pages/b.pages),k,'ページ順')
 return [n,n,title,a.pages,b.pages,pairs]
}
const list=fs.readdirSync(path.join(dir,'candidate')).filter(n=>n.endsWith('.json')).map(n=>pair(n.slice(0,-5)))
fs.writeFileSync(path.join(dir,'pages.json'),JSON.stringify(list,null,2))
;(async()=>{let b=await chromium.launch({channel:'chrome'});try{let p=await b.newPage({offline:true})
let h='<meta charset=utf-8><style>@page{size:1230pt 918pt;margin:0}body{margin:0;font:14pt "Hiragino Sans";color:#12334a;-webkit-print-color-adjust:exact}article{height:918pt;background:#eaf0f3;break-before:page}header{height:60pt;display:flex;align-items:center;justify-content:space-between;padding:0 13pt}b{color:white;background:#264a66;display:flex;align-items:center;justify-content:space-between;width:596pt;box-sizing:border-box;padding:9pt 14pt}b+b{background:#07655f}span{font-weight:400;font-size:12pt}</style>'
for(let [a,f,title,l,r,pairs] of list)for(let [i,j,topic] of pairs)h+='<article><header><b>先行 PoC　<span>'+safe(title.slice(0,18))+'　／　'+topic+'</span><span>'+i+' / '+l+' 頁</span></b><b>今回の自動生成案　<span>'+safe(title.slice(0,18))+'　／　'+topic+'</span><span>'+j+' / '+r+' 頁</span></b></header></article>'
await p.setContent(h);await p.pdf({path:path.join(dir,'frame.pdf'),printBackground:true,preferCSSPageSize:true})
}finally{await b.close()}})()
