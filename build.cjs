const fs=require('node:fs')
const {now,jobs,status}=require('./site/jobs.json')
const all=require('./snapshot/archive.json').jobs
const base=(process.env.SITE_URL||'https://arashrasoulzadeh.github.io/irantechjobs').replace(/\/+$/,'')+'/'
const labels={front:'فرانت‌اند',back:'بک‌اند',devops:'دواپس',product:'محصول',qa:'تست و QA'}
const names={jobinja:'جابینجا',jobvision:'جاب‌ویژن',irantalent:'ایران‌تلنت',linkedin:'لینکدین'}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=s=>new Date(s).toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran',year:'numeric',month:'long',day:'numeric'})
const write=(p,s)=>fs.writeFileSync('dist/'+p,s)
const link=j=>'jobs/'+j.id+'/'
const active=new Set(jobs.map(j=>j.id))
function head(title,description,url,schema){
  return '<title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(url)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:locale" content="fa_IR"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...schema}).replaceAll('<','\\u003c')+'</script>'
}
fs.cpSync('site','dist',{recursive:true})
const list=jobs.map(j=>'<article><div class="info"><a href="'+link(j)+'">'+esc(j.title)+'</a><div class="meta">'+esc([j.company,j.location,j.salary?.raw,j.mode].filter(Boolean).join(' · '))+'</div></div></article>').join('')
const index=fs.readFileSync('site/index.html','utf8')
const home=head('استخدام در فناوری ایران | ایران تک جابز','آگهی‌های فرانت‌اند، بک‌اند، دواپس، محصول و تست نرم‌افزار با اطلاعات حقوق و لینک درخواست.',base,{'@type':'CollectionPage',inLanguage:'fa',dateModified:now,mainEntity:{'@type':'ItemList',numberOfItems:jobs.length,itemListElement:jobs.map((j,i)=>({'@type':'ListItem',position:i+1,name:j.title,url:base+link(j)}))}})
write('index.html',index.replace(/<title>.*?<\/title>/,()=>home).replace('در حال دریافت آگهی‌ها…',()=>list).replace('زمان بررسی',date(now)))
for(const j of all){
  const current=active.has(j.id)
  const title=[j.title,j.company,j.location].filter(Boolean).join(' | ')
  const desc=[title,labels[j.type],j.salary?.raw,j.mode,j.level,j.skills?.join('، '),names[j.source]].filter(Boolean).join(' · ')
  const schema={'@type':'WebPage',name:title,inLanguage:'fa',url:base+link(j),dateModified:j.seen,description:desc,isBasedOn:j.url,about:{'@type':'Occupation',name:j.title,skills:j.skills,occupationLocation:{'@type':'Country',name:'Iran'}}}
  const fields=[['حوزه',labels[j.type]],['محل کار',[j.location,j.district!==j.location&&j.district].filter(Boolean).join('، ')],['حقوق اعلامی',j.salary?.raw||'اعلام نشده'],['شیوهٔ کار',j.mode],['همکاری',j.contract||({'full time':'تمام‌وقت','part time':'پاره‌وقت','intern':'کارآموزی','contractor':'قراردادی'}[j.employment?.toLowerCase().replace(/[-_]/g,' ')]||j.employment)],['سطح شغلی',j.level],['صنعت',j.industry],['تحصیلات',j.education],['مزایای ذکرشده',j.benefits?.join('، ')],['سابقهٔ مورد نیاز',j.requirements],['انتشار در منبع',j.posted?date(j.posted):null],['مهلت درج‌شده',j.expires?date(j.expires):null],['اولین مشاهده',date(j.first)],['آخرین مشاهده',date(j.seen)],['منبع',names[j.source]]]
  const detail=fields.filter(([,v])=>v).map(([k,v])=>'<div><dt>'+k+'</dt><dd dir="auto">'+esc(v)+'</dd></div>').join('')
  const tags=[...(j.skills||[]),...(j.tags||[])].map(t=>'<span>'+esc(t)+'</span>').join('')
  const tagsHeading=j.skills?.length?'<small>مهارت‌های ذکرشده و ویژگی‌های آگهی</small>':''
  const related=jobs.filter(k=>k.type===j.type&&k.id!==j.id).slice(0,3).map(k=>'<a href="../../'+link(k)+'">'+esc(k.title)+' · '+esc(k.company)+'</a>').join('')
  fs.mkdirSync('dist/'+link(j),{recursive:true})
  write(link(j)+'index.html','<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head(title,desc,base+link(j),schema)+(current?'':'<meta name="robots" content="noindex">')+'<link rel="stylesheet" href="../../style.css"></head><body><header><nav><strong><i dir="ltr">&lt;/&gt;</i> ایران تک جابز</strong><a href="../../">همهٔ آگهی‌ها ←</a></nav></header><main class="single"><article><small>'+esc(names[j.source])+' / '+labels[j.type]+'</small><h1 dir="auto">'+esc(j.title)+'</h1><p>'+esc(j.company)+'</p>'+(current?'':'<p>این آگهی در آرشیو است و ممکن است دیگر فعال نباشد.</p>')+tagsHeading+'<div class="tags">'+tags+'</div><dl>'+detail+'</dl><a class="apply" href="'+esc(j.url)+'" rel="noopener noreferrer" target="_blank">مشاهدهٔ شرایط و ارسال رزومه در '+names[j.source]+' ↖</a></article><aside><h2>فرصت‌های مشابه</h2>'+related+'</aside></main></body></html>')
}
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[{path:'',seen:now},...jobs.map(j=>({path:link(j),seen:j.seen}))].map(j=>'<url><loc>'+esc(base+j.path)+'</loc><lastmod>'+j.seen+'</lastmod></url>').join('')+'</urlset>')
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
write('llms.txt','# Iran Tech Jobs\n\n> Public technology vacancies in Iran. Listings expire from the active feed after seven days without observation. Check the original source for availability.\n\n- [Jobs JSON]('+base+'jobs.json): first and seen are observation times, posted is the source date when known. Salary bounds are tomans, period is nullable. Detail URLs follow jobs/{id}/.\n- [Time series]('+base+'trends.json)\n- [Archive](https://github.com/arashrasoulzadeh/irantechjobs/tree/history)\n- [Sitemap]('+base+'sitemap.xml)\n')
const trends=fs.existsSync('previous-trends.json')?JSON.parse(fs.readFileSync('previous-trends.json')):[]
const observed=jobs.filter(j=>j.seen===now)
trends.push({now,status,active:jobs.length,observed:observed.length,newJobs:observed.filter(j=>j.first===now).length,paid:observed.filter(j=>j.salary).length,roles:Object.fromEntries(Object.keys(labels).map(k=>[k,observed.filter(j=>j.type===k).length]))})
write('trends.json',JSON.stringify(trends))
fs.writeFileSync('snapshot/trends.json',JSON.stringify(trends,null,1))
console.log('Built',all.length,'job pages at',base)
