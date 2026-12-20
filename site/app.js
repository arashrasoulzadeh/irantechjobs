const $=id=>document.getElementById(id)
const labels={front:'فرانت‌اند',back:'بک‌اند',devops:'دواپس',product:'محصول',qa:'تست و QA'}
const icons={front:'</>',back:'{ }',devops:'∞',product:'◇',qa:'✓'}
const names={jobinja:'جابینجا',jobvision:'جاب‌ویژن',irantalent:'ایران‌تلنت',linkedin:'لینکدین'}
const searches={jobinja:'https://jobinja.ir/jobs',jobvision:'https://jobvision.ir/jobs',irantalent:'https://www.irantalent.com/en/jobs',linkedin:'https://www.linkedin.com/jobs/search/?location=Iran'}
const domains={jobinja:'jobinja.ir',jobvision:'jobvision.ir',irantalent:'irantalent.com',linkedin:'linkedin.com'}
const num=n=>n.toLocaleString('fa-IR')
const date=(s,time=false)=>new Date(s).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',month:'long',day:'numeric',...(time?{hour:'2-digit',minute:'2-digit'}:{})})
const norm=s=>s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[‌\s-]/g,'')
let jobs=[],active='',only=false,marks=new Set()
try{marks=new Set(JSON.parse(localStorage.getItem('itj.marks')||'[]'))}catch{}
function add(parent,tag,txt='',cls=''){
  const el=document.createElement(tag)
  el.textContent=txt
  el.className=cls
  parent.append(el)
  return el
}
function link(parent,j,text,cls){
  const a=add(parent,'a',text,cls)
  a.href=j.url
  a.target='_blank'
  a.rel='noopener noreferrer'
  a.dir='auto'
}
function render(){
  const q=norm($('q').value),city=$('city').value,source=$('source').value
  $('saved').setAttribute('aria-pressed',only)
  $('total').textContent=num(jobs.filter(j=>marks.has(j.url)).length)
  $('reset').hidden=!(q||city||source||active||only)
  $('reset').style.display=$('reset').hidden?'none':'flex'
  for(const btn of $('roles').children)btn.setAttribute('aria-pressed',btn.value===active)
  const rows=jobs.filter(j=>(!active||active===j.type)&&(!city||city===j.location)&&(!source||source===j.source)&&(!only||marks.has(j.url))&&norm([j.title,j.company,labels[j.type],j.type].join(' ')).includes(q))
  $('count').textContent=num(rows.length)+' فرصت شغلی'+(only?' نشان‌شده':'')
  $('list').replaceChildren()
  if(!rows.length)add($('list'),'p',jobs.length?'آگهی مطابق این فیلترها پیدا نشد.':'فعلاً آگهی تازه‌ای در دسترس نیست. وضعیت منابع را بررسی کنید.')
  for(const j of rows){
    const row=add($('list'),'article')
    const icon=add(row,'div',icons[j.type],'badge '+j.type)
    icon.dir='ltr'
    icon.setAttribute('aria-hidden','true')
    const info=add(row,'div','','info')
    link(info,j,j.title)
    const meta=add(info,'div','','meta')
    for(const t of [j.company,j.location,j.remote?'دورکاری':'',labels[j.type]])if(t)add(meta,'span',t)
    add(row,'small',names[j.source]+' · '+date(j.seen))
    link(row,j,'مشاهده آگهی ↖','open')
    const b=add(row,'button','','mark')
    b.append($('saved').firstElementChild.cloneNode(true))
    b.setAttribute('aria-label','نشان کردن '+j.title)
    b.setAttribute('aria-pressed',marks.has(j.url))
    b.onclick=()=>{
      if(marks.has(j.url))marks.delete(j.url)
      else marks.add(j.url)
      try{localStorage.setItem('itj.marks',JSON.stringify([...marks]))}catch{}
      render()
    }
  }
}
async function start(){
  const data=await (await fetch('./jobs.json',{cache:'no-cache'})).json()
  jobs=data.jobs.filter(j=>{
    const u=new URL(j.url)
    return u.protocol==='https:'&&u.hostname.replace(/^www\./,'')===domains[j.source]&&labels[j.type]&&Date.now()-Date.parse(j.seen)<7*86400000
  })
  $('status').textContent='آخرین بررسی '+date(data.now,true)+'  ·  وضعیت منابع'
  for(const [key,name] of Object.entries(names)){
    const s=data.status[key]
    const line=add($('sources'),'div')
    link(line,{url:searches[key]},name+' ↖')
    line.append(' — '+(!s?'بررسی نشده':s.count?num(s.count)+' آگهی در این اجرا':s.reason==='429'?'محدودیت درخواست':s.reason==='challenge'?'نیازمند بررسی امنیتی':s.pages?'بدون تطابق':'دریافت ناموفق'))
    $('source').add(new Option(name,key))
  }
  for(const c of [...new Set(jobs.map(j=>j.location))].sort())$('city').add(new Option(c,c))
  for(const [key,title] of Object.entries({'':'همه فرصت‌ها',...labels})){
    const b=add($('roles'),'button',title)
    b.value=key
    b.onclick=()=>{active=key;render()}
  }
  $('saved').onclick=()=>{only=!only;render()}
  $('q').oninput=$('source').onchange=$('city').onchange=render
  $('reset').onclick=()=>{active=$('city').value=$('source').value=$('q').value='';only=false;render()}
  render()
}
start().catch(e=>{console.error(e);$('list').textContent='دریافت آگهی‌ها ناموفق بود. صفحه را دوباره بارگذاری کنید.'})
