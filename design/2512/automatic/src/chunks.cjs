function split(doc){
 let chunks=[],scope='Document',heading='',lines=[],fence='',yaml=false,at=1
 function flush(){if(lines.length)chunks.push({scope,heading,lines,at});lines=[]}
 for(let [i,raw] of doc.text.split('\n').entries()){
  if(i===0&&raw.trim()==='---')yaml=true
  if(!yaml&&/^\s*(```|~~~)/.test(raw))fence=fence?'':raw.trim().slice(0,3)
  if(!yaml&&!fence&&/^##(?:#)?\s/.test(raw)){
   flush();at=i+1
   if(raw.startsWith('## ')){scope=raw.slice(3).trim();heading=''}else heading=raw.slice(4).trim()
  }
  if(raw.trim())lines.push([i+1,raw])
  if(yaml&&i>0&&raw.trim()==='---')yaml=false
 }flush();return chunks
}
module.exports=split
