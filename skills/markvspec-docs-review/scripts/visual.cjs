// Run from the repository root. See references/visual.md.
const fs = require('node:fs'), path = require('node:path')
const {chromium} = require('playwright-core')
const menu = JSON.parse(fs.readFileSync('docs-site/src/manual.json'))
const routes = Object.values(menu).flat().map(slug => {
  if(slug==='index') return 'ja/'
  const page=slug.includes('/')?slug:'manual/'+slug
  return 'ja/'+page.replace(/\/index$/, '')+'/'
})
const [base, dir, sizes='390,1260'] = process.argv.slice(2)
const widths = sizes.split(',').map(Number)
if (!base?.endsWith('/') || !dir || new Set(widths).size!==widths.length || !widths.every(w=>Number.isInteger(w)&&w>=320)) throw Error('Use SITE/ NEW_DIRECTORY [390,1260]')
fs.mkdirSync(dir)
const save = (name, value) => fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(value,null,2))
save('routes',routes)
const sharp=require('sharp')
async function capture(p, data, filename) {
  const {width,height}=p.viewportSize(), parts=[]
  let y=0
  while(y<data.height) {
    const top=await p.evaluate(async y=>{
      scrollTo({top:y,behavior:'instant'})
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      return scrollY
    },Math.max(0,y-155))
    const offset=y-top, h=Math.min(height-offset,data.height-y)
    if (h<=0||offset<0) throw Error('Unreachable scroll position '+y)
    const image=await p.screenshot({animations:'disabled'})
    parts.push({input:await sharp(image).extract({left:0,top:offset,width,height:h}).png().toBuffer(),left:0,top:y})
    y+=h
  }
  await sharp({create:{width,height:data.height,channels:3,background:'white'}}).composite(parts).jpeg({quality:90}).toFile(filename)
  await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
}

async function inspect() {
  const all = s => [...document.querySelectorAll(s)].filter(el=>el.getClientRects().length && getComputedStyle(el).visibility==='visible')
  const text = el => el.innerText.trim().replace(/\s+/g,' ').slice(0,90)
  const rect = el => {
    const {x,y,width,height} = el.getBoundingClientRect()
    return [x,y+scrollY,width,height].map(Math.round)
  }
  const lines = el => {
    const range = document.createRange(), rows = []
    const it=document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let node
    while ((node=it.nextNode())) {
      if(node.parentElement.closest('[aria-hidden=true],.sr-only,.sl-anchor-link')) continue
      for(let i=0;i<node.length;i++){
        range.setStart(node,i); range.setEnd(node,i+1)
        const r=range.getBoundingClientRect()
        if (!r.width || !node.data[i].trim()) continue
        const y=(r.top+r.bottom)/2
        if(!rows.length||Math.abs(y-rows.at(-1).y)>8) rows.push({y,s:''})
        rows.at(-1).s+=node.data[i]
      }
    }
    return rows.map(row=>row.s)
  }
  const narrow = all('main th,main td').map(el=>({box:rect(el),lines:lines(el)}))
    .filter(({lines})=>lines.some((_,i)=>i>=3 && lines.slice(i-3,i+1).every(s=>/^[ぁ-龥ァ-ヿー]$/u.test(s))))
  return {
    narrow, title:document.title, bodyWidth:document.documentElement.scrollWidth, height:document.documentElement.scrollHeight,
    left:rect(document.querySelector('main')),
    endings:all('main h1,main h2,main h3,main h4,nav a,main summary').map(el=>({
      tag:el.tagName,box:rect(el),lines:lines(el)
    })).filter(a=>a.lines.length>1 && a.lines.at(-1).length<=2),
    images:all('main img').map(i=>({alt:i.alt,src:i.currentSrc,box:rect(i),natural:[i.naturalWidth,i.naturalHeight],link:i.closest('a')?.href})),
    scroll:all('main *').filter(el=>el.clientWidth>1 && el.scrollWidth>el.clientWidth+2 && ['scroll','auto','hidden','clip'].includes(getComputedStyle(el).overflowX)).map(el=>({
      tag:el.tagName,mode:getComputedStyle(el).overflowX,box:rect(el),extra:el.scrollWidth-el.clientWidth,text:text(el)
    })),
    wraps:all('main :not(pre)>code').filter(el=>el.getClientRects().length>1).map(el=>({box:rect(el),text:text(el)})),
    tables:all('main table').map(el=>({box:rect(el),extra:el.scrollWidth-el.clientWidth,text:text(el),
      cells:[...el.querySelectorAll('th,td')].filter(c=>c.clientHeight>150).map(c=>[text(c),rect(c)])}))
  }
}
;(async()=>{
  const b=await chromium.launch({channel:'chrome'})
  const expected=routes.map(route=>new URL(route,base).href)
  const jobs=routes.map((route,i)=>({route,id:String(i+1).padStart(2,'0')}))
  try {
    await Promise.all(Array.from({length:3},async()=>{
      const p=await b.newPage({locale:'ja-JP',colorScheme:'light',reducedMotion:'reduce'})
      while(jobs.length){
        const {route,id}=jobs.shift()
        const url=new URL(route,base).href
        for(const width of widths) {
          await p.setViewportSize({width,height:850})
          const res=await p.goto(url,{waitUntil:'domcontentloaded'})
          if(!res?.ok()||p.url()!==url) throw Error(url+' '+res?.status()+' '+p.url())
          if(id==='01') {
            const links=await p.locator('nav.sidebar a[href]').evaluateAll(nodes=>nodes.map(a=>a.href))
            const menuLinks=links.filter(href=>href.startsWith(new URL('ja/',base).href))
            save('menu-'+width,menuLinks)
            if(JSON.stringify(menuLinks)!==JSON.stringify(expected)) throw Error('Japanese menu differs at '+width)
          }
          await p.evaluate(async()=>{
            const images=[...document.querySelectorAll('main img')]
            for(const i of images)i.loading='eager'
            await document.fonts.ready
            await Promise.all(images.map(i=>i.decode()))
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
          })
          if(await p.evaluate(()=>scrollY!==0)) throw Error('Unexpected scroll before measurement: '+url)
          const name=id+'-'+width
          const data=await p.evaluate(inspect)
          if(width===390||width===1260) {
            const image=path.join(dir,name+'.jpg')
            if(data.height>14000) await capture(p,data,image)
            else await p.screenshot({path:image,fullPage:true,quality:89,animations:'disabled'})
          }
          save(name,{url,width,...data})
          console.log(name,route,data.height)
        }
      }
    }))
    const rows=[]
    for(const [i,route] of routes.entries()) for(const w of widths) {
      const id=String(i+1).padStart(2,'0')+'-'+w
      const data=JSON.parse(fs.readFileSync(path.join(dir,id+'.json')))
      const image=path.join(dir,id+'.jpg')
      if (w===390||w===1260) {
        const meta=await sharp(image).metadata()
        if(meta.height!==data.height || meta.width!==w) throw Error('Incomplete capture '+id)
      }
      rows.push({id,route,overflow:data.bodyWidth>w,narrow:data.narrow.length,
        short:data.endings.filter(r=>r.tag!=='A').length,
        shortLinks:data.endings.filter(r=>r.tag==='A').length,wraps:data.wraps.length,scroll:data.scroll.length,images:data.images.length})
    }
    save('summary',rows)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
