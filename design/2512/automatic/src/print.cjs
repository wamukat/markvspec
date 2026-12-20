const fs=require('fs'),path=require('path'),{safe}=require('./model.cjs')
async function render(browser,data,dest){
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:950}})
 try{
 const css=fs.readFileSync(path.join(__dirname,'handoff.css'),'utf8')
 await page.setContent('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+safe(data.name)+'</title><style>'+css+'</style><body></body></html>')
 await page.emulateMedia({media:'print'})
 const report=await page.evaluate(async({id,name,info,rows,diagnostics,figCount})=>{
  const make=(tag,text,cls)=>{let el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el}
  const sections=[...new Set(rows.map(x=>x.section))]
  const targets={}
  const sectionsByPage=[]
  let main,article,num=0,previous='',refs={},max=0
  function add(){
   article=make('article');article.id='p'+(++num)
   const head=make('header');head.append(make('span',id),make('span',name))
   main=make('main')
   const foot=make('footer'),home=make('a','↑ 先頭へ');home.href='#p1'
   foot.append(home,make('span'),make('span'));article.append(head,main,foot);document.body.append(article)
  }
  add();main.append(make('h1',name));const subtitle=make('div');subtitle.innerHTML=info;main.append(subtitle)
  const nav=make('nav');main.append(nav)
  for(const [i,s] of sections.entries()){let a=make('a',s);a.href='#s'+i;a.append(make('span','000頁'));nav.append(a)}
  if(diagnostics.length)main.append(make('aside','診断 '+diagnostics.length+' 件。末尾の診断を確認してください。'))
  await document.fonts.ready
  function line(r,head){
   let el=make('div',null,'line'+(head?' head':''));el.style.setProperty('--cols',r.widths.map(n=>n+'fr').join(' '))
   for(const [i,v] of (head?r.cols:r.cells).entries()){
    let cell=make('div');cell.dataset.label=r.cols[i]
    if(head)cell.textContent=v
    else {let group=make('div');group.innerHTML=v;cell.append(group);if(/原文行|^行$/.test(r.cols[i]))cell.className='src'}
    el.append(cell)
   }
   return el
  }
  const height=()=>main.getBoundingClientRect().bottom-article.getBoundingClientRect().top
  for(let r of rows){
   const key=JSON.stringify([r.section,r.title,r.cols]),unit=make('div',null,'unit')
   if(r.id)unit.id=r.id
   const first=!refs[r.section]
   if(first)unit.append(Object.assign(make('span'),{id:'s'+sections.indexOf(r.section)}))
   for(const alias of r.aliases||[])unit.append(Object.assign(make('span'),{id:alias}))
   const heading=cont=>{if(r.cols)unit.prepend(line(r,true));unit.prepend(make(r.cols?'h2':'h3',r.title+(cont?'　続き':'')))}
   if(key!==previous)heading(false)
   if(r.html){const el=make('div');el.innerHTML=r.html;unit.append(el)}
   else unit.append(line(r,false))
   main.append(unit)
   for(const im of unit.querySelectorAll('img')){
    await im.decode();const label=make('label',' 図を拡大');label.prepend(Object.assign(make('input'),{type:'checkbox'}));im.before(label)
   }
   if(height()>1040){
    unit.remove();add();if(key===previous)heading(true);main.append(unit)
    if(height()>1040)throw Error('紙面の高さを超過 '+r.title+' '+height())
   }
   max=Math.max(max,height())
   if(first)refs[r.section]=num
   if(!sectionsByPage[num-1])sectionsByPage[num-1]=[]
   if(!sectionsByPage[num-1].includes(r.section))sectionsByPage[num-1].push(r.section)
   for(const id of [r.id,...(r.aliases||[])])if(id)targets[id]=num
   previous=key
  }
  nav.querySelectorAll('span').forEach((s,i)=>s.textContent=refs[sections[i]]+'頁')
  const ids=new Map()
  for(const e of document.querySelectorAll('[id]')){if(ids.has(e.id)){ids.set(e.id,null);e.removeAttribute('id')}else ids.set(e.id,e)}
  for(const a of document.links?Array.from(document.links):[])if(!ids.get(a.hash.slice(1))){a.querySelector('small.page')?.remove();a.replaceWith(a.textContent)}
  for(const el of document.querySelectorAll('a small.page')){
   const target=ids.get(el.parentElement.hash.slice(1))
   el.textContent=target.closest('article').id.slice(1)+'頁'
  }
  const pages=[]
  for(const [i,a] of [...document.querySelectorAll('article')].entries()){
   const titles=[...a.querySelectorAll('h2,h3')].map(e=>e.textContent)
   const f=a.querySelector('footer');f.lastChild.textContent=(i+1)+' / '+num
   if(a.querySelector('main').getBoundingClientRect().bottom>f.getBoundingClientRect().top-4)throw Error('footer overlap '+i)
   pages.push(titles)
  }
  for(let i=1;i<=figCount;i++)if(!ids.get('fig'+i))throw Error('missing figure '+i)
  return {pages:num,refs,targets,sectionsByPage,titles:pages,figs:document.images.length,figCount,max,links:document.links.length}
 },data)
 await page.pdf({path:dest+'.pdf',preferCSSPageSize:true,printBackground:true})
 await page.emulateMedia({media:'screen'})
 for(const width of [1280,801,390]){
  await page.setViewportSize({width,height:850})
  const gap=await page.evaluate(()=>Math.min(...Array.from(document.querySelectorAll('article'),
   x=>x.querySelector('footer').getBoundingClientRect().top-x.querySelector('main').getBoundingClientRect().bottom)))
  if(gap<4)throw Error('screen footer overlap '+width+' gap '+gap)
 }
 report.mobile=await page.evaluate(()=>document.documentElement.scrollWidth)
 if(report.mobile>390)throw Error('mobile overflow '+report.mobile)
 fs.writeFileSync(dest+'.html',await page.content())
 fs.writeFileSync(dest+'.json',JSON.stringify({...report,diagnostics:data.diagnostics,ledger:data.ledger},null,2))
 return report
 }finally{await page.close()}
}
module.exports={render}
