const $=s=>document.querySelector(s)
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const apps=[
 ['Palette','Generate and copy color palettes.','#e5dcff','#b297ff','#5520ef',
 repeat(4,i=>`<g transform="rotate(${i*32-48} 60 94)"><rect x="42" y="10" width="36" height="100" rx="9" fill="${['#ff7447','#ffbe37','#fb62ab','url(#g0)'][i]}" stroke="#fff" stroke-opacity=".45"/><path d="M42 37h36v24H42" fill="white" opacity=".25"/><circle cx="60" cy="94" r="5" fill="white"/></g>`),palette],
 ['Image Resizer','Resize photos and export as PNG.','#d6edff','#74cfff','#1253ea',
 '<g transform="rotate(10 60 60)"><rect x="21" y="18" width="94" height="78" rx="15" fill="#458afe"/></g><g transform="rotate(-10 60 60)"><rect x="7" y="23" width="98" height="80" rx="15" stroke="white"/><circle cx="33" cy="46" r="10" fill="#fff"/><path d="M15 88l23-24q4-4 8 0l10 10 19-25q4-5 8 0l14 20v17q0 9-9 9H25q-8 0-10-7" fill="white"/></g>',resize],
 ['Word Counter','Count words, characters and reading time.','#ffe4cc','#ffa559','#ef4a0a',
 '<g transform="rotate(-10 60 60)"><rect x="21" y="13" width="79" height="98" rx="12"/><rect x="27" y="8" width="72" height="95" rx="10" fill="#fff9ef"/><path d="M41 28h42M41 42h33M41 56h41M41 70h24" stroke="#ff8744" stroke-width="6" stroke-linecap="round"/></g><g transform="rotate(34 87 73)"><rect x="78" y="32" width="18" height="70" rx="5"/><path d="M78 99h18l-9 15z" fill="#f49c58"/><path d="M78 47h18" stroke="white" stroke-width="4"/></g>',words],
 ['Focus Timer','Set a countdown for focused work.','#ffdce5','#ff849e','#dc114b',
 '<rect x="51" y="5" width="18" height="21" rx="5"/><circle cx="60" cy="65" r="48"/><circle cx="60" cy="63" r="39" fill="white"/><path d="M60 63V30a33 33 0 0 1 29 49z" fill="#ffc0cf"/><path d="M60 63l16-22" stroke="#e92158" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="63" r="5"/>',timer],
 ['Unit Converter','Convert lengths, weights and time.','#cff2e5','#4fddb4','#008265',
 '<g transform="rotate(-12 60 60)"><path d="M12 44Q12 34 23 34H71V19Q71 11 78 16L109 42Q115 47 109 52L78 76Q71 81 71 73V59H23Q12 59 12 49Z"/><path d="M108 79Q108 89 97 89H49V104Q49 112 42 107L11 81Q5 76 11 71L42 47Q49 42 49 50V64H97Q108 64 108 74Z" stroke="#baffed" stroke-width="2"/></g>',units],
 ['Gradient Maker','Design gradients and copy the CSS.','#faDffa','#fda2af','#8332fc',
 '<circle cx="60" cy="60" r="51"/><ellipse cx="60" cy="60" rx="26" ry="56" transform="rotate(43 60 60)" fill="#ffb5d3" opacity=".42"/><ellipse cx="60" cy="60" rx="54" ry="24" transform="rotate(43 60 60)" fill="#ffffff" opacity=".32"/>',gradient]
]
const grid=$('#grid'),dialog=$('dialog'),tool=$('#tool')
let cleanup
dialog.onclose=()=>{cleanup?.();cleanup=null;tool.replaceChildren()}
apps.forEach(([name,desc,bg,a,b,art,open],i)=>{
 const card=document.createElement('button')
 card.className='card'
 card.innerHTML=`<span class="art" style="--bg:${bg}"><svg aria-hidden="true" viewBox="0 0 120 120" fill="url(#g${i})"><defs><linearGradient id="g${i}" x2=".45" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${art}</svg></span><strong>${name}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19 19 5M6 5h13v13"/></svg></strong><span class="desc">${desc}</span>`
 card.onclick=()=>{$('#title').textContent=name;open();dialog.showModal()}
 grid.append(card)
})
$('input').oninput=e=>{
 let count=0
 for(const card of grid.children){
  card.hidden=!card.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase())
  if(!card.hidden)count++
 }
 $('small').textContent=count
 $('#empty').hidden=!!count
}
function copy(text,button){
 navigator.clipboard.writeText(text).then(()=>{
  const old=button.textContent
  button.textContent='Copied!'
  setTimeout(()=>button.textContent=old,1200)
 }).catch(()=>prompt('Copy this value',text))
}
function palette(){
 tool.innerHTML='<div></div><button>New palette</button>'
 const generate=()=>{
  const hue=Math.random()*360
  tool.firstChild.replaceChildren()
  for(let i=0;i<5;i++){
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.fillStyle=`hsl(${hue+i*21},75%,${22+i*15}%)`
   const swatch=document.createElement('button')
   swatch.textContent=ctx.fillStyle
   swatch.style.cssText=`width:100%;background:${ctx.fillStyle};margin:2px 0;color:${i<3?'white':'black'};text-shadow:0 0 4px #5556`
   swatch.title='Copy color'
   swatch.onclick=()=>copy(ctx.fillStyle,swatch)
   tool.firstChild.append(swatch)
  }
 }
 tool.lastChild.onclick=generate
 generate()
}
function words(){
 tool.innerHTML='<textarea rows="7" placeholder="Paste or type text here" aria-label="Text"></textarea><output>0 words · 0 characters</output>'
 $('textarea').oninput=e=>{
  const t=e.target.value,n=t.match(/\S+/g)?.length||0
  $('output').textContent=`${n} words · ${Array.from(t).length} characters · ${Math.ceil(n/200)} min read`
 }
}
function gradient(){
 tool.innerHTML='<div style="height:130px;border-radius:12px"></div><input type=color aria-label="First color" value="#fa94be"><input type=color aria-label="Second color" value="#6133ed"><input type=range aria-label="Angle" min=0 max=360 value=120><output></output><button>Copy CSS</button>'
 const update=()=>{
  const [a,b,c]=tool.querySelectorAll('input')
  const value=`linear-gradient(${c.value}deg, ${a.value}, ${b.value})`
  tool.firstChild.style.background=value
  $('output').textContent='background: '+value+';'
 }
 tool.querySelectorAll('input').forEach(input=>input.oninput=update)
 tool.lastChild.onclick=()=>copy($('output').textContent,tool.lastChild)
 update()
}
function units(){
 const groups={Length:{Metres:1,Kilometres:1000,Feet:.3048,Inches:.0254,Miles:1609.344},Weight:{Kilograms:1,Grams:.001,Pounds:.45359237},Time:{Hours:3600,Minutes:60,Seconds:1}}
 tool.innerHTML='<select aria-label="Category"></select><input aria-label="Amount" type=number value=1><select aria-label="From"></select>To<select aria-label="To"></select><output></output>'
 const [group,from,to]=tool.querySelectorAll('select'),amount=tool.querySelector('input')
 const options=obj=>Object.keys(obj).map(k=>'<option>'+k+'</option>').join('')
 group.innerHTML=options(groups)
 const update=()=>{
  const table=groups[group.value]
  $('output').textContent=amount.value===''?'':Number((amount.value*table[from.value]/table[to.value]).toPrecision(10))+' '+to.value
 }
 group.onchange=()=>{from.innerHTML=to.innerHTML=options(groups[group.value]);to.selectedIndex=1;update()}
 from.onchange=to.onchange=amount.oninput=update
 group.onchange()
}
function timer(){
 tool.innerHTML='Minutes<input type=number value=25 min=1 max=180 aria-label="Minutes"><output style="font-size:54px"></output><button>Start</button><button>Reset</button>'
 const [start,reset]=tool.querySelectorAll('button'),minutes=tool.querySelector('input')
 let remaining,id,end
 cleanup=()=>clearInterval(id)
 function draw(){
  const s=Math.ceil(remaining/1000)
  $('output').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 }
 reset.onclick=minutes.oninput=()=>{
  cleanup();id=null;minutes.disabled=false;remaining=minutes.value*60000
  start.textContent='Start';start.disabled=!minutes.value||!minutes.validity.valid
  if(start.disabled)$('output').textContent='Enter 1–180'
  else draw()
 }
 reset.click()
 start.onclick=()=>{
  if(id){cleanup();id=null;start.textContent='Resume';return}
  minutes.disabled=true;end=Date.now()+remaining;start.textContent='Pause'
  id=setInterval(()=>{
   remaining=Math.max(0,end-Date.now());draw()
   if(!remaining){reset.click();$('output').textContent='Time’s up!'}
  },150)
 }
}
function resize(){
 tool.innerHTML='<input type=file accept="image/*" aria-label="Image">Width in pixels<input type=number min=1 max=8192 disabled aria-label="Width"><output>Images stay on this device.</output><button disabled>Download PNG</button>'
 const [file,width]=tool.querySelectorAll('input'),button=tool.lastChild
 let img
 function dimensions(){
  const height=Math.max(1,Math.round(img.height*width.value/img.width))
  button.disabled=!width.value||!width.validity.valid||height>8192||height*width.value>16000000
  $('output').textContent=button.disabled?'Choose a valid width up to 8192 px and 16 megapixels.':width.value+' × '+height+' px'
  return height
 }
 width.oninput=dimensions
 file.onchange=async()=>{
  width.disabled=button.disabled=true
  const source=file.files[0]
  if(!source)return
  try{
   const bitmap=await createImageBitmap(source)
   if(source!==file.files[0])return
   img=bitmap;width.disabled=false;width.value=Math.min(1200,img.width);dimensions()
  }catch{$('output').textContent='Please choose a supported image.'}
 }
 button.onclick=()=>{
  const c=document.createElement('canvas')
  c.width=width.value;c.height=dimensions()
  c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  c.toBlob(blob=>{
   const link=document.createElement('a')
   link.download='resized.png';link.href=URL.createObjectURL(blob);link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),5000)
  })
 }
}
