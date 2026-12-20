const {safe}=require('./model.cjs')
// Compare only what the static drawing actually represents. An absent control
// is not sufficient evidence of the rule that caused that absence.
function matrix(d,h){
 const rows=[],views=h.views.filter(x=>x.doc===d)
 for(const vp of new Set(views.map(x=>x.vp))){
  const all=views.filter(x=>x.vp===vp)
  for(let j=0;j<all.length;j+=5){
   const group=all.slice(j,j+5)
   for(const e of d.r.elements){
    const matches=all.flatMap(x=>x.items.filter(it=>it.id===e.id))
    if(!matches.length)continue
    const p=e.properties,name=matches.find(it=>it.name)?.name||p.label||e.id
    const constraints=d.r.validations.filter(v=>v.properties.target===e.id&&v.rules?.some(x=>x.name==='required'))
    const rules=constraints.map(v=>h.link(d,v.id,v.properties.marker||v.id))
    const description=[p.action?'操作 '+h.link(d,p.action,p.action):'',['Button','Link'].includes(e.type)?'':
      [(p.required==='true'||rules.length?'必須指定あり '+rules.join('・'):p.required==='false'?'必須ではない':p['required when']?'必須条件 '+safe(p['required when']):'項目に必須指定なし'),
      'initial value' in p?'初期値 '+safe(p['initial value']):'初期値指定なし'].join('<br>')].filter(Boolean).join('<br>')
    let cells=group.map(x=>{
     const items=x.items.filter(it=>it.id===e.id)
     if(!items.length)return '表示なし'
     return items.map(t=>t.disabled?'<b>無効</b>'+(t.parent?'<br>親 '+safe(t.parent):''):'表示').join(' ／ ')
    })
    let n=group.length
    rows.push({section:'操作と結果',title:'標準図の比較　／　'+vp+'　（表示は実行を保証しません）',cols:['対象','入力・操作',...group.map(x=>x.state)],widths:[19,23,...group.map(()=>58/n)],cells:[h.link(d,e.id,name),description,...cells]})
   }
  }
 }
 return rows
}
function graph(d,h){
 const unique=new Map()
 for(const a of d.r.actions)for(const t of a.transitions){
  const key=JSON.stringify([a.location.line,t.location.line,t.result,t.to])
  if(!unique.has(key))unique.set(key,{a,t,starts:[]})
  unique.get(key).starts.push(t.from)
 }
 const edges=[...unique.values()]
 if(edges.length<2||edges.length>12||edges.some(({t})=>!t.from||!t.to||Math.max(t.from.length,t.to.length,(t.result||'').length)>18))return []
 const rows=[]
 for(const {a,t,starts} of edges){
  const match=a.processSteps.flatMap(p=>[p,...p.outcomes].map(o=>({p,o}))).find(({o})=>
   o.result===t.result&&Object.values(o.propertyLocations||{}).flat().some(l=>l.line===t.location.line))
  const label=[a.properties?.marker||a.id,match?.p.marker,match?.o.response?.definition||t.result].filter(Boolean).join('　')
  const desc=h.link(d,match?'action-line-'+match.o.location.line:a.id,label)
  const target=t.raw?.startsWith('navigate:')?'別画面 '+safe(t.to):h.state(d,t.to)
  rows.push({section:'操作と結果',title:'状態遷移　／　遷移先の指定がある処理',html:'<div class="arrow"><span>'+starts.map(k=>h.state(d,k)).join('・')+'</span><div>'+desc+'</div><span>'+target+(starts.length===1&&t.from===t.to?'（同じ状態）':'')+'</span></div>'})
 }
 if(rows.length<=6 && rows.every(x=>x.html.length<460))return [{...rows[0],html:rows.map(x=>x.html).join('')}]
 return rows
}
module.exports={matrix,graph}
