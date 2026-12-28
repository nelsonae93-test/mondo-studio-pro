import {get,put,head} from '@vercel/blob'
import {createCipheriv,createDecipheriv,randomBytes,randomInt,createHmac,timingSafeEqual} from 'node:crypto'

const apps = [
  {
    name: 'Mondo Portfolio',
    colors: ['#e6dfff','#b197ff','#5825ea'],
    icon: `<g transform="rotate(-9 60 60)">
      <path d="M9 36Q9 24 21 24H45L56 34H99Q111 34 111 46V89Q111 101 99 101H21Q9 101 9 89Z"/>
      <g transform="rotate(16 67 43)">
        <rect x="33" y="14" width="67" height="59" rx="7" fill="white"/>
        <rect x="38" y="19" width="57" height="47" rx="4" fill="#ffbc8c"/>
        <circle cx="53" cy="32" r="7" fill="#fff1ca"/>
        <path d="M38 57L54 42L66 51L80 32L95 49V66H38Z" fill="#f7736e"/>
      </g>
      <rect x="9" y="48" width="102" height="54" rx="12" stroke="#ffffff99"/>
      <path d="M48 61H72" stroke="white" stroke-width="5" stroke-linecap="round"/>
    </g>`
  },
  {
    name: 'Mondo Workflow',
    colors: ['#d6eeff','#69cbff','#1850ee'],
    icon: `<g transform="rotate(-9 60 60)" stroke-linejoin="round">
      <path d="M60 30V59M27 85V55H93V85" fill="none" stroke="#3378ee" stroke-width="9"/>
      <rect x="37" y="7" width="46" height="36" rx="11" stroke="#fff9"/>
      <rect x="5" y="70" width="44" height="36" rx="11" stroke="#fff9"/>
      <rect x="71" y="70" width="44" height="36" rx="11" fill="#fff"/>
      <path d="M84 88L91 95L103 81" fill="none" stroke="#256bf6" stroke-width="5" stroke-linecap="round"/>
    </g>`
  },
  {
    name: 'Mondo QR Suite',
    colors: ['#d1f2e7','#37caab','#006659'],
    icon: `<g transform="rotate(8 60 60)">
      <rect x="14" y="14" width="92" height="92" rx="20" fill="white"/>
      <path fill-rule="evenodd" d="M27 27h29v29H27zM35 35v13h13V35zM64 27h29v29H64zM72 35v13h13V35zM27 64h29v29H27zM35 72v13h13V72zM64 64h10v10H64zM83 64h10v19H83zM64 83h19v10H64z"/>
    </g>`
  }
]

