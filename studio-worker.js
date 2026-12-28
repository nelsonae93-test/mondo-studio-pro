// Always load Studio from the network. Never store private pages or API data.
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||request.mode!=='navigate')return
 const url=new URL(request.url)
 if(url.origin!==self.location.origin||!['/','/index.html','/users.html','/portfolio.html'].includes(url.pathname))return
 event.respondWith(fetch(request,{cache:'no-cache'}).catch(()=>new Response(
  '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mondo Studio Pro</title><body style="font:1rem system-ui;text-align:center;padding:15vh 1rem;background:#f8f8f6"><h1>Mondo Studio Pro</h1><p>Reconnect to the internet to open Studio.</p><button onclick="location.reload()">Try again</button>',
  {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
 )))
})
