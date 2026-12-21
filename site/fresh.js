// Never reload a page automatically or expose deployment IDs in its URL.
(()=>{
 const root=new URL('.',document.currentScript.src),build=document.body.dataset.build
 const url=new URL(location.href)
 if(url.searchParams.has('_v')){url.searchParams.delete('_v');history.replaceState(history.state,'',url)}
 let checking=false,last=0,notice
 async function check(){
  if(!build||checking||document.hidden||Date.now()-last<12000||notice)return
  checking=true;last=Date.now()
  try{
   const r=await fetch(new URL('version.json',root),{cache:'no-store'})
   if(!r.ok)return
   const {version}=await r.json()
   if(Number(version)<=Number(build))return
   notice=document.createElement('button');notice.type='button';notice.className='update-notice';notice.textContent='نسخه جدید آماده است · به‌روزرسانی'
   notice.onclick=()=>location.reload()
   document.body.append(notice)
  }catch{}finally{checking=false}
 }
 document.addEventListener('visibilitychange',check)
 window.addEventListener('pageshow',e=>{if(e.persisted)check()})
 setInterval(check,90000)
})()