const assignable=['Mondo Portfolio','Website Portal','Mondo QR Suite','Mondo Workflow','HostGator']
const options={access:'private'}
const index='studio/library.json'
const secret=process.env.STUDIO_KEY
const sign=value=>createHmac('sha256',secret).update(JSON.stringify(value)).digest('hex')
const same=(a,b)=>timingSafeEqual(Buffer.from(sign(a)),Buffer.from(sign(b)))
const random=()=>randomBytes(24).toString('base64url')
const vaultKey=()=>Buffer.from(sign(['portfolio-vault-v1']),'hex')
function seal(id,key,pin){
 const iv=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',vaultKey(),iv)
 cipher.setAAD(Buffer.from(id))
 const encrypted=Buffer.concat([cipher.update(JSON.stringify({key,pin})),cipher.final()])
 return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64')
}
function reveal({id,vault}){
 const bytes=Buffer.from(vault,'base64')
 const cipher=createDecipheriv('aes-256-gcm',vaultKey(),bytes.subarray(0,12))
 cipher.setAAD(Buffer.from(id))
 cipher.setAuthTag(bytes.subarray(12,28))
 return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString())
}
function summary({id,title,expires,remarks,shareRemarks,vault,disabled=false}){
 return {id,title,expires,remarks,shareRemarks,disabled,saved:!!vault}
}
const viewerToken=p=>sign(p.version?['view',p.id,p.version]:['view',p.id])
const chunk=(id,i)=>'studio/pdf/'+id+'/'+i+'.bin'
function check(ok,message='Access denied.',status=403){
 if(!ok)throw Object.assign(new Error(message),{status})
}
async function load(path){
 return get(path,{...options,useCache:false})
}
// A delivery ETag can differ from the stored object's version.
// Re-read after HEAD and only retry if the original snapshot still matches.
const conflict=e=>/ETag mismatch|precondition failed/i.test(e.message)
async function writeJSON(path,snapshot,value){
 const json=JSON.stringify(value)
 const config={...options,contentType:'application/json'}
 if(snapshot===null)return put(path,json,config)
 const version=await head(path)
 check(version.etag,'Storage version unavailable. Please retry.',503)
 const latest=await load(path)
 check(latest&&await new Response(latest.stream).text()===snapshot,'Data changed. Refresh before saving again.',409)
 return put(path,json,{...config,allowOverwrite:true,ifMatch:version.etag})
}
const portfolioChanges={
 upload:'uploaded a PDF',renamePdf:'renamed a PDF',delete:'archived a PDF',restorePdf:'restored a PDF',
 createBundle:'created a bundle',editBundle:'edited a bundle',removeBundle:'removed a bundle',
 create:'created a private page',changeExpiry:'changed a page expiry',newPin:'reset a page PIN',
 visibility:'changed link access',remarks:'updated page remarks',restore:'restored page access',
 replace:'replaced page credentials',reorder:'reordered pages',revoke:'archived a page',
 unarchive:'restored a page',purge:'permanently deleted an archived page'
}
function displayNameOf(value){
 check(typeof value==='string'&&value.trim().length<=50&&!/[\p{Cc}\p{Cf}]/u.test(value),'Enter a username of up to 50 characters without control characters.',400)
 return value.trim()
}
function validEmail(value){
 if(typeof value!=='string'||value.length>254)return false
 const parts=value.split('@')
 if(parts.length!==2)return false
 const [local,domain]=parts
 const labels=domain.split('.')
 return local.length<=64&&/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)&&
  !local.startsWith('.')&&!local.endsWith('.')&&!local.includes('..')&&labels.length>1&&
  labels.every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
}
function accountActivity(user,username,designation,apps,pinReset,displayName){
 if(!user)return 'Super admin created '+username+' ('+designation+') · Granted access to '+apps.join(', ')
 const changes=[]
 if((user.displayName||'')!==displayName)changes.push('Username changed from '+(user.displayName||'unset')+' to '+(displayName||'unset'))
 if(user.username!==username)changes.push('Sign-in changed from '+user.username+' to '+username)
 const previous=user.designation??'Limited'
 if(previous!==designation)changes.push('Designation changed from '+previous+' to '+designation)
 if(user.revoked){
  changes.push('Restored access to '+apps.join(', '))
 }else{
  const added=apps.filter(app=>!user.allowed.includes(app))
  const removed=user.allowed.filter(app=>!apps.includes(app))
  if(added.length)changes.push('Granted access to '+added.join(', '))
  if(removed.length)changes.push('Removed access to '+removed.join(', '))
 }
 if(pinReset)changes.push('PIN reset')
 if(!changes.length)return 'Super admin saved '+username+' without changes and invalidated existing sessions.'
 return 'Super admin updated '+username+' · '+changes.join(' · ')
}
function record(target,text){
 target.events=[{text,time:Date.now()},...(target.events||[])].slice(0,60)
}
async function notifications(action,body,member,users,persist){
 const superAdmin=!member
 const reviewer=superAdmin||member.designation==='Admin'
 const actor=member?.username||'Super admin'
 if(action==='requestApp'){
  const app=body.app
  check(!reviewer&&assignable.includes(app)&&!member.allowed.includes(app),'Choose an unassigned app.')
  const pending=member.pending??=[]
  check(!pending.some(r=>r.app===app),'Already requested.',409)
  pending.push({id:random(),app,time:Date.now()})
  await persist()
  await track(member.id,'Requested access to '+app)
 }
 if(action==='reviewRequest'){
  check(reviewer,'Admin access required.')
  check(typeof body.approve==='boolean','Choose a decision.',400)
  const target=users.find(u=>u.pending?.some(r=>r.id===body.id))
  check(target&&!target.revoked&&target.designation!=='Admin'&&target!==member,'Request no longer available.',409)
  const request=target.pending.find(r=>r.id===body.id)
  check(assignable.includes(request.app)&&!target.allowed.includes(request.app),'App unavailable.',409)
  target.pending=target.pending.filter(r=>r!==request)
  if(body.approve)target.allowed.push(request.app)
  record(target,actor+(body.approve?' approved ':' declined ')+request.app+' for '+target.username+'.')
  await persist()
  if(member)await track(member.id,(body.approve?'Approved ':'Declined ')+request.app+' for '+target.username)
  return {ok:true}
 }
 const visible=reviewer?users:[member]
 const pending=visible.flatMap(u=>(u.pending||[]).map(r=>({...r,username:u.username}))).sort((a,b)=>b.time-a.time)
 const events=superAdmin?users.flatMap(u=>u.events||[]):member.events||[]
 if(superAdmin){
  for(const u of users)if(u.resetRequested&&!u.revoked&&Date.now()-u.resetRequested<86400000){
   events.push({time:u.resetRequested,resetUser:u.id,text:'Password reset requested for '+u.username+'.'})
  }
  const library=await load(index)
  if(library)events.push(...(JSON.parse(await new Response(library.stream).text()).events||[]))
 }
 const available=reviewer?[]:assignable.filter(app=>!member.allowed.includes(app)&&!pending.some(r=>r.app===app))
 return {viewer:member?.id||'super',reviewer,available,pending,allowed:member?.allowed,events:events.sort((a,b)=>b.time-a.time).slice(0,80)}
}
async function snapshotOf(path){
 const blob=await load(path)
 return blob?await new Response(blob.stream).text():null
}
// Activity belongs to the immutable account ID, even after an email change.
async function track(id,text){
 if(!id)return
 const path='studio/history/'+id+'.json'
 for(let i=0;i<3;i++){
  try{
   const raw=await snapshotOf(path)
   const history=raw?JSON.parse(raw):[]
   history.unshift({text,time:Date.now()})
   await writeJSON(path,raw,history)
   return
  }catch{if(i===2)console.warn('Unable to save Studio activity')}
 }
}
const notebookActions=['notebook','saveNote','deleteNote','restoreNote','userActivity','appOpened']
async function notebook(action,body,member,users){
 const root=!member
 const reviewer=root||member.designation==='Admin'
 const self=member?.id||'super'
 if(body.accountId!==undefined)check(body.accountId===self,'Account changed. Refresh Studio.',409)
 if(action==='appOpened'){
  if(member?.allowed.includes(body.app))await track(self,'Opened '+body.app)
  return {ok:true}
 }
 const owner=body.owner??self
 check(reviewer||owner===self)
 const target=users.find(u=>u.id===owner)
 check(target||owner==='super','Account not found.',404)
 if(action==='userActivity'){
  check(root&&target)
  const raw=await snapshotOf('studio/history/'+owner+'.json')
  const history=raw?JSON.parse(raw):[]
  const library=JSON.parse(await snapshotOf(index)||'{}')
  const previous=(library.events||[]).filter(e=>!e.actorId&&e.text.startsWith(target.username+' '))
  return {events:[...history,...previous,...(target.events||[])].sort((a,b)=>b.time-a.time),
   bundles:(library.deletedBundles||[]).filter(b=>b.by===owner).map(({id,name})=>({id,name}))}
 }
 const path='studio/notes/'+owner+'.json'
 const raw=await snapshotOf(path)
 const notes=raw?JSON.parse(raw):[]
 if(action==='notebook'){
  if(member)await track(self,owner===self?'Opened saved notes':'Viewed notes for '+(target?.username||'Super admin'))
  return {self,owners:reviewer?[{id:'super',label:'Super admin'},...users.map(u=>({id:u.id,label:u.username}))]:[],
   notes:notes.filter(n=>!n.deleted||root).sort((a,b)=>b.time-a.time)}
 }
 const note=notes.find(n=>n.id===body.id)
 const time=Date.now()
 let event
 if(action==='saveNote'){
  check(owner===self)
  check(typeof body.text==='string'&&body.text.trim()&&body.text.length<=50000,'Enter up to 50,000 characters.',400)
  if(body.id){
   check(note&&!note.deleted&&note.version===body.version,'Note changed. Reopen it before editing.',409)
   Object.assign(note,{text:body.text,time,version:random()})
   event='Edited note'
  }else{
   notes.push({id:random(),text:body.text,time,version:random(),deleted:body.archiveDraft===true})
   event=body.archiveDraft===true?'Archived local draft':'Created note'
  }
 }else{
  const restore=action==='restoreNote'
  check(restore?root:owner===self)
  check(note&&!!note.deleted===restore&&note.version===body.version,'Note changed. Refresh the notebook.',409)
  Object.assign(note,{deleted:!restore,time,version:random()})
  event=restore?'Super admin restored note':'Deleted note'
 }
 await writeJSON(path,raw,notes)
 await track(owner,event+' · '+(note||notes.at(-1)).id.slice(0,8))
 return {ok:true}
}

