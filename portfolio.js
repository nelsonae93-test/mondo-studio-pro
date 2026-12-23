const $=s=>document.querySelector(s)
const id=new URLSearchParams(location.search).get('view')
const date=t=>new Date(t).toLocaleString()
let token='',library,objectURL,selected=new Set(),errorTimer
function run(fn){
 return async e=>{
  e?.preventDefault()
  $('#error').textContent=''
  try{await fn(e)}catch(error){
   const host=document.querySelector('dialog[open]')||$('main')
   host.append($('#error'))
   $('#error').textContent=error.message
   clearTimeout(errorTimer)
   errorTimer=setTimeout(()=>$('#error').textContent='',6000)
  }
 }
}
async function api(action,data={}){
 const binary=data instanceof Blob
 const response=await fetch('/api/portfolio?action='+action,{
  method:'POST',
  headers:{'X-Studio':'1',Authorization:'Bearer '+token,'Content-Type':binary?'application/octet-stream':'application/json'},
  body:binary?data:JSON.stringify(data)
 })
 if(response.status===401&&!id){location.replace('/');throw Error('Sign in again.')}
 if(!response.ok)throw Error((await response.json()).error)
 return (action==='thumbnail'||action.startsWith('read'))?response.blob():response.json()
}
function show(name){
 for(const panel of ['login','owner','result','viewer'])$('#'+panel).hidden=panel!==name
 scrollTo(0,0)
}
function showInvitationExpiry({expires,disabled}){
 const note=document.createElement('p')
 note.setAttribute('role','status')
 note.style.cssText='margin:16px 0 0;font-size:14px;line-height:1.5'
 $('#login').append(note)
 if(disabled){
  note.textContent='This link is terminated.'
  return
 }
 const deadline=new Date(expires)
 const stamp=deadline.toLocaleString(undefined,{dateStyle:'long',timeStyle:'short'})
 function refresh(){
  const now=new Date()
  if(!expires||deadline<=now){
   note.textContent=expires?'Expired on '+stamp:'This invitation has expired or is unavailable.'
   return
  }
  const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())
  const days=(day(deadline)-day(now))/86400000
  const remaining=days===0?'Expires today':'Expires in '+days+(days===1?' day':' days')
  note.textContent=remaining+' · '+stamp
  const midnight=new Date(now).setHours(24,0,0,0)
  setTimeout(refresh,Math.min(midnight,+deadline)-now+50)
 }
 refresh()
}
if(id){
 api('expiry',{id}).then(showInvitationExpiry).catch(()=>{})
 show('login')
 $('header a').hidden=true
 $('#login h1').textContent='Private portfolio'
 $('#login p').textContent='Enter the access key and six-digit PIN from your invitation.'
 $('#login label').firstChild.textContent='Access key'
 $('#pinLabel').hidden=false
 const pin=$('#pin')
 pin.required=true
 if(window.opener){
  window.opener.postMessage({type:'portfolio-ready',id},location.origin)
  window.opener=null
 }
 pin.addEventListener('input',()=>{
  const clean=pin.value.replace(/\D/g,'').slice(0,6)
  if(clean!==pin.value){
   const pos=pin.value.slice(0,pin.selectionStart).replace(/\D/g,'').length
   pin.value=clean
   pin.setSelectionRange(pos,pos)
  }
 })
 pin.addEventListener('paste',event=>{
  event.preventDefault()
  const room=6-pin.value.length+pin.selectionEnd-pin.selectionStart
  const digits=event.clipboardData.getData('text').replace(/\D/g,'').slice(0,room)
  if(digits)pin.setRangeText(digits,pin.selectionStart,pin.selectionEnd,'end')
 })
 $('#login > button').textContent='View portfolio →'
}
$('#login').onsubmit=run(async()=>{
 const key=$('#key').value.trim()
 if(id){
  const page=await api('unlock',{id,key:key.toUpperCase(),pin:$('#pin').value})
  token=page.ticket
  $('#heading').textContent=page.title
  $('#viewerNote').textContent=page.remarks||''
  $('#viewerNote').hidden=!page.remarks
  $('#expires').textContent='Access expires '+date(page.expires)
  for(const f of page.files){
   const option=new Option(f.name,f.id)
   option.dataset.parts=f.parts
   $('#pick').add(option)
  }
  show('viewer')
  const expire=()=>{
   if(Date.now()>=page.expires){
    leaveScreen()
    URL.revokeObjectURL(objectURL)
    $('iframe').src='about:blank'
    token=''
    show('login')
    $('#login p').textContent='This invitation has expired.'
    $('#login > button').disabled=true
   }else setTimeout(expire,Math.min(60000,page.expires-Date.now()))
  }
  expire()
  await read()
 }
 $('#login').reset()
})
async function read(){
 const value=$('#pick').value
 const chunks=[]
 for(let part=0;part<Number($('#pick').selectedOptions[0].dataset.parts);part++){
  chunks.push(await api('read',{id:value,part}))
  if(value!==$('#pick').value||!token)return
 }
 const pdf=new Blob(chunks,{type:'application/pdf'})
 if(value!==$('#pick').value||!token)return
 URL.revokeObjectURL(objectURL)
 objectURL=URL.createObjectURL(pdf)
 $('iframe').src=objectURL
}
$('#pick').onchange=run(read)
$('#lock').onclick=()=>location.reload()
const tomorrow=new Date(Date.now()+86400000)
$('#expiry').value=new Date(+tomorrow-tomorrow.getTimezoneOffset()*60000).toISOString().slice(0,16)
const pencilGlyph='<path d="M14 5l5 5M4 20l4.5-1L21 6.5a2.1 2.1 0 0 0 0-3l-.5-.5a2.1 2.1 0 0 0-3 0L5 15.5 4 20Z"/>'
const trashGlyph='<path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7"/>'
let savingBundle=false
function showBundles(open){
 $('#pdfControls').inert=$('#pdfPanel').inert=open
 $('#bundles').hidden=!open
 for(const tab of [$('#portfolioTab'),$('#bundleTab')]){
  const active=(tab.id==='bundleTab')===open
  tab.setAttribute('aria-selected',String(active))
  tab.tabIndex=active?0:-1
  if(active)tab.focus({preventScroll:true})
 }
}
$('#portfolioTab').onclick=()=>showBundles(false)
$('#bundleTab').onclick=()=>showBundles(true)
$('.library-tabs').onkeydown=e=>{
 if(['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault()
  showBundles($('#bundles').hidden)
 }
}
$('#createBundle').onclick=()=>openBundleDialog()
function openBundleDialog(bundle){
 if((!bundle&&selected.size<2)||savingBundle)return
 const ids=new Set(bundle?bundle.ids:selected)
 const dialog=add(document.body,'dialog')
 dialog.id='bundleDialog'
 dialog.setAttribute('aria-labelledby','bundleHeading')
 const form=add(dialog,'form')
 add(form,'h2',bundle?'Edit bundle':'Create bundle').id='bundleHeading'
 const input=add(add(form,'label','Bundle name'),'input')
 input.required=true
 input.maxLength=100
 input.value=bundle?.name||''
 const names=new Map(library.files.map(f=>[f.id,f.name]))
 let count
 if(bundle){
  count=add(form,'p')
  count.setAttribute('aria-live','polite')
  const list=add(form,'div')
  list.className='bundle-files'
  for(const id of new Set([...ids,...names.keys()])){
   const label=add(list,'label')
   const box=add(label,'input')
   box.type='checkbox'
   box.checked=ids.has(id)
   label.append(names.get(id)||'Unavailable PDF')
   box.onchange=()=>{
    if(box.checked)ids.add(id)
    else ids.delete(id)
    validate()
   }
  }
 }
 const controls=add(form,'div')
 controls.className='line'
 const cancel=button(controls,'Cancel',()=>dialog.close())
 const save=add(controls,'button','Save')
 function validate(){
  const missing=[...ids].some(id=>!names.has(id))
  if(count)count.textContent=missing?'Uncheck unavailable PDFs to save.':ids.size+' selected · Choose at least 2 PDFs'
  save.disabled=savingBundle||!input.value.trim()||ids.size<2||missing
 }
 input.oninput=validate
 validate()
 dialog.oncancel=e=>{if(savingBundle)e.preventDefault()}
 dialog.onclose=()=>{
  if(dialog.contains($('#error')))$('main').append($('#error'))
  dialog.remove()
 }
 form.onsubmit=run(async()=>{
  const name=input.value.trim()
  if(save.disabled||savingBundle)return
  form.inert=true
  savingBundle=cancel.disabled=save.disabled=input.disabled=true
  update()
  try{
   const data=await api(bundle?'editBundle':'createBundle',{id:bundle?.id,ids:[...ids],name})
   dialog.close()
   render(data)
   showBundles(true)
   if(!bundle)$('#bundles').scrollTop=0
   else document.querySelectorAll('#bundles details')[data.bundles.findIndex(b=>b.id===bundle.id)].open=true
   $('#bundleTab').scrollIntoView({block:'nearest'})
  }finally{
   form.inert=false
   savingBundle=cancel.disabled=save.disabled=input.disabled=false
   update()
  }
 })
 dialog.showModal()
 input.focus()
}
function renderBundles(data){
 const panel=$('#bundles')
 panel.replaceChildren()
 if(!data.bundles?.length){
  add(panel,'p',data.role==='admin'?'Select two or more PDFs in Portfolio, then choose Create bundle.':'No bundles yet.')
  return
 }
 const names=new Map(data.files.map(f=>[f.id,f.name]))
 for(const bundle of data.bundles){
  const item=add(panel,'article')
  const details=add(item,'details')
  const summary=add(details,'summary',bundle.name)
  const missing=bundle.ids.some(id=>!names.has(id))
  add(summary,'small',' · '+bundle.ids.length+' PDFs'+(missing?' · PDFs unavailable':''))
  const list=add(details,'ul')
  for(const id of bundle.ids)add(list,'li',names.get(id)||'Unavailable PDF')
  if(data.role!=='admin')continue
  const edit=button(item,'',()=>openBundleDialog(bundle))
  icon(edit,'Edit bundle '+bundle.name,pencilGlyph)
  button(item,'Use',()=>{
   selected=new Set(bundle.ids)
   showBundles(false)
   render(library)
  }).disabled=missing
  const remove=button(item,'',async()=>{
   if(confirm('Remove “'+bundle.name+'” from Bundles? The PDFs will stay in Portfolio.'))
    render(await api('removeBundle',{id:bundle.id}))
  })
  icon(remove,'Remove bundle '+bundle.name,trashGlyph)
 }
}
function update(){
 const pdfCount=n=>n+(n===1?' PDF':' PDFs')
 $('#total').textContent=pdfCount(library.files.length)
 $('#count').textContent=pdfCount(selected.size)+' selected'
 $('#createBundle').disabled=savingBundle||selected.size<2
 $('#create button').disabled=!selected.size
 $('#all').textContent=selected.size&&selected.size===library.files.length?'Clear selection':'Select all'
 $('#all').disabled=!library.files.length
}
function row(parent,label,note,action,fn,file){
 const box=document.createElement('div')
 box.className='row'
 const text=document.createElement(parent==='#files'?'label':'div')
 text.textContent=label
 const span=document.createElement('span')
 span.textContent=note
 text.append(span)
 const button=document.createElement('button')
 button.className='quiet'
 if(file){
  icon(button,'Options for '+label,'<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="4"/>')
  button.setAttribute('aria-haspopup','dialog')
  button.onclick=()=>openFileMenu(button,file,fn)
 }else{
  icon(button,'Revoke '+label+' and move to Archives',trashGlyph)
  button.onclick=run(async()=>{
   if(confirm(action+' “'+label+'”?'))await fn()
  })
 }
 box.append(text)
 if(library.role==='admin')box.append(button)
 $(parent).append(box)
 return text
}
const covers=new Map()
const visible=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting)continue
  const box=entry.target
  visible.unobserve(box)
  const id=box.dataset.file
  if(!covers.has(id))covers.set(id,api('thumbnail',{id}).then(blob=>URL.createObjectURL(blob)))
  covers.get(id).then(url=>{
   const img=new Image()
   img.alt=''
   img.src=url
   box.replaceChildren(img)
  }).catch(()=>{covers.delete(id);box.title='Preview unavailable'})
 }
})
const filesPanel=$('#files')
filesPanel.tabIndex=0
filesPanel.setAttribute('role','region')
filesPanel.setAttribute('aria-label','Portfolio PDFs')
for(const panel of [filesPanel,$('#pages')]){
let idle
panel.addEventListener('scroll',()=>{
 panel.classList.add('scrolling')
 clearTimeout(idle)
 idle=setTimeout(()=>panel.classList.remove('scrolling'),800)
},{passive:true})
}
const pageHeight=new ResizeObserver(()=>{
 const pages=$('#pages')
 if(pages.firstElementChild)pages.style.maxHeight=pages.firstElementChild.offsetHeight*10+'px'
})
const mobileLayout=matchMedia('(max-width:740px)')
$('#toggleLibrary').onclick=()=>{
 const panels=$('#libraryPanels')
 panels.hidden=!panels.hidden
 $('#toggleLibrary').setAttribute('aria-expanded',String(!panels.hidden))
 positionArchive()
}
function positionArchive(){
 const parent=mobileLayout.matches||$('#libraryPanels').hidden?$('#owner'):$('.side')
 parent.append($('#archives'))
}
positionArchive()
mobileLayout.addEventListener('change',positionArchive)
function sizePdfList(){
 const visiblePdfRows=mobileLayout.matches?3:5
 if(filesPanel.children.length<=visiblePdfRows){filesPanel.style.maxHeight="";return}
 const rows=[...filesPanel.children].slice(0,visiblePdfRows)
 if(rows.length===visiblePdfRows)filesPanel.style.maxHeight=rows.reduce((sum,row)=>sum+row.getBoundingClientRect().height,0)+'px'
}
const heights=new ResizeObserver(sizePdfList)
mobileLayout.addEventListener('change',sizePdfList)
function render(data){
 $('main').append($('#error'))
 pageHeight.disconnect()
 $('#pages').style.maxHeight=''
 heights.disconnect()
 filesPanel.style.maxHeight=''

 visible.disconnect()
 library=data
 selected=new Set([...selected].filter(id=>data.files.some(f=>f.id===id)))
 renderBundles(data)
 renderArchives(data)
 $('#create').hidden=data.role!=='admin'
 $('#all').hidden=data.role!=='admin'
 $('.layout').style.display=data.role==='admin'?'':'block'
 $('#owner h1').textContent=data.role==='admin'?'Portfolio Library':'Portfolio Library · Read only'
 $('#drop').hidden=data.role!=='admin'
 $('#pages').parentElement.hidden=data.role!=='admin'
 if(!data.files.length&&data.role!=='admin')$('#count').textContent='No PDFs available.'
 $('#files').replaceChildren()
 if(!data.files.length)$('#files').textContent='No PDFs in the library yet.'
 $('#pages').textContent=data.pages.length?'':'No active pages yet.'
 for(const f of data.files){
  const text=row('#files',f.name,(f.size/1048576).toFixed(2)+' MB','Delete',async()=>{
   const next=await api('delete',{id:f.id})
   selected.delete(f.id)
   render(next)
  },f)
  const info=document.createElement('div')
  info.append(...text.childNodes)
  const cover=document.createElement('div')
  cover.className='cover'
  cover.dataset.file=f.id
  cover.textContent='PDF'
  text.append(cover,info)
  visible.observe(cover)
  const input=document.createElement('input')
  input.type='checkbox'
  input.checked=selected.has(f.id)
  input.onchange=()=>{input.checked?selected.add(f.id):selected.delete(f.id);update()}
  if(data.role==='admin')text.prepend(input)
 }
 if(data.files.length>3){
  for(const row of [...filesPanel.children].slice(0,5))heights.observe(row)
 }
 for(const p of data.pages){
  const line=row('#pages',p.title,'Expires '+date(p.expires),'Revoke',async()=>render(await api('revoke',{id:p.id})))
  pageDetails(line,p)
  if(p===data.pages[0]&&data.pages.length>10)pageHeight.observe(line.parentElement)
  line.parentElement.dataset.page=p.id
  line.parentElement.tabIndex=0
  line.parentElement.setAttribute("aria-label",p.title+" · Alt + Up or Down to reorder")
 }
 update()
}
$('#all').onclick=()=>{
 selected=selected.size===library.files.length?new Set():new Set(library.files.map(f=>f.id))
 render(library)
}
async function upload(files){
 try{
  for(const file of files){
   $('#drop span').textContent='Uploading '+file.name
   if(file.size>50*1024*1024)throw Error('Maximum file size is 50 MB.')
   const id=crypto.randomUUID(),limit=3*1024*1024
   let data
   if(!file.size)throw Error('Choose a nonempty PDF.')
   for(let offset=0;offset<file.size;offset+=limit){
    const query=new URLSearchParams({id,name:file.name,size:file.size,part:offset/limit})
    data=await api('upload&'+query,file.slice(offset,offset+limit))
   }
   selected.add(data.id)
   render(data)
  }
 }finally{
  $('#upload').value=''
  $('#drop span').textContent='Choose files or drop them here · 50 MB each'
 }
}
$('#upload').onchange=run(e=>upload([...e.target.files]))
$('#drop').ondragover=e=>e.preventDefault()
$('#drop').ondrop=run(e=>upload([...e.dataTransfer.files]))
$('#create').onsubmit=run(async()=>{
 $('#create button').disabled=true
 try{
  const p=await api('create',{title:$('#name').value.trim(),remarks:$('#remarks').value.trim(),shareRemarks:$('#shareRemarks').checked,expires:+new Date($('#expiry').value),ids:[...selected]})
  $('#openStatus').hidden=true
  $('#url').value=location.origin+'/portfolio.html?view='+p.id
  $('#code').value=p.key
  $('#number').value=p.pin
  $('#until').textContent='Expires '+date(p.expires)
  show('result')
 }finally{update()}
})
$('#open').onclick=async()=>{
 const url=$('#url').value
 const key=$('#code').value
 const status=$('#openStatus')
 status.hidden=true
 // Start the clipboard write while the launch button still has focus.
 let copied
 try{copied=navigator.clipboard.writeText(key).then(()=>true,()=>false)}
 catch{copied=false}
 const tab=window.open(url,'_blank')
 if(tab){
  const ready=event=>{
   if(event.origin!==location.origin||event.source!==tab||event.data?.type!=='portfolio-ready')return
   if(event.data.id!==new URL(url).searchParams.get('view')||tab.location.href!==url)return
   cleanup()
   const field=tab.document.getElementById('key')
   if(field&&!field.value){
    field.value=key
    tab.document.getElementById('pin').focus()
   }
  }
  const cleanup=()=>window.removeEventListener('message',ready)
  window.addEventListener('message',ready)
  setTimeout(cleanup,15000)
 }
 const success=await copied
 status.textContent=(success?'Key copied.':'Clipboard unavailable. Copy the access key manually.')+
  (tab?'':' Allow pop-ups to open the private link.')
 status.hidden=false
}
$('#done').onclick=run(async()=>{
 const next=await api('library')
 for(const input of document.querySelectorAll('#result input'))input.value=''
 selected.clear()
 $('#name').value=''
 $('#remarks').value=''
 $('#shareRemarks').checked=false
 render(next)
 show('owner')
})

