const {read,safe}=require('./model.cjs')
const chunks=require('./chunks.cjs')
const actions=require('./actions.cjs'),definitions=require('./definitions.cjs'),figures=require('./figures.cjs')
function ref(lines){
 const spans=[]
 for(const n of [...new Set(lines)].sort((x,y)=>x-y)){
  if(spans.at(-1)?.[1]===n-1)spans.at(-1)[1]=n
  else spans.push([n,n])
 }
 return safe(spans.map(([a,b])=>a===b?a:a+'–'+b).join(', '))
}
function helpers(docs,meta){
 const id=(doc,key)=>'d'+docs.indexOf(doc)+'-'+Buffer.from(String(key)).toString('base64url')
 const link=(doc,key,label)=>'<a href="#'+id(doc,key)+'">'+safe(label??key)+(/^action-line-\d+$/.test(key)?'<small class="page">000頁</small>':'')+'</a>'
 const fig=i=>'fig'+(i+1)
 function state(doc,key){
  const matches=meta.figs.map((x,i)=>({...x,i})).filter(x=>x.id===doc.s.id&&x.state===key&&x.title===x.state)
  return matches.length===1?matches.map(x=>'<a href="#'+fig(x.i)+'">'+safe(key)+(matches.length>1?' · '+safe(x.viewport):'')+'</a>').join(' ／ '):safe(key)
 }
 return {views:[],chunks,id,safe,fig,state,link,ref}
}
// The overview indexes source branches, not a simulation of execution.
function overview(doc,h){
 const rows=[],{r}=doc
 const byId=new Map(r.elements.map(e=>[e.id,e]))
 const label=e=>e.properties.label||e.properties.text||e.id
 const field=(key,literal=false)=>{
  if(!key)return ''
  const [id,...tail]=key.split('.'),el=byId.get(id)
  if(!el&&literal&&!key.endsWith('.messages'))return safe(key)
  if(tail.join('.')==='error'&&el)return h.link(doc,id,label(el)+'欄のエラー')
  if(tail.join('.')==='messages')return h.link(doc,id,id+' の文言')
  return h.link(doc,id,(el?label(el):id)+(tail.length?'.'+tail.join('.'):''))
 }
 for(const a of r.actions){
  const controls=r.elements.filter(e=>e.properties.action===a.id)
  const steps=a.processSteps
  const starts=a.fromStates.map(k=>h.state(doc,k)).join('・')||'開始状態の指定なし'
  const views=h.views.filter(x=>x.doc===doc&&(!a.fromStates.length||a.fromStates.includes(x.state)))
  const multi=new Set(views.map(x=>x.vp)).size>1
  const origin=controls.map(e=>{
   const shown=views.filter(x=>x.items.some(t=>t.id===e.id))
   const where=shown.map(x=>safe((multi?x.vp+' · ':'')+x.state))
   const hint=shown.length===0?'標準図で未確認':shown.length<views.length||multi?'標準図 '+where.join('、'):''
   return h.link(doc,e.id,label(e))+(hint?'（'+hint+'）':'')
  }).join('<br>')+(controls.length>1?'（共通）':'')
  const receives=steps.flatMap(p=>p.receives.filter(s=>s.key==='response'))
  let title=[origin,receives.length?'応答の受信':'',h.link(doc,a.id,a.properties?.marker||a.id)].filter(Boolean).join(' → ')
  let branches=[]
  for(const step of steps){
   const effects=step.outcomes.slice()
   if(step.to||step.display||step.flow)effects.unshift(step)
   for(const o of effects){
    const words=new Map([['sent','送信済み'],['send-failed','送信失敗'],['success','成功'],['failure','失敗']])
    if(step.receives.some(x=>x.key==='validation')){
     words.set('valid','検証成功');words.set('invalid','検証失敗')
    }
    const cond=o.response?.definition||o.description||words.get(o.result)||o.result||'直接効果'
    const label=[step.marker,cond].filter(Boolean).join('　')
    const to=o.to?(o.propertyLocations?.navigate?'遷移先 '+safe(o.to):h.state(doc,o.to)):''
    const disp=o.display
    const target=disp?[field(disp.target),field(disp.element||disp.message||disp.partial,true)].filter(Boolean).join(' ← '):''
    const flow=o.flow==='stop'?'停止':o.flow==='continue'?'続行':safe(o.flow)
    branches.push([h.link(doc,'action-line-'+o.location.line,label),[to,target,flow].filter(Boolean).join(' ／ ')||'詳細を参照'])
   }
  }
  if(!branches.length)branches.push(['処理',h.link(doc,a.id,'詳細を参照')])
  const groups=branches
  for(let i=0;i<groups.length;i+=4){
   const part=groups.slice(i,i+4)
   rows.push({section:'操作と結果',title:'状態と操作の早見表',cols:['処理の開始状態','操作・処理','工程・分岐 → 結果・表示先'],widths:[18,29,53],
    cells:[starts,title+(i?'（続き）':''),part.map(([k,v])=>'<div class="edge">'+k+' <b>→</b> '+v+'</div>').join('')]})
  }
 }
 return rows
}
function build(file,meta,dir){
 const {docs,issues}=read(file),doc=docs[0],h=helpers(docs,meta)
 const diagnostics=issues.concat(meta.diagnostics.map(d=>[d.severity,d.code,d.line?'原文 '+d.line+'行':'',d.message].filter(Boolean).join('　')))
 const rows=[],ledger=[]
 const figs=figures(docs,meta,dir,h)
 let split=figs.findIndex((x,i)=>i&&x.title!==figs[0].title)
 if(split<0)split=figs.length
 rows.push(...figs.slice(0,split).map(x=>({...x,section:'概要'})),...overview(doc,h),...require("./summary.cjs").matrix(doc,h),...require("./summary.cjs").graph(doc,h),...figs.slice(split))
 for(const d of docs){
  const details=[...actions(d,h),...definitions(d,h)]
  const seen=new Set(details.flatMap(x=>x.lines||[]))
  const missing=[]
  for(const [i,raw] of d.text.split('\n').entries()){
   if(!raw.trim())continue
   if(!seen.has(i+1))missing.push(i+1)
  }
  // Keep uncovered occurrences visible, including syntax unsupported by this prototype.
  for(const n of missing)details.push({section:'定義と根拠',title:'原文補足',cols:['原文','行'],widths:[86,14],cells:[safe(d.text.split('\n')[n-1]),String(n)],lines:[n]})
  ledger.push({file:d.file,id:d.s.id,supplement:missing,rows:details.map(x=>[x.title,x.lines])})
  for(const row of details)rows.push({...row,section:(docs.length>1?d.file+' ／ ':'')+row.section})
 }
 const initial=doc.r.states.filter(x=>x.initial).map(x=>x.name)
 const info=[doc.s.id,doc.s.route,initial.length?'初期　'+initial.join('・'):'初期印なし',doc.file].filter(Boolean).map(safe)
 for(const d of diagnostics.length?diagnostics:['単体出力の診断 0 件。未記載の動作や遷移先の内容は確認対象外です。']){
  rows.push({section:'診断',title:'診断と確認範囲',html:'<aside>'+safe(d)+'</aside>'})
 }
 return {rows,name:doc.s.title||doc.s.id||doc.file,id:doc.s.id||doc.file,info:info.join('　／　'),ledger,diagnostics,figCount:meta.figs.length}
}
module.exports={build}
