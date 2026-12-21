const gate=document.querySelector('#gate')
const home=document.querySelector('main')
const message=document.querySelector('#feedback')
async function enter(action,key){
 try{
  const response=await fetch('/api/portfolio?action='+action,{
   method:'POST',headers:{'Content-Type':'application/json','X-Studio':'1'},
   body:JSON.stringify({key})
  })
  if(response.status===503 && location.hostname.startsWith('nelsonae93-test-mondo-studio-pro')){
   location.replace('https://mondo-studio-pro.vercel.app/')
   return
  }
  if(response.status===401 && action==='session')return
  const data=await response.json()
  if(!response.ok)throw Error(data.error)
  gate.reset()
  launch(data.apps)
  if(data.role==='admin')document.querySelector('main p').textContent='Super admin · Choose an app to get started.'
  home.hidden=false
  document.querySelector('dialog').removeAttribute('hidden')
  setTimeout(()=>location.reload(),Math.max(0,data.remaining))
 }catch(e){message.textContent=e.message}
 finally{gate.hidden=!home.hidden}
}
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
 key.disabled=admin.hidden
 pin.disabled=!admin.hidden
 gate.reset()
 paint()
 message.textContent=''
 document.querySelector('#prompt').textContent=admin.hidden?'Enter your four-digit PIN':'Sign in with your studio key'
 change.textContent=admin.hidden?'Super admin sign-in':'Use PIN instead'
 if(admin.hidden)pin.focus()
 else key.focus()
}
pin.oninput=()=>{
 pin.value=pin.value.replace(/[^0-9]/g,'')
 paint()
 if(pin.value.length===4)gate.requestSubmit()
}
gate.onsubmit=async event=>{
 event.preventDefault()
 const member=admin.hidden
 if(change.disabled||(member&&pin.value.length!==4))return
 const field=member?pin:key
 change.disabled=field.readOnly=admin.querySelector('button').disabled=true
 message.textContent='Signing in…'
 await enter(member?'pin':'login',field.value.trim())
 change.disabled=field.readOnly=admin.querySelector('button').disabled=false
 field.value=''
 paint()
 if(!gate.hidden)field.focus()
}
enter('session').then(()=>{if(!gate.hidden)pin.focus()})
function launch(apps){
const grid = document.querySelector('#grid')
const search = document.querySelector('input[type=search]')
const dialog = document.querySelector('dialog')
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
    if (i === 0) return location.assign(location.hostname.startsWith('nelsonae93-test-mondo-studio-pro') ? 'https://mondo-studio-pro.vercel.app/portfolio.html' : '/portfolio.html')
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