if(!id)run(async()=>{
 render(await api('library'))
 show('owner')
})()

const copyNotice=document.createElement('div')
copyNotice.id='copy-notice'
copyNotice.setAttribute('role','status')
document.body.append(copyNotice)
let noticeTimer

 const add=(parent,tag,text='')=>{
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
 }
 const button=(parent,title,fn)=>{
  const b=add(parent,'button',title)
  b.className='quiet'
  b.type='button'
  b.onclick=run(fn)
  return b
 }
 function icon(control,label,content){
  control.classList.add('credential-icon')
  control.title=label
  control.setAttribute('aria-label',label)
  control.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+content+'</svg>'
 }
 function copy(parent,title,value){
  const glyph='<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>'
  let timer
  const b=button(parent,'',async()=>{
   await navigator.clipboard.writeText(typeof value==="function"?value():value)
   clearTimeout(timer)
   icon(b,'Copied','<path d="m4 12 5 5L20 6"/>')
   timer=setTimeout(()=>icon(b,title,glyph),1500)
  })
  icon(b,title,glyph)
 }

for(const field of document.querySelectorAll('#result .share-field input')){
 copy(field.parentElement,'Copy '+field.labels[0].textContent,()=>field.value)
}

const eye='<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'
if(id) for(const field of [$('#key'),$('#pin')]){
 const name=field.id==='key'?'access key':'PIN'
 const toggle=button(field.parentElement,'',()=>{
  field.type=field.type==='password'?'text':'password'
  refresh()
 })
 function refresh(){
  const hidden=field.type==='password'
  icon(toggle,(hidden?'Show ':'Hide ')+name,hidden?eye:eye+'<path d="M3 3l18 18"/>')
 }
 refresh()
}

