const {fields,id,enrich}=require('./fields.cjs')
const fs = require('node:fs')
const {chromium} = require('playwright-core')
const {labels,role,rank}=require('./taxonomy.cjs')
const {createStore,active}=require('./markdown.cjs')
const more=['Tech Lead','Data Engineer','Full Stack','Machine Learning','Android','AI Engineer','Data Analyst','iOS','Technical Lead','Data Scientist','Flutter','React Native','Mobile Developer']
const terms = [...more.slice(0,5),'frontend','backend','devops','product manager','QA',...more.slice(5),'React','تست نرم افزار','مدیر محصول','Python','Java','C#','Node.js','PHP','Go','Security Engineer','SRE','Cloud Engineer','Database Administrator','Business Analyst','UI UX','Software Engineer']
const category = 'https://jobinja.ir/jobs?filters%5Bjob_categories%5D%5B%5D='+encodeURIComponent('وب،‌ برنامه‌نویسی و نرم‌افزار')
const sources = {
  jobinja: [/^\/companies\/[^/]+\/jobs\/[\w-]+/, [category, category+'&page=2', ...terms.map(q=>'https://jobinja.ir/jobs?filters%5Bkeywords%5D%5B%5D='+encodeURIComponent(q))]],
  irantalent: [/^\/(?:en\/|fa\/)?job\/[^/]+\/\d+/, terms.slice(0,-3).map(q=>({frontend:'frontend-developer',backend:'backend-developer',QA:'quality-assurance'}[q]||q.toLowerCase().replaceAll(' ','-'))).map(q=>'https://www.irantalent.com/en/jobs/'+q)],
  jobvision: [/^\/jobs\/\d+/, terms.map(q=>'https://jobvision.ir/jobs/keyword/'+encodeURIComponent(q))],
  linkedin: [/^\/jobs\/view\/[^/]*\d+/, terms.slice(0,22).map(q=>'https://www.linkedin.com/jobs/search/?location=Iran&keywords='+encodeURIComponent(q))]
}
const cities='تهران|کرج|اصفهان|مشهد|شیراز|تبریز|یزد|قم|رشت|قزوین|اراک|اهواز|ساری|کیش|کرمانشاه|کرمان|زنجان|همدان|اردبیل|ارومیه|بندرعباس|بوشهر|سنندج|گرگان|زاهدان|سمنان|بجنورد|بیرجند|ایلام|خرم آباد|شهرکرد|یاسوج|کاشان|بابل|البرز|گیلان|مازندران'.split('|')
const english='tehran karaj isfahan mashhad shiraz tabriz yazd qom rasht qazvin arak ahvaz sari kish kermanshah kerman zanjan hamedan ardabil urmia bandarabbas bushehr sanandaj gorgan zahedan semnan bojnurd birjand ilam khorramabad shahrekord yasuj kashan babol alborz gilan mazandaran'.split(' ')
function parse(source,row) {
  const u=new URL(row.url)
  const [pattern,urls]=sources[source]
  if(u.protocol!=='https:' || u.hostname.replace(/^www\./,'')!==new URL(urls[0]).hostname.replace(/^www\./,'') || !pattern.test(u.pathname)) return
  const lines=row.lines.filter(x=>!/^ارسال رزومه|^نشان کردن|^حقوق|^امروز|^دیروز|پیش$|^Apply/i.test(x))
  const slug=source==='jobvision'?decodeURIComponent(u.pathname.split('/')[3]||'').replace(/-/g,' ').replace(/^استخدام /,'').trim():''
  const title=(row.jobTitle||slug||row.title||lines[0]||'').replace(/^استخدام\s*/,'').slice(0,120)
  const type=role(title)
  const info=lines.join(' ')
  if(['product','qa'].includes(type)&&/pharma|OTC product|medical representative|دارو|غذایی|کالای مصرفی|تجهیزات پزشکی|کنترل کیفیت تولید|gmp|food industry/i.test(info)) return
  if(!type || /منقضی|خارج از ایران|ترکیه|امارات|دبی|melbourne|istanbul|dubai|canada|germany|turkey|united states|ireland/i.test(info)) return
  const index=english.findIndex(c=>new RegExp('\\b'+c+'\\b','i').test(info))
  const place=cities.find(c=>lines.some(l=>l.trim().startsWith(c)))||cities[index]||cities.find(c=>info.includes(c))
  if(source==='linkedin'&&!/\biran\b/i.test(info)) return
  if(!place&&!/\biran\b|ایران/i.test(info)&&!(/دورکار|remote/i.test(info)&&source==='jobinja')) return
  const company=(row.company||(source==='jobvision'?'':lines.find(x=>!x.includes(title)&&!title.includes(x)&&!x.includes(place||'ایران')))||'').split('|')[0].trim().slice(0,95)
  return {...fields(title,row.lines,place),source,title,company,location:place||'ایران',remote:/دور\s*کار|\bremote\b/i.test(info),url:u.origin+u.pathname,type}
}
// Runs inside the public listing page. Stop climbing at a multi-job container.
function extract(pattern) {
  const re=new RegExp(pattern)
  const anchors=[...document.links].filter(a=>re.test(a.pathname))
  return anchors.map(a=>{
    let box=a
    for(let i=0;i<7 && box.parentElement;i++){
      const parent=box.parentElement
      if(anchors.some(b=>b.pathname!==a.pathname&&parent.contains(b))) break
      if(parent.innerText.length>900) break
      box=parent
      if(box.matches('li,article,.c-jobListView,.base-card')) break
    }
    const parts=[]
    if(a.hostname==='jobvision.ir'){
      const walker=document.createTreeWalker(box,NodeFilter.SHOW_TEXT)
      while(walker.nextNode()){
        const t=walker.currentNode.textContent.trim()
        if(t&&walker.currentNode.parentElement.getClientRects().length)parts.push(t)
      }
    }
    const read=s=>box.querySelector(s)?.innerText.trim().split('\n')[0]
    const needle=decodeURIComponent(a.pathname.split('/')[3]||'').replace(/[^a-z0-9آ-ی]/gi,'').replace(/^استخدام/,'').toLowerCase()
    const pos=parts.findIndex(t=>needle&&t.toLowerCase().replace(/[^a-z0-9آ-ی]/gi,'').includes(needle))
    return {url:a.href,jobTitle:parts[pos],lines:box.innerText.split('\n').map(l=>l.trim()).filter(Boolean),
      title:read('.base-search-card__title,.c-jobListView__titleLink,h2,h3,h4,[class*="job-title"]')||a.innerText.trim().split('\n')[0],
      company:pos>=0?parts[pos+1]:read('.base-search-card__subtitle,[class*="company-name"],.c-jobListView__metaItem:first-child')}
  })
}
async function collect(browser,source,now){
  const [pattern,urls]=sources[source]
  const page=await browser.newPage()
  const jobs=[]
  const found=require('./meta.cjs').publicDates(page,new URL(urls[0]).hostname.replace(/^www\./,''))
  let diagnostics={},pages=0,reason='',errors=0,rawCards=0,rejected=0,attempted=0,lastHttp=null
  try {
    await page.route('**/*',r=>['image','media','font'].includes(r.request().resourceType())?r.abort():r.continue())
    const failures=[], retry=[], outcomes={ok:0,notFound:0,timeout:0,network:0,http:0,empty:0}
    let stopped=false
    async function visit(url,second=false){
      try{
        attempted++
        const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:second?35000:25000})
        lastHttp=res?.status()??null
        if(!res)throw Error('No response')
        if([401,403,429,999].includes(res.status())||/authwall|\/login/.test(page.url())){
          reason=/authwall|\/login/.test(page.url())?'401':String(res.status());stopped=true
          return
        }
        if(res.status()===404){outcomes.notFound++;failures.push({url,reason:'404'});return}
        if(!res.ok()){outcomes.http++;failures.push({url,reason:String(res.status())});return}
        await page.waitForFunction(p=>[...document.links].some(a=>new RegExp(p).test(a.pathname)),pattern.source,{timeout:source==='jobinja'?12000:8000}).catch(()=>{})
        const rows=await page.evaluate(extract,pattern.source)
        if(!rows.length&&/complete the security check|checking your browser/i.test(await page.locator('body').innerText({timeout:3000}))){reason='challenge';stopped=true;return}
        if(!rows.length){outcomes.empty++;failures.push({url,reason:'empty'});return}
        outcomes.ok++;errors=0;rawCards+=rows.length;pages++
        for(const row of rows){try{const job=parse(source,row);if(job)jobs.push({...job,seen:now});else rejected++}catch(e){rejected++;console.warn(source,'invalid card',e.message)}}
      }catch(e){
        const kind=e.name==='TimeoutError'?'timeout':'network'
        outcomes[kind]++;errors++
        console.warn(source,kind,url,e.message.split('\n')[0])
        if(!second&&['jobvision','irantalent'].includes(source)&&retry.length<3)retry.push(url)
        else failures.push({url,reason:kind})
      }
    }
    for(const url of urls){
      await visit(url)
      if(stopped||errors>=3)break
      await page.waitForTimeout(500)
    }
    if(!stopped)for(const url of retry){await page.waitForTimeout(1500);await visit(url,true);if(stopped)break}
    if(!reason&&(failures.length||pages<urls.length))reason=pages?'partial':(failures[0]?.reason||'incomplete')
    diagnostics={planned:urls.length,outcomes,failures,coverage:pages/urls.length}
  }finally{await page.close()}
  const unique=merge([],jobs,now)
  for(const j of unique){
    const stamp=found.get(id(j).slice(source.length+1))
    if(stamp)Object.assign(j,stamp)
  }
  console.log(source,'listing dates',unique.filter(j=>j.posted).length)
  console.log(source,pages,'pages with links,',unique.length,'matches')
  if(!unique.length) console.log('::warning::No matches from '+source+' ('+(reason||'no matching cards')+')')
  if(!unique.length&&!reason)reason=rawCards?'all cards rejected':'no listing links'
  console.log(source,'diagnostics',JSON.stringify({attempted,lastHttp,rawCards,rejected,pages,reason}))
  return {source,jobs:unique,pages,reason,attempted,lastHttp,rawCards,rejected,...diagnostics}
}
function merge(previous,fresh,now){
  const map=new Map()
  for(const j of [...previous,...fresh]){
    if(!sources[j.source]||!(Date.parse(now)-Date.parse(j.seen)<7*86400000)) continue
    const id=new URL(j.url).pathname.match(sources[j.source][0])?.[0]
    if(!id) continue
    const key=j.source+id
    map.set(key,{...j,first:map.get(key)?.first||j.first||j.seen})
  }
  return [...map.values()].sort((a,b)=>b.first.localeCompare(a.first))
}
async function main(){
  const now=new Date().toISOString()
  const store=createStore()
  if(!fs.existsSync('jobs/state.md')&&fs.existsSync('legacy')){
    const trends=JSON.parse(fs.readFileSync('previous-trends.json'))
    for(const file of fs.readdirSync('legacy').sort()){
      const old=JSON.parse(fs.readFileSync('legacy/'+file))
      store.save({...old,trends:trends.filter(t=>t.now<=old.now)})
    }
  }
  const state=store.load()
  let previous=require('./seed.json').map(j=>({...j,type:role(j.title)}))
  if(state.now)previous=state.jobs
  else if(fs.existsSync('previous.json'))previous=JSON.parse(fs.readFileSync('previous.json')).jobs
  const prior=new Map(previous.map(j=>[id(j),j]))
  let results=[]
  if(!process.argv.includes('--offline')){
    const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'})
    try{results=await Promise.all(Object.keys(sources).filter(s=>!process.env.ITJ_SOURCE||s===process.env.ITJ_SOURCE).map(async s=>{
      if(['jobvision','irantalent'].includes(s)){
        // Fill missing dates from the previous collection without renewing the listing's seen time.
        const backlog=active(previous,now).filter(j=>j.source===s&&!j.posted&&!j.detailsAt)
        backlog.sort((a,b)=>Number(!!a.age)-Number(!!b.age)||a.id.localeCompare(b.id))
        if(backlog.length){
          const blocked=await enrich(browser,backlog.slice(0,12),prior,now)
          if(blocked)return {source:s,pages:0,jobs:[],reason:blocked}
        }
      }
      if(s==='jobinja'&&process.env.JOBINJA_APPROVED_FEED_URL){
        try{return await require('./jobinja-feed.cjs').approvedJobinjaFeed(process.env.JOBINJA_APPROVED_FEED_URL,parse,now)}
        catch{console.warn('Jobinja approved feed unavailable');return {source:s,jobs:[],pages:0,reason:'approved feed unavailable'}}
      }
      const r=await collect(browser,s,now)
      if((!r.reason||r.reason==='timeout'||r.reason==='partial') && ['jobvision','irantalent'].includes(s))await enrich(browser,r.jobs,prior,now)
      return r
    }))}finally{await browser.close()}
  }
  console.log('Roles',JSON.stringify(Object.fromEntries(Object.keys(labels).map(t=>[t,results.flatMap(r=>r.jobs).filter(j=>j.type===t).length]))))
  const status=Object.fromEntries(results.map(r=>[r.source,{reason:r.reason,pages:r.pages,count:r.jobs.length,attempted:r.attempted,lastHttp:r.lastHttp,rawCards:r.rawCards,rejected:r.rejected,planned:r.planned,outcomes:r.outcomes,failures:r.failures,coverage:r.coverage}]))
  const fresh=results.flatMap(r=>r.jobs)
  for(const j of fresh){
    const key=id(j),old=prior.get(key)
    if(old?.posted&&(old.postedField==='datePosted'||old.detailsAt&&!old.postedField)&&j.postedField!=='datePosted'){
      j.posted=old.posted
      j.postedField=old.postedField
    }
    if(old?.detailsAt&&!j.detailsAt){
      j.skills=old.skills
      j.primary=old.primary
      if(old.title!==j.title||/nest[.]js/i.test(j.title))Object.assign(j,rank(j.title,old.summary,j.type,old.skills))
    }
    const meaningful=Object.fromEntries(Object.entries(j).filter(([k,v])=>v!==undefined&&v!==null&&v!==''&&(!Array.isArray(v)||v.length)))
    prior.set(key,{...old,...meaningful,first:old?.first||old?.seen||j.seen})
  }
  const all=[...prior.values()].map(j=>({...j,id:id(j),first:j.first||j.seen}))
  const jobs=active(all,now)
  const observed=jobs.filter(j=>j.seen===now)
  const trends=state.trends
  trends.push({now,status,active:jobs.length,observed:observed.length,newJobs:observed.filter(j=>j.first===now).length,paid:observed.filter(j=>j.salary).length,roles:Object.fromEntries(Object.keys(labels).map(k=>[k,observed.filter(j=>j.type===k).length]))})
  const saved=store.save({now,status,jobs:all,trends})
  console.log('Archive',saved.jobs.length,'posted',saved.jobs.filter(j=>j.posted).length,'tech',saved.jobs.filter(j=>j.primary.length).length,'revisions',saved.jobs.reduce((n,j)=>n+j.revision,0))
  fs.writeFileSync('snapshot/observations.ndjson',fresh.map(j=>JSON.stringify({...j,id:id(j)})).join('\n')+'\n')
}
module.exports={role,parse,merge,extract,sources,collect}
if(require.main===module) main().catch(e=>{console.error(e);process.exitCode=1})
