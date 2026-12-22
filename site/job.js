(()=>{
const back=document.querySelector('#back')
if(document.referrer){
  const prev=new URL(document.referrer)
  if(prev.origin===location.origin&&(prev.pathname===new URL(back.href).pathname||/^page\/\d+\/$/.test(prev.pathname.slice(new URL(back.href).pathname.length))&&prev.pathname.startsWith(new URL(back.href).pathname))){
    back.href=prev.href
    back.onclick=e=>{if(history.length>1&&!e.ctrlKey&&!e.metaKey){e.preventDefault();history.back()}}
  }
}
const bookmark=document.querySelector('#bookmark')
const url=bookmark.dataset.url
let marks=new Set()
try{marks=new Set(JSON.parse(localStorage.getItem('itj.marks')||'[]'))}catch{}
function update(){
  bookmark.setAttribute('aria-pressed',marks.has(url))
  bookmark.textContent=marks.has(url)?'نشان شد ✓':'نشان کردن'
}
bookmark.onclick=()=>{
  if(marks.has(url))marks.delete(url)
  else marks.add(url)
  try{localStorage.setItem('itj.marks',JSON.stringify([...marks]))}catch{}
  update()
}
update()
const share=document.querySelector('#share')
share.onclick=async()=>{
  try{
    await navigator.clipboard.writeText(location.href)
    share.textContent='کپی شد ✓'
    setTimeout(()=>share.textContent='کپی لینک',1800)
  }catch{window.prompt('لینک این آگهی',location.href)}
}

const revisionDialog=document.querySelector('#revision-dialog')
if(revisionDialog){
  document.querySelectorAll('.revision-expand').forEach(button=>button.addEventListener('click',()=>{revisionDialog.querySelector('.revision-text').textContent=button.nextElementSibling.textContent;revisionDialog.showModal()}))
  revisionDialog.querySelector('.revision-close').onclick=()=>revisionDialog.close()
}
})();
