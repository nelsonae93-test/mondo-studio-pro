const gate=document.querySelector('#gate')
const home=document.querySelector('main')
const message=document.querySelector('#feedback')
async function enter(action,key){
 try{
  const response=await fetch('/api/portfolio?action='+action,{
   method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},
   body:JSON.stringify({key,username:action==='pin'?username.value.trim():undefined})
  })
  if(response.status===503 && location.hostname.startsWith('nelsonae93-test-mondo-studio-pro')){
   location.replace('https://mondo-studio-pro.vercel.app/')
   return
  }
  if(response.status===401 && action==='session')return
  const data=await response.json()
  if(!response.ok)throw Error(data.error)
  gate.reset()
  launch(data.apps,data)
  startInbox(data)
  setupName(data)
  home.hidden=false
  setupQuickNote(data)
  document.querySelector('dialog').removeAttribute('hidden')
  setTimeout(()=>location.reload(),Math.max(0,data.remaining))
 }catch(e){message.textContent=e.message}
 finally{gate.hidden=!home.hidden}
}
const username=document.querySelector('#username')
const pin=document.querySelector('#pin-entry')
const admin=document.querySelector('#admin')
const change=document.querySelector('#switch')
const key=gate.elements.key
const recover=document.querySelector('#recover')
const submitMember=document.querySelector('#memberSubmit')
recover.onclick=()=>{
 if(change.disabled)return
 pin.disabled=!pin.disabled
 pin.value=''
 document.querySelector('#memberPassword').hidden=pin.disabled
 submitMember.textContent=pin.disabled?'Request reset':'Sign in →'
 recover.textContent=pin.disabled?'Back to sign in':'Reset Password'
 change.hidden=pin.disabled
 message.textContent=''
 username.focus()
}
change.onclick=()=>{
 admin.hidden=!admin.hidden
 document.querySelector('#memberPassword').hidden=!admin.hidden
 document.querySelector('#memberName').hidden=document.querySelector('#memberSubmit').hidden=!admin.hidden
 username.disabled=!admin.hidden
 key.disabled=admin.hidden
 pin.disabled=!admin.hidden
 gate.reset()
 message.textContent=''
 recover.hidden=!admin.hidden
 change.textContent=admin.hidden?'Super Admin':'User sign-in'
 if(admin.hidden)username.focus()
 else key.focus()
}
pin.oninput=()=>{
 pin.value=pin.value.replace(/[^0-9]/g,'')

}
gate.onsubmit=async event=>{
 event.preventDefault()
 const member=admin.hidden
 if(change.disabled)return
 if(member&&pin.disabled){
  submitMember.disabled=recover.disabled=change.disabled=true
  message.textContent='Sending request…'
  try{
   const response=await fetch('/api/portfolio?action=requestReset',{
    method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},
    body:JSON.stringify({username:username.value.trim()})
   })
   if(!response.ok)throw Error()
   message.textContent='If this account is active, the super admin will receive your request.'
  }catch{message.textContent='Unable to send the request. Please try again.'}
  finally{submitMember.disabled=recover.disabled=change.disabled=false}
  return
 }
 if(member&&!/^\d{4,6}$/.test(pin.value)){message.textContent='Enter 4–6 digits.';pin.focus();return}
 const field=member?pin:key
 change.disabled=field.readOnly=admin.querySelector('button').disabled=true
 message.textContent='Signing in…'
 await enter(member?'pin':'login',field.value.trim())
 change.disabled=field.readOnly=admin.querySelector('button').disabled=false
 field.value=''
 if(!gate.hidden)field.focus()
}
enter('session').then(()=>{if(!gate.hidden)username.focus()})
function launch(apps,session){
const grid = document.querySelector('#grid')
const search = document.querySelector('input[type=search]')
const dialog = document.querySelector('dialog')
const portalUrl='https://mondo-studio-pro.vercel.app/#'
const catalog=studioApps(apps,session)
document.querySelector('small').textContent=catalog.length
catalog.forEach(({name,bg,svg})=>{
  const card = document.createElement('button')
  card.className = 'card'
  card.innerHTML = `
    <span class="art" style="--bg:${bg}">
      ${svg}
    </span>
    <strong>${name}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19 19 5M6 5h13v13"/></svg></strong>`
  card.onclick = () => {
    if(name==='Create Users')return location.assign('/users.html')
    if(name==='HostGator')return window.open('https://www.hostgator.com/my-account/login','_blank','noopener,noreferrer')
    if(name==='Website Portal')return window.open(portalUrl,'_blank','noopener,noreferrer')
    if (name === 'Mondo Portfolio') return location.assign(location.hostname.startsWith('nelsonae93-test-mondo-studio-pro') ? 'https://mondo-studio-pro.vercel.app/portfolio.html' : '/portfolio.html')
    document.querySelector('#title').textContent = name
    document.querySelector('#tool').textContent = 'Coming soon'
    dialog.showModal()
  }
  grid.append(card)
})
search.oninput = () => {
  const query = search.value.trim().toLowerCase()
  let count = 0
  for (const card of grid.children) {
    card.hidden = !card.textContent.toLowerCase().includes(query)
    if (!card.hidden) count++
  }
  document.querySelector('small').textContent = count
  document.querySelector('#empty').hidden = count > 0
}

}

