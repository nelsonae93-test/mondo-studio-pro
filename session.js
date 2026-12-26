const channel=new BroadcastChannel('studio-session')
const invited=new URLSearchParams(location.search).has('view')&&location.pathname==='/portfolio.html'
if(!invited){
 channel.onmessage=()=>location.replace('/')
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
}
document.querySelector('#logout').onclick=async()=>{
 try{
  const response=await fetch('/api/portfolio?action=logout',{method:'POST',headers:{'X-Studio':'1'}})
  if(!response.ok)throw Error()
  channel.postMessage('logout')
  location.replace('/')
 }catch{alert('Sign out failed. Please retry.')}
}

// Refresh open Studio screens when a member session is revoked or changed.
if(!invited){
 const active=()=>document.querySelector('#accounts,#owner:not([hidden]),main:not([hidden]) #grid')
 async function verifySession(){
  if(document.hidden||!active())return
  try{
   const response=await fetch('/api/portfolio?action=session',{method:'POST',headers:{'X-Studio':'1'}})
   if(response.status===401)location.replace('/')
  }catch{}
 }
 document.addEventListener('visibilitychange',verifySession)
 setInterval(verifySession,60000)
}
