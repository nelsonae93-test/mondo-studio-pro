function studioApps(apps,session){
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
apps.sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name))
return apps.map(({name,colors:[bg,light,dark],icon},i)=>({name,bg,svg:`<svg aria-hidden="true" viewBox="0 0 120 120" fill="url(#g${i})">
        <defs><linearGradient id="g${i}" x2=".35" y2="1">
          <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
        </linearGradient></defs>
        ${icon}
      </svg>`}))
}

function accountButton(row,label,fn){
 const button=document.createElement('button')
 button.textContent=label
 button.onclick=fn
 row.append(button)
}