function pageDetails(line,page){
 const id=page.id
 const url=location.origin+'/portfolio.html?view='+id
 const title=add(line,'strong',page.title)
 title.title=page.title
 line.firstChild.replaceWith(title)
 const modal=add(line,'dialog')
 modal.addEventListener('close',()=>{if(modal.contains($('#error')))$('main').append($('#error'))})
 const close=button(modal,'Close',()=>modal.close())
 close.style.float='right'
 add(modal,'h2',page.title)
 const box=add(modal,'section')
 box.className='details'
 const actions=add(line,'section')
 actions.className='page-links'

 let resetIcon
 const link=button(actions,'',async()=>{
  await navigator.clipboard.writeText(url)
  clearTimeout(noticeTimer)
  copyNotice.textContent='Link copied'
  noticeTimer=setTimeout(()=>copyNotice.textContent='',2200)
  clearTimeout(resetIcon)
  link.classList.add('copied')
  link.setAttribute('aria-label','Link copied')
  link.querySelector('path').setAttribute('d','M4 12l5 5L20 6')
  resetIcon=setTimeout(()=>{
   link.classList.remove('copied')
   link.setAttribute('aria-label','Copy link')
   link.querySelector('path').setAttribute('d',chain)
  },1500)
 })
 link.setAttribute('aria-label','Copy link')
 link.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19"/></svg>'
 const editPage=button(actions,'',()=>modal.showModal())
 icon(editPage,'View & Edit',pencilGlyph)
 const visibility=button(actions,'',async()=>{
  visibility.disabled=true
  try{
   const result=await api('visibility',{id,disabled:!page.disabled})
   page.disabled=result.pages.find(item=>item.id===id).disabled
   updateVisibility()
  }finally{visibility.disabled=false}
 })
 function updateVisibility(){
  link.disabled=!!page.disabled
  visibility.classList.toggle('paused',!!page.disabled)
  title.replaceChildren()
  add(title,"span",page.title)
  if(page.disabled)add(title,'em',' · Disabled')
  icon(visibility,page.disabled?'Enable link':'Disable link',page.disabled?eye+'<path d="M3 3l18 18"/>':eye)
  visibility.removeAttribute('title')
 }
 updateVisibility()
 pageHint(link,'Copy link')
 pageHint(editPage,'View & Edit')
 pageHint(visibility,'Enable/Disable')
 pageHint(line.nextElementSibling,'Archive')
 const chain=link.querySelector('path').getAttribute('d')
 const access=add(box,'section')
 modal.onclose=()=>{
  hideCredentials?.()
  for(const input of access.querySelectorAll('input'))input.value=''
  box.querySelector('.editor button:last-child')?.click()
 }

 access.className='access'
 let hideCredentials
 if(page.saved){
  const rows=add(access,'div')

  let generation=0
  const toggle=button(access,'',async()=>{
   if(rows.childElementCount)return hideCredentials()
   const request=++generation
   toggle.disabled=true
   try{
    const {key,pin}=await api('credentials',{id})
    if(!modal.open||request!==generation)return
    for(const [label,value] of [['Key',key],['PIN',pin]]){
     const row=add(rows,'section')
     let current=value
     const code=add(row,'code',label+' · '+current)
     if(label==='PIN'){
      const rotate=button(row,'',async()=>{
       if(!confirm('Generate a new PIN? The previous PIN and viewer sessions will stop working.'))return
       rotate.disabled=toggle.disabled=true
       try{
        const result=await api('newPin',{id})
        current=result.pin
        code.textContent='PIN · '+current
        code.setAttribute('role','status')
        code.title='New PIN'
       }finally{rotate.disabled=toggle.disabled=false}
      })
      icon(rotate,'Generate new PIN','<path d="M20 10a8 8 0 0 0-14-3L3 10m0-6v6h6M4 14a8 8 0 0 0 14 3l3-3m0 6v-6h-6"/>')
     }
     copy(row,'Copy '+label,()=>current)
    }
    toggle.textContent='Hide'
   }finally{toggle.disabled=false}
  })
  hideCredentials=()=>{
   generation++
   rows.replaceChildren()
   toggle.textContent='Show key & PIN'
  }
  hideCredentials()
 }else{
  const old=add(access,'details')
  add(old,'summary','Save original key & PIN')
  add(old,'span','This page was created before credentials were saved.')
  const field=label=>{
   const input=add(add(old,'label',label),'input')
   input.type='password'
   input.autocomplete='off'
   return input
  }
  const key=field('Original access key'),pin=field('Original PIN')
  button(old,'Verify & save',async()=>render(await api('restore',{id,key:key.value.trim().toUpperCase(),pin:pin.value.trim()})))
  button(box,'Replace key & PIN',async()=>{
   if(confirm('Replace the key and PIN for “'+page.title+'”? The old credentials and viewer sessions will stop working. The link stays the same.')){
    render(await api('replace',{id}))
   }
  })
 }
 const expiryBox=add(box,'div')
 expiryBox.className='edit-expiry'
 const expires=add(add(expiryBox,'label','Expires at · local time'),'input')
 expires.type='datetime-local'
 expires.required=true
 const resetExpiry=()=>{
  const d=new Date(page.expires)
  expires.value=new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
 }
 resetExpiry()
 modal.addEventListener('close',resetExpiry)
 const saveDate=button(expiryBox,'Update expiry',async()=>{
  if(!expires.reportValidity())return
  saveDate.disabled=true
  try{
   const result=await api('changeExpiry',{id,expires:+new Date(expires.value)})
   page.expires=result.expires
   line.querySelector(':scope > span').textContent='Expires '+date(page.expires)
   saveDate.textContent='Updated ✓'
   setTimeout(()=>saveDate.textContent='Update expiry',1800)
  }finally{saveDate.disabled=false}
 })
 const note=add(box,'section')
 note.className='note'
 add(note,'b','Remarks'+(page.remarks?(page.shareRemarks?' · Shared with viewers':' · Admin only'):''))
 add(note,'span',page.remarks||'No remarks')
 const edit=button(box,page.remarks?'Edit remarks':'Add remarks',()=>{
  edit.hidden=true
  const editor=add(box,'section')
  editor.className='editor'
  const area=add(editor,'textarea')
  area.setAttribute('aria-label','Remarks')
  area.maxLength=2000
  area.value=page.remarks||''
  const label=add(editor,'label')
  label.className='sharing'
  const check=add(label,'input')
  check.type='checkbox'
  check.checked=!!page.shareRemarks
  label.append('Show remarks to invited viewers')
  button(editor,'Save remarks',async()=>render(await api('remarks',{id,remarks:area.value,shareRemarks:check.checked})))
  button(editor,'Cancel',()=>{editor.remove();edit.hidden=false})
  area.focus()
 })
}

