const digits=s=>s.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
function salary(text){
  const s=digits(text).replace(/[٬,](?=\d{3})/g,'').replace(/٫/g,'.')
  const m=s.match(/(بیش از|از|تا|حداکثر|حداقل|over|up to|from|more than)?\s*(\d+(?:\.\d+)?)\s*(?:(?:تا|to|[-–—])\s*(\d+(?:\.\d+)?)\s*)?(میلیون|million)?\s*(تومان|تومن|ریال|tomans?|irr|rials?)(?:\s*(and more|and above|به بالا|و بیشتر|و بالاتر|\+))?(?:\s*(در ماه|ماهانه|ساعتی|سالانه|per month|per hour|per year))?/i)
  if(!m)return null
  const factor=(m[4]?1e6:1)*(/ریال|irr|rial/i.test(m[5])?0.1:1)
  const low=Math.round(+m[2]*factor),high=m[3]?Math.round(+m[3]*factor):null
  if(!low||high&&high<low||!Number.isSafeInteger(low)||high&&!Number.isSafeInteger(high))return null
  const upper=!high&&/تا|حداکثر|up to/i.test(m[1])
  return {raw:m[0].trim(),minToman:upper?null:low,maxToman:upper?low:high||(!m[1]&&!m[6]?low:null),period:m[7]||null}
}
const {rank}=require('./taxonomy.cjs')
function fields(title,lines,city){
  const text=lines.join(' ')
  const mode=/hybrid|ترکیبی|هیبرید/i.test(text)?'ترکیبی':/امکان دورکاری/.test(text)?'امکان دورکاری':/remote|دور\s*کاری/i.test(text)?'دورکاری':/on[_ -]?site|حضوری/i.test(text)?'حضوری':null
  const level=[['کارآموز',/کارآموز|\bintern/i],['ارشد',/ارشد|senior|\bsr\b/i],['جونیور',/جونیور|junior|\bjr\b/i],['میانی',/mid[ -]?level|میانی/i],['راهبر',/lead|سرپرست/i]].find(([,re])=>re.test(title))?.[0]
  return {salary:salary(text),mode,level:level||null,...rank(title),
    district:lines.find(x=>city&&x.startsWith(city)&&x.includes('،'))?.split('،')[1]?.trim().slice(0,55)||null,
    contract:text.match(/تمام[ ‌-]?وقت|پاره[ ‌-]?وقت|پروژه‌ای|full[ -]?time|part[ -]?time|freelance/i)?.[0]||null,
    age:lines.find(l=>l.length<45&&/پیش$|^امروز|^دیروز|ago$|^today|^yesterday|less than/i.test(l))||null,
    tags:['فوری','کارفرمای پاسخگو','امریه','Responsible Employer','Amrie'].filter(t=>text.includes(t))}
}
function id(j){
  const parts=new URL(j.url).pathname.split('/').filter(Boolean)
  const key=j.source==='telegram'?parts.join('-'):j.source==='jobinja'?parts[3]:j.source==='jobvision'?parts[1]:parts.at(-1).split('-').at(-1)
  if(!/^[\w-]+$/.test(key)||!key)throw Error('Invalid job ID')
  return j.source+'-'+key
}
// Browser context. Keep only facts supplied by the listing, never contact information.
function detail(){
  const nodes=[]
  for(const s of document.querySelectorAll('script[type="application/ld+json"]')){
    try{const x=JSON.parse(s.textContent);nodes.push(...[x].flatMap(o=>o?.['@graph']||o))}catch{}
  }
  const j=nodes.find(x=>x?.['@type']==='JobPosting')||{}
  const plain=v=>new DOMParser().parseFromString(String(v||''),'text/html').body.textContent.replace(/\s+/g,' ').trim()
  const date=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\d/.test(v)&&Number.isFinite(Date.parse(v))?v:null
  const d=plain(j.description)
  const summary=String(j.description||'').replace(/<\/(?:li|div|p)>|<br\s*\/?>/gi,'\n').split(/\n+/).map(plain)
    .filter(x=>x.length>35&&!/@|https?:|www\.|[۰-۹0-9]{7,}/i.test(x)).slice(0,3).join(' ')
    .split(/\s+/).slice(0,65).join(' ')
  return {summary,posted:date(j.datePosted)||date(document.querySelector('time[itemprop="datePosted"]')?.dateTime),expires:date(j.validThrough),employment:plain(j.employmentType).slice(0,55),
    requirements:plain(j.experienceRequirements?.monthsOfExperience?j.experienceRequirements.monthsOfExperience+' ماه':j.experienceRequirements?.description||'').slice(0,100),
    text:d||document.body.innerText.slice(0,5000),structured:!!j.title,
    benefits:plain(j.jobBenefits).slice(0,700),
    industry:typeof j.industry==='string'?plain(j.industry).slice(0,90):'',
    education:typeof j.educationRequirements==='string'?plain(j.educationRequirements).slice(0,80):''}
}
async function enrich(browser,jobs,prior,now){
  const page=await browser.newPage()
  const deadline=Date.now()+14*60000
  const pending=jobs.filter(j=>!prior.get(id(j))?.detailsAt||Date.parse(now)-Date.parse(prior.get(id(j)).detailsAt)>3*86400000)
  pending.sort((a,b)=>(prior.get(id(a))?.detailsAt||'').localeCompare(prior.get(id(b))?.detailsAt||''))
  let count=0,structured=0,errors=0,blocked=''
  try{
    await page.route('**/*',r=>['font','image','media'].includes(r.request().resourceType())?r.abort():r.continue())
    for(const j of pending){
      if(Date.now()>deadline)break
      try{
        const res=await page.goto(j.url,{waitUntil:'domcontentloaded',timeout:8500})
        if([401,403,429,999].includes(res.status())){blocked=String(res.status());break}
        if(!res.ok()||new URL(page.url()).origin!==new URL(j.url).origin)continue
        await page.waitForFunction(()=>[...document.querySelectorAll('script[type="application/ld+json"]')].some(s=>s.textContent.includes('JobPosting')),null,{timeout:2200}).catch(()=>{})
        await page.waitForTimeout(400)
        const d=await page.evaluate(detail)
        if(/checking your browser|complete the security check/i.test(d.text)){blocked='challenge';break}
        if(!d.structured&&!d.text.includes(j.title))continue
        if(d.structured)structured++
        if(d.posted)j.postedField='datePosted'
        if(count%25===0)console.log(j.source,"detail progress",count,"of",pending.length)
        j.detailsAt=now
        for(const k of ['summary','posted','expires','employment','requirements'])if(d[k])j[k]=d[k]
        const content=d.text+' '+d.benefits
        Object.assign(j,rank(j.title,d.structured?d.text:'',j.type))
        if(d.structured)j.descriptionHash=require('node:crypto').createHash('sha256').update(d.text).digest('hex')
        if(d.industry)j.industry=d.industry
        if(d.education)j.education=d.education
        j.benefits=['بیمه تکمیلی','بیمه درمان تکمیلی','ساعات کاری منعطف','ساعت کاری شناور','پاداش','ناهار','کمک هزینه آموزشی','وام سازمانی','پارکینگ','سرویس رفت و برگشت','flexible hours','supplementary insurance','stock options','health insurance'].filter(x=>content.toLowerCase().replace(/‌/g,' ').includes(x))
        if(['qa','product'].includes(j.type)){
          const tech=/software|digital product|web app|agile|scrum|api testing|saas|نرم.افزار|محصول دیجیتال/i.test(d.text)
          j.unrelated=!tech&&/pharmaceutical|drug safety|medical devices|food safety|good manufacturing practice|ISO 9001|داروسازی|صنایع غذایی|کنترل کیفیت تولید/i.test(d.text)
        }
        errors=0
        count++
      }catch(e){console.warn('Detail unavailable',id(j));if(++errors>=3)break}
    }
  }finally{await page.close()}
  if(jobs.length)console.log(jobs[0].source,'details',count,'structured',structured)
  return blocked
}
module.exports={fields,id,salary,enrich,detail}