function startInbox(session){
 const bell=document.querySelector('#bell')
 const badge=bell.querySelector('span')
 const dialog=document.querySelector('#inbox')
 const list=document.querySelector('#inboxBody')
 const status=document.querySelector('#inboxStatus')
 let latest=0
 const add=(parent,tag,text)=>{
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
 }
 async function fetchInbox(action,body){
  const response=await fetch('/api/portfolio?action='+action,{
   method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},body:JSON.stringify(body||{})
  })
  if(response.status===401)location.replace('/')
  const data=await response.json()
  if(!response.ok)throw Error(data.error||'Unable to load notifications.')
  return data
 }
 async function refresh(action='notifications',body){
  const request=++latest
  try{
   if(action!=='notifications')list.inert=true
   let data=await fetchInbox(action,body)
   if(action==='reviewRequest')data=await fetchInbox('notifications')
   if(request!==latest)return
   if(data.allowed&&data.allowed.some(app=>!session.allowed.includes(app))){
    location.reload()
    return
   }
   const key='studio-seen-'+data.viewer
   let seen=0
   try{seen=Number(localStorage.getItem(key))}catch{}
   const count=(data.reviewer?data.pending.length:0)+data.events.filter(e=>e.time>seen).length
   badge.hidden=!count
   badge.textContent=count>99?'99+':count
   bell.setAttribute('aria-label',count?'Notifications ('+count+')':'Notifications')
   if(!dialog.open)return
   try{localStorage.setItem(key,String(data.events[0]?.time||seen))}catch{}
   badge.hidden=!data.reviewer||!data.pending.length
   badge.textContent=data.pending.length
   status.textContent=action==='requestApp'?'Request sent.':action==='reviewRequest'?'Decision saved.':''
   list.replaceChildren()
   if(data.available.length){
    add(list,'h3','Request app access')
    const select=add(list,'select','')
    select.setAttribute('aria-label','App to request')
    for(const app of data.available)add(select,'option',app)
    accountButton(list,'Send request',()=>refresh('requestApp',{app:select.value}))
   }
   add(list,'h3',data.reviewer?'Requests to review':'Pending requests')
   if(!data.pending.length)add(list,'p','No pending requests.')
   function row(text,time){
    const item=add(list,'article','')
    add(item,'p',text)
    add(item,'time',new Date(time).toLocaleString())
    return item
   }
   for(const r of data.pending){
    const item=row(r.username+' requested '+r.app,r.time)
    if(data.reviewer){
     accountButton(item,'Approve',()=>refresh('reviewRequest',{id:r.id,approve:true}))
     accountButton(item,'Decline',()=>refresh('reviewRequest',{id:r.id,approve:false}))
    }
   }
   add(list,'h3','Recent activity')
   if(!data.events.length)add(list,'p','No activity yet.')
   for(const e of data.events){
    const item=row(e.text,e.time)
    if(e.resetUser&&session.role==='admin'){
     accountButton(item,'Reset Password',()=>location.assign('/users.html#'+new URLSearchParams({reset:e.resetUser,time:e.time})))
    }
   }
  }catch(error){if(request===latest)status.textContent=error.message}
  finally{if(request===latest)list.inert=false}
 }
 bell.onclick=()=>{
  dialog.showModal()
  status.textContent='Loading…'
  list.replaceChildren()
  refresh()
 }
 dialog.addEventListener('close',()=>refresh())
 const poll=()=>{if(!document.hidden&&!dialog.open)refresh()}
 document.addEventListener('visibilitychange',poll)
 setInterval(poll,30000)
 poll()
}

