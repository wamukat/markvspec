// Keep the common capture intact. In horizontal groups the floating button
// labels can cover the parent's key. Reserve space only for affected groups.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
module.exports=async function annotations(browser,dir,meta){
 const url=path.join(dir,'source.html')
 if(!fs.readFileSync(url,'utf8').includes('mm-layout mm-layout-row'))return meta
 const page=await browser.newPage({offline:true,viewport:{width:1420,height:1000}})
 try{
  await page.goto(pathToFileURL(url).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.addStyleTag({content:`
   .mm-wireframe{background:white!important}.toc,header.toolbar{display:none!important}
   .mm-layout-row:has(> .mm-element-wrap-button > .mm-annotation-row){padding-top:24px!important}
   .mm-layout-row > .mm-element-wrap-button:has(> .mm-annotation-row){
     display:flex!important;flex-direction:column;align-items:flex-start
   }
   .mm-layout-row > .mm-element-wrap-button > .mm-annotation-row{
     position:static!important;transform:none!important;order:-1;margin-bottom:3px
   }
  `})
  const frames=page.locator('.wireframe-section > .mm-wireframe'),figs=[]
  for(const f of meta.figs){
   const frame=frames.nth(parseInt(f.file,10))
   const size=await frame.evaluate(x=>x.querySelector('.mm-layout-row > .mm-element-wrap-button > .mm-annotation-row')?
    {w:x.offsetWidth,h:x.offsetHeight}:null)
   if(!size){figs.push(f);continue}
   const file='annotated-'+f.file
   await frame.screenshot({path:path.join(dir,file)})
   figs.push({...f,...size,file})
  }
  return {...meta,figs}
 }finally{await page.close()}
}
