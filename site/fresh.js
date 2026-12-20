// A deployment marker bypasses stale HTML in browser history without clearing bookmarks.
(()=>{
  const root=new URL('.',document.currentScript.src)
  const build=document.body.dataset.build
  let checking=false,last=0
  async function check(){
    if(!build||checking||document.hidden||Date.now()-last<12000)return
    checking=true
    last=Date.now()
    try{
      const r=await fetch(new URL('version.json?t='+Date.now(),root),{cache:'no-store'})
      if(!r.ok)return
      const {version}=await r.json()
      const url=new URL(location.href)
      if(version>build&&url.searchParams.get('_v')!==version){
        url.searchParams.set('_v',version)
        location.replace(url)
      }
    }catch{}finally{checking=false}
  }
  window.addEventListener('pageshow',check)
  document.addEventListener('visibilitychange',check)
  setInterval(check,90000)
})()
