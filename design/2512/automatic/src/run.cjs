const {capture,chromium,base}=require('./capture.cjs')
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto')
const root=path.resolve(process.env.OUT||'generated')
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const queue=process.argv.slice(2).map(f=>path.resolve(f))
if(!queue.length||queue.some(f=>!fs.statSync(f).isFile()||!f.endsWith('.vspec.md')||!base(f)||['.','..'].includes(base(f)))||new Set(queue.map(f=>base(f).normalize().toLowerCase())).size!==queue.length)throw Error('Specify distinct, named .vspec.md files')
const mode=process.env.MODE||'both'
if(!['both','candidate','capture','replay'].includes(mode))throw Error('unknown mode')
;(async()=>{
 if(mode!=='replay' && fs.existsSync(root)&&fs.readdirSync(root).length)throw Error('Choose an empty OUT directory')
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const dir of ['inputs','candidate','poc'])fs.mkdirSync(path.join(root,dir),{recursive:true})
 console.log('Chrome',b.version(),process.version,mode)
 async function work(){
 while(queue.length){
 const file=queue.shift(),n=base(file),dir=path.join(root,'inputs',n)
 try{
 if(mode!=='replay'){
 const start=sha(file)
 await capture(b,file,path.dirname(dir),mode==='both')
 if(start!==sha(file))throw Error('Input changed')
 fs.writeFileSync(path.join(dir,'input.sha256'),start)
 }
 if(fs.readFileSync(path.join(dir,'input.sha256'),'utf8')!==sha(file))throw Error('Stale capture')
 if(mode==='capture')continue
 const meta=JSON.parse(fs.readFileSync(path.join(dir,'meta.json')))
 for(const v of (mode==='both'||process.env.BASELINE==='1')?['poc','candidate']:['candidate']){
 const view=v==='candidate'?await require('./annotations.cjs')(b,dir,meta):meta
 const data=require(v==='poc'?'./model.cjs':'./handoff.cjs').build(file,view,dir)
 const res=await require(v==='poc'?'./auto.cjs':'./print.cjs').render(b,data,path.join(root,v,n))
 console.log('OK',v,n,res.pages,res.figs,res.mobile,data.diagnostics.length)
 if(meta.diagnostics.some(x=>x.severity==='error')||data.diagnostics.length>meta.diagnostics.length)process.exitCode=2
 }
 }catch(e){console.error('FAIL',n,e.stack);process.exitCode=1}
 }
 }
 await Promise.all(Array.from({length:Math.max(1,Math.min(Number(process.env.JOBS)||2,4))},work))
 }finally{await b.close()}
})()
