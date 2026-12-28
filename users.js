const appIcons=new Map()
const accountForm=document.querySelector('#accountForm')
const accountStatus=document.querySelector('#accountStatus')
const accountList=document.querySelector('#accountList')
const saveAccount=document.querySelector('#saveAccount')
const cancelEdit=document.querySelector('#cancelEdit')
let editing,choices=[],busy=false
const pinInput=accountForm.elements.pin
const togglePin=document.querySelector('#togglePin')
const resetPin=document.querySelector('#resetPin')
function showPin(visible){
 pinInput.type=visible?'text':'password'
 togglePin.setAttribute('aria-label',visible?'Hide PIN':'Show PIN')
}
function configurePin(change){
 showPin(false)
 pinInput.value=''
 pinInput.disabled=togglePin.hidden=!change
 pinInput.required=change
 pinInput.placeholder=change?'Four digits':'Current PIN unchanged'
 resetPin.hidden=!editing
 resetPin.textContent=change?'Cancel reset':'Reset PIN'
}
togglePin.onclick=()=>showPin(pinInput.type==='password')
resetPin.onclick=()=>{
 configurePin(pinInput.disabled)
 if(!pinInput.disabled)pinInput.focus()
}
function editAccount(user){
 document.querySelector('#editorTitle').textContent=user?'Edit user':'New user'
 editing=user
 accountForm.reset()
 accountForm.elements.designation.value=user?.designation||'Limited'
 const email=accountForm.elements.username
 const legacy=user&&!user.username.includes('@')
 email.required=!legacy
 email.value=legacy?'':user?.username||''
 email.placeholder=legacy?'Leave blank to keep '+user.username:'name@example.com'
 configurePin(!user)
 for(const box of choices)box.checked=user?.allowed.includes(box.value)||false
 saveAccount.textContent=user?(user.revoked?'Restore access':'Save changes'):'Create user'
 cancelEdit.hidden=!user
 accountStatus.textContent=user?'Editing '+user.username+' · Saving signs this user out.':''
 window.scrollTo(0,0)
 accountForm.elements.username.focus()
}
async function updateUsers(action,body={}){
 if(busy)return
 busy=true
 window.scrollTo(0,0)
 accountStatus.textContent=action==='users'?'Loading users…':'Saving…'
 accountForm.inert=accountList.inert=true
 try{
  const response=await fetch('/api/portfolio?action='+action,{
   method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},body:JSON.stringify(body)
  })
  if([401,403].includes(response.status))return location.replace('/')
  const data=await response.json()
  if(!response.ok)throw Error(data.error)
  const options=document.querySelector('#appChoices')
  options.replaceChildren()
  choices=data.assignable.map(name=>{
   const label=document.createElement('label')
   const box=document.createElement('input')
   box.type='checkbox'
   box.value=name
   const icon=document.createElement('span')
   icon.innerHTML=appIcons.get(name)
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
  if(action==='users')return data.users
  accountStatus.textContent=action==='revokeUser'?'Access revoked.':'User saved.'
 }catch(error){accountStatus.textContent=error.message}
 finally{busy=false;accountForm.inert=accountList.inert=false}
}
accountForm.onsubmit=e=>{
 e.preventDefault()
 const allowed=choices.filter(box=>box.checked).map(box=>box.value)
 if(!allowed.length){
  accountStatus.textContent='Choose at least one app or use Revoke to remove all access.'
  window.scrollTo(0,0)
  return
 }
 showPin(false)
 updateUsers('saveUser',{id:editing?.id,designation:accountForm.elements.designation.value,username:accountForm.elements.username.value.trim()||editing?.username,pin:pinInput.disabled?'':pinInput.value,allowed})
}
cancelEdit.onclick=()=>editAccount()

async function openUsers(){
 try{
  const response=await fetch('/api/portfolio?action=session',{method:'POST',headers:{'X-Studio':'1'}})
  if(response.status===401||response.status===403)return location.replace('/')
  if(!response.ok)throw Error('Unable to verify access. Reload to retry.')
  const session=await response.json()
  if(session.role!=='admin')return location.replace('/')
  setTimeout(()=>location.replace('/'),Math.max(0,session.remaining))
  for(const {name,svg} of studioApps(session.apps,session))appIcons.set(name,svg)
  document.querySelector('.user-columns').hidden=false
  const users=await updateUsers('users')
  const request=new URLSearchParams(location.hash.slice(1))
  if(users&&request.has('reset')){
   history.replaceState(null,'',location.pathname)
   const user=users.find(u=>u.id===request.get('reset'))
   if(!user||user.revoked||user.resetRequested!==Number(request.get('time'))||Date.now()-user.resetRequested>=86400000){
    accountStatus.textContent='This password reset request is no longer active.'
    return
   }
   editAccount(user)
   configurePin(true)
   pinInput.focus()
  }
 }catch(error){accountStatus.textContent=error.message}
}
openUsers()