function setupDotGrid(canvas){
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 const motion=matchMedia('(any-hover:hover) and (prefers-reduced-motion:no-preference)')
 const palette=['#09bce7','#357eff','#8052ff','#e448cc','#ff6586','#feb529']
 const tail=palette.slice(0,5).map(color=>({color}))
 let width,height,gradient,dots,pointer,frame,last=0
 function schedule(){
  if(!frame)frame=requestAnimationFrame(draw)
 }
 function resize(){
  width=canvas.clientWidth
  height=canvas.clientHeight
  if(!width||!height)return
  const scale=Math.min(devicePixelRatio,2)
  canvas.width=Math.round(width*scale)
  canvas.height=Math.round(height*scale)
  ctx.setTransform(scale,0,0,scale,0,0)
  gradient=ctx.createLinearGradient(0,height,width,0)
  palette.forEach((color,i)=>gradient.addColorStop(i/(palette.length-1),color))
  dots=[]
  const step=width<600?19:24
  for(let x=width/2%step;x<width;x+=step){
   for(let y=height/2%step;y<height;y+=step){
    dots.push({x,y,value:0,opacity:.22+.08*Math.sin(y/90+2*Math.cos(x/190))})
   }
  }
  schedule()
 }
 function circle(x,y,r,opacity){
  ctx.globalAlpha=opacity
  ctx.beginPath()
  ctx.arc(x,y,r,0,2*Math.PI)
  ctx.fill()
 }
 function draw(now){
  frame=0
  if(!dots||!width||!height)return
  const dt=Math.min(40,now-last)
  last=now
  ctx.clearRect(0,0,width,height)
  ctx.fillStyle=gradient
  let moving=false
  for(const dot of dots){
   const dx=pointer?dot.x-pointer.x:0
   const dy=pointer?dot.y-pointer.y:0
   const distance=Math.sqrt(dx*dx+dy*dy)
   const goal=pointer?Math.max(0,1-distance/190)**2:0
   const delta=goal-dot.value
   if(!motion.matches||Math.abs(delta)<.003)dot.value=goal
   else{
    dot.value+=delta*(1-Math.exp(-dt/(delta>0?60:180)))
    moving=true
   }
   const shift=24*dot.value/(distance+20)
   circle(dot.x+dx*shift,dot.y+dy*shift,1.15+3*dot.value,dot.opacity+.62*dot.value)
  }
  if(pointer){
   let lead=pointer
   for(const [i,bead] of tail.entries()){
    const follow=1-Math.exp(-dt/32)
    bead.x+=(lead.x-bead.x)*follow
    bead.y+=(lead.y-bead.y)*follow
    const lag=Math.hypot(pointer.x-bead.x,pointer.y-bead.y)
    if(lag>1){
     moving=true
     ctx.fillStyle=bead.color
     circle(bead.x,bead.y,8-i,Math.min(.7,(lag-1)/30))
    }
    lead=bead
   }
  }
  if(moving)schedule()
 }
 function clear(){pointer=null;schedule()}
 window.addEventListener('pointermove',e=>{
  if(gate.hidden||!motion.matches||e.pointerType!=='mouse')return
  const next={x:e.clientX,y:e.clientY}
  if(!pointer)tail.forEach(bead=>Object.assign(bead,next))
  pointer=next
  schedule()
 })
 document.documentElement.addEventListener('pointerleave',clear)
 window.addEventListener('blur',clear)
 motion.addEventListener('change',clear)
 new ResizeObserver(resize).observe(canvas)
}
setupDotGrid(document.querySelector('#ambientGrid'))