export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 try{
  check(req.method==='POST','POST required.',405)
  check(secret?.length>=32&&process.env.BLOB_READ_WRITE_TOKEN,'Storage is not configured.',503)
  const token=req.headers.authorization?.slice(7)||''
  const {action}=req.query
  const owner=!['unlock','read','expiry'].includes(action)
  let actorId,role='guest',actor='Super admin'
  if(owner){
   check(req.headers['x-studio']==='1','Studio sign-in required.',401)
   const cookie=(value,age)=>res.setHeader('Set-Cookie',
    '__Host-studio='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age)
   if(action==='logout'){
    cookie('',0)
    const active=req.headers.cookie?.match(/(?:^|; *)__Host-studio=(user-([A-Za-z0-9_-]{32}))\.([0-9]+)\.([a-f0-9]{64})(?:;|$)/)
    if(active&&Number(active[3])>Date.now()){
     const profile=JSON.parse(await snapshotOf('studio/super-profile.json')||'{}')
     const account=JSON.parse(await snapshotOf('studio/accounts.json')||'[]').find(u=>u.id===active[2])
     if(account&&same(active[4],sign(['account',active[1],active[3],account.version,...(profile.sessionVersion?[profile.sessionVersion]:[])])))await track(account.id,'Signed out')
    }
    return res.json({ok:true})
   }
   const age=8*3600
   const expiry=String(Date.now()+age*1000)
   const profilePath='studio/super-profile.json'
   const sourceProfile=await load(profilePath)
   const originalProfile=sourceProfile?await new Response(sourceProfile.stream).text():null
   const settings=originalProfile?JSON.parse(originalProfile):{}
   // Keep pre-existing cookies valid until the first global sign-out.
   const signature=(level,end)=>sign(['studio',level,end,settings.sessionVersion??null])
   const memberSignature=(level,end,user)=>sign(['account',level,end,user.version,...(settings.sessionVersion?[settings.sessionVersion]:[])])
   const respond=async(level,end,user)=>{
    const displayName=user?user.displayName:settings.displayName
    const limitedPaused=level==='admin'?!!settings.limitedPaused:undefined
    return res.json({
    designation:user?.designation||(user?'Limited':'Super admin'),role:level,remaining:Number(end)-Date.now(),accountId:user?.id||'super',username:user?.username,displayName,limitedPaused,
    allowed:user?.allowed??assignable,
    apps:user?apps.filter(app=>user.allowed.includes(app.name)):apps
    })
   }
   if(action==='login'){
    check(typeof req.body?.key==='string'&&same(req.body.key,secret),'Incorrect studio key.')
    cookie(['admin',expiry,signature('admin',expiry)].join('.'),age)
    return await respond('admin',expiry)
   }
   const session=req.headers.cookie?.match(/(?:^|; *)__Host-studio=(admin|user-[A-Za-z0-9_-]{32})\.([0-9]+)\.([a-f0-9]{64})(?:;|$)/)
   const managing=['users','saveUser','revokeUser'].includes(action)
   if(action!=='pin'&&action!=='requestReset'){
    check(session&&Number(session[2])>Date.now(),'Sign in to Mondo Studio.',401)
    if(session[1]==='admin'){
     check(same(session[3],signature('admin',session[2])),'Sign in to Mondo Studio.',401)
     role='admin'
     if(action==='session')return await respond(role,session[2])
    }
    if(action==='renameSelf'&&role==='admin'){
     const displayName=displayNameOf(req.body?.displayName)
     await writeJSON(profilePath,originalProfile,{...settings,displayName})
     return res.json({displayName})
    }
    if(action==='logoutAll'||action==='setLimitedLogin'){
     check(role==='admin','Super admin access required.')
     if(action==='logoutAll'){
      settings.sessionVersion=random()
     }else{
      check(typeof req.body?.paused==='boolean','Choose a sign-in setting.',400)
      settings.limitedPaused=req.body.paused
     }
     await writeJSON(profilePath,originalProfile,settings)
     if(action==='logoutAll')cookie('',0)
     return res.json({limitedPaused:!!settings.limitedPaused})
    }
    if(managing)check(role==='admin','Super admin access required.')
   }
   const inbox=['notifications','requestApp','reviewRequest'].includes(action)
   if(role!=='admin'||managing||inbox||notebookActions.includes(action)){
    const path='studio/accounts.json'
    const source=await load(path)
    const snapshot=source?await new Response(source.stream).text():null
    const users=snapshot?JSON.parse(snapshot):[]
    const notes=async member=>res.json(await notebook(action,req.body||{},member,users))
    if(role==='admin'&&notebookActions.includes(action))return await notes(null)
    const requestReset=async target=>{
     if(target&&Date.now()-(target.resetRequested||0)>3600000){
      target.resetRequested=Date.now()
      await writeJSON(path,snapshot,users)
     }
     return res.json({ok:true})
    }
    if(action==='requestReset'){
     const name=req.body?.username
     return await requestReset(validEmail(name?.trim?.())&&users.find(u=>!u.revoked&&u.username.toLowerCase()===name.trim().toLowerCase()))
    }
    const notify=member=>notifications(action,req.body||{},member,users,()=>writeJSON(path,snapshot,users))
    if(inbox&&role==='admin')return res.json(await notify(null))
    if(managing){
     const {id,username,allowed,pin:newPin}=req.body||{}
     const user=users.find(u=>u.id===id)
     if(action==='revokeUser'){
      check(user,'User not found.',404)
      record(user,'Super admin revoked all Studio access for '+user.username+' · '+user.allowed.join(', '))
      user.pending=[]
      delete user.resetRequested
      user.revoked=true
      user.version=random()
     }
     if(action==='saveUser'){
      check(id===undefined||user,'User not found.',404)
      check(validEmail(username),'Enter a valid email address.',400)
      check(!users.some(u=>u!==user&&u.username.toLowerCase()===username.toLowerCase()),'Email address already registered.',409)
      check(Array.isArray(allowed)&&allowed.length&&allowed.every(a=>assignable.includes(a)),'Select at least one available app.',400)
      const entry=user||{id:random()}
      if(!user||newPin!==''){
       check(typeof newPin==='string'&&/^\d{4,6}$/.test(newPin),'Enter a PIN with 4–6 digits.',400)
       delete entry.resetRequested
       entry.proof=sign(['user-pin',entry.id,newPin])
      }
      const designation=req.body.designation??user?.designation??'Limited'
      check(['Admin','Limited'].includes(designation),'Invalid designation.',400)
      const apps=[...new Set(allowed)]
      const displayName=displayNameOf(req.body.displayName??user?.displayName??'')
      record(entry,accountActivity(user,username,designation,apps,newPin!=='',displayName))
      entry.displayName=displayName
      entry.pending=designation==='Admin'?[]:(entry.pending||[]).filter(r=>!allowed.includes(r.app))
      Object.assign(entry,{username,designation,allowed:apps,revoked:false,version:random()})
      if(!user)users.push(entry)
     }
     if(action!=='users')await writeJSON(path,snapshot,users)
     return res.json({assignable,users:users.map(({id,username,displayName,allowed,revoked,designation='Limited',resetRequested})=>({id,username,displayName,allowed,revoked,designation,resetRequested}))})
    }
    if(action==='pin'){
     const {key,username}=req.body||{}
     check(typeof key==='string'&&/^\d{4,6}$/.test(key),'Enter 4–6 digits.',400)
     check(validEmail(username?.trim?.()),'Enter your email address.',400)
     const user=users.find(u=>u.username.toLowerCase()===username.trim().toLowerCase())
     const attempts='studio/sign-in'+(user?'-'+user.id:'')+'.json'
     const previous=await load(attempts)
     const now=Date.now()
     const original=previous?await new Response(previous.stream).text():null
     const recent=previous?JSON.parse(original).filter(time=>time>now-900000):[]
     check(recent.length<10,'Too many attempts. Try again in 15 minutes.',429)
     const valid=user&&!user.revoked&&same(user.proof,sign(['user-pin',user.id,key]))
     if(!valid){
      await writeJSON(attempts,original,[...recent,now])
      check(false,'Incorrect email or PIN, or access revoked.')
     }
     const level='user-'+user.id
     check(!settings.limitedPaused||user.designation==='Admin','Sign-in is temporarily disabled for Limited users.',403)
     const proof=memberSignature(level,expiry,user)
     cookie([level,expiry,proof].join('.'),age)
     await track(user.id,'Signed in')
     return await respond('member',expiry,user)
    }
    const [_,level,end,proof]=session
    const user=users.find(u=>'user-'+u.id===level)
    const valid=user&&!user.revoked&&same(proof,memberSignature(level,end,user))
    check(valid,'Sign in to Mondo Studio.',401)
    role='member'
    if(notebookActions.includes(action))return await notes(user)
    if(action==='requestOwnReset'){
     await track(user.id,'Requested a password reset')
     return await requestReset(user)
    }
    if(action==='session')return await respond(role,end,user)
    if(action==='renameSelf'){
     const displayName=displayNameOf(req.body?.displayName)
     if(displayName!==(user.displayName||'')){
      record(user,user.username+' changed their username from '+(user.displayName||'unset')+' to '+(displayName||'unset'))
      user.displayName=displayName
      await writeJSON(path,snapshot,users)
     }
     return res.json({displayName})
    }
    if(inbox)return res.json(await notify(user))
    actorId=user.id
    actor=user.username
    check(user.allowed.includes('Mondo Portfolio'),'Portfolio access unavailable.',401)
   }
  }
  const input=req.body
  const data=action==='upload'?{}:typeof input==='string'?JSON.parse(input):input
  const source=await load(index)
  const snapshot=source?await new Response(source.stream).text():null
  const state=source?JSON.parse(snapshot):{files:[],pages:[]}
  state.pages=state.pages.filter(p=>p.expires>Date.now())
  if(action==='expiry'){
   const page=state.pages.find(p=>p.id===data?.id)
   return res.json(page?.disabled?{disabled:true}:{expires:page?.expires??null})
  }
  const archives=state.archives??=[]
  const bundles=state.bundles??=[]
  const deletedFiles=state.deletedFiles??=[]
  const archivedPages=()=>archives.map(({id,title,expires,revokedAt,ids})=>({id,title,expires,revokedAt,ids}))
  const {files,pages}=state
  const file=id=>files.find(f=>f.id===id)
  const save=async()=>{
   if(owner&&Object.hasOwn(portfolioChanges,action)){
    const item=files.find(f=>f.id===data.id)||deletedFiles.find(f=>f.id===data.id)||pages.find(p=>p.id===data.id)||archives.find(p=>p.id===data.id)||bundles.find(b=>b.id===data.id)||state.deletedBundles?.find(b=>b.id===data.id)
    const name=item?.title||item?.name||data.title||data.name||(action==='upload'?req.query.name:'')
    record(state,actor+' '+portfolioChanges[action]+(name?' · '+name:''))
   }
   if(actorId&&Object.hasOwn(portfolioChanges,action))state.events[0].actorId=actorId
   await writeJSON(index,snapshot,state)
   if(actorId&&Object.hasOwn(portfolioChanges,action))await track(actorId,state.events[0].text)
  }
  const library=()=>res.json({role,files,bundles,deletedFiles,archives:archivedPages(),pages:state.pages.map(summary)})
  if(action==='library')return library()
  if(action==='thumbnail'){
   const f=file(data.id)
   check(f,'Missing PDF.',404)
   const path=coverPath(f.id)
   const cached=await load(path)
   let image
   if(cached)image=Buffer.from(await new Response(cached.stream).arrayBuffer())
   else{
    const blocks=await Promise.all(Array.from({length:f.parts},async(_,i)=>{
     const block=await load(chunk(f.id,i))
     return Buffer.from(await new Response(block.stream).arrayBuffer())
    }))
    image=await firstPage(Buffer.concat(blocks))
    await put(path,image,{...options,contentType:'image/jpeg',allowOverwrite:true})
   }
   res.setHeader('Content-Type','image/jpeg')
   return res.end(image)
  }
  if(action==='upload'){
   const {id,name}=req.query
   const part=Number(req.query.part),size=Number(req.query.size)
   const limit=3*1024*1024,parts=Math.ceil(size/limit)
   check(/^[a-f0-9-]{36}$/.test(id)&&!file(id)&&!deletedFiles.some(f=>f.id===id)&&typeof name==='string'&&name.length<=255&&
    Number.isInteger(size)&&size>0&&size<=50*1024*1024&&Number.isInteger(part)&&part>=0&&part<parts,'Invalid upload.',400)
   check(Buffer.isBuffer(input)&&input.length===Math.min(limit,size-part*limit),'Incomplete PDF chunk.',400)
   if(!part)check(input.subarray(0,5).toString()==='%PDF-','Choose a PDF.',400)
   if(part===parts-1&&input.length>=4096)check(input.subarray(-4096).includes('%%EOF'),'Incomplete PDF.',400)
   await put(chunk(id,part),input,options)
   if(part<parts-1)return res.json({part})
   files.unshift({id,name,size,parts})
   await save()
   return res.json({id,role,files,bundles,deletedFiles,archives:archivedPages(),pages:pages.map(summary)})
  }
  if(action==='createBundle'||action==='editBundle'){
   const {ids,name=''}=data
   check(Array.isArray(ids)&&ids.length>=2&&new Set(ids).size===ids.length&&ids.every(file),'Select at least two available PDFs.',400)
   check(typeof name==='string'&&name.length<=100,'Invalid bundle name.',400)
   if(action==='editBundle'){
    const bundle=bundles.find(b=>b.id===data.id)
    check(bundle,'Bundle not found.',404)
    check(name.trim(),'Enter a bundle name.',400)
    Object.assign(bundle,{name:name.trim(),ids})
    await save()
    return library()
   }
   let number=bundles.length+1
   while(bundles.some(b=>b.name==='Bundle '+number))number++
   bundles.unshift({id:random(),name:name.trim()||'Bundle '+number,ids})
   await save()
   return library()
  }
  if(action==='removeBundle'){
   const i=bundles.findIndex(b=>b.id===data.id)
   check(i>=0,'Bundle not found.',404)
   const [removed]=bundles.splice(i,1)
   ;(state.deletedBundles??=[]).push({...removed,by:actorId||'super'})
   await save()
   return library()
  }
  if(action==='restoreBundle'){
   check(role==='admin')
   const archived=state.deletedBundles||[]
   const i=archived.findIndex(b=>b.id===data.id)
   check(i>=0&&archived[i].ids.every(file),'Restore missing PDFs first or refresh.',409)
   const [{by,...bundle}]=archived.splice(i,1)
   bundles.unshift(bundle)
   await writeJSON(index,snapshot,state)
   await track(by,'Super admin restored bundle · '+bundle.name)
   return res.json({ok:true})
  }

  if(action==='create'){
   const {ids,title,expires,remarks='',shareRemarks=false}=data
   check(typeof remarks==='string'&&remarks.length<=2000&&typeof shareRemarks==='boolean','Invalid remarks.',400)
   check(typeof title==='string'&&title.trim()&&title.length<=100&&Number.isSafeInteger(expires)&&expires>Date.now()&&expires<=Date.now()+365*86400000,'Choose a title and a future expiry within one year.',400)
   check(Array.isArray(ids)&&ids.length&&ids.every(file),'Select PDFs first.',400)
   const id=random(),key=randomBytes(12).toString('hex').toUpperCase().match(/..../g).join('-'),pin=String(randomInt(1000000)).padStart(6,'0')
   pages.unshift({id,title,ids,expires,remarks:remarks.trim(),shareRemarks,vault:seal(id,key,pin),proof:sign([id,key,pin]),attempts:0,until:0})
   await save()
   return res.json({id,key,pin,expires})
  }
  if(['changeExpiry','newPin','visibility','credentials','restore','replace','remarks'].includes(action)){
   const p=pages.find(page=>page.id===data.id)
   check(p,'Page expired or unavailable.',410)
   if(action==='changeExpiry'){
    const expires=data.expires
    check(Number.isSafeInteger(expires)&&expires>Date.now()&&expires<=Date.now()+365*86400000,'Choose a future expiry within one year.',400)
    p.expires=expires
    await save()
    return res.json({expires})
   }
   if(action==='newPin'){
    check(p.vault,'Save the credentials first.',409)
    const old=reveal(p)
    let pin
    do{pin=String(randomInt(1000000)).padStart(6,'0')}while(pin===old.pin)
    p.vault=seal(p.id,old.key,pin)
    p.proof=sign([p.id,old.key,pin])
    p.version=random()
    p.attempts=p.until=0
    await save()
    return res.json({pin})
   }
   if(action==='credentials'){
    check(p.vault,'Original credentials were not saved.',404)
    await track(actorId,'Viewed sharing details · '+p.title)
    return res.json(reveal(p))
   }
   if(action==='visibility'){
    check(typeof data.disabled==='boolean','Invalid link state.',400)
    p.disabled=data.disabled
    if(p.disabled)p.version=random()
   }else if(action==='remarks'){
    check(typeof data.remarks==='string'&&data.remarks.length<=2000&&typeof data.shareRemarks==='boolean','Invalid remarks.',400)
    p.remarks=data.remarks.trim()
    p.shareRemarks=data.shareRemarks
   }else{
    check(!p.vault,'Credentials already saved. Refresh this page.',409)
    let {key,pin}=data
    if(action==='replace'){
     key=randomBytes(12).toString('hex').toUpperCase().match(/..../g).join('-')
     pin=String(randomInt(1000000)).padStart(6,'0')
     p.version=random()
     p.proof=sign([p.id,key,pin])
     p.attempts=p.until=0
    }else{
     check(typeof key==='string'&&typeof pin==='string'&&same(sign([p.id,key,pin]),p.proof),'These credentials do not match this page.')
    }
    p.vault=seal(p.id,key,pin)
   }
   await save()
   return library()
  }
  if(action==='reorder'){
   const byId=new Map(pages.map(p=>[p.id,p]))
   const {ids}=data
   check(Array.isArray(ids)&&ids.length===pages.length&&new Set(ids).size===ids.length&&ids.every(id=>byId.has(id)),'Pages changed. Refresh and try again.',409)
   state.pages=ids.map(id=>byId.get(id))
   await save()
   return res.json({ok:true})
  }
  if(action==='revoke'){
   const page=pages.find(p=>p.id===data.id)
   check(page,'Page unavailable. Refresh the library.',409)
   state.pages=pages.filter(p=>p!==page)
   archives.unshift({...page,version:random(),revokedAt:Date.now()})
   await save()
   return library()
  }
  if(action==='unarchive'||action==='purge'){
   if(action==='purge')check(role==='admin','Only a super admin can permanently delete archived items.')
   const page=archives.find(p=>p.id===data.id&&p.revokedAt===data.revokedAt)
   check(page,'Archive changed. Refresh the library.',409)
   archives.splice(archives.indexOf(page),1)
   if(action==='unarchive'){
    check(page.ids.every(file),'Restore the missing PDFs from Deleted PDFs first.',409)
    if(page.expires<=Date.now()){
     check(Number.isSafeInteger(data.expires)&&data.expires>Date.now()&&data.expires<=Date.now()+365*86400000,'Choose a future expiry within one year.',400)
     page.expires=data.expires
    }
    delete page.revokedAt
    pages.unshift(page)
   }
   await save()
   return library()
  }
  if(action==='renamePdf'){
   const f=file(data.id)
   check(f,'PDF unavailable. Refresh the library.',409)
   const base=typeof data.name==='string'?data.name.trim().replace(/\.pdf$/i,'').trim():''
   check(base.length&&base.length<=251&&!/[\\/\x00-\x1f]/.test(base)&&!/^\.+$/.test(base),'Enter a valid PDF name without slashes.',400)
   f.name=base+'.pdf'
   await save()
   return library()
  }
  if(action==='delete'){
   const f=file(data.id)
   check(f,'PDF unavailable. Refresh the library.',409)
   check(!pages.some(p=>p.ids.includes(f.id)),'Revoke active pages containing this PDF first.',409)
   files.splice(files.indexOf(f),1)
   deletedFiles.unshift({...f,deletedAt:Date.now()})
   await save()
   return library()
  }
  if(action==='restorePdf'){
   const index=deletedFiles.findIndex(f=>f.id===data.id&&f.deletedAt===data.deletedAt)
   check(index>=0&&!file(data.id),'Archive changed. Refresh the library.',409)
   const [f]=deletedFiles.splice(index,1)
   delete f.deletedAt
   files.unshift(f)
   await save()
   return library()
  }
  if(action==='unlock'){
   const {id,key,pin}=data
   const p=pages.find(p=>p.id===id)
   check(p,'Page expired or unavailable.',410)
   check(!p.disabled,'This link is terminated.',403)
   check(p.until<=Date.now(),'Try again in five minutes.',429)
   if(!same(sign([id,key,pin]),p.proof)){
    p.attempts=(p.attempts+1)%8
    if(!p.attempts)p.until=Date.now()+300000
    await save()
    check(false,'Incorrect access key or PIN.')
   }
   return res.json({ticket:id+'.'+viewerToken(p),expires:p.expires,title:p.title,remarks:p.shareRemarks?p.remarks:'',files:p.ids.map(file)})
  }
  if(action==='read'){
   const [id,signature]=token.split('.')
   const p=pages.find(p=>p.id===id)
   check(p&&!p.disabled&&signature&&same(signature,viewerToken(p)),'Access ended.',410)
   const f=file(data.id)
   check(f&&p.ids.includes(f.id)&&Number.isInteger(data.part)&&data.part>=0&&data.part<f.parts)
   const blob=await load(chunk(f.id,data.part))
   check(blob,'File unavailable.',404)
   res.setHeader('Content-Type','application/octet-stream')
   return res.end(Buffer.from(await new Response(blob.stream).arrayBuffer()))
  }
  check(false,'Unknown request.',400)
 }catch(e){
  if(conflict(e))return res.status(409).json({error:'Storage changed while saving. Please try again.'})
  if(!e.status)console.error(req.query.action,e.name,e.message?.slice(0,160))
  res.status(e.status||500).json({error:e.status?e.message:'Storage request failed. Refresh and try again.'})
 }
}

const coverPath=id=>'studio/covers/'+id+'.jpg'
async function firstPage(bytes){
 const {createCanvas}=await import('@napi-rs/canvas')
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs')
 globalThis.pdfjsWorker??=await import('pdfjs-dist/legacy/build/pdf.worker.mjs')
 const task=getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:true})
 try{
  const doc=await task.promise
  const page=await doc.getPage(1)
  const size=page.getViewport({scale:1})
  const viewport=page.getViewport({scale:256/Math.max(size.width,size.height)})
  const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
  return canvas.toBuffer('image/jpeg',88)
 }finally{await task.destroy()}
}
