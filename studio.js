const appIcons=new Map()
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
  if(data.username)document.querySelector('main p').textContent=data.username+' · '+data.designation+' · Choose an app to get started.'
  if(data.role==='admin')document.querySelector('main p').textContent='Super admin · Choose an app to get started.'
  home.hidden=false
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
const dots=[...document.querySelectorAll('#digits b')]
function paint(){
 dots.forEach((dot,i)=>{
  dot.textContent=i<pin.value.length?'•':''
  dot.classList.toggle('current',i===pin.value.length)
 })
}
change.onclick=()=>{
 admin.hidden=!admin.hidden
 document.querySelector('#digits').hidden=!admin.hidden
 document.querySelector('#memberName').hidden=document.querySelector('#memberSubmit').hidden=!admin.hidden
 username.disabled=!admin.hidden
 key.disabled=admin.hidden
 pin.disabled=!admin.hidden
 gate.reset()
 paint()
 message.textContent=''
 document.querySelector('#prompt').textContent=admin.hidden?'Enter your username and four-digit PIN':'Sign in with your studio key'
 change.textContent=admin.hidden?'Super admin sign-in':'User sign-in'
 if(admin.hidden)username.focus()
 else key.focus()
}
pin.oninput=()=>{
 pin.value=pin.value.replace(/[^0-9]/g,'')
 paint()

}
gate.onsubmit=async event=>{
 event.preventDefault()
 const member=admin.hidden
 if(change.disabled)return
 if(member&&pin.value.length!==4){message.textContent='Enter four digits.';pin.focus();return}
 const field=member?pin:key
 change.disabled=field.readOnly=admin.querySelector('button').disabled=true
 message.textContent='Signing in…'
 await enter(member?'pin':'login',field.value.trim())
 change.disabled=field.readOnly=admin.querySelector('button').disabled=false
 field.value=''
 paint()
 if(!gate.hidden)field.focus()
}
enter('session').then(()=>{if(!gate.hidden)username.focus()})
function launch(apps,session){
const grid = document.querySelector('#grid')
const search = document.querySelector('input[type=search]')
const dialog = document.querySelector('dialog')
const portalUrl='https://mondo-studio-pro.vercel.app/#'
apps.push({
 name:'Website Portal',colors:['#ffe0e2','#ff7772','#d40735'],
 icon:`<g transform="rotate(-9 60 60)">
 <rect x="12" y="19" width="96" height="82" rx="16" stroke="#fff8"/>
 <path d="M13 41h94" stroke="white" stroke-opacity=".6"/>
 <g fill="white"><circle cx="25" cy="31" r="3"/><circle cx="35" cy="31" r="3"/><circle cx="45" cy="31" r="3"/></g>
 <g fill="none" stroke="white" stroke-width="3.5"><circle cx="60" cy="70" r="22"/><ellipse cx="60" cy="70" rx="10" ry="22"/><path d="M38 70h44"/></g></g>
 <path d="M78 75l32 14-14 5-6 14Z" stroke="#e32b44" stroke-width="3" stroke-linejoin="round" fill="white"/>`
})

apps.push({
 name:'Create Users',colors:['#ffe4c8','#ffb443','#ef570c'],
 icon:`<g transform="rotate(-8 60 60)">
 <circle cx="50" cy="35" r="23" stroke="#fff9"/>
 <path d="M8 90a42 32 0 0 1 84 0q0 12-12 12H20Q8 102 8 90" stroke="#fff9"/>
 <circle cx="87" cy="83" r="24" fill="white"/>
 <path d="M87 71v24M75 83h24" stroke="#f77814" stroke-width="7" stroke-linecap="round"/></g>`
},{
 name:'HostGator',colors:['#fff1bd','#458dee','#103c98'],
 icon:`<g transform="rotate(8 60 60)">
 <rect x="13" y="16" width="94" height="39" rx="12" stroke="#fff9"/>
 <rect x="13" y="62" width="94" height="39" rx="12" stroke="#fff9"/>
 <g stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M28 36h27M28 82h27"/></g>
 <g fill="#ffcd32"><circle cx="88" cy="36" r="7"/><circle cx="88" cy="82" r="7"/></g></g>`
})
const order=['Mondo Portfolio','Website Portal','Mondo QR Suite','Mondo Workflow','Create Users','HostGator']
apps=apps.filter(app=>app.name==='Create Users'?session.role==='admin':session.allowed.includes(app.name))
document.querySelector('small').textContent=apps.length
apps.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name))
apps.forEach(({name, colors:[bg,light,dark], icon}, i) => {
  const card = document.createElement('button')
  card.className = 'card'
  card.innerHTML = `
    <span class="art" style="--bg:${bg}">
      <svg aria-hidden="true" viewBox="0 0 120 120" fill="url(#g${i})">
        <defs><linearGradient id="g${i}" x2=".35" y2="1">
          <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
        </linearGradient></defs>
        ${icon}
      </svg>
    </span>
    <strong>${name}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19 19 5M6 5h13v13"/></svg></strong>`
  card.onclick = () => {
    if(name==='Create Users')return manageUsers()
    if(name==='HostGator')return window.open('https://www.hostgator.com/my-account/login','_blank','noopener,noreferrer')
    if(name==='Website Portal')return window.open(portalUrl,'_blank','noopener,noreferrer')
    if (name === 'Mondo Portfolio') return location.assign(location.hostname.startsWith('nelsonae93-test-mondo-studio-pro') ? 'https://mondo-studio-pro.vercel.app/portfolio.html' : '/portfolio.html')
    document.querySelector('#title').textContent = name
    document.querySelector('#tool').textContent = 'Coming soon'
    dialog.showModal()
  }
  appIcons.set(name,card.querySelector('.art svg'))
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

const accounts=document.querySelector('#accounts')
const accountForm=document.querySelector('#accountForm')
const accountStatus=document.querySelector('#accountStatus')
const accountList=document.querySelector('#accountList')
const saveAccount=document.querySelector('#saveAccount')
const cancelEdit=document.querySelector('#cancelEdit')
let editing,choices=[],busy=false
function editAccount(user){
 editing=user
 accountForm.reset()
 accountForm.elements.designation.value=user?.designation||'Limited'
 accountForm.elements.username.value=user?.username||''
 accountForm.elements.pin.required=!user
 accountForm.elements.pin.placeholder=user?'Leave blank to keep PIN':'Four digits'
 for(const box of choices)box.checked=user?.allowed.includes(box.value)||false
 saveAccount.textContent=user?(user.revoked?'Restore access':'Save changes'):'Create user'
 cancelEdit.hidden=!user
 accountStatus.textContent=user?'Editing '+user.username+' · Saving signs this user out.':''
 accounts.scrollTop=0
 accountForm.elements.username.focus()
}
function accountButton(row,label,fn){
 const button=document.createElement('button')
 button.textContent=label
 button.onclick=fn
 row.append(button)
}
async function updateUsers(action,body={}){
 if(busy)return
 busy=true
 accounts.scrollTop=0
 accountStatus.textContent=action==='users'?'Loading users…':'Saving…'
 accountForm.inert=accountList.inert=true
 try{
  const response=await fetch('/api/portfolio?action='+action,{
   method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},body:JSON.stringify(body)
  })
  const data=await response.json()
  if(!response.ok)throw Error(data.error)
  const options=document.querySelector('#appChoices')
  options.replaceChildren()
  choices=data.assignable.map(name=>{
   const label=document.createElement('label')
   const box=document.createElement('input')
   box.type='checkbox'
   box.value=name
   const icon=appIcons.get(name).cloneNode(true)
   const gradient=icon.querySelector('linearGradient')
   gradient.id='choice-'+gradient.id
   icon.setAttribute('fill','url(#'+gradient.id+')')
   label.append(box,icon,name)
   options.append(label)
   return box
  })
  accountList.textContent=data.users.length?'':'No users yet.'
  for(const user of data.users){
   const row=document.createElement('div')
   const info=document.createElement('div')
   const title=document.createElement('strong')
   title.textContent=user.username+" · "+user.designation
   const note=document.createElement('p')
   note.textContent=user.revoked?'Access revoked':user.allowed.join(' · ')
   info.append(title,note)
   row.append(info)
   accountButton(row,user.revoked?'Restore':'Edit',()=>editAccount(user))
   if(!user.revoked)accountButton(row,'Revoke',()=>{
    if(confirm('Revoke all Studio access for '+user.username+'?'))updateUsers('revokeUser',{id:user.id})
   })
   accountList.append(row)
  }
  accountForm.hidden=false
  editAccount()
  if(action!=='users')accountStatus.textContent=action==='revokeUser'?'Access revoked.':'User saved.'
 }catch(error){accountStatus.textContent=error.message}
 finally{busy=false;accountForm.inert=accountList.inert=false}
}
function manageUsers(){
 accounts.showModal()
 accountForm.hidden=true
 accountList.replaceChildren()
 updateUsers('users')
}
accountForm.onsubmit=e=>{
 e.preventDefault()
 const allowed=choices.filter(box=>box.checked).map(box=>box.value)
 if(!allowed.length){
  accountStatus.textContent='Choose at least one app or use Revoke to remove all access.'
  accounts.scrollTop=0
  return
 }
 updateUsers('saveUser',{id:editing?.id,designation:accountForm.elements.designation.value,username:accountForm.elements.username.value.trim(),pin:accountForm.elements.pin.value,allowed})
}
cancelEdit.onclick=()=>editAccount()
document.querySelector('#closeAccounts').onclick=()=>accounts.close()
accounts.onclose=()=>accountForm.reset()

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
   for(const e of data.events)row(e.text,e.time)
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
 accounts.addEventListener('close',()=>refresh())
 const poll=()=>{if(!document.hidden&&!dialog.open)refresh()}
 document.addEventListener('visibilitychange',poll)
 setInterval(poll,30000)
 poll()
}