function setupName(data){
 const edit=document.querySelector('#editName')
 const form=document.querySelector('#profileName')
 const input=document.querySelector('#myName')
 if(data.role==='member'){
  const pencil=edit.querySelector('svg')
  pencil.querySelector('path').setAttribute('d','M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4')
  pencil.removeAttribute('hidden')
  const section=form.querySelector('#resetSection')
  const request=section.querySelector('button')
  const status=section.querySelector('[role=status]')
  section.hidden=false
  request.onclick=async()=>{
   request.disabled=true
   status.textContent='Sending request…'
   try{
    const response=await fetch('/api/portfolio?action=requestOwnReset',{method:'POST',headers:{'X-Studio':'1'}})
    if(!response.ok)throw Error()
    status.textContent='Your reset request is with the super admin. Your current PIN still works.'
   }catch{
    status.textContent='Could not send your request. Refresh and try again.'
    request.disabled=false
   }
  }
 }
 const error=form.querySelector('[role=alert]')
 const save=form.querySelector('[type=submit]')
 const render=()=>{
  document.querySelector('#identity bdi').textContent=data.displayName||data.username?.split('@')[0]||'Studio'
  document.querySelector('#identity span').textContent=data.designation+(data.username?' · '+data.username:'')
 }
 render()
 if(data.role==='admin'){
  edit.querySelector('svg').removeAttribute('hidden')
  edit.title='Profile and Studio settings'
  edit.setAttribute('aria-label',edit.title)
  setupAccess(form,data.limitedPaused)
 }
 edit.hidden=false
 document.querySelector('#nameHint').textContent=data.role==='admin'?'For display only. Your super admin key stays the same.':'For display only. Sign in with '+data.username+'.'
 function toggle(open){
  edit.setAttribute('aria-expanded',String(open))
  form.hidden=!open
  error.textContent=''
  input.value=data.displayName||''
  if(open)input.focus()
  else edit.focus()
 }
 edit.onclick=()=>toggle(form.hidden)
 form.onreset=event=>{event.preventDefault();toggle(false)}
 form.onsubmit=async event=>{
  event.preventDefault()
  if(save.disabled)return
  save.disabled=edit.disabled=form.querySelector('[type=reset]').disabled=input.disabled=true
  try{
   const response=await fetch('/api/portfolio?action=renameSelf',{
    method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},
    body:JSON.stringify({displayName:input.value.trim()})
   })
   const result=await response.json()
   if(!response.ok)throw Error(result.error||'Unable to save username.')
   data.displayName=result.displayName
   render()
   edit.disabled=false
   toggle(false)
  }catch(e){error.textContent=e.message}
  finally{save.disabled=edit.disabled=form.querySelector('[type=reset]').disabled=input.disabled=false}
 }
}

function setupAccess(form,paused){
 const panel=form.querySelector('#accessSettings')
 const toggle=panel.querySelector('#limitedLogin')
 const logout=panel.querySelector('#logoutAll')
 const status=panel.querySelector('[role=status]')
 panel.hidden=false
 function renderAccess(){
  panel.querySelector('#loginState').textContent=paused?'Limited users cannot sign in.':'Limited users can sign in.'
  toggle.textContent=paused?'Enable Limited sign-ins':'Disable Limited sign-ins'
 }
 renderAccess()
 async function apply(action,body){
  panel.inert=true
  status.textContent='Updating…'
  try{
   const response=await fetch('/api/portfolio?action='+action,{
    method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},body:JSON.stringify(body)
   })
   const result=await response.json()
   if(!response.ok)throw Error(result.error||'Unable to update access.')
   if(action==='logoutAll'){location.replace('/');return}
   paused=result.limitedPaused
   renderAccess()
   status.textContent='Sign-in settings updated.'
  }catch(error){status.textContent=error.message}
  finally{panel.inert=false}
 }
 toggle.onclick=()=>{
  if(confirm(paused?'Allow Limited users to sign in again?':'Block new Limited sign-ins? Existing sessions and admin access will continue.')){
   apply('setLimitedLogin',{paused:!paused})
  }
 }
 logout.onclick=()=>{
  if(confirm('Sign out all Studio users on every device, including yourself?'))apply('logoutAll',{})
 }
}

