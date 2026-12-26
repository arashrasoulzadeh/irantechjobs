const $=id=>document.getElementById(id)
const labels={mobile:'کلاینت موبایل',lead:'تک‌لید',data:'دیتا',full:'فول‌استک',ai:'هوش مصنوعی',front:'فرانت‌اند',back:'بک‌اند',devops:'دواپس',product:'محصول',qa:'تست و QA'}
const root=new URL('.',document.currentScript.src)
const fixedBase=document.createElement('base')
fixedBase.href=location.origin+location.pathname
document.head.prepend(fixedBase)
const pageSize=20
let page=Number(document.body.dataset.page)||1
const pageURL=(n,params)=>new URL((n>1?'page/'+n+'/':'./')+(params.size?'?'+params:''),root)
function pager(total,params){
  const nav=$('pager')
  nav.replaceChildren()
  nav.hidden=total<=1
  if(nav.hidden)return
  function item(n,label,rel){
    const a=add(nav,'a',label)
    a.href=pageURL(n,params)
    if(rel)a.rel=rel
    if(n===page)a.setAttribute('aria-current','page')
    a.setAttribute('aria-label','صفحهٔ '+num(n))
    if(n!==page)a.href+='#results'
  }
  if(page>1)item(page-1,'قبلی','prev')
  let last=0
  for(const n of [...new Set([1,page-1,page,page+1,total])].filter(n=>n>0&&n<=total).sort((a,b)=>a-b)){
    if(last&&n>last+1)add(nav,'span','…')
    item(n,num(n))
    last=n
  }
  if(page<total)item(page+1,'بعدی','next')
}
const names={jobinja:'جابینجا',jobvision:'جاب‌ویژن',irantalent:'ایران‌تلنت',linkedin:'لینکدین'}
const searches={jobinja:'https://jobinja.ir/jobs',jobvision:'https://jobvision.ir/jobs',irantalent:'https://www.irantalent.com/en/jobs',linkedin:'https://www.linkedin.com/jobs/search/?location=Iran'}
const domains={jobinja:'jobinja.ir',jobvision:'jobvision.ir',irantalent:'irantalent.com',linkedin:'linkedin.com'}
const num=n=>n.toLocaleString('fa-IR')
const date=(s,time=false)=>new Date(s).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',year:'numeric',month:'long',day:'numeric',...(time?{hour:'2-digit',minute:'2-digit'}:{})})
const pickerKeys=['company','tech','city','level','floor','source']
const filters=['q',...pickerKeys,'sort','pay','remote']
const extraKeys={salaryStatus:'حقوق',mode:'شیوه کار',contract:'همکاری',industry:'صنعت',education:'تحصیلات',requirements:'سابقه',district:'محله',benefit:'مزایا',postedDay:'انتشار',expiresDay:'مهلت',firstDay:'اولین مشاهده',seenDay:'آخرین مشاهده'}
const extraFilters=new URLSearchParams(location.search)
for(const k of [...extraFilters.keys()])if(!Object.hasOwn(extraKeys,k))extraFilters.delete(k)
const jq=window.jQuery
const index=new Map()
let searchWorker=null,workerRequest=0,workerScores=null,workerQuery=null
function backgroundSearch(q){if(!searchWorker)return render();const intent=JobSearch.intent(q),plain=intent.rest.split(/\\s+/).filter(t=>!/^(?:remote|salary:\\d+\\+?|-\\S+)$/i.test(t)).join(' ');const id=++workerRequest;searchWorker.postMessage({type:'search',id,q:plain})}
const otherCompany='__other_companies__'
let topCompanies=new Set()
function sync(key){
  if(jq?.fn.select2&&jq($(key)).data('select2'))jq($(key)).trigger('change.select2')
}
const collator=new Intl.Collator('fa',{numeric:true,sensitivity:'base'})
function showCounts(counts){
  for(const key of pickerKeys){
    const el=$(key),value=el.value
    const options=Array.from(el.options).slice(1)
    for(const o of options){o.hidden=o.value!==value&&!(counts[key].get(o.value)>0);o.disabled=o.hidden}
    for(const o of options){
      const count=counts[key].get(o.value)||0
      o.dataset.count=count
      if(!jq?.fn.select2){
        o.dataset.label??=o.text
        o.text=o.dataset.label+(count?' ('+num(count)+')':'')
      }
    }
    options.sort((a,b)=>(key==='company'?Number(a.value===otherCompany)-Number(b.value===otherCompany):0)||b.dataset.count-a.dataset.count||collator.compare(a.dataset.label||a.text,b.dataset.label||b.text))
    if(options.some((o,i)=>el.options[i+1]!==o)){
      el.append(...options)
      el.value=value
    }
    sync(key)
  }
  const roles=$('roles')
  const buttons=Array.from(roles.children)
  for(const b of buttons){
    b.setAttribute('aria-pressed',b.value===active)
    const count=counts.role.get(b.value)||0
    b.hidden=!!b.value&&!count&&b.value!==active
    b.querySelector('.qty').textContent=count?num(count):''
  }
  const numbers=counts.role
  const rest=buttons.slice(1).sort((a,b)=>(numbers.get(b.value)||0)-(numbers.get(a.value)||0)||collator.compare(labels[a.value],labels[b.value]))
  if(rest.some((b,i)=>buttons[i+1]!==b))roles.append(...rest)
  for(const key of ['pay','remote']){
    const count=counts[key].get(true)||0
    $(key).labels[0].querySelector('.qty').textContent=count?num(count):''
    $(key).labels[0].style.order=-count
  }
  $('total').textContent=counts.saved.get(true)?num(counts.saved.get(true)):''
}
function enhance(keys){
  if(!jq?.fn.select2)return
  for(const key of keys){
    const el=$(key),label=el.labels[0].textContent
    const config={
      width:'100%',dir:'rtl',theme:'iran',minimumResultsForSearch:['floor','sort'].includes(key)?Infinity:0,
      language:{noResults:()=> 'نتیجه‌ای پیدا نشد',removeAllItems:()=> 'حذف انتخاب',search:()=> 'جست‌وجو'},
      matcher:(p,item)=>!p.term||JobSearch.matches(item.text,p.term)?item:null,
      templateResult:item=>{
        if(item.element?.hidden)return null
        if(!item.id||!Number(item.element?.dataset.count))return item.text
        const line=add(document.createDocumentFragment(),'div','','choice')
        add(line,'bdi',item.text)
        add(line,'span',num(Number(item.element.dataset.count)))
        return jq(line)
      }
    }
    if(key!=='sort')Object.assign(config,{placeholder:el.options[0].text,allowClear:true,templateSelection:config.templateResult})
    jq(el).select2(config).on('change',()=>render()).on('select2:open',()=>{
      const input=document.querySelector('.select2-container--open .select2-search__field')
      if(input){
        input.placeholder='جست‌وجوی '+label
        input.setAttribute('aria-label',input.placeholder)
        input.focus()
      }
    })
    el.nextElementSibling.querySelector('.select2-selection').setAttribute('aria-label',label)
  }
}
function chips(){
  const target=$('activeFilters')
  target.replaceChildren()
  for(const [k,v] of extraFilters){const chip=add(target,'button',extraKeys[k]+': '+(k==='salaryStatus'?(v==='unknown'?'اعلام نشده':'اعلام شده'):k.endsWith('Day')&&v!=='unknown'?date(v+'T12:00:00Z'):v)+' ×');chip.onclick=()=>{extraFilters.delete(k);render()}}
  for(const k of [...pickerKeys,'pay','remote']){
    const el=$(k),check=el.type==='checkbox'
    if(check?!el.checked:!el.value)continue
    const value=check?el.labels[0].querySelector('.caption').textContent:el.selectedOptions[0].text
    const chip=add(target,'button',value+' ×')
    chip.setAttribute('aria-label','حذف '+value)
    chip.onclick=()=>{if(check)el.checked=false;else el.value='';sync(k);render()}
  }
}
let jobs=[],active='',only=false,marks=new Set()
const comparison=new Set()
let mySkills=new Set()
try{mySkills=new Set(JSON.parse(localStorage.getItem('itj.skills')||'[]'))}catch{}
if(new URLSearchParams(location.search).has('skills'))mySkills=new Set(new URLSearchParams(location.search).get('skills').split(',').filter(Boolean))
let applications={}
try{applications=JSON.parse(localStorage.getItem('itj.applications')||'{}')||{}}catch{}
function showComparison(){
  const d=document.createElement('dialog')
  d.className='job-compare compare-v2'
  d.setAttribute('aria-label','مقایسه فرصت‌های شغلی')
  const head=add(d,'header','','compare-head')
  add(head,'h2','مقایسه فرصت‌ها')
  const close=add(head,'button','×');close.type='button';close.setAttribute('aria-label','بستن');close.onclick=()=>d.close()
  const content=add(d,'div','','compare-content')
  function refresh(){
    content.replaceChildren()
    const selected=jobs.filter(j=>comparison.has(j.id))
    if(!selected.length){add(content,'p','آگهی‌ای انتخاب نشده است.');return}
    const table=add(content,'table','','compare-table')
    const tr=add(add(table,'thead'),'tr');add(tr,'th','معیار')
    for(const j of selected){
      const th=add(tr,'th');link(th,{url:'jobs/'+j.id+'/'},j.title)
      const remove=add(th,'button','حذف','compare-remove');remove.type='button';remove.onclick=()=>{comparison.delete(j.id);refresh();render()}
    }
    const body=add(table,'tbody')
    for(const [label,get] of [['شرکت',j=>j.company],['حقوق',j=>j.salary?.raw],['شهر',j=>j.location],['شیوه کار',j=>j.mode],['سطح',j=>j.level],['مهارت‌ها',j=>j.primary],['کامل بودن اطلاعات',j=>num(completeness(j))+' از ۶']]){
      const row=add(body,'tr');add(row,'th',label)
      for(const j of selected){const cell=add(row,'td'),v=get(j);if(Array.isArray(v)){for(const s of v)add(cell,'span',s,'mini-badge');if(!v.length)cell.textContent='—'}else cell.textContent=v||'—'}
    }
  }
  refresh()
  document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal()
}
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
  const destination=new URL(j.url,root)
  if(destination.origin!==root.origin){
    destination.searchParams.set('utm_source','irantechjobs')
    destination.searchParams.set('utm_medium','referral')
    destination.searchParams.set('utm_campaign','sources')
  }
  a.href=destination
  if(!j.url.startsWith('jobs/'))a.target='_blank'
  a.rel='noopener noreferrer'
  a.dir='auto'
}
function completeness(j){
  return [!!j.salary?.raw,!!j.posted,!!j.primary?.length,!!j.level,!!j.mode,!!j.expires].filter(Boolean).length
}
function render(keep=false){
  if(keep!==true)page=1
  const q=$('q').value.trim(),intent=JobSearch.intent(q),commands=intent.rest.split(/\s+/).filter(t=>/^(?:remote|salary:\d+\+?|-\S+)$/i.test(t)),terms=JobSearch.words(intent.rest.split(/\s+/).filter(t=>!commands.includes(t)).join(' ')),company=$('company').value,city=$('city').value,source=$('source').value
  $('saved').setAttribute('aria-pressed',only)
  const pay=$('pay').checked,remote=$('remote').checked,sort=$('sort').value
  const tech=$('tech').value,level=$('level').value,floor=$('floor').value
  chips()
  const enabled=[company,tech,pay,remote,city,source,level,floor].filter(Boolean).length+Number(mySkills.size>0)+extraFilters.size
  $('applied').textContent=enabled?num(enabled):''
  $('reset').hidden=!(enabled||sort!=='recent'||q||active||only)
  const params=new URLSearchParams(extraFilters)
  for(const key of filters){
    const el=$(key)
    const value=el.type==='checkbox'?(el.checked?'1':''):el.value
    if(value&&value!=='recent')params.set(key,value)
  }
  if(active)params.set('role',active)
  if(mySkills.size)params.set('skills',[...mySkills].join(','))
  if(only)params.set('saved','1')


  $('reset').style.display=$('reset').hidden?'none':'flex'
  const floors=Array.from($('floor').options,o=>o.value).filter(Boolean)
  const {ranked,counts}=JobSearch.facets(jobs,
    {company,companyGroup:j=>topCompanies.has(j.company)?j.company:otherCompany,tech,city,level,floor,source,role:active,pay,remote,saved:only,marks},
    floors,j=>{
      if(!intent.test(j)||!JobSearch.extraMatches(j,extraFilters))return 0
      if(mySkills.size&&!(j.primary||[]).some(s=>mySkills.has(s)))return 0
      for(const command of commands){
        if(command.toLowerCase()==='remote'&&!j.remote&&j.mode!=='ترکیبی')return 0
        if(/^salary:/i.test(command)&&!(j.salary?.minToman>=Number(command.slice(7).replace('+',''))*1e6))return 0
        if(command.startsWith('-')&&JobSearch.score(index.get(j),JobSearch.words(command.slice(1))))return 0
      }
      return workerQuery===q&&workerScores?workerScores.get(j):JobSearch.score(index.get(j),terms)
    })
  let commandBar=$('search-commands')
  if(!commandBar){commandBar=add(document.createDocumentFragment(),'div','','tags');commandBar.id='search-commands';$('results').before(commandBar)}
  commandBar.replaceChildren();for(const command of [...intent.labels,...commands])add(commandBar,'span',command,'mini-badge')
  showCounts(counts)
  $('sort').options[0].text=terms.length?'مرتبط‌ترین‌ها':'جدیدترین‌ها'
  sync('sort')
  const fit=j=>{const skills=[...new Set(j.primary||[])];return skills.length?skills.filter(s=>mySkills.has(s)).length/skills.length:0}
  ranked.sort((a,b)=>(sort==='match'&&mySkills.size?fit(b.j)-fit(a.j):0)||(sort==='quality'?completeness(b.j)-completeness(a.j)||Date.parse(b.j.seen)-Date.parse(a.j.seen):0)||(sort==='salary'?(b.j.salary?.minToman||0)-(a.j.salary?.minToman||0):0)||b.score-a.score)
  const rows=ranked.map(entry=>entry.j)
  $('count').textContent=num(rows.length)+' فرصت شغلی'+(only?' نشان‌شده':'')
  let summary=$('salary-summary')
  if(!summary){
    summary=add(document.createDocumentFragment(),'aside','','salary-insight')
    summary.id='salary-summary'
    summary.style.cssText='box-sizing:border-box;padding:12px 14px;margin:12px 0 16px;border:1px solid #d5e8e3;border-inline-start:3px solid #218d79;border-radius:12px;background:#f4faf8;color:#234b45;line-height:1.6'
    summary.setAttribute('aria-live','polite')
    $('results').before(summary)
  }
  summary.replaceChildren()
  const groups=new Map()
  if(active)for(const j of rows){
    const s=j.salary
    if(!s)continue
    const bounds=[s.minToman,s.maxToman].filter(v=>Number.isFinite(v)&&v>0)
    if(!bounds.length)continue
    const key=!s.period||/^(unknown|unspecified|نامشخص|none)$/i.test(String(s.period).trim())?'نامشخص':s.period
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(bounds)
  }
  const disclosed=[...groups.values()].reduce((n,g)=>n+g.length,0)
  summary.hidden=!active||!disclosed
  if(!summary.hidden){
    const heading=add(summary,'div','','salary-insight-head')
    heading.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:13px;margin-bottom:4px'
    add(heading,'strong','حقوق · '+labels[active])
    add(heading,'span',num(disclosed)+' از '+num(rows.length)+' آگهی','salary-coverage')
    const fmt=v=>(v/1e6).toLocaleString('fa-IR',{maximumFractionDigits:2})
    for(const [period,group] of groups){
      const values=group.flat(),lo=Math.min(...values),hi=Math.max(...values)
      const line=add(summary,'div','','salary-insight-line')
      line.style.cssText='display:flex;align-items:baseline;gap:8px;flex-wrap:wrap'
      add(line,'b',fmt(lo)+(lo===hi?'':' تا '+fmt(hi))).style.cssText='font-size:21px;font-weight:800;color:#08776b'
      add(line,'span','میلیون تومان'+(period==='نامشخص'?'':' · '+period)+(groups.size>1?' · '+num(group.length)+' آگهی':''))
    }
    const detail=add(summary,'details','','salary-insight-detail')
    detail.style.cssText='font-size:11px;color:#536e68;margin-top:4px'
    add(detail,'summary','درباره این بازه')
    add(detail,'small','فقط مبالغ اعلام‌شده در نتایج فعلی؛ نه برآورد حقوق بازار. سقف‌های نامشخص تخمین زده نشده‌اند.'+(groups.has('نامشخص')?' دوره پرداخت برخی آگهی‌ها مشخص نیست.':''))
  }
  let skillPanel=$('skill-match')
  if(!skillPanel){
    skillPanel=add(document.createDocumentFragment(),'details','','skill-match')
    skillPanel.id='skill-match'
    $('refine').append(skillPanel)
    const heading=add(skillPanel,'summary','مهارت‌های من')
    const body=add(skillPanel,'div','','skill-picker-body')
    const selected=add(body,'div','','skill-selected')
    const search=add(body,'input','','skill-search')
    search.type='search';search.placeholder='جست‌وجوی مهارت…';search.setAttribute('aria-label','جست‌وجوی مهارت');search.autocomplete='off'
    const choices=add(body,'div','','skill-suggestions')
    const available=[...new Set(jobs.flatMap(j=>j.primary||[]))].sort()
    const save=()=>{try{localStorage.setItem('itj.skills',JSON.stringify([...mySkills]))}catch{};refresh();render(true)}
    function refresh(){
      heading.textContent='فیلتر مهارت‌های من'+(mySkills.size?' · '+num(mySkills.size):'')
      selected.replaceChildren()
      for(const skill of mySkills){
        const chip=add(selected,'button',skill+' ×','skill-chip');chip.type='button';chip.setAttribute('aria-label','حذف '+skill)
        chip.onclick=()=>{mySkills.delete(skill);save();search.focus()}
      }
      choices.replaceChildren()
      const q=search.value.trim().toLowerCase()
      if(!q)return
      const matches=available.filter(s=>!mySkills.has(s)&&s.toLowerCase().includes(q)).slice(0,8)
      for(const skill of matches){
        const button=add(choices,'button','+ '+skill);button.type='button'
        button.onclick=()=>{mySkills.add(skill);search.value='';save();search.focus()}
      }
      if(!matches.length)add(choices,'small','مهارتی پیدا نشد')
    }
    skillPanel.addEventListener('skills-reset',refresh)
    search.oninput=refresh
    refresh()
  }
  const tools=$('job-tools')
  if(!tools.parentElement.matches('dialog')){const menu=add(document.body,'dialog','','export-menu export-dialog');menu.id='export-dialog';menu.setAttribute('aria-labelledby','export-title');const header=add(menu,'div','','export-dialog-head');const title=add(header,'h2','ذخیره و دریافت نتایج');title.id='export-title';const close=add(header,'button','×');close.type='button';close.setAttribute('aria-label','بستن');close.onclick=()=>menu.close();menu.append(tools);const trigger=add($('results'),'button','ذخیره و دریافت','','');trigger.id='export-trigger';trigger.type='button';trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',menu.id);trigger.onclick=()=>menu.showModal();menu.addEventListener('close',()=>trigger.focus());menu.addEventListener('click',e=>{if(e.target===menu){const b=menu.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)menu.close()}})}
  let snapshot=$('export-snapshot');if(!snapshot){snapshot=add(tools,'button','JSON / AI');snapshot.id='export-snapshot'}
  snapshot.onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1,generatedAt:new Date().toISOString(),filters:Object.fromEntries(params),count:rows.length,jobs:rows},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
  let rss=$('export-rss');if(!rss){rss=add(tools,'button','RSS نتایج');rss.id='export-rss'}
  rss.onclick=()=>{const xml=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');const body='<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Iran Tech Jobs filtered snapshot</title><link>'+xml(location.href)+'</link><description>Filtered snapshot</description>'+rows.map(j=>'<item><title>'+xml(j.title)+'</title><link>'+xml(new URL('jobs/'+j.id+'/',root).href)+'</link><guid>'+xml(j.id)+'</guid><description>'+xml([j.company,j.location,j.salary?.raw].filter(Boolean).join(' · '))+'</description></item>').join('')+'</channel></rss>';const u=URL.createObjectURL(new Blob([body],{type:'text/xml;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
  let md=$('export-md');if(!md){md=add(tools,'button','Markdown');md.id='export-md'}
  md.onclick=()=>{const clean=s=>String(s??'').replace(/[\r\n]+/g,' ').replace(/[<>]/g,'');const content=['# Iran Tech Jobs','', 'Generated: '+new Date().toISOString(),'Filters: '+params.toString(),'Count: '+rows.length,'',...rows.flatMap(j=>['## '+clean(j.title),clean([j.company,j.location,j.salary?.raw,j.level,j.mode].filter(Boolean).join(' · ')),'Skills: '+clean((j.primary||[]).join(', ')),new URL('jobs/'+j.id+'/',root).href,''])].join('\n');const u=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
  const csv=$('export-jobs'),save=$('save-filter'),restore=$('restore-filter'),compare=$('compare-jobs')
  tools.hidden=false
  csv.disabled=!rows.length
  csv.onclick=()=>{
    const cell=v=>{let s=String(v??'');if(/^\s*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
    const content=[['عنوان','شرکت','شهر','حقوق','لینک'],...rows.map(j=>[j.title,j.company,j.location,j.salary?.raw,j.url])].map(r=>r.map(cell).join(',')).join('\r\n')
    const url=URL.createObjectURL(new Blob(['\uFEFF',content],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='iran-tech-jobs.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  save.onclick=()=>{try{localStorage.setItem('itj.filter',params.toString());restore.hidden=false;$('tool-status').textContent='فیلتر ذخیره شد'}catch{$('tool-status').textContent='ذخیره ناموفق'}}
  try{restore.hidden=localStorage.getItem('itj.filter')===null}catch{restore.hidden=true}
  restore.onclick=()=>{try{const p=localStorage.getItem('itj.filter');if(p!==null){const u=new URL(root);u.search=p;location.href=u}}catch{}}
  compare.hidden=!comparison.size
  compare.textContent='مقایسه '+num(comparison.size)
  compare.onclick=()=>showComparison()

  let feed=$('personal-feed')
  if(!feed){
    feed=add($('job-tools'),'button','ذخیره فید شخصی');feed.id='personal-feed'
    const open=add($('job-tools'),'button','فید من');open.id='open-feed'
    const clear=add($('job-tools'),'button','حذف فید');clear.id='clear-feed'
    const refresh=()=>{let saved=false;try{saved=localStorage.getItem('itj.feed')!==null}catch{};feed.textContent=saved?'به‌روزرسانی فید با فیلترهای فعلی':'ذخیره فید شخصی';open.hidden=clear.hidden=!saved}
    feed.onclick=()=>{try{localStorage.setItem('itj.feed',new URLSearchParams(location.search).toString());refresh();$('tool-status').textContent='فید ذخیره شد'}catch{$('tool-status').textContent='ذخیره ناموفق'}}
    open.onclick=()=>{try{const p=localStorage.getItem('itj.feed');if(p!==null){const u=new URL(root);u.search=p;location.href=u}}catch{}}
    clear.onclick=()=>{try{localStorage.removeItem('itj.feed');refresh();$('tool-status').textContent='فید حذف شد'}catch{}}
    refresh()
  }
  if(!tools.querySelector('.export-group')){
    const groups=[['دانلود نتایج',['export-jobs','export-snapshot','export-rss','export-md']],['فیلترهای ذخیره‌شده',['save-filter','restore-filter']],['فید شخصی',['personal-feed','open-feed','clear-feed']],['مقایسه',['compare-jobs']]]
    for(const [label,ids] of groups){const group=add(tools,'div','','export-group');add(group,'div',label,'export-group-label');const actions=add(group,'div','','export-actions');for(const id of ids){const el=$(id);if(el)actions.append(el)}}
    tools.append($('tool-status'))
  }
  $('list').replaceChildren()
  if(!rows.length)add($('list'),'p',jobs.length?'آگهی مطابق این فیلترها پیدا نشد.':'فعلاً آگهی تازه‌ای در دسترس نیست. وضعیت منابع را بررسی کنید.')
  const total=Math.ceil(rows.length/pageSize)
  page=Math.max(1,Math.min(page,total||1))
  const url=pageURL(page,params)
  if(location.hash==='#results')url.hash='results'
  if(location.pathname!==url.pathname||location.search!==url.search)history.replaceState(null,'',url)
  pager(total,params)
  for(const j of rows.slice((page-1)*pageSize,page*pageSize)){
    const row=add($('list'),'article','','job-card-v2')
    row.onclick=e=>{if(!e.target.closest('button,a,select,details,summary')&&!getSelection().toString())row.querySelector('.open').click()}
    const icon=add(row,'div','','badge '+j.type)
    icon.innerHTML=jobIcon(j)
    icon.dir='ltr'
    icon.setAttribute('aria-hidden','true')
    const info=add(row,'div','','info')
    const detail={url:'jobs/'+j.id+'/'}
    link(info,detail,j.title)
    const meta=add(info,'div','','meta')
    if(j.company)add(meta,'span',j.company,'job-company')
    for(const t of [j.location,j.mode,j.level,j.contract])if(t)add(meta,'span',t)
    const tags=add(info,'div','','tags')
    const salary=add(tags,'span','','job-salary')
    if(j.salary?.raw)add(salary,'span',j.salary.raw.replace(/Million Toman/i,'میلیون تومان').replace(/and more/i,'و بیشتر').replace(/\d/g,n=>num(+n)),'pay')
    else salary.remove()
    add(tags,'span',labels[j.type]||j.type,'mini-badge context-badge')
    for(const skill of (j.primary||[]).slice(0,4))add(tags,'span',skill,'mini-badge tech-badge')
    const completenessFields=[j.salary?.raw,j.posted,j.primary?.length,j.level,j.mode,j.expires]
    const completeness=completenessFields.filter(Boolean).length
    const completenessBar=add(info,'div','','card-completeness')
    add(completenessBar,'span','کامل بودن اطلاعات','card-completeness-label')
    add(completenessBar,'b',num(completeness)+' از ۶','card-completeness-value')
    const completenessTrack=add(completenessBar,'span','','card-completeness-track')
    completenessTrack.setAttribute('role','img')
    completenessTrack.setAttribute('aria-label','کامل بودن اطلاعات: '+num(completeness)+' از ۶')
    add(completenessTrack,'i','','').style.width=(completeness/6*100)+'%'
    const required=[...new Set(j.primary||[])]
    if(mySkills.size&&required.length){
      const matched=required.filter(s=>mySkills.has(s)),missing=required.filter(s=>!mySkills.has(s))
      const fit=add(info,'div','','skill-fit')
      add(fit,'b',num(Math.round(matched.length*100/required.length))+'٪ تطابق مهارت')
      if(missing.length)fit.title='مهارت‌های دیگر: '+missing.join('، ')
    }
    const changes=add(row,'div','','job-changes card-status')
    const copies=j.company?(duplicateIndex.get(duplicateKey(j))||[]).filter(x=>x.source!==j.source):[]
    if(copies.length){
      const sources=add(info,'details','','job-quality')
      add(sources,'summary','آگهی مشابه در '+num(new Set(copies.map(x=>x.source)).size)+' منبع دیگر')
      add(sources,'p','عنوان، شرکت و شهر یکسان؛ ممکن است فرصت‌های مستقل باشند.')
      for(const x of copies){
        const line=add(sources,'div','','duplicate-source')
        link(line,{url:root.href+'jobs/'+x.id+'/'},names[x.source])
        add(line,'span',' · '+(x.salary?.raw||'حقوق اعلام نشده')+' · '+(x.mode||'شیوه کار نامشخص'))
      }
    }
    const age=Date.now()-Date.parse(j.first)
    if(age>=0&&age<86400000){const fresh=add(meta,'span','','fresh-dot');fresh.title='تازه مشاهده شده؛ اولین مشاهده در ۲۴ ساعت اخیر';fresh.setAttribute('role','img');fresh.setAttribute('aria-label',fresh.title)}
    
    const remaining=Date.parse(j.expires)-Date.now()
    if(remaining>0&&remaining<=3*86400000)add(changes,'span','نزدیک انقضا')
    if(!changes.children.length)changes.remove()
    const footer=add(row,'div','','card-footer')
    const facts=add(footer,'div','','card-facts')
    for(const [ok,label,path] of [[j.salary?.raw,'حقوق','M3 6h18v12H3z M12 9v6 M9 12h6'],[j.posted,'تاریخ انتشار','M4 5h16v15H4z M4 9h16 M8 3v4 M16 3v4'],[j.primary?.length,'مهارت‌ها','M8 6l-6 6 6 6 M16 6l6 6-6 6'],[j.level,'سطح شغلی','M5 19v-5 M12 19V9 M19 19V4'],[j.mode,'شیوه همکاری','M3 5h18v12H3z M8 21h8 M12 17v4'],[j.expires,'مهلت درخواست','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2']]){
      const fact=add(facts,'span','','card-fact '+(ok?'known':'unknown'))
      const labelText=label+'؛ '+(ok?'اعلام شده':'اعلام نشده')
      fact.title=labelText
      fact.setAttribute('aria-label',labelText)
      fact.setAttribute('role','img')
      fact.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg><span class="fact-text">'+label+'</span><i aria-hidden="true">'+(ok?'✓':'–')+'</i>'
    }
    const quality=add(footer,'details','','job-quality card-management')
    add(quality,'summary','جزئیات و مدیریت آگهی')

    quality.onclick=e=>e.stopPropagation()
    const actions=add(quality,'div','','job-tools')
    const compareButton=add(actions,'button',comparison.has(j.id)?'✓ مقایسه':'+ مقایسه')
    compareButton.setAttribute('aria-pressed',comparison.has(j.id))
    compareButton.onclick=()=>{if(comparison.has(j.id))comparison.delete(j.id);else if(comparison.size<4)comparison.add(j.id);else{showComparison();return}render(true)}
    const status=add(actions,'select')
    status.setAttribute('aria-label','وضعیت درخواست '+j.title)
    for(const [v,t] of [['','وضعیت درخواست'],['applied','رزومه ارسال شد'],['interview','مصاحبه'],['rejected','رد شده'],['offer','پیشنهاد همکاری']])status.add(new Option(t,v))
    status.value=applications[j.id]||''
    status.onclick=e=>e.stopPropagation()
    status.onchange=()=>{if(status.value)applications[j.id]=status.value;else delete applications[j.id];try{localStorage.setItem('itj.applications',JSON.stringify(applications))}catch{}}
    const sourceInfo=add(footer,'small','','card-source')
    add(sourceInfo,'span',names[j.source],'card-source-name')
    add(sourceInfo,'time',j.posted?'انتشار '+date(j.posted):j.estimatedPosted?'انتشار تقریبی '+date(j.estimatedPosted):'مشاهده '+date(j.seen)).dateTime=j.posted||j.estimatedPosted||j.seen
    link(row,detail,'مشاهده جزئیات ←','open')
    row.querySelector('.open').setAttribute('aria-label','مشاهده جزئیات '+j.title)
    const b=add(row,'button','','mark')
    b.append($('saved').firstElementChild.cloneNode(true))
    b.setAttribute('aria-label','نشان کردن '+j.title)
    b.setAttribute('aria-pressed',marks.has(j.url))
    b.onclick=()=>{
      if(marks.has(j.url))marks.delete(j.url)
      else marks.add(j.url)
      try{localStorage.setItem('itj.marks',JSON.stringify([...marks]))}catch{}
      render(true)
    }
  }
}
const duplicateIndex=new Map()
function duplicateKey(j){
 const norm=v=>String(v??'').normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ').trim().toLowerCase()
 const company=norm(j.company),title=norm(j.title),rawCity=norm(j.location)
 const cities={tehran:'تهران',shiraz:'شیراز',isfahan:'اصفهان',esfahan:'اصفهان',mashhad:'مشهد',tabriz:'تبریز',karaj:'کرج'}
 const city=Object.hasOwn(cities,rawCity)?cities[rawCity]:rawCity
 return company&&title&&city?JSON.stringify([company,city,title]):null
}
async function start(){
  const response=await fetch(new URL('jobs.json?v='+(document.body.dataset.build||'current'),root),{cache:'default'})
  if(!response.ok)throw new Error('Jobs HTTP '+response.status)
  const data=await response.json()
  jobs=data.jobs.filter(j=>{
    const u=new URL(j.url)
    return u.protocol==='https:'&&u.hostname.replace(/^www\./,'')===domains[j.source]&&labels[j.type]&&Date.now()-Date.parse(j.seen)<7*86400000&&(!j.expires||Date.parse(j.expires)>Date.now())
  })
  for(const job of jobs){index.set(job,JobSearch.index(job));const k=duplicateKey(job);if(k){if(!duplicateIndex.has(k))duplicateIndex.set(k,[]);duplicateIndex.get(k).push(job)}}
  try{searchWorker=new Worker(new URL('search-worker.js?v='+(document.body.dataset.build||'current'),root));searchWorker.onmessage=e=>{if(e.data.id!==workerRequest)return;workerScores=new Map(jobs.map((j,i)=>[j,e.data.scores[i]]));workerQuery=$('q').value.trim();render()};searchWorker.onerror=()=>{searchWorker.terminate();searchWorker=null;render()};searchWorker.postMessage({type:'init',jobs})}catch{}
  const overview=$('home-overview')||add(document.createDocumentFragment(),'div','','market-kpis home-kpis')
  overview.replaceChildren();overview.removeAttribute('aria-busy')
  for(const [label,value] of [['فرصت فعال',jobs.length],['شرکت فعال',new Set(jobs.map(j=>j.company).filter(Boolean)).size],['حقوق اعلام‌شده',jobs.filter(j=>j.salary?.raw).length],['دورکاری یا ترکیبی',jobs.filter(j=>j.remote||j.mode==='ترکیبی').length]]){const item=add(overview,'div');add(item,'b',num(value));add(item,'span',label)}
  if(!overview.isConnected)document.querySelector('.panel').before(overview)
  const companyCounts=new Map()
  for(const j of jobs)if(j.company)companyCounts.set(j.company,(companyCounts.get(j.company)||0)+1)
  topCompanies=new Set([...companyCounts].sort((a,b)=>b[1]-a[1]||collator.compare(a[0],b[0])).slice(0,15).map(([name])=>name))
  for(const company of topCompanies)$('company').add(new Option(company,company))
  if(jobs.some(j=>!topCompanies.has(j.company)))$('company').add(new Option('سایر',otherCompany))
  $('updated').textContent=date(data.now,true)
  $('updated').dateTime=data.now
  for(const [key,name] of Object.entries(names)){
    const s=data.status[key]
    const line=add($('sources'),'div')
    link(line,{url:searches[key]},name+' ↖')
    line.className='source-status-row'
    const h=data.sourceHistory?.[key]||{}
    const error=h.lastError||(s?.reason?{at:data.now,reason:s.reason}:null)
    const reason={'429':'محدودیت درخواست','403':'عدم دسترسی','401':'نیاز به ورود','999':'محدودیت دسترسی',challenge:'بررسی امنیتی',timeout:'پایان مهلت',partial:'دریافت ناقص',network:'خطای شبکه','404':'صفحه یافت نشد',empty:'بدون نتیجه',incomplete:'دریافت ناتمام'}
    const fmt=t=>t?new Date(t).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'—'
    add(line,'span','آخرین دریافت: '+fmt(h.lastUpdate||(s?.count?data.now:null)),'source-last-update')
    if(s?.planned) add(line,'span',`پوشش صفحات: ${s.pages}/${s.planned} · ${s.count} آگهی`,'source-last-update')
    add(line,'span','آخرین خطا: '+(error?((reason[error.reason]||error.reason)+' · '+fmt(error.at)):'—'),'source-last-error')
    $('source').add(new Option(name,key))
  }
  for(const c of [...new Set(jobs.map(j=>j.location))].sort())$('city').add(new Option(c,c))
  $('roles').replaceChildren();$('roles').removeAttribute('aria-busy')
  for(const [key,title] of Object.entries({'':'همه فرصت‌ها',...labels})){
    const b=add($('roles'),'button',title)
    add(b,'span','','qty')
    b.value=key
    b.onclick=()=>{active=key;render()}
  }
  for(const v of [...new Set(jobs.flatMap(j=>j.primary||[]))].sort())$('tech').add(new Option(v,v))
  for(const v of [...new Set(jobs.map(j=>j.level).filter(Boolean))])$('level').add(new Option(v,v))
  const params=new URLSearchParams(location.search)
  for(const key of filters){
    const el=$(key)
    if(!params.has(key))continue
    if(el.type==='checkbox')el.checked=params.get(key)==='1'
    else if(key==='company'&&companyCounts.has(params.get(key))&&!topCompanies.has(params.get(key)))el.value=otherCompany
    else if(key==='q'||[...el.options].some(o=>o.value===params.get(key)))el.value=params.get(key)
  }
  active=Object.hasOwn(labels,params.get('role'))?params.get('role'):''
  only=params.has('saved')
  function expand(show){
    $('refine').hidden=!show
    chips()
    $('toggle').setAttribute('aria-expanded',show)
  }
  expand(matchMedia('(min-width: 1000px)').matches)
  // Render native controls first; enhance after the initial paint.
  $('toggle').onclick=()=>expand($('refine').hidden)
  for(const key of [...pickerKeys,'sort'])$(key).onchange=render
  $('saved').onclick=()=>{only=!only;render()}
  $('pay').onchange=$('remote').onchange=render
  let searchTimer
  $('q').oninput=()=>{clearTimeout(searchTimer);workerRequest++;workerScores=null;searchTimer=setTimeout(()=>backgroundSearch($('q').value.trim()),150)}
  $('reset').onclick=()=>{
    for(const k of [...extraFilters.keys()])extraFilters.delete(k)
    mySkills.clear();try{localStorage.removeItem('itj.skills')}catch{}
    $('skill-match')?.dispatchEvent(new Event('skills-reset'))
    for(const key of filters){
      const el=$(key)
      if(el.type==='checkbox')el.checked=false
      else el.value=key==='sort'?'recent':''
      if(el.tagName==='SELECT')sync(key)
    }
    active=''
    only=false
    render()
  }
  render(true)
  // Keep native controls usable until the user requests advanced filters.
  let enhanced=false
  const enhanceOnDemand=()=>{
    if(enhanced||!jq?.fn.select2)return
    enhanced=true
    for(const key of pickerKeys)$(key).onchange=null
    enhance(pickerKeys)
  }
  if(jq?.fn.select2){$('sort').onchange=null;enhance(['sort'])}
  $('toggle').addEventListener('click',enhanceOnDemand,{once:true})
  if(!$('refine').hidden)requestAnimationFrame(enhanceOnDemand)
  $('list').removeAttribute('aria-busy');document.body.classList.remove('is-loading')
  if(location.hash==='#results')$('results').scrollIntoView()
}
function countdown(){
  if(document.body.dataset.period==='0'){$('timer').textContent='طبق برنامهٔ گیت‌هاب';return}
  const now=Date.now(),period=Number(document.body.dataset.period||360)*60000,offset=Number(document.body.dataset.offset||17)*60000
  const next=(Math.floor((now-offset)/period)+1)*period+offset
  const left=Math.ceil((next-now)/1000)
  $('timer').textContent=[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>num(n).padStart(2,'۰')).join(':')
  $('timer').title='زمان برنامه‌ریزی‌شده '+date(next,true)
}
countdown()
setInterval(countdown,1000)
start().catch(e=>{console.error(e);document.body.classList.remove('is-loading');$('list').removeAttribute('aria-busy');$('list').textContent='دریافت آگهی‌ها ناموفق بود. صفحه را دوباره بارگذاری کنید.'})
window.addEventListener('pageshow',e=>{
  if(e.persisted){
    try{marks=new Set(JSON.parse(localStorage.getItem('itj.marks')||'[]'))}catch{}
    render(true)
  }
})