const archiveDialog=$('#archiveDialog')
$('#archives').onclick=()=>{
 renderArchives(library)
 archiveDialog.showModal()
}
$('#closeArchives').onclick=()=>archiveDialog.close()
archiveDialog.onclose=()=>$('main').append($('#error'))
function renderArchives({archives=[],deletedFiles=[],files,role}){
 $('#archiveCount').textContent=archives.length+deletedFiles.length
 const list=$('#archiveList')
 list.replaceChildren()
 if(role!=='admin')add(list,'p','Only a super admin can restore or permanently delete items.')
 add(list,'h3','Deleted PDFs · '+deletedFiles.length)
 if(!deletedFiles.length)add(list,'p','No deleted PDFs.')
 const names=new Map(files.map(f=>[f.id,f.name]))
 for(const f of deletedFiles){
  names.set(f.id,f.name+' (deleted)')
  const entry=add(list,'article')
  add(entry,'strong',f.name)
  add(entry,'p',(f.size/1048576).toFixed(2)+' MB · Deleted '+date(f.deletedAt))
  if(role==='admin'){
   const restore=button(entry,'Restore PDF',async()=>{
    restore.disabled=true
    try{
     render(await api('restorePdf',{id:f.id,deletedAt:f.deletedAt}))
     archiveDialog.close()
     filesPanel.scrollTop=0
     clearTimeout(noticeTimer)
     copyNotice.textContent='PDF restored'
     noticeTimer=setTimeout(()=>copyNotice.textContent='',2200)
    }finally{restore.disabled=false}
   })
  }
 }
 add(list,'h3','Revoked pages · '+archives.length)
 if(!archives.length)add(list,'p','No revoked pages yet.')
 for(const page of archives){
  const entry=add(list,'article')
  add(entry,'strong',page.title)
  add(entry,'p','Revoked '+date(page.revokedAt))
  const expired=page.expires<=Date.now()
  add(entry,'p',(expired?'Expired ':'Expires ')+date(page.expires))
  const filesList=add(entry,'details')
  add(filesList,'summary',page.ids.length+(page.ids.length===1?' PDF':' PDFs'))
  for(const id of page.ids)add(filesList,'p',names.get(id)||'Unavailable PDF')
  if(role!=='admin')continue
  let expiry
  if(expired){
   expiry=add(add(entry,'label','New expiry to restore · local time'),'input')
   expiry.type='datetime-local'
   expiry.required=true
  }
  const actions=add(entry,'div')
  actions.className='archive-actions'
  async function change(action){
   if(action==='unarchive'&&expiry&&!expiry.reportValidity())return
   const question=action==='purge'?'Delete “'+page.title+'” forever? The original PDFs will stay in the library.':'Restore “'+page.title+'” with its original link, key and PIN?'
   if(!confirm(question))return
   for(const b of actions.children)b.disabled=true
   try{
    render(await api(action,{id:page.id,revokedAt:page.revokedAt,expires:expiry?+new Date(expiry.value):undefined}))
    copyNotice.textContent=action==='purge'?'Page permanently deleted':'Page restored'
    archiveDialog.close()
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>copyNotice.textContent='',2200)
   }finally{for(const b of actions.children)b.disabled=false}
  }
  button(actions,'Restore',()=>change('unarchive'))
  button(actions,'Delete forever',()=>change('purge'))
 }
}

