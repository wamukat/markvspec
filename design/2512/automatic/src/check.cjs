// Run inside the comparison kit: node src/check.cjs generated/candidate
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cheerio=require('cheerio')
for(const dir of process.argv.slice(2)){
 const files=fs.readdirSync(dir).filter(n=>n.endsWith('.html'))
 assert(files.length)
 let branches=0,layouts=0,questions=0
 for(const name of files){
  const $=cheerio.load(fs.readFileSync(path.join(dir,name),'utf8'))
  const ids=new Map()
  $('[id]').each((_,e)=>{assert(!ids.has(e.attribs.id),name);ids.set(e.attribs.id,e)})
  $('a[href^="#"]').each((_,e)=>{
   const a=$(e),id=a.attr('href').slice(1),target=$(ids.get(id))
   assert(target.length,name+' '+id)
   const match=id.match(/^d\d+-(.+)$/)
   if(!match)return
   const key=Buffer.from(match[1],'base64url').toString()
   const loc=key.match(/^(action|layout)-line-(\d+)$/)
   if(!loc)return
   const unit=target.closest('.unit')
   assert(unit.find('.src').text().split(', ').some(range=>{
    const [start,end=start]=range.split('–').map(Number)
    return start<=Number(loc[2])&&Number(loc[2])<=end
   }),name+' '+key)
   if(loc[1]==='action'){
    branches++
    assert.equal(a.find('small.page').text(),unit.closest('article').attr('id').slice(1)+'頁',name)
   }else layouts++
  })
  if($('h2').toArray().some(e=>$(e).text()==='未決事項')){
   assert($('nav').text().includes('未決事項'),name)
   questions++
  }
  assert(!$('small.page').text().includes('000頁'),name)
 }
 console.log({dir,files:files.length,branches,layouts,questions})
}
