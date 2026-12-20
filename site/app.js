const $=id=>document.getElementById(id)
const labels={front:'فرانت‌اند',back:'بک‌اند',devops:'دواپس',product:'محصول',qa:'تست و QA'}
const icons={front:'</>',back:'{ }',devops:'∞',product:'◇',qa:'✓'}
const names={jobinja:'جابینجا',jobvision:'جاب‌ویژن',irantalent:'ایران‌تلنت',linkedin:'لینکدین'}
const searches={jobinja:'https://jobinja.ir/jobs',jobvision:'https://jobvision.ir/jobs',irantalent:'https://www.irantalent.com/en/jobs',linkedin:'https://www.linkedin.com/jobs/search/?location=Iran'}
const domains={jobinja:'jobinja.ir',jobvision:'jobvision.ir',irantalent:'irantalent.com',linkedin:'linkedin.com'}
const num=n=>n.toLocaleString('fa-IR')
const date=(s,time=false)=>new Date(s).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',year:'numeric',month:'long',day:'numeric',...(time?{hour:'2-digit',minute:'2-digit'}:{})})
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
  if(!j.url.startsWith('jobs/'))a.target='_blank'
  a.rel='noopener noreferrer'
  a.dir='auto'
}
function render(){
  const q=norm($('q').value),city=$('city').value,source=$('source').value
  $('saved').setAttribute('aria-pressed',only)
  $('total').textContent=num(jobs.filter(j=>marks.has(j.url)).length)
  const pay=$('pay').checked,remote=$('remote').checked,sort=$('sort').value
  $('reset').hidden=!(pay||remote||sort!=='recent'||q||city||source||active||only)
  $('reset').style.display=$('reset').hidden?'none':'flex'
  for(const btn of $('roles').children)btn.setAttribute('aria-pressed',btn.value===active)
  const rows=jobs.filter(j=>(!pay||j.salary)&&(!remote||j.remote||j.mode==='ترکیبی')&&(!active||active===j.type)&&(!city||city===j.location)&&(!source||source===j.source)&&(!only||marks.has(j.url))&&norm([j.title,j.company,...(j.skills||[]),labels[j.type],j.type].join(' ')).includes(q))
  if(sort==='salary')rows.sort((a,b)=>(b.salary?.minToman||0)-(a.salary?.minToman||0))
  $('count').textContent=num(rows.length)+' فرصت شغلی'+(only?' نشان‌شده':'')
  $('list').replaceChildren()
  if(!rows.length)add($('list'),'p',jobs.length?'آگهی مطابق این فیلترها پیدا نشد.':'فعلاً آگهی تازه‌ای در دسترس نیست. وضعیت منابع را بررسی کنید.')
  for(const j of rows){
    const row=add($('list'),'article')
    const icon=add(row,'div',icons[j.type],'badge '+j.type)
    icon.dir='ltr'
    icon.setAttribute('aria-hidden','true')
    const info=add(row,'div','','info')
    const detail={url:'jobs/'+j.id+'/'}
    link(info,detail,j.title)
    const meta=add(info,'div','','meta')
    for(const t of [j.company,j.location,j.mode,j.level,labels[j.type]])if(t)add(meta,'span',t)
    const tags=add(info,'div','','tags')
    if(j.salary)add(tags,'span',j.salary.raw.replace(/Million Toman/i,'میلیون تومان').replace(/and more/i,'و بیشتر').replace(/\d/g,n=>num(+n)),'pay')
    for(const skill of (j.skills||[]).slice(0,4))add(tags,'span',skill)
    const sourceInfo=add(row,'small',names[j.source])
    add(sourceInfo,'time','مشاهده '+date(j.seen)).dateTime=j.seen
    link(row,detail,'جزئیات ←','open')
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
  $('updated').textContent=date(data.now,true)
  $('updated').dateTime=data.now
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
  $('pay').onchange=$('remote').onchange=$('sort').onchange=$('q').oninput=$('source').onchange=$('city').onchange=render
  $('reset').onclick=()=>{$('pay').checked=$('remote').checked=false;$('sort').value='recent';active=$('city').value=$('source').value=$('q').value='';only=false;render()}
  render()
}
function countdown(){
  const now=Date.now(),period=6*3600000,offset=17*60000
  const next=(Math.floor((now-offset)/period)+1)*period+offset
  const left=Math.ceil((next-now)/1000)
  $('timer').textContent=[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>num(n).padStart(2,'۰')).join(':')
  $('timer').title='زمان برنامه‌ریزی‌شده '+date(next,true)
}
countdown()
setInterval(countdown,1000)
start().catch(e=>{console.error(e);if(!$('list').children.length)$('list').textContent='دریافت آگهی‌ها ناموفق بود. صفحه را دوباره بارگذاری کنید.'})