const menuButton=document.querySelector('#studioMenu')
const actions=document.querySelector('#studioActions')
function closeActions(){menuButton.setAttribute('aria-expanded','false')}
menuButton.onclick=()=>menuButton.setAttribute('aria-expanded',String(menuButton.getAttribute('aria-expanded')!=='true'))
document.addEventListener('click',event=>{
 if(!menuButton.contains(event.target))closeActions()
})
document.addEventListener('focusin',event=>{
 if(!actions.contains(event.target)&&event.target!==menuButton)closeActions()
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&menuButton.getAttribute('aria-expanded')==='true'){
  closeActions()
  menuButton.focus()
 }
})
matchMedia('(max-width:1040px)').addEventListener('change',closeActions)

const nightButton=document.querySelector('#nightMode')
function renderNightMode(){
 const dark=document.documentElement.classList.contains('night')
 const label=dark?'Light mode':'Night mode'
 nightButton.title=label
 nightButton.setAttribute('aria-label',label)
 nightButton.querySelector('b').textContent=label
 nightButton.querySelector('path').setAttribute('d',dark?
  'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4':
  'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z')
 document.querySelector('meta[name="theme-color"]').content=dark?'#14141c':'#f8f8f6'
}
nightButton.onclick=()=>{
 const dark=document.documentElement.classList.toggle('night')
 try{localStorage.setItem('studio-night',dark?'on':'off')}catch{}
 renderNightMode()
}
renderNightMode()

function setupQuickNote(data){
 const key='studio-note:'+(data.role==='admin'?'super':data.username.toLowerCase())
 const dialog=document.querySelector('#noteDialog')
 const field=dialog.querySelector('textarea')
 const status=dialog.querySelector('[role=status]')
 const list=document.querySelector('#notesList')
 const entries=list.querySelector('#entries')
 const save=dialog.querySelector('#saveNote')
 const prefix=key+':entry:'
 let current,failed=false
 function openNote(id,text){
  list.close()
  current=id
  field.value=text
  save.disabled=!text.trim()
  status.textContent='Auto-saves in this browser only.'
  dialog.showModal()
  field.focus()
 }
 function persist(){
  save.disabled=!field.value.trim()
  if(save.disabled){
   failed=false
   status.textContent='Empty notes are not saved.'
   return false
  }
  try{
   const value=current===key?field.value:JSON.stringify({text:field.value,time:Date.now()})
   localStorage.setItem(current,value)
   failed=false
   status.textContent='Saved in this browser only.'
   return true
  }catch{
   failed=true
   status.textContent='Could not save. Copy your note before leaving.'
   return false
  }
 }
 function showNotebook(){
  if(failed&&!persist()){if(!dialog.open)dialog.showModal();return}
  dialog.close()
  entries.replaceChildren()
  try{
   const notes=[]
   const original=localStorage.getItem(key)
   if(original)notes.push({id:key,text:original,time:0})
   for(const id of Object.keys(localStorage)){
    if(!id.startsWith(prefix))continue
    const note=JSON.parse(localStorage.getItem(id))
    notes.push({...note,id})
   }
   notes.sort((a,b)=>b.time-a.time)
   for(const note of notes){
    const row=document.createElement('button')
    row.textContent=note.text.slice(0,100)+(note.text.length>100?'…':'')
    const date=document.createElement('time')
    date.textContent=note.time?new Date(note.time).toLocaleString():'Original quick note'
    row.append(date)
    row.onclick=()=>openNote(note.id,note.text)
    entries.append(row)
   }
   if(!notes.length)entries.textContent='No saved notes yet.'
  }catch{entries.textContent='Could not load notes from this browser.'}
  list.showModal()
 }
 field.oninput=persist
 save.onclick=()=>{if(persist())dialog.close()}
 document.querySelector('#notebook').onclick=showNotebook
 document.querySelector('#allNotes').onclick=showNotebook
 document.querySelector('#quickNote').onclick=document.querySelector('#newNote').onclick=()=>{
  if(failed){dialog.showModal();return}
  openNote(prefix+crypto.randomUUID(),'')
 }
 const header=document.querySelector('.studio-header')
 const footer=document.querySelector('.studio-footer')
 new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--footer-height',footer.offsetHeight+'px')
 }).observe(footer)
 new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--studio-height',header.offsetHeight+'px')
 }).observe(header)
}
