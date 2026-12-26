const fs=require('node:fs')
const {createStore,active:visible}=require('./markdown.cjs')
const {now,jobs:all,status,trends}=createStore().load()
if(!now)throw Error('Missing jobs/state.md')
const jobs=visible(all,now)
const issues=all.flatMap(j=>{const flags=[];const s=j.salary;if(s&&((s.minToman!=null&&(!Number.isFinite(s.minToman)||s.minToman<=0))||(s.maxToman!=null&&(!Number.isFinite(s.maxToman)||s.maxToman<=0))||(s.minToman!=null&&s.maxToman!=null&&s.minToman>s.maxToman)))flags.push('salary-range');if(!Number.isFinite(Date.parse(j.first))||Date.parse(j.first)>Date.parse(j.seen))flags.push('observation-date');if(!j.title||!j.location)flags.push('missing-core');return flags.length?[{id:j.id,flags}]:[]})
fs.mkdirSync('snapshot',{recursive:true})
fs.writeFileSync('snapshot/archive.json',JSON.stringify({now,status,jobs:all},null,1))
const base=(process.env.SITE_URL||'https://meetarash.ir/irantechjobs').replace(/^http:/,'https:').replace(/\/+$/,'')+'/'
const {labels}=require('./taxonomy.cjs')
const names={jobinja:'جابینجا',jobvision:'جاب‌ویژن',irantalent:'ایران‌تلنت',linkedin:'لینکدین'}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=s=>new Date(s).toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran',year:'numeric',month:'long',day:'numeric'})
const write=(p,s)=>fs.writeFileSync('dist/'+p,s)
const link=j=>'jobs/'+j.id+'/'
const active=new Set(jobs.map(j=>j.id))
const eligibility={eligible:0,ineligible:{}}
function head(title,description,url,schema){
  const graph=[{'@type':'Organization','@id':base+'#organization',name:'Iran Tech Jobs',url:base},{'@type':'WebSite','@id':base+'#website',url:base,name:'Iran Tech Jobs',inLanguage:'fa-IR',publisher:{'@id':base+'#organization'}}]; const crumbs=[{'@type':'ListItem',position:1,name:'ایران تک جابز',item:base}];if(url!==base)crumbs.push({'@type':'ListItem',position:2,name:title,item:url});graph.push({'@type':'BreadcrumbList',itemListElement:crumbs});

  return '<title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(url)+'"><meta property="og:url" content="'+esc(url)+'"><meta name="twitter:card" content="summary"><meta property="og:type" content="website"><meta property="og:locale" content="fa_IR"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...schema,isPartOf:{'@id':base+'#website'},publisher:{'@id':base+'#organization'},'@graph':graph}).replaceAll('<','\\u003c')+'</script>'
}
fs.cpSync('site','dist',{recursive:true,filter:file=>file!=='site/jobs.json'})
const sourceHistory={}
for(const run of [...(trends||[]),{now,status}].sort((a,b)=>Date.parse(a.now)-Date.parse(b.now))){for(const [key,s] of Object.entries(run.status||{})){const h=sourceHistory[key]||={};if(s.count>0)h.lastUpdate=run.now;if(s.reason){h.lastError={at:run.now,reason:s.reason}}}}
write('jobs.json',JSON.stringify({now,status,sourceHistory,jobs}))
write('data-quality.json',JSON.stringify({now,total:all.length,issues}))
const {extras,icon}=require('./extras.cjs')
const finish=extras({base,jobs,all,head,now,write,esc,link})
const pageSize=20
const pages=Math.max(1,Math.ceil(jobs.length/pageSize))
const pagePath=n=>n===1?'':'page/'+n+'/'
const cron=fs.readFileSync('.github/workflows/jobs.yml','utf8').match(/- cron: ['"]([^'"]+)/)[1]
const {period,offset}=require('./schedule.cjs')(cron)
for(let n=1;n<=pages;n++){
  const path=pagePath(n)
  const prefix=n===1?'':'../../'
  fs.mkdirSync('dist/'+path,{recursive:true})
  const rows=jobs.slice((n-1)*pageSize,n*pageSize)
  const list=rows.map(j=>'<article><div class="badge '+j.type+'">'+icon(j)+'</div><div class="info"><a href="'+prefix+link(j)+'">'+esc(j.title)+'</a><div class="meta">'+esc([j.company,j.location,j.salary?.raw,j.mode,...j.primary].filter(Boolean).join(' · '))+'</div></div></article>').join('')
  const adjacent=[[n-1,'prev','قبلی'],[n+1,'next','بعدی']].filter(([i])=>i>0&&i<=pages)
  const pager=adjacent.map(([i,rel,label])=>'<a rel="'+rel+'" href="'+(prefix+pagePath(i)||'./')+'">'+label+'</a>').join('')
  const index=fs.readFileSync('site/index.html','utf8')
    .replace(/(src|href)="(style.css|icons.js|app.js|search.js|vendor\/|charts\/)/g,'$1="'+prefix+'$2')
    .replace('class="brand" href="./"', 'class="brand" href="'+(prefix||'./')+'"')
    .replace('src="./logo.svg"', 'src="'+prefix+'logo.svg"')
    .replace(/<body\b([^>]*)>/,(_,attrs)=>'<body'+attrs+' data-page="'+n+'" data-period="'+period+'" data-offset="'+offset+'">')
  const home=head('استخدام در فناوری ایران | ایران تک جابز'+(n>1?' · صفحهٔ '+n.toLocaleString('fa-IR'):''),'آگهی‌های موبایل، فرانت‌اند، بک‌اند، فول‌استک، تک‌لید، داده، هوش مصنوعی، دواپس، محصول و تست با اطلاعات حقوق و لینک درخواست.',base+path,{'@type':'CollectionPage',inLanguage:'fa',dateModified:now,mainEntity:{'@type':'ItemList',numberOfItems:rows.length,itemListElement:rows.map((j,i)=>({'@type':'ListItem',position:i+1,name:j.title,url:base+link(j)}))}})
  finish(path+'index.html',index.replace(/<title>.*?<\/title>/,()=>home).replace(/<div id="list"[\s\S]*?(?=<nav id="pager")/,()=>'<div id="list">'+list+'</div>\n').replace('زمان بررسی',date(now)).replace('صفحه‌بندی"></nav>','صفحه‌بندی">'+pager+'</nav>'))
}
for(const j of all){
  const current=active.has(j.id)
  const title=[j.title,j.company,j.location].filter(Boolean).join(' | ')
  const desc=[title,labels[j.type],j.salary?.raw,j.mode,j.level,j.skills?.join('، '),names[j.source]].filter(Boolean).join(' · ')
  const schema={'@type':'WebPage',name:title,inLanguage:'fa',url:base+link(j),dateModified:j.seen,description:desc,encoding:{'@type':'MediaObject',encodingFormat:'text/markdown',contentUrl:base+link(j)+'job.md'},isBasedOn:j.url,about:{'@type':'Occupation',name:j.title,skills:j.skills,occupationLocation:{'@type':'Country',name:'Iran'}}}
  if(current){const reasons=[!j.company&&'company',!j.posted||!Number.isFinite(Date.parse(j.posted))?'datePosted':null,!j.description||j.description!==j.summary?'fullDescription':null,!j.location&&'location'].filter(Boolean);if(!reasons.length)eligibility.eligible++;for(const reason of reasons)eligibility.ineligible[reason]=(eligibility.ineligible[reason]||0)+1}
  if(current&&j.company&&j.posted&&Number.isFinite(Date.parse(j.posted))&&j.description&&j.description===j.summary&&j.location){schema.mainEntity={'@type':'JobPosting',title:j.title,description:j.summary,datePosted:j.posted,hiringOrganization:{'@type':'Organization',name:j.company},jobLocation:{'@type':'Place',address:{'@type':'PostalAddress',addressLocality:j.location,addressCountry:'IR'}},url:j.url,...(j.expires&&Number.isFinite(Date.parse(j.expires))?{validThrough:j.expires}:{})}}
  const fields=[['حوزه',labels[j.type]],['فناوری اصلی',j.primary.join('، ')],['محل کار',[j.location,j.district!==j.location&&j.district].filter(Boolean).join('، ')],['حقوق اعلامی',j.salary?.raw||'اعلام نشده'],['شیوهٔ کار',j.mode],['همکاری',j.contract||({'full time':'تمام‌وقت','part time':'پاره‌وقت','intern':'کارآموزی','contractor':'قراردادی'}[j.employment?.toLowerCase().replace(/[-_]/g,' ')]||j.employment)],['سطح شغلی',j.level],['صنعت',j.industry],['تحصیلات',j.education],['مزایای ذکرشده',j.benefits?.join('، ')],['سابقهٔ مورد نیاز',j.requirements],['انتشار در منبع',j.posted?date(j.posted):j.estimatedPosted?'حدود '+date(j.estimatedPosted):'نامشخص'],['مهلت درج‌شده',j.expires?date(j.expires):null],['اولین مشاهده',date(j.first)],['آخرین مشاهده',date(j.seen)],['منبع',names[j.source]]]
  const tag=(key,value,label=value)=>'<a class="job-tag fact-tag" href="'+esc('../../?'+new URLSearchParams({[key]:value})+'#results')+'">'+esc(label)+'</a>'
  const detail=fields.filter(([,v])=>v).map(([k,v])=>{
    const keys={'حوزه':'role','حقوق اعلامی':'salaryStatus','شیوهٔ کار':'mode','همکاری':'contract','سطح شغلی':'level','صنعت':'industry','تحصیلات':'education','سابقهٔ مورد نیاز':'requirements','انتشار در منبع':'postedDay','مهلت درج‌شده':'expiresDay','اولین مشاهده':'firstDay','آخرین مشاهده':'seenDay','منبع':'source'}
    const day=x=>x?new Date(x).toLocaleDateString('en-CA',{timeZone:'Asia/Tehran'}):'unknown'
    const values={'حوزه':j.type,'حقوق اعلامی':j.salary?.raw?'disclosed':'unknown','انتشار در منبع':day(j.posted||j.estimatedPosted),'مهلت درج‌شده':day(j.expires),'اولین مشاهده':day(j.first),'آخرین مشاهده':day(j.seen),'منبع':j.source}
    const html=k==='محل کار'?[tag('city',j.location),j.district&&j.district!==j.location?tag('district',j.district):''].filter(Boolean).join(' '):k==='فناوری اصلی'?j.primary.map(x=>tag('tech',x)).join(' '):k==='مزایای ذکرشده'?(j.benefits||[]).map(x=>tag('benefit',x)).join(' '):tag(keys[k]||'q',values[k]||v,v)
    return '<div><dt>'+k+'</dt><dd dir="auto">'+html+'</dd></div>'
  }).join('')
  const related=jobs.filter(k=>k.type===j.type&&k.id!==j.id).map(k=>({k,score:(k.skills||[]).filter(s=>(j.skills||[]).includes(s)).length*3+Number(k.level===j.level)+Number(k.location===j.location)})).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.k).map(k=>'<a href="../../'+link(k)+'">'+esc(k.title)+' · '+esc(k.company)+'</a>').join('')
  fs.mkdirSync('dist/'+link(j),{recursive:true})
  const md='jobs/'+j.source+'/'+j.id+'/r'+String(j.revision).padStart(5,'0')+'.md'
  fs.copyFileSync(md,'dist/'+link(j)+'job.md')
  const revisions=require('./revision-history.cjs').history(j)
  if(revisions.length){
    write(link(j)+'history.json',JSON.stringify({jobId:j.id,sourceUrl:j.url,meaning:'Observed differences between archived snapshots, not confirmed employer edit times',revisions}))
    schema.subjectOf={'@type':'Dataset',name:'Observed listing revision history',url:base+link(j)+'history.json',encodingFormat:'application/json'}
  }
  finish(link(j)+'index.html',require('./job.cjs')({j,esc,labels,names,detail,head,base,link,schema,title,desc,current,related,revisions}))
}
write('jobposting-coverage.json',JSON.stringify({generatedAt:now,active:jobs.length,...eligibility}))
const directoryPaths=require('./market.cjs')({jobs,all,status,now,base,head,esc,write,finish,link,labels})
directoryPaths.push(...require('./ai-readiness.cjs')({jobs,all,now,base,head,esc,write,finish,link}))
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...Array.from({length:pages},(_,i)=>({path:pagePath(i+1),seen:now})),{path:'data/',seen:now},{path:'charts/',seen:now},...directoryPaths.map(path=>({path,seen:now})),...jobs.map(j=>({path:link(j),seen:j.seen}))].map(j=>'<url><loc>'+esc(base+j.path)+'</loc><lastmod>'+j.seen+'</lastmod></url>').join('')+'</urlset>')
write('robots.txt',['# Public search and retrieval are allowed; model training crawlers are disallowed.','User-agent: GPTBot','Disallow: /','User-agent: ClaudeBot','Disallow: /','User-agent: Google-Extended','Disallow: /','User-agent: CCBot','Disallow: /','User-agent: OAI-SearchBot','Allow: /','User-agent: ChatGPT-User','Allow: /','User-agent: Claude-SearchBot','Allow: /','User-agent: PerplexityBot','Allow: /','User-agent: *','Allow: /','Sitemap: '+base+'sitemap.xml','Sitemap: '+base+'sitemap-index.xml',''].join('\n'))
const sitemapRows=[...Array.from({length:pages},(_,i)=>({path:pagePath(i+1),seen:now})),{path:'data/',seen:now},{path:'charts/',seen:now},...directoryPaths.map(path=>({path,seen:now}))]
const sitemapGroups={jobs:jobs.map(j=>({path:link(j),seen:j.seen})),companies:sitemapRows.filter(j=>j.path.startsWith('companies/')),reports:sitemapRows.filter(j=>j.path.startsWith('reports/')),pages:sitemapRows.filter(j=>!j.path.startsWith('companies/')&&!j.path.startsWith('reports/'))}
for(const [name,rows] of Object.entries(sitemapGroups))write('sitemap-'+name+'.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+rows.map(j=>'<url><loc>'+esc(base+j.path)+'</loc><lastmod>'+esc(j.seen)+'</lastmod></url>').join('')+'</urlset>')
write('sitemap-index.xml','<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(sitemapGroups).map(n=>'<sitemap><loc>'+esc(base+'sitemap-'+n+'.xml')+'</loc></sitemap>').join('')+'</sitemapindex>')
write('llms.txt',fs.readFileSync('dist/llms.txt','utf8')+'\n## Listing policy\n\n- Job pages with observed changes include a before/after table and a linked history.json dataset. Revision times are observation times, not verified employer edit times. Null means missing in the archived snapshot.\n\n> Public technology vacancies in Iran. Listings expire from the active feed after seven days without observation. Check the original source for availability.\n\n- [Jobs JSON]('+base+'jobs.json): first and seen are observation times, posted is the source date when known. Salary bounds are tomans, period is nullable. Detail URLs follow jobs/{id}/.\n- [Analytics hub]('+base+'analysis/)\n- [Analytics Markdown]('+base+'analysis.md)\n- [Structured analytics JSON]('+base+'analysis.json)\n- [Weekly and monthly report index]('+base+'reports/index.json)\n- [Report archive]('+base+'reports/)\n- [Time series]('+base+'trends.json)\n- [Archive](https://github.com/arashrasoulzadeh/irantechjobs/tree/main/jobs)\n- [Sitemap]('+base+'sitemap.xml)\n')
write('llms-full.txt',fs.readFileSync('dist/llms.txt','utf8')+'\n'+fs.readFileSync('dist/methodology/page.md','utf8'))
write('trends.json',JSON.stringify(trends))
fs.writeFileSync('snapshot/trends.json',JSON.stringify(trends,null,1))
console.log('Built',all.length,'job pages at',base)

fs.mkdirSync('dist/charts',{recursive:true})
finish('charts/index.html',require('./charts.cjs')({jobs,trends,labels,esc,base,head,now}))