const listPages=$('#pages')
let dragging=null,savingOrder=false
function arrange(rows){
 const before=rows.map(row=>row.getBoundingClientRect().top)
 rows.forEach((row,i)=>{
  if(listPages.children[i]!==row)listPages.insertBefore(row,listPages.children[i])
 })
 rows.forEach((row,i)=>{
  if(row===dragging?.row)return
  row.getAnimations().filter(a=>a.id==='shift').forEach(a=>a.cancel())
  const dy=before[i]-row.getBoundingClientRect().top
  if(dy&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   row.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:210,easing:'ease-out',id:'shift'})
 })
}
const persistOrder=previous=>run(async()=>{
 const ids=Array.from(listPages.children,row=>row.dataset.page)
 if(previous.every((row,i)=>row.dataset.page===ids[i]))return
 const model=library
 savingOrder=true
 try{
  await api('reorder',{ids})
  const pages=new Map(model.pages.map(p=>[p.id,p]))
  model.pages=ids.map(id=>pages.get(id))
  if(library!==model)render(await api('library'))
 }catch(error){
  if(library===model)arrange(previous)
  throw error
 }finally{savingOrder=false}
})()
listPages.onkeydown=e=>{
 if(e.key==='Escape'&&dragging)return finishDrag(false)
 if(!e.altKey||!['ArrowUp','ArrowDown'].includes(e.key)||!e.target.matches('.row')||dragging||savingOrder)return
 e.preventDefault()
 const rows=[...listPages.children],old=[...rows],i=rows.indexOf(e.target),j=i+(e.key==='ArrowUp'?-1:1)
 if(!rows[j])return
 rows[i]=rows[j]
 rows[j]=e.target
 arrange(rows)
 e.target.focus()
 persistOrder(old)
}
listPages.onpointerdown=e=>{
 const row=e.target.closest('.row')
 if(!row||e.target.closest('button,dialog,a,input')||e.button||!e.isPrimary||dragging||savingOrder||listPages.childElementCount<2)return
 const d=dragging={row,previous:[...listPages.children],start:e.clientY,y:e.clientY,pointer:e.pointerId}
 listPages.setPointerCapture(e.pointerId)
 d.timer=setTimeout(startDrag,300)
}
function startDrag(){
 const d=dragging
 if(!d||d.active)return
 d.active=true
 d.row.classList.add('dragging')
 d.index=d.previous.indexOf(d.row)
 d.height=d.row.offsetHeight
 d.scroll=scrollY+listPages.scrollTop
 movePage()
}
function movePage(){
 const d=dragging
 if(!d?.active)return
 if(!d.row.isConnected)return finishDrag(false)
 const edge=d.y<44?-8:d.y>innerHeight-44?8:0
 const bounds=listPages.getBoundingClientRect()
 const previous=listPages.scrollTop
 if(d.y<Math.max(0,bounds.top)+36)listPages.scrollTop-=8
 else if(d.y>Math.min(innerHeight,bounds.bottom)-36)listPages.scrollTop+=8
 if(edge&&previous===listPages.scrollTop)scrollBy(0,edge)
 const offset=d.y-d.start+scrollY+listPages.scrollTop-d.scroll
 const dest=Math.max(0,Math.min(d.previous.length-1,d.index+Math.round(offset/d.height)))
 if(dest!==d.dest){
  const rows=d.previous.filter(row=>row!==d.row)
  rows.splice(dest,0,d.row)
  arrange(rows)
  d.dest=dest
 }
 d.row.style.transform='translateY('+(offset-(dest-d.index)*d.height)+'px)'
 d.frame=requestAnimationFrame(movePage)
}
listPages.onpointermove=e=>{
 if(e.pointerId!==dragging?.pointer)return
 dragging.y=e.clientY
 if(Math.abs(dragging.y-dragging.start)>5)startDrag()
}
function finishDrag(save){
 const d=dragging
 if(!d)return
 clearTimeout(d.timer)
 cancelAnimationFrame(d.frame)
 dragging=null
 if(listPages.hasPointerCapture(d.pointer))listPages.releasePointerCapture(d.pointer)
 if(!d.active||!d.row.isConnected)return
 d.row.classList.remove('dragging')
 d.row.style.transform=''
 if(save)persistOrder(d.previous)
 else arrange(d.previous)
}
listPages.onpointerup=e=>{if(e.pointerId===dragging?.pointer){if(dragging.active){cancelAnimationFrame(dragging.frame);dragging.y=e.clientY;movePage()}finishDrag(true)}}
listPages.onlostpointercapture=listPages.onpointercancel=e=>{if(e.pointerId===dragging?.pointer)finishDrag(false)}

