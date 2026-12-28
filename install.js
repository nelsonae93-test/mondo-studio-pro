const installStudioButton=document.querySelector('#installStudio')
let installRequest
function clearInstall(){
 installStudioButton.hidden=true
 installRequest=null
}
window.addEventListener('beforeinstallprompt',event=>{
 if(matchMedia('(display-mode: standalone)').matches)return
 event.preventDefault()
 installRequest=event
 installStudioButton.hidden=false
})
installStudioButton.onclick=async()=>{
 const request=installRequest
 if(!request)return
 clearInstall()
 try{await request.prompt()}
 catch{alert('Use your browser menu to install Mondo Studio Pro.')}
}
window.addEventListener('appinstalled',clearInstall)
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('/studio-worker.js',{updateViaCache:'none'})
  .catch(error=>console.warn('Studio offline notice unavailable',error))
}
