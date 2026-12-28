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

const updateStudio=document.querySelector('#updateStudio')
let loadedVersion,checking=false
async function checkStudioVersion(){
 if(checking||document.hidden)return
 checking=true
 try{
  const response=await fetch('/api/version',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error()
  const {version}=await response.json()
  if(!version)throw Error()
  loadedVersion??=version
  updateStudio.disabled=version===loadedVersion
  updateStudio.title=updateStudio.disabled?'Mondo Studio Pro is up to date':'Update and reload Mondo Studio Pro'
 }catch{
  updateStudio.disabled=true
  updateStudio.title='Unable to check for updates'
 }finally{checking=false}
}
updateStudio.onclick=()=>{
 updateStudio.disabled=true
 location.reload()
}
checkStudioVersion()
setInterval(checkStudioVersion,300000)
document.addEventListener('visibilitychange',checkStudioVersion)
window.addEventListener('online',checkStudioVersion)
window.addEventListener('focus',checkStudioVersion)