const reader=$('#reader')
function updateScreen(){
 const full=document.fullscreenElement===reader||reader.classList.contains('expanded')
 $('#expand span').textContent=full?'Exit Full Screen':'Full Screen'
 document.body.classList.toggle('reading-full',full)
}
function leaveScreen(){
 if(document.fullscreenElement===reader)document.exitFullscreen()
 reader.classList.remove('expanded')
 updateScreen()
}
$('#expand').onclick=async()=>{
 if(document.fullscreenElement===reader||reader.classList.contains('expanded'))return leaveScreen()
 try{await reader.requestFullscreen()}catch{reader.classList.add('expanded')}
 updateScreen()
}
document.addEventListener('fullscreenchange',updateScreen)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&reader.classList.contains('expanded'))leaveScreen()
})

const pageTip=add(document.body,'div')
pageTip.id='pageTip'
pageTip.hidden=true
pageTip.setAttribute('role','tooltip')
let tipOwner,tipTimeout
function clearPageTip(){
 clearTimeout(tipTimeout)
 tipOwner?.removeAttribute('aria-describedby')
 tipOwner=null
 pageTip.hidden=true
}
function pageHint(control,message){
 control.removeAttribute('title')
 let hold,held=false
 function showTip(){
  clearPageTip()
  tipOwner=control
  pageTip.textContent=message
  control.setAttribute('aria-describedby',pageTip.id)
  pageTip.hidden=false
  const r=control.getBoundingClientRect()
  const x=r.left+(r.width-pageTip.offsetWidth)/2
  const y=r.top-pageTip.offsetHeight-9
  pageTip.style.left=Math.max(8,Math.min(x,document.documentElement.clientWidth-pageTip.offsetWidth-8))+'px'
  pageTip.style.top=(y<8?r.bottom+9:y)+'px'
 }
 function dismiss(){
  clearTimeout(hold)
  if(tipOwner===control)clearPageTip()
 }
 control.onpointerenter=e=>{if(e.pointerType==='mouse')hold=setTimeout(showTip,130)}
 control.onpointerleave=e=>{if(e.pointerType==='mouse')dismiss()}
 control.onfocus=()=>{if(control.matches(':focus-visible'))showTip()}
 control.onblur=dismiss
 control.onpointerdown=e=>{
  dismiss()
  held=false
  if(e.pointerType==='touch')hold=setTimeout(()=>{
   held=true
   showTip()
   tipTimeout=setTimeout(clearPageTip,3000)
  },450)
 }
 control.onpointerup=()=>clearTimeout(hold)
 control.onpointercancel=dismiss
 control.oncontextmenu=e=>e.preventDefault()
 control.addEventListener('click',e=>{
  if(held&&e.detail){
   held=false
   e.preventDefault()
   e.stopImmediatePropagation()
  }else dismiss()
 },true)
}
window.addEventListener('scroll',clearPageTip,true)
window.addEventListener('resize',clearPageTip)
document.addEventListener('keydown',e=>{if(e.key==='Escape')clearPageTip()})

