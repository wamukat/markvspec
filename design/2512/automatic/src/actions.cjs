'use strict'
// Keep each occurrence in source order. The normalized action alone can collapse
// repeated case names. Its locations and IDs are used to resolve references.
const terms = new Map(Object.entries({
  request:'要求', receive:'受信', server:'サーバー処理', sync:'同期処理',
  method:'方式', path:'パス', input:'入力', result:'結果', params:'引数',
  state:'遷移後の状態', navigate:'遷移先', response:'応答', validation:'検証結果',
  'error code':'エラーコード', 'business rule':'業務規則', route:'経路',
  target:'表示先', message:'文言', element:'表示項目', partial:'表示する部分画面',
  when:'実行条件', 'skip when':'実行を省く条件', 'send when':'送信条件',
  'after initial display':'初期表示後', parallel:'並列グループ', resolve:'集約対象',
  save:'保存', restore:'復元', discard:'破棄', consume:'復元して消費',
  marker:'記号', description:'説明', feedback:'通知', effects:'処理の効果'
}))
const outcomes = new Map(Object.entries({
  sent:'送信済み','send-failed':'送信失敗',success:'成功',failure:'失敗',
  valid:'検証成功',invalid:'検証失敗','business-rule-violation':'業務規則違反'
}))
const flow = new Map([['stop','処理を停止'],['continue','処理を続行']])

module.exports = function actions(doc,h) {
  const rows=[], seen=new Set(), esc=h.safe
  // Resolve only full identifiers. References to fields or step results
  // retain the suffix so the reader can distinguish values and responses.
  function refs(text) {
    let html='',start=0
    for(const match of text.matchAll(/(?<![\p{L}\p{N}_-])(?:[A-Z]+)-[\p{L}\p{N}_-]+/gu)){
      const key=match[0]
      html+=esc(text.slice(start,match.index))+h.link(doc,key,key)
      start=match.index+key.length
    }
    return html+esc(text.slice(start))
  }
  const list=h.chunks(doc).filter(c=>c.scope==='Actions')
  let sectionHeaders=[]
  for(const [index,chunk] of list.entries()){
    if(!chunk.heading&&chunk.lines.length===1&&index+1<list.length){
      sectionHeaders.push(chunk.at)
      continue
    }
    const action=doc.r.actions.find(a=>a.location.line===chunk.at)
    const title=chunk.heading.replace(/^([A-Z]*\d+):/,'$1　')||'操作の説明'
    // Anchor by source occurrence; two branches may share a name or result.
    const destinations=new Set(action?.processSteps.flatMap(p=>[p,...p.outcomes].map(x=>x.location.line)))
    const start=rows.length
    let group='', step='', marker='', tokens=[], stack=[], fence='', lead=[...sectionHeaders,chunk.at]
    sectionHeaders=[]
    function flush(){
      if(!tokens.length&&!lead.length)return
      const label=group||'説明'
      let lines=lead, parts=[],length=0
      function emit(){
        const aliases=lines.filter(n=>destinations.delete(n)).map(n=>h.id(doc,'action-line-'+n))
        rows.push({section:'操作と分岐',title,aliases,
          cols:['工程・分岐','条件・処理・結果','原文行'], widths:[26,60,14],
          cells:[esc(label),parts.join('')||'記載なし', h.ref(lines)],lines})
        lines=[];parts=[];length=0
      }
      for(const token of tokens){
        if(parts.length && (parts.length>=9||length+token.size>310))emit()
        const sep=!parts.length?'':token.child?'　':'<br>'
        parts.push(sep+token.html);lines.push(token.line);length+=token.size
      }
      if(lines.length)emit()
      group='';tokens=[];lead=[];stack=[]
    }
    function push(line,raw,html) {
      if(Array.from(raw).length>270){
        const chars=Array.from(raw)
        while(chars.length)tokens.push({line,size:220,html:esc(chars.splice(0,220).join(''))})
      }else tokens.push({line,size:raw.length,html,child:
        tokens.at(-1)?.labelOnly || /^\s*- (?:message|element|partial|path):\s/.test(raw) && /(?:表示先|方式)/.test(tokens.at(-1)?.html||''),
        labelOnly:/^\s*- [^:]+:\s*$/.test(raw)})
    }
    let from=false, validation=false, branchStarted=false
    for(const [line,raw] of chunk.lines){
      if(line===chunk.at)continue
      const t=raw.trim()
      if(fence||/^(?:```|~~~)/.test(t)){
        if(!fence)fence=t.slice(0,3)
        else if(t.startsWith(fence))fence=''
        push(line,raw,esc(raw));continue
      }
      if(/^####\s/.test(raw)){
        if(tokens.length||group)flush()
        const name=raw.slice(5).trim()
        const p=action?.processSteps.find(p=>p.location.line===line)
        from=name==='From'
        branchStarted=false
        validation=p?.receives.some(x=>x.key==='validation')
        marker=p?.marker||''
        step=p?.name||name
        group=from?'開始状態':name==='Otherwise'?'その他の場合（操作全体）':
          name.replace(/^([^:]+): Process /,'$1　')
        lead.push(line)
        continue
      }
      const branch=raw.match(/^- case:\s*(.*)$/)
      if(branch){
        const inline=!!group&&!tokens.length&&!from&&!branchStarted
        if(!inline&&(tokens.length||group))flush()
        const key=branch[1].trim()
        branchStarted=true
        group=[inline?group:marker||step,(!validation&&['invalid','valid'].includes(key)?'分岐':outcomes.get(key))||'分岐',key].filter(Boolean).join('　')
        lead.push(line);from=false
        continue
      }
      if(!t.startsWith('- ')){push(line,raw,esc(t));continue}
      const item=t.slice(2),indent=raw.search(/\S/)
      while(stack.length&&stack.at(-1).indent>=indent)stack.pop()
      const parent=stack.at(-1)?.key
      const pair=item.match(/^([^:]+):(?:\s+(.*)|$)/)
      if(from && !pair){push(line,raw,h.state(doc,item));continue}
      if(!pair){push(line,raw,esc(flow.get(item)||item));continue}
      const key=pair[1],val=pair[2]||''
      stack.push({indent,key})
      let label=terms.get(key)||key
      if(key==='group')label=/^Resolve\b/.test(step)?'集約対象':'並列グループ'
      if(key==='display')label='表示指定'
      if(parent==='params') label=key
      const content=key==='state' && parent!=='params' && val?h.state(doc,val):refs(val)
      const offset=tokens.at(-1)?.labelOnly?0:Math.min(36,indent*5)
      push(line,raw,'<span style="margin-left:'+offset+'px"><strong>'+esc(label)+'</strong>'+
        (val?'　'+content:'')+'</span>')
    }
    flush()
    if(action&&!seen.has(action.id)){
      rows[start].id=h.id(doc,action.id);seen.add(action.id)
    }
  }
  return rows
}
