// A declaration keeps its own identity even when another declaration has the same text.
const sections = {
  Document:'文書情報', States:'状態', Layout:'配置', Slot:'差し込み先', Slots:'差し込み枠',
  Elements:'画面項目', 'Form Groups':'フォーム', Validations:'入力検証',
  'Field Validations':'項目の検証', 'Cross-field Validations':'項目間の検証',
  'Business Rules':'業務規則', 'Error Codes':'エラーコード', Events:'イベント',
  'Entry Points':'画面への入口', 'Screen Data':'画面データ', 'View Contexts':'表示条件のデータ',
  'View Context Samples':'表示データの例', 'Preview Scenarios':'表示例の条件',
  History:'変更履歴','History Fields':'履歴の項目', Notes:'補足','Open Questions':'未決事項'
}
const words = {
  id:'識別子',type:'種別',locale:'言語',route:'経路',title:'名称',template:'テンプレート',
  references:'参照先',src:'参照先',marker:'記号',level:'階層',gap:'間隔',align:'整列',
  width:'幅',columns:'列',target:'対象',options:'選択肢',required:'必須',label:'表示名',
  text:'文言',value:'値',action:'操作',state:'状態',variant:'優先度',tone:'意味',
  'initial value':'初期値',placeholder:'入力例','visible when':'表示条件','hidden when':'非表示条件',
  'disabled when':'無効条件','required when':'必須条件','open when':'開く条件',
  'active when':'選択状態の条件','action event':'操作イベント','business rule':'業務規則',
  description:'説明',message:'文言',messages:'文言',fields:'項目',inputs:'入力',submit:'送信',
  check:'判定',validation:'検証',constraints:'制約',format:'書式',display:'表示方法',cases:'適用分岐',
  before:'表示順の指定先（この前に表示）',samples:'表示例の値',sample:'例',partial:'部分画面',
  params:'引数',slot:'差し込み枠',source:'取得元',scope:'適用範囲',min:'最小',max:'最大',
  'on missing':'欠落時','on blank':'空白時',author:'作成者',date:'日付',version:'版'
}
const types = {Heading:'見出し',Input:'入力欄',Button:'ボタン',Text:'テキスト',Select:'選択欄',
  Banner:'バナー',Link:'リンク',Checkbox:'チェックボックス',Radio:'ラジオボタン',Paragraph:'段落',
  Dialog:'ダイアログ',Table:'表',Badge:'バッジ',Spinner:'処理中表示',Toast:'トースト',Image:'画像',
  Textarea:'複数行入力欄',List:'一覧'}