function openFileMenu(trigger,file,remove){
 const menu=add(document.body,'dialog')
 menu.id='fileMenu'
 menu.setAttribute('aria-label','Options for '+file.name)
 const rename=button(menu,'Rename',()=>{
  menu.classList.add('renaming')
  menu.removeAttribute('style')
  menu.replaceChildren()
  const form=add(menu,'form')
  add(form,'h2','Rename PDF')
  const input=add(add(form,'label','File name'),'input')
  input.value=file.name.replace(/\.pdf$/i,'')
  input.required=true
  input.maxLength=251
  const controls=add(form,'div')
  controls.className='line'
  button(controls,'Cancel',()=>menu.close())
  const save=add(controls,'button','Save')
  form.onsubmit=run(async()=>{
   save.disabled=true
   try{
    const data=await api('renamePdf',{id:file.id,name:input.value})
    menu.close()
    render(data)
   }finally{save.disabled=false}
  })
  input.select()
 })
 const trash=button(menu,'Delete',async()=>{
  if(!confirm('Move “'+file.name+'” to Deleted PDFs in Archives?'))return
  menu.close()
  await remove()
 })
 trash.classList.add('delete-file')
 menu.onclose=()=>{
  if(menu.contains($('#error')))$('main').append($('#error'))
  menu.remove()
 }
 menu.onclick=e=>{
  if(e.target!==menu)return
  const r=menu.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
 }
 const r=trigger.getBoundingClientRect()
 menu.showModal()
 menu.style.left=Math.max(8,r.right-menu.offsetWidth)+'px'
 menu.style.top=(r.bottom+menu.offsetHeight+12<innerHeight?r.bottom+5:r.top-menu.offsetHeight-5)+'px'
}
