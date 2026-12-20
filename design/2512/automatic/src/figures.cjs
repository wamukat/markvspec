const fs=require('node:fs'),path=require('node:path'),cheerio=require('cheerio')

// The image and the matching rendered subtree are the authority for what can
// be seen. Action eligibility is checked separately from button visibility.
module.exports=function figures(docs,meta,dir,h){
 const {safe,link}=h,section='画面図と操作',out=[]
 const source=fs.readFileSync(path.join(dir,'source.html'),'utf8')
 const start=source.indexOf('<main'),end=source.lastIndexOf('</main>')
 const $=cheerio.load(start>=0&&end>start?source.slice(start,end+7):source)
 const frames=$('.wireframe-section > .mm-wireframe').toArray()
 const short=(s,n=56)=>Array.from(String(s??'')).length>n?Array.from(String(s)).slice(0,n).join('')+'…':String(s??'')
 const unique=a=>a.length===1?a[0]:null
 const groups=[]
 let cursor=0
 for(const [i,f] of meta.figs.entries()){
  const doc=unique(docs.filter(d=>d.s.id===f.id))
  const node=frames.find((e,k)=>{
   const view=$(e).closest('.state-screen-section')
   return k>=cursor&&$(e).attr('data-screen')===f.id&&view.attr('data-viewport')===f.viewport&&view.attr('data-state')===f.state&&view.attr('data-state-view-title')===f.title
  })
  if(node)cursor=frames.indexOf(node)+1
  const scenario=doc&&unique(doc.r.previewScenarios.filter(s=>f.title===f.state+' / '+s.name&&s.state===f.state))
  const img=fs.readFileSync(path.join(dir,f.file))
  // Keep all scenario references. Share a picture only for an unmodified
  // state projection or the very same display declaration.
  let key=null
  if(doc&&node){
   if(f.title===f.state)key='[]'
   else if(scenario&&!scenario.samples.length&&!scenario.route.length&&!scenario.view&&Object.keys(scenario.properties).every(k=>k==='state')){
    const effects=[]
    let complete=true
    for(const c of scenario.cases){
     const act=unique(doc.r.actions.filter(a=>a.id===c.actionId))
     const step=act&&unique(act.processSteps.filter(p=>p.marker===c.processMarker))
     const o=step&&unique(step.outcomes.filter(o=>o.result===c.caseName))
     if(!o||o.to!==f.state||o.sideEffects.length||step.display||o.errorCodes.length||o.businessRules.length){complete=false;break}
     if(o.display) effects.push([o.display.target,o.display.element,o.display.message,o.display.partial,o.display.contentSource])
    }
    if(complete)key=JSON.stringify(effects)
   }
  }
  // Fractional screenshot offsets change raster bytes. Require the same complete
  // rendered subtree and dimensions, with no external dynamic content.
  const prior=key!==null&&!$(node).find('canvas,iframe,video,img,script,style').length&&groups.find(g=>g.key===key&&g.doc===doc&&g.f.state===f.state&&g.f.viewport===f.viewport&&f.w===g.f.w&&f.h===g.f.h&&$.html(node)===$.html(g.node))
  if(prior){prior.examples.push({scenario,i});continue}
  groups.push({doc,node,img,key,f,i,examples:[{scenario,i}]})
 }
 for(const [number,g] of groups.entries()){
  const {doc,node,img,f,i,examples}=g,r=doc?.r
  const lines=[]
  const standard=examples[0].scenario&&groups.find(b=>b.doc===doc&&b.f.viewport===f.viewport&&b.f.state===f.state&&b.f.title===f.state&&b.i<i)
  let omitted=false
  const initial=r?.states.find(s=>s.initial)?.name
  const base=f.title===f.state
  const kind=base?(f.state&&initial===f.state?'標準図（初期表示）':'標準図'):examples[0].scenario?'表示例 '+examples.length+'件':''
  const title=['図'+(number+1),docs.length>1?f.id:'',examples[0].scenario||base?f.state:f.title,kind,f.viewport].filter(Boolean).join('　／　')
  if(!node||!doc)lines.push('図中の記号と定義の対応は未確認')
  else{
   const $frame=$(node)
   if(base){
    const related=[]
    for(const [n,b] of groups.entries()){
     if(b!==g&&b.doc===doc&&b.f.viewport===f.viewport&&b.f.state===f.state&&b.examples[0].scenario)
      related.push('<a href="#'+h.fig(b.i)+'">図'+(n+1)+'</a>')
    }
    const incoming=[]
    for(const a of r.actions)for(const step of a.processSteps){
     for(const o of [step,...step.outcomes]){
      if(!f.state||o.to!==f.state||o.propertyLocations?.navigate)continue
      const name=[a.id,step.marker,o===step?'':o.result].filter(Boolean).join('.')
      const detail=[o.display?'図とは別に表示指定を確認':'',o.flow==='stop'?'停止':o.flow==='continue'?'続行':''].filter(Boolean)
      incoming.push(link(doc,'action-line-'+o.location.line,name)+(detail.length?'（'+detail.join('・')+'）':''))
     }
    }
    if(related.length)lines.push('同じ状態の表示例　'+related.join('、'))
    for(let i=0;i<incoming.length;i+=2)lines.push('この状態への処理　'+incoming.slice(i,i+2).join('、'))
   }
   for(const {scenario} of examples){
    if(!scenario){if(examples.length>1)lines.push('標準図と以下の表示例を共用');continue}
    const refs=scenario.cases.map(c=>{
     const act=unique(r.actions.filter(a=>a.id===c.actionId))
     const step=act&&unique(act.processSteps.filter(p=>p.marker===c.processMarker))
     const o=step&&unique(step.outcomes.filter(o=>o.result===c.caseName))
     return link(doc,o?'action-line-'+o.location.line:c.actionId,c.raw)
    })
    lines.push('表示例　'+safe(scenario.name)+(refs.length?'　／　'+refs.join('、'):'')+'　原文'+h.ref([scenario.location.line])+'行')
   }
   const conditions=(obj,el)=>{
    if(!obj)return ''
    const terms=[]
    for(const [key,name] of [['visible when','表示条件'],['hidden when','非表示条件'],['disabled when','無効条件']]){
     const value=obj.properties[key]
     if(value!==undefined)terms.push(name+' '+safe(short(value)))
    }
    if(el.hasClass('mm-layout-disabled'))terms.push('図では無効')
    return terms.length?'（'+terms.join('、')+'）':''
   }
   $frame.find('.mm-field-error-message').each((_,m)=>{
    const msg=$(m),target=msg.closest('[data-mm-field-error-for]').attr('data-mm-field-error-for')
    const text=msg.clone().find('.mm-marker').remove().end().text()
    if(target)lines.push(link(doc,target,target)+' のエラー　「'+safe(short(text,90))+'」')
   })
   const actions=new Set(),byParent=new Map(),itemsForView=[]
   if(f.title===f.state)h.views.push({doc,vp:f.viewport,state:f.state,items:itemsForView})
   $frame.find('.mm-element[data-mm-id]').each((_,el)=>{
    const e=$(el),id=e.attr('data-mm-id')
    const found=docs.flatMap(d=>d.r.elements?.filter(x=>x.id===id).map(x=>({d,x}))||[])
    const origin=unique(found)
    if(!origin){lines.push('配置元未確認　'+safe(short(id)));return}
    const {d,x}=origin,p=x.properties
    const parents=e.parents('.mm-layout[data-mm-id]').toArray().reverse()
    const controls=e.find('input,select,textarea,button')
    const disabled=(controls.length===1&&controls.is('[disabled],[aria-disabled=true]'))||e.is('[disabled],[aria-disabled="true"]')||e.hasClass('mm-element-disabled')||parents.some(a=>$(a).hasClass('mm-layout-disabled'))
    if(d===doc&&(p.action||e.is('input,select,textarea,button')||controls.length>0)){
     const parent=parents.find(x=>$(x).hasClass('mm-layout-disabled'))
     itemsForView.push({id,disabled,parent:parent?$(parent).attr('data-mm-id'):'',name:e.closest('.mm-field').children('.mm-field-label').first().text()})
    }
    const important=p.action||disabled||p['visible when']||p['disabled when']||p['hidden when']||x.type==='Banner'||e.is('input,select,textarea,button')||controls.length>0
    if(!important)return
    if(standard?.node&&x.type!=='Banner'&&e.closest('.mm-element-wrap').find('.mm-field-error').length===0){
     const before=unique($(standard.node).find('.mm-element[data-mm-id]').filter((_,n)=>$(n).attr('data-mm-id')===id).toArray())
     const route=n=>$(n).parents('.mm-layout[data-mm-id]').map((_,a)=>$(a).attr('data-mm-id')+':'+$(a).attr('class')).get().join('/')
     if(before&&$.html(before)===$.html(el)&&route(before)===route(el)){omitted=true;return}
    }
    const parentPath=parents.map(a=>{
     const obj=$(a),pid=obj.attr('data-mm-id')
     const owner=unique(docs.flatMap(t=>t.r.layoutGroups?.filter(k=>k.id===pid&&k.viewport===f.viewport).map(k=>({t,k}))||[]))
     return owner?link(owner.t,'layout-line-'+owner.k.location.line,pid)+conditions(owner.k,obj):safe(pid)
    }).join(' › ')
    const label=e.closest('.mm-field').children('.mm-field-label').first().text()
    const desc=[x.type==='Banner'?({danger:'危険',warning:'警告',success:'成功',info:'情報'}[p.tone]||'バナー')+'「'+short(e.text(),48)+'」':short(label||p.label||p.value,36),id].filter(Boolean).join(' ')
    let row=link(d,id,desc)+(disabled?' <strong>無効</strong>':'')+conditions(x,e)
    if(p.action){
     actions.add(p.action)
     const act=unique(d.r.actions.filter(a=>a.id===p.action))
     row+=' → '+link(d,p.action,p.action)
     if(act){
      const starts=act.fromStates
      if(starts.length&&d===doc&&!starts.includes(f.state))row+='（開始状態外）'
      const others=d.r.elements.filter(other=>other.id!==id&&other.properties.action===act.id)
      if(others.length)row+='（'+others.map(o=>'「'+link(d,o.id,short(o.properties.label||o.id,30))+'」').join('、')+'と共通）'
     }
    }
    if(!byParent.has(parentPath))byParent.set(parentPath,[])
    byParent.get(parentPath).push(row)
   })
   for(const [parent,items] of byParent){
    let current=[]
    for(const item of items){
     current.push(item)
     if(current.length>=3||current.join('').length>380){lines.push((parent?parent+' › ':'')+current.join('　／　'));current=[]}
    }
    if(current.length)lines.push((parent?parent+' › ':'')+current.join('　／　'))
   }
   if(omitted)lines.push('同じ項目の条件は <a href="#'+h.fig(standard.i)+'">図'+(groups.indexOf(standard)+1)+'</a> を参照')
   for(const act of r.actions){
    if(actions.has(act.id)||!act.fromStates.includes(f.state))continue
    const receives=act.processSteps.flatMap(p=>p.receives.filter(v=>v.key==='response').map(v=>v.value))
    if(receives.length)lines.push('応答の受信　'+safe(receives.join('、'))+' → '+link(doc,act.id,act.id))
   }
   if(!number)for(const event of r.events.filter(e=>e.event==='page.load'))lines.unshift('表示前　page.load → '+link(doc,event.actionId,event.actionId))
  }
  const head=lines.splice(0,Math.min(4,lines.length))
  while(head.length>1&&head.join('').replace(/<[^>]+>/g,'').length>240)lines.unshift(head.pop())
  out.push({section,title,id:h.fig(i),aliases:examples.slice(1).map(e=>h.fig(e.i)),first:number===0,
   html:'<figure><img alt="'+safe(title)+'" src="data:image/png;base64,'+img.toString('base64')+'">'+(head.length?'<figcaption>'+head.join('<br>')+'</figcaption>':'')+'</figure>'})
  for(const line of lines)out.push({section,title,html:'<div class="figure-note">'+line+'</div>'})
 }
 return out
}
