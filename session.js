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
