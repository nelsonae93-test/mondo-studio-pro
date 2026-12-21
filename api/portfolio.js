import {get,put,del} from '@vercel/blob'
import {randomBytes,randomInt,createHmac,timingSafeEqual} from 'node:crypto'

const options={access:'private'}
const index='studio/library.json'
const secret=process.env.STUDIO_KEY
const sign=value=>createHmac('sha256',secret).update(JSON.stringify(value)).digest('hex')
const same=(a,b)=>timingSafeEqual(Buffer.from(sign(a)),Buffer.from(sign(b)))
const random=()=>randomBytes(24).toString('base64url')
const chunk=(id,i)=>'studio/pdf/'+id+'/'+i+'.bin'
function check(ok,message='Access denied.',status=403){
 if(!ok)throw Object.assign(new Error(message),{status})
}
async function load(path){
 return get(path,{...options,useCache:false})
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
  check(req.method==='POST','POST required.',405)
  check(secret?.length>=32&&process.env.BLOB_READ_WRITE_TOKEN,'Storage is not configured.',503)
  const token=req.headers.authorization?.slice(7)||''
  const {action}=req.query
  const owner=!['unlock','read'].includes(action)
  if(owner)check(same(token,secret),'Enter your studio key.')
  const input=req.body
  const data=action==='upload'?{}:typeof input==='string'?JSON.parse(input):input
  const source=await load(index)
  const state=source?await new Response(source.stream).json():{files:[],pages:[]}
  state.pages=state.pages.filter(p=>p.expires>Date.now())
  const {files,pages}=state
  const file=id=>files.find(f=>f.id===id)
  const save=()=>put(index,JSON.stringify(state),{...options,contentType:'application/json',
   ...(source?{allowOverwrite:true,ifMatch:source.blob.etag}:{})})
  const library=()=>res.json({files,pages:state.pages.map(({id,title,expires})=>({id,title,expires}))})
  if(action==='library')return library()
  if(action==='upload'){
   const {id,name}=req.query
   const part=Number(req.query.part),size=Number(req.query.size)
   const limit=3*1024*1024,parts=Math.ceil(size/limit)
   check(/^[a-f0-9-]{36}$/.test(id)&&!file(id)&&typeof name==='string'&&name.length<=255&&
    Number.isInteger(size)&&size>0&&size<=50*1024*1024&&Number.isInteger(part)&&part>=0&&part<parts,'Invalid upload.',400)
   check(Buffer.isBuffer(input)&&input.length===Math.min(limit,size-part*limit),'Incomplete PDF chunk.',400)
   if(!part)check(input.subarray(0,5).toString()==='%PDF-','Choose a PDF.',400)
   if(part===parts-1&&input.length>=4096)check(input.subarray(-4096).includes('%%EOF'),'Incomplete PDF.',400)
   await put(chunk(id,part),input,options)
   if(part<parts-1)return res.json({part})
   files.unshift({id,name,size,parts})
   await save()
   return res.json({id,files,pages:pages.map(({id,title,expires})=>({id,title,expires}))})
  }
  if(action==='create'){
   const {ids,title,expires}=data
   check(typeof title==='string'&&title.trim()&&title.length<=100&&Number.isSafeInteger(expires)&&expires>Date.now()&&expires<=Date.now()+365*86400000,'Choose a title and a future expiry within one year.',400)
   check(Array.isArray(ids)&&ids.length&&ids.every(file),'Select PDFs first.',400)
   const id=random(),key=randomBytes(12).toString('hex').toUpperCase().match(/..../g).join('-'),pin=String(randomInt(1000000)).padStart(6,'0')
   pages.unshift({id,title,ids,expires,proof:sign([id,key,pin]),attempts:0,until:0})
   await save()
   return res.json({id,key,pin,expires})
  }
  if(action==='revoke'){
   state.pages=pages.filter(p=>p.id!==data.id)
   await save()
   return library()
  }
  if(action==='delete'){
   const f=file(data.id)
   check(f&&!pages.some(p=>p.ids.includes(f.id)),'Revoke active pages containing this PDF first.',409)
   files.splice(files.indexOf(f),1)
   await save()
   await del(Array.from({length:f.parts},(_,i)=>chunk(f.id,i)))
   return library()
  }
  if(action==='unlock'){
   const {id,key,pin}=data
   const p=pages.find(p=>p.id===id)
   check(p,'Page expired or unavailable.',410)
   check(p.until<=Date.now(),'Try again in five minutes.',429)
   if(!same(sign([id,key,pin]),p.proof)){
    p.attempts=(p.attempts+1)%8
    if(!p.attempts)p.until=Date.now()+300000
    await save()
    check(false,'Incorrect access key or PIN.')
   }
   return res.json({ticket:id+'.'+sign(['view',id]),expires:p.expires,title:p.title,files:p.ids.map(file)})
  }
  if(action==='read'){
   const [id,signature]=token.split('.')
   const p=pages.find(p=>p.id===id)
   check(p&&signature&&same(signature,sign(['view',id])),'Access ended.',410)
   const f=file(data.id)
   check(f&&p.ids.includes(f.id)&&Number.isInteger(data.part)&&data.part>=0&&data.part<f.parts)
   const blob=await load(chunk(f.id,data.part))
   check(blob,'File unavailable.',404)
   res.setHeader('Content-Type','application/octet-stream')
   return res.end(Buffer.from(await new Response(blob.stream).arrayBuffer()))
  }
  check(false,'Unknown request.',400)
 }catch(e){
  if(!e.status)console.error(e.name,e.message?.slice(0,160))
  res.status(e.status||500).json({error:e.status?e.message:'Storage request failed. Refresh and try again.'})
 }
}