const kinds = {stack:'縦積み',row:'横並び',grid:'グリッド'}
const tones = {danger:'危険',success:'成功',warning:'警告',info:'情報',neutral:'中立'}
const lookup = (dict,key)=>Object.hasOwn(dict,key)?dict[key]:undefined
const ids = /(?:E|L|V|R|F|A|ERR|PRT|TPL|SCR)-[\p{L}\p{N}_-]+/gu
module.exports=function definitions(doc,h){
  const {safe}=h, rows=[], seen=new Set(), declarations=new Map()
  for(const list of [doc.r.elements,doc.r.layoutGroups,doc.r.formGroups,doc.r.validations,
    doc.r.rules,doc.r.errorCodes,doc.r.slotDefinitions]){
    for(const x of list||[])if(x.id&&x.location?.line)declarations.set(x.location.line,x)
  }
  // Context only. Different placements or viewports can have different gates.
  function parents(key){
    const result=new Set()
    for(const vp of new Set(doc.r.layoutGroups.map(g=>g.viewport))){
      const groups=doc.r.layoutGroups.filter(g=>g.viewport===vp)
      const pending=[key],visited=new Set()
      for(const child of pending){
        if(visited.has(child))continue
        visited.add(child)
        for(const g of groups){
          if(!g.items.some(i=>(i.targetId||i.elementId)===child))continue
          if(Object.keys(g.properties).some(k=>k.endsWith(' when'))){
            const label=(vp?vp+' ／ ':'')+g.id
            result.add(h.link(doc,'layout-line-'+g.location.line,label))
          }
          pending.push(g.id)
        }
      }
    }
    return [...result]
  }
  function refs(text){
    let out='',pos=0
    for(const m of text.matchAll(ids)){
      if(m.index && /[\p{L}\p{N}_-]/u.test(text[m.index-1]))continue
      out+=safe(text.slice(pos,m.index))+h.link(doc,m[0],m[0]);pos=m.index+m[0].length
    }
    return out+safe(text.slice(pos))
  }
  const chunks=h.chunks(doc).filter(c=>c.scope!=='Actions')
  const order=['States','Layout','Slot','Slots','Elements','Form Groups','Field Validations',
    'Cross-field Validations','Validations','Business Rules','Error Codes','Events','Entry Points',
    'Screen Data','View Contexts','View Context Samples','Preview Scenarios','History Fields','History','Notes','Open Questions']
  const rank=c=>{const i=order.indexOf(c.scope.split(':')[0]);return i<0?(c.scope==='Document'?100:90):i}
  chunks.sort((a,b)=>rank(a)-rank(b))
  let inherited=[]
  for(const [index,c] of chunks.entries()){
    if(!c.heading && c.lines.length===1 && /^##\s/.test(c.lines[0][1]) && chunks[index+1]?.scope===c.scope && chunks[index+1].heading){
      inherited=[c.at];continue
    }
    const base=c.scope.split(':')[0],section=lookup(sections,base)||base
    const title=section+(c.scope.includes(':')?'　'+c.scope.slice(c.scope.indexOf(':')+1).trim():'')
    const entity=declarations.get(c.at), element=base==='Elements'&&entity
    const key=entity?.id
    const head=c.heading||section
    const header=key&&head.split(/\s+/)[0].split(':').pop()===key
    const first=header?head.split(/\s+/)[0].replace(/^([A-Z]*\d+):/,'$1　'):head
    const name=header?head.slice(head.split(/\s+/)[0].length).trim():''
    const layout=base==='Layout'||base==='Slot'
    let anchor,parentKey=''
    if(key&&!seen.has(key)){
      if(!layout||doc.r.layoutGroups.filter(x=>x.id===key).length===1)anchor=h.id(doc,key)
      seen.add(key)
    }
    let nums=inherited,text=[],reason=[],count=0,part=0,context='',fence='',yaml=false
    inherited=[]
    const label=Array.from(first).slice(0,96).join('')
    function flush(){
      if(!nums.length)return
      const lines=[...new Set(nums)],col=safe(label)+(part?'（続き）':'')
      const row={section:base==='Open Questions'?'未決事項':'定義と根拠',title,id:part?undefined:anchor,lines}
      if(layout&&key&&!part)row.aliases=[h.id(doc,'layout-line-'+c.at)]
      const body=text.join('　').replace(/　<div/g,'<div').replace(/<\/div>　/g,'</div>')||'—'
      if(element){
        const upper=part?[]:parents(key)
        if(upper.length)reason.push('親の条件を参照<br>'+upper.join('<br>'))
        Object.assign(row,{cols:['記号・項目','種別と設定','項目の条件・親の参照','原文行'],widths:[23,42,23,12],
          cells:[col,body,reason.join('<br>')||'この行に指定なし',h.ref(lines)]})
      }else Object.assign(row,{cols:['記号・定義','内容と参照先','原文行'],widths:[27,61,12],
        cells:[col,body,h.ref(lines)]})
      rows.push(row);part++;nums=[];text=[];reason=[];count=0
    }
    function append(i,value,n=1,condition=false){
      if(count && (count+n>245||nums.length>=11))flush()
      nums.push(i);count+=n
      if(value)(condition?reason:text).push(value)
    }
    function prose(i,value){
      let chars=Array.from(value)
      while(chars.length){let part=chars.splice(0,200).join('');append(i,'<span style="white-space:pre-wrap">'+safe(part)+'</span>',part.length)}
    }
    if(label!==first)prose(c.at,Array.from(first).slice(96).join(''))
    if(name)prose(c.at,element?(lookup(types,name)||name):name)
    for(const [i,raw] of c.lines){
      if(i===c.at && /^##(?:#)?\s/.test(raw)){append(i,'');continue}
      const t=raw.trim(),n=t.length
      if(base==='Document'&&t==='---'&&(i===1||yaml)){yaml=!yaml;append(i,'');continue}
      if(fence||/^(?:```|~~~)/.test(t)){
        if(!fence)fence=t.slice(0,3);else if(t.startsWith(fence))fence=''
        prose(i,raw);continue
      }
      if(n>210){prose(i,raw);continue}
      if(/^####\s/.test(raw)){
        context=raw.slice(5).trim()
        append(i,'<b>'+(context==='Items'&&layout?'配置順':safe(context))+'</b>',n);continue
      }
      const bullet=t.startsWith('- '),v=bullet?t.slice(2):t
      if(base==='Document' && /^#\s/.test(raw)){
        flush();prose(i,t.slice(2));continue
      }
      if(!yaml&&!bullet){prose(i,raw);continue}
      const indent=raw.search(/\S/)
      if(!indent&&base==='States'&&bullet){
        const m=v.match(/^([^\s*+]+)([*+]?)$/)
        if(m){append(i,h.state(doc,m[1])+(m[2]==='*'?'（初期）':m[2]==='+'?'（初期表示前）':''),n);continue}
      }
      if(!indent&&layout&&context==='Items'){
        append(i,'<span>'+refs(v)+'</span>',n);continue
      }
      if(!indent&&layout&&lookup(kinds,v)){append(i,lookup(kinds,v),n);continue}
      const m=v.match(/^([^:]+):(?:\s+(.*)|$)/)
      if(!indent)parentKey=m?.[1]||''
      if(indent===2 && ['options','inputs','cases','messages','fields'].includes(parentKey) && !m){
        append(i,refs(v),n);continue
      }
      if(indent){
        const key=m?.[1],val=m?.[2]
        const known=['message','required','check','target','validation','on blank','on missing','type','states'].includes(key)
        const content=known&&lookup(words,key)?lookup(words,key)+(val?'　'+refs(val):''):refs(v)
        append(i,'<div style="padding-left:'+Math.min(indent*0.52,5)+'em">・'+content+'</div>',n);continue
      }
      if(!m||!lookup(words,m[1])){append(i,refs(v),n);continue}
      const [,field,value='']=m
      const state=field==='state'||field.endsWith(' when')
      const pretty=state&&doc.r.states?.some(x=>x.name===value)?h.state(doc,value):refs(value)
      let body='<b>'+lookup(words,field)+'</b>'+(value?' '+pretty:'')
      if(field==='tone'&&lookup(tones,value))body=lookup(tones,value)+'（'+safe(value)+'）'
      if(field==='required'&&value==='true')body='<b>入力必須</b>'
      if(field==='required'&&value==='false')body='必須ではない'
      append(i,body,n,element&&field.endsWith(' when'))
    }
    flush()
  }
  return rows
}
