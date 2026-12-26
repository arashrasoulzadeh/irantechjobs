const fs=require('node:fs')
const crypto=require('node:crypto')
const {entityKey}=require('./entity-key.cjs')
module.exports=function({jobs,all,status,now,base,head,esc,write,finish,link,labels}){
 const paths=[],bodies=new Map()
 const salaryFloor=j=>{const s=j.salary;return Number.isFinite(s?.minToman)&&s.minToman>0?s.minToman:null}
 const fa=n=>n.toLocaleString('fa-IR')
 const slug=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16)
 function page(path,title,body){
   const archiveCount=Array.isArray(all)?all.length:0
   const activeCount=Array.isArray(jobs)?jobs.length:0
   const historyNote='<div class="data-provenance"><span>تصویر فعلی: <b>'+fa(activeCount)+'</b> آگهی فعال</span><span>آرشیو مشاهده‌شده: <b>'+fa(archiveCount)+'</b> رکورد</span><span>آخرین به‌روزرسانی: <time datetime="'+esc(now)+'">'+esc(now)+'</time></span><a href="'+prefixFor(path)+'trends.json">تاریخچهٔ روندها ←</a></div>'
   body=historyNote+body
   bodies.set(path,{title,body})
   fs.mkdirSync('dist/'+path,{recursive:true})
   const prefix='../'.repeat(path.split('/').filter(Boolean).length)
   finish(path+'index.html','<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head(title,title+' | ایران تک جابز',base+path,{'@type':'CollectionPage',name:title,dateModified:now})+'<link rel="stylesheet" href="'+prefix+'style.css"></head><body><header><nav><a class="brand" href="'+prefix+'"><img src="'+prefix+'logo.svg" width="42" height="42" alt=""><strong>ایران تک جابز</strong></a><div class="main-nav"><a href="'+prefix+'market/">بازار کار</a><a href="'+prefix+'charts/">نمودارها</a><a href="'+prefix+'analysis/">تحلیل هوشمند</a><a href="'+prefix+'data/">داده‌ها</a></div></nav></header><main class="dash market-page"><div class="market-breadcrumb"><a href="'+prefix+'">خانه</a> / <a href="'+prefix+'market/">بازار کار</a></div><h1>'+esc(title)+'</h1><details class="export-menu"><summary>دریافت و ذخیره</summary><a href="feed.xml">RSS</a> · <a href="page.json">JSON</a> · <a href="page.md">Markdown</a></details>'+body+'</main></body></html>')
   const plain=body.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
   write(path+'page.json',JSON.stringify({schemaVersion:1,title,url:base+path,generatedAt:now,text:plain},null,2))
   write(path+'page.md','# '+title+'\n\n'+plain+'\n')
   write(path+'feed.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+esc(title)+'</title><link>'+esc(base+path)+'</link><description>'+esc(title)+'</description><item><title>'+esc(title)+'</title><link>'+esc(base+path)+'</link><guid isPermaLink="false">'+esc(path+now)+'</guid><pubDate>'+new Date(now).toUTCString()+'</pubDate><description>'+esc(plain)+'</description></item></channel></rss>')
   if(!paths.includes(path))paths.push(path)
 }
 const prefixFor=path=>'../'.repeat(path.split('/').filter(Boolean).length)
 const cards=rows=>rows.map(j=>'<article><div class="info"><a href="'+esc(base+link(j))+'">'+esc(j.title)+'</a><div class="meta">'+esc([j.company,j.location,j.salary?.raw].filter(Boolean).join(' · '))+'</div></div></article>').join('')
 const group=(rows,fn)=>{const m=new Map();for(const j of rows)for(const v of new Set(fn(j).filter(Boolean))){if(!m.has(v))m.set(v,[]);m.get(v).push(j)}return m}
 const graph=(title,entries,unit='آگهی')=>{
   const rows=entries.filter(x=>Number.isFinite(x[1])&&x[1]>=0).slice(0,12),max=Math.max(1,...rows.map(x=>x[1]))
   return '<div class="plot data-graph"><h2>'+esc(title)+'</h2><p class="graph-caption">'+(rows.length?'مقایسه بر اساس دادهٔ همین صفحه؛ مقدار بیشتر لزوماً به معنی کیفیت یا شانس استخدام بیشتر نیست.':'برای این بخش دادهٔ کافی ثبت نشده است.')+'</p>'+ (rows.length?rows.map(([name,n])=>'<div class="graph-row"><span dir="auto">'+esc(name)+'</span><b>'+fa(Math.round(n*10)/10)+' '+esc(unit)+'</b><div class="graph-track" role="img" aria-label="'+esc(name)+' · '+fa(Math.round(n*10)/10)+' '+esc(unit)+'"><i style="width:'+100*n/max+'%"></i></div></div>').join(''):'<p>داده کافی نیست.</p>')+'</div>'
 }
 const roleGraph=rows=>graph('توزیع حوزه‌های شغلی',[...group(rows,j=>[labels[j.type]])].map(([k,v])=>[k,v.length]).sort((a,b)=>b[1]-a[1]))
 const kpis=rows=>'<div class="market-kpis">'+[['فرصت',rows.length],['شرکت',new Set(rows.map(j=>j.company).filter(Boolean)).size],['حقوق اعلام‌شده',rows.filter(j=>j.salary?.raw).length],['دورکاری یا ترکیبی',rows.filter(j=>j.remote||j.mode==='ترکیبی').length]].map(([label,n])=>'<div><b>'+fa(n)+'</b><span>'+label+'</span></div>').join('')+'</div>'
 const spark=rows=>{
   const counts=Array(8).fill(0),end=Date.parse(now)
   for(const j of rows){const age=end-Date.parse(j.first);if(age>=0&&age<56*86400000)counts[7-Math.floor(age/(7*86400000))]++}
   const max=Math.max(1,...counts)
   return '<svg class="market-spark" viewBox="0 0 100 30" role="img" aria-label="'+esc('اولین مشاهده در هشت بازه هفت روزه: '+counts.join('، '))+'"><polyline points="'+counts.map((n,i)=>(i*14)+','+(28-26*n/max)).join(' ')+'" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>'
 }
 const heat=rows=>{const counts=new Map();for(const j of rows){const t=Date.parse(j.first);if(Number.isFinite(t)) {const d=new Date(t).toISOString().slice(0,10);counts.set(d,(counts.get(d)||0)+1)}}const days=Array.from({length:91},(_,i)=>new Date(Date.parse(now)-(90-i)*86400000).toISOString().slice(0,10));const max=Math.max(1,...days.map(d=>counts.get(d)||0));return '<div class="plot"><h2>فعالیت ۹۱ روز اخیر</h2><div class="heat-grid">'+days.map(d=>'<span title="'+d+' · '+(counts.get(d)||0)+'" aria-label="'+d+' · '+(counts.get(d)||0)+'" style="--heat:'+((counts.get(d)||0)/max)+'"></span>').join('')+'</div><p>تعداد اولین مشاهده در روز (UTC)</p></div>'}
 const marketScore=rows=>{const n=rows.length;if(!n)return '';const demand=Math.min(100,100*n/Math.max(1,jobs.length)),diversity=100*new Set(rows.map(j=>j.company).filter(Boolean)).size/n,transparency=100*rows.filter(j=>j.salary?.raw).length/n;const score=Math.round((demand+diversity+transparency)/3);return '<div class="plot"><h2>شاخص توصیفی بازار: '+fa(score)+' از ۱۰۰</h2><p>میانگین سهم آگهی فعال، تنوع شرکت و پوشش حقوق؛ بدون پیش‌بینی یا ارزیابی رقابت.</p>'+graph('اجزای شاخص',[['سهم آگهی',demand],['تنوع شرکت',diversity],['پوشش حقوق',transparency]],'٪')+'</div>'}
 const sections=[['companies','شرکت‌ها',j=>[j.company]],['cities','شهرها',j=>[j.location]],['skills','تکنولوژی‌ها',j=>j.primary||[]]]

 for(const [key,title,fn] of sections){
   const current=group(jobs,fn),history=group(all,fn)
   const entries=[...current].sort((a,b)=>b[1].length-a[1].length)
   for(const [name,rows] of entries){
     const path=key+'/'+slug(name)+'/'
     page(path,name,'<p>'+fa(rows.length)+' فرصت فعال · '+fa(history.get(name)?.length||0)+' آگهی در آرشیو</p>'+kpis(rows)+roleGraph(rows)+(key==='skills'?marketScore(rows):'')+(key==='companies'?heat(history.get(name)||[])+graph('مهارت‌های تاریخی',[...group(history.get(name)||[],j=>j.primary||[])].map(([s,v])=>[s,v.length]).sort((a,b)=>b[1]-a[1])):'')+cards(rows))
   }
   page(key+'/',title,graph('بیشترین فرصت فعال',entries.map(([name,rows])=>[name,rows.length]))+'<div class="plots">'+entries.map(([name,rows])=>'<a class="plot" href="'+slug(name)+'/"><h2>'+esc(name)+'</h2><p>'+fa(rows.length)+' فرصت فعال</p>'+spark(history.get(name)||[])+'</a>').join('')+'</div>')
 }
 const kinds={companies:'company',cities:'city',skills:'skill'}
 for(const [section,title,fn] of sections){
   const groups=group(jobs,j=>fn(j).map(v=>entityKey(kinds[section],v)))
   const rows=[...groups].map(([key,items])=>({key,count:items.length,aliases:[...new Set(items.flatMap(fn).filter(v=>entityKey(kinds[section],v)===key))],url:base+section+'/'+slug(key)+'/'}))
   for(const row of rows){const path=section+'/'+slug(row.key)+'/';const items=groups.get(row.key);page(path,row.key,'<p>'+fa(row.count)+' فرصت فعال · '+esc(row.aliases.join('، '))+'</p>'+kpis(items)+roleGraph(items)+cards(items))}
   write(section+'/normalized.json',JSON.stringify({generatedAt:now,results:rows}))
 }
 fs.mkdirSync('dist/feeds',{recursive:true})
 for(const [key,title] of Object.entries(labels)){
   const rows=jobs.filter(j=>j.type===key)
   write('feeds/'+key+'.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+esc(title)+'</title><link>'+esc(base+'?role='+key)+'</link><description>فرصت‌های شغلی فناوری</description>'+rows.slice(0,50).map(j=>'<item><title>'+esc(j.title)+'</title><link>'+esc(base+link(j))+'</link><guid>'+esc(base+link(j))+'</guid></item>').join('')+'</channel></rss>')
 }
 page('feeds/','خوراک RSS دسته‌ها','<div class="plots">'+Object.entries(labels).map(([k,v])=>'<a class="plot" href="'+k+'.xml">'+esc(v)+' · RSS</a>').join('')+'</div>')
 page('health/','وضعیت منابع','<div class="plots">'+Object.entries(status||{}).map(([k,v])=>'<div class="plot"><h2>'+esc(k)+'</h2><p>'+fa(Number(v?.count)||0)+' آگهی در آخرین اجرا</p><p>'+esc(v?.reason||'بدون خطای ثبت‌شده')+'</p></div>').join('')+'</div>')
 const since=Date.parse(now)-7*86400000
 const recent=all.filter(j=>Date.parse(j.first)>=since&&Date.parse(j.first)<=Date.parse(now))
 const top=[...group(recent,j=>j.primary||[])].sort((a,b)=>b[1].length-a[1].length).slice(0,15)
 page('weekly/','گزارش هفت روز اخیر',heat(all)+'<div class="plot"><h2>'+fa(recent.length)+' آگهی تازه مشاهده‌شده</h2><p>تا '+esc(now)+'</p></div><div class="plot"><h2>مهارت‌های پرتکرار</h2>'+top.map(([k,v])=>'<p>'+esc(k)+' · '+fa(v.length)+'</p>').join('')+'</div>')
 const median=values=>{const a=values.slice().sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2}
 const knownPeriod=j=>!!j.salary?.period&&!/^(unknown|unspecified|نامشخص|none)$/i.test(String(j.salary.period).trim())
 const salaryRows=[]
 for(const [dimension,fn] of [['حوزه',j=>labels[j.type]],['سطح',j=>j.level],['شهر',j=>j.location]]){
   const groups=group(jobs,j=>Number.isFinite(j.salary?.minToman)&&j.salary.minToman>0&&fn(j)?[JSON.stringify([fn(j),knownPeriod(j)?j.salary.period:''])]:[])
   for(const [key,rows] of groups){
     const [name,period]=JSON.parse(key)
     const values=rows.map(j=>j.salary.minToman)
     salaryRows.push({dimension,name,period,n:values.length,min:Math.min(...values),median:median(values),max:Math.max(...values)})
   }
 }
 const money=n=>(n/1e6).toLocaleString('fa-IR',{maximumFractionDigits:2})
 write('salary-stats.json',JSON.stringify({now,metric:'disclosed salary lower bounds',groups:salaryRows}))
 page('salaries/','تحلیل حقوق','<p>میانه و بازهٔ کف حقوق اعلام‌شده، به میلیون تومان. دوره‌های پرداخت جدا هستند؛ دوره خالی یعنی دوره پرداخت اعلام نشده و این نمونه‌ها جداگانه محاسبه شده‌اند؛ میانه گروه‌های کمتر از سه نمونه نمایش داده نمی‌شود.</p>'+['حوزه','سطح','شهر'].map(d=>'<div class="plot"><h2>'+d+'</h2><div style="overflow-x:auto"><table><thead><tr><th>گروه</th><th>دوره</th><th>تعداد</th><th>کمینه</th><th>میانه</th><th>بیشینه</th></tr></thead><tbody>'+salaryRows.filter(x=>x.dimension===d).sort((a,b)=>b.n-a.n).map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.period||'—')+'</td><td>'+fa(x.n)+'</td><td>'+money(x.min)+'</td><td>'+(x.n<3?'نمونه ناکافی':money(x.median))+'</td><td>'+money(x.max)+'</td></tr>').join('')+'</tbody></table></div></div>').join(''))
 const weeks=new Map()
 for(const j of all){
   const t=Date.parse(j.first)
   if(!Number.isFinite(t)||t>Date.parse(now))continue
   const day=new Date(t);day.setUTCHours(0,0,0,0);day.setUTCDate(day.getUTCDate()-((day.getUTCDay()+6)%7))
   const week=day.toISOString().slice(0,10)
   if(!weeks.has(week))weeks.set(week,new Map())
   const counts=weeks.get(week)
   for(const s of new Set(j.primary||[]))counts.set(s,(counts.get(s)||0)+1)
 }
 const series=[...weeks].sort((a,b)=>a[0].localeCompare(b[0])).slice(-12)
 const popular=[...group(all,j=>j.primary||[])].sort((a,b)=>b[1].length-a[1].length).slice(0,12).map(x=>x[0])
 write('skill-trends.json',JSON.stringify({now,weeks:series.map(([week,counts])=>({week,skills:Object.fromEntries(counts)}))}))
 page('skill-trends/','ترند تاریخی تکنولوژی‌ها','<p>تعداد آگهی‌های اولین‌بار مشاهده‌شده در هر هفته؛ بر اساس آخرین نسخهٔ مهارت‌های آرشیو. هفتهٔ جاری ممکن است ناقص باشد.</p><div class="plot" style="overflow-x:auto"><table><thead><tr><th>مهارت</th>'+series.map(([w])=>'<th dir="ltr">'+w+'</th>').join('')+'</tr></thead><tbody>'+popular.map(s=>'<tr><th>'+esc(s)+'</th>'+series.map(([,m])=>'<td>'+fa(m.get(s)||0)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>')
 const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 const duplicates=group(jobs,j=>j.company&&j.title&&j.location?[JSON.stringify([normalize(j.company),normalize(j.title),normalize(j.location)])]:[])
 const matches=[...duplicates.values()].filter(rows=>new Set(rows.map(j=>j.source)).size>1)
 write('possible-duplicates.json',JSON.stringify({now,groups:matches.map(rows=>rows.map(j=>({id:j.id,source:j.source,title:j.title,company:j.company,url:j.url})))}))
 page('duplicates/','آگهی‌های احتمالاً تکراری','<p>تطابق عنوان، شرکت و شهر در چند منبع. موارد احتمالی هستند و هیچ آگهی به صورت خودکار حذف نمی‌شود.</p>'+ (matches.map(rows=>'<div class="plot"><h2>'+esc(rows[0].title)+' · '+esc(rows[0].company)+'</h2>'+rows.map(j=>'<p><a href="'+esc(base+link(j))+'">'+esc(j.source)+' · '+esc(j.title)+'</a></p>').join('')+'</div>').join('')||'<p>تطابقی پیدا نشد.</p>'))
 const prior=all.filter(j=>Date.parse(j.first)>=since-7*86400000&&Date.parse(j.first)<since)
 const radar=(fn)=>{const a=group(recent,fn),b=group(prior,fn);return [...new Set([...a.keys(),...b.keys()])].map(name=>({name,current:a.get(name)?.length||0,previous:b.get(name)?.length||0})).sort((x,y)=>y.current-x.current||y.previous-x.previous).slice(0,20)}
 const radarTable=rows=>'<div class="plot" style="overflow:auto"><table><thead><tr><th>عنوان</th><th>۷ روز اخیر</th><th>۷ روز قبل</th><th>تغییر</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+fa(x.current)+'</td><td>'+fa(x.previous)+'</td><td>'+ (x.previous?((x.current>=x.previous?'+':'')+fa(Math.round((x.current-x.previous)*100/x.previous))+'٪'):x.current?'جدید':'—')+'</td></tr>').join('')+'</tbody></table></div>'
 page('radar/','رادار بازار کار','<p>مقایسه اولین مشاهده آگهی‌ها در دو بازه هفت روزه؛ تغییر پوشش منابع می‌تواند بر آمار اثر بگذارد.</p><h2>حوزه‌ها</h2>'+radarTable(radar(j=>[labels[j.type]]))+'<h2>تکنولوژی‌ها</h2>'+radarTable(radar(j=>j.primary||[])))
 page('roadmap/','اولویت یادگیری مهارت‌ها','<p>بر اساس فراوانی مهارت‌های اصلی در آگهی‌های فعال؛ نه ترتیب آموزشی یا پیش‌نیاز یادگیری.</p><div class="plots">'+Object.entries(labels).map(([key,title])=>{const rows=jobs.filter(j=>j.type===key),skills=[...group(rows,j=>j.primary||[])].sort((a,b)=>b[1].length-a[1].length).slice(0,12);return '<div class="plot"><h2>'+esc(title)+'</h2><p>'+fa(rows.length)+' آگهی فعال</p>'+skills.map(([name,items])=>'<div class="roadmap-skill"><span>'+esc(name)+'</span><b>'+fa(Math.round(items.length*100/rows.length))+'٪</b><progress max="100" value="'+Math.round(items.length*100/rows.length)+'"></progress></div>').join('')+'</div>'}).join('')+'</div>')
 const career=Object.entries(labels).map(([key,name])=>{
   const rows=jobs.filter(j=>j.type===key),n=rows.length
   const paid=rows.filter(j=>['monthly','month','ماهانه'].includes(j.salary?.period)&&Number.isFinite(j.salary.minToman)&&j.salary.minToman>0)
   const pct=k=>n?fa(Math.round(k*100/n))+'٪':'—'
   const current=recent.filter(j=>j.type===key).length,previous=prior.filter(j=>j.type===key).length
   return [name,fa(n),paid.length>=3?money(median(paid.map(j=>j.salary.minToman)))+' ('+fa(paid.length)+' نمونه)':'—',pct(rows.filter(j=>j.remote||j.mode==='ترکیبی').length),pct(rows.filter(j=>/junior|جونیور|مبتدی/i.test(j.level||'')).length),previous?fa(Math.round((current-previous)*100/previous))+'٪':'—',fa(new Set(rows.map(j=>j.company).filter(Boolean)).size)]
 })
 page('career/','مقایسه مسیرهای شغلی','<p>مقایسه حوزه‌ها بر اساس آگهی‌های فعال؛ حقوق: میانه کف ماهانه به میلیون تومان با حداقل سه نمونه. سهم‌ها از کل آگهی‌ها محاسبه شده‌اند.</p><div class="plot" style="overflow:auto"><table><thead><tr>'+['حوزه','فرصت فعال','حقوق','دورکاری یا ترکیبی','جونیور','تغییر هفتگی','شرکت‌ها'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+career.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>')
 const companyHistory=group(all,j=>[j.company]),activeCompanies=group(jobs,j=>[j.company])
 const end=Date.parse(now),weekMs=7*86400000
 const hiring=[...companyHistory].map(([name,rows])=>{
   const counts=Array(8).fill(0)
   for(const j of rows){const age=end-Date.parse(j.first);if(age>=0&&age<8*weekMs)counts[7-Math.floor(age/weekMs)]++}
   const active=activeCompanies.get(name)||[],roles=[...group(active,j=>[labels[j.type]])].sort((a,b)=>b[1].length-a[1].length)
   return {name,counts,active:active.length,role:roles[0]?.[0]||'—'}
 }).filter(x=>x.counts.some(Boolean)||x.active).sort((a,b)=>b.counts[7]-a.counts[7]||b.active-a.active)
 page('hiring/','تقویم استخدام شرکت‌ها','<p>هشت بازه هفت روزه تا آخرین جمع‌آوری؛ تعداد اولین مشاهده آگهی‌ها، نه تعداد استخدام واقعی. از راست قدیمی به جدید.</p><div class="plots">'+hiring.slice(0,60).map(x=>'<div class="plot"><h2>'+ (x.active?'<a href="../companies/'+slug(x.name)+'/">'+esc(x.name)+'</a>':esc(x.name))+'</h2><p>'+fa(x.active)+' فعال · '+esc(x.role)+'</p><div class="hiring-bars">'+x.counts.map((n,i)=>'<div><span>'+fa(n)+'</span><i style="height:'+Math.round(n*64/Math.max(1,...x.counts))+'px"></i><small>'+fa(i+1)+'</small></div>').join('')+'</div></div>').join('')+'</div>')
 const table=(headers,rows)=>'<div class="plot" style="overflow:auto"><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.slice(0,12).map(row=>'<tr>'+row.map(x=>'<td>'+esc(String(x??'—'))+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'">داده کافی نیست</td></tr>')+'</tbody></table>'+(rows.length>12?'<details class="more-data"><summary>نمایش '+fa(rows.length-12)+' ردیف دیگر</summary><table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(12).map(row=>'<tr>'+row.map(x=>'<td>'+esc(String(x??'—'))+'</td>').join('')+'</tr>').join('')+'</tbody></table></details>':'')+'</div>'
 const pairs=new Map()
 for(const j of jobs){const skills=[...new Set(j.primary||[])].sort();for(let i=0;i<skills.length;i++)for(let k=i+1;k<skills.length;k++){const key=JSON.stringify([skills[i],skills[k]]);pairs.set(key,(pairs.get(key)||0)+1)}}
 const combinations=[...pairs].map(([key,count])=>({skills:JSON.parse(key),count})).sort((a,b)=>b.count-a.count)
 const network=()=>{const edges=combinations.slice(0,12),nodes=[...new Set(edges.flatMap(x=>x.skills))].slice(0,16),pos=new Map(nodes.map((s,i)=>[s,[220+165*Math.cos(i*2*Math.PI/nodes.length),160+115*Math.sin(i*2*Math.PI/nodes.length)]]));return '<div class="plot"><h2>شبکه مهارت‌ها</h2><svg viewBox="0 0 440 320" width="100%" role="img" aria-label="شبکه هم‌وقوع مهارت‌ها">'+edges.filter(x=>x.skills.every(s=>pos.has(s))).map(x=>{const [a,b]=x.skills.map(s=>pos.get(s));return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#7aa99f" stroke-width="'+Math.min(6,1+Math.log2(x.count))+'"><title>'+fa(x.count)+' آگهی</title></line>'}).join('')+nodes.map(s=>{const [x,y]=pos.get(s);return '<a href="'+esc(base+'?tech='+encodeURIComponent(s))+'"><circle cx="'+x+'" cy="'+y+'" r="17" fill="#08776b"/><text x="'+x+'" y="'+(y+28)+'" text-anchor="middle" font-size="11" fill="currentColor">'+esc(s)+'</text></a>'}).join('')+'</svg></div>'}
 page('skill-opportunity/','ترکیب مهارت‌های پرتقاضا',network()+'<p>تعداد آگهی‌های فعال دارای هر دو مهارت؛ نه میزان رقابت متقاضیان.</p>'+table(['مهارت اول','مهارت دوم','آگهی فعال'],combinations.slice(0,100).map(x=>[...x.skills,fa(x.count)])))
 const activeIds=new Set(jobs.map(j=>j.id))
 const lifetime=Object.entries(labels).map(([role,name])=>{const values=all.filter(j=>j.type===role&&!activeIds.has(j.id)&&end-Date.parse(j.seen)>=7*86400000).map(j=>(Date.parse(j.seen)-Date.parse(j.first))/86400000).filter(n=>Number.isFinite(n)&&n>=0);return {role,name,n:values.length,medianDays:values.length>=3?median(values):null}})
 page('lifetime/','مدت مشاهده آگهی‌ها','<p>فاصله اولین و آخرین مشاهده برای آگهی‌های غیرفعال که دست‌کم هفت روز مشاهده نشده‌اند؛ نه زمان واقعی بسته شدن یا استخدام.</p>'+table(['حوزه','نمونه','میانه روز'],lifetime.map(x=>[x.name,fa(x.n),x.medianDays===null?'—':fa(Math.round(x.medianDays*10)/10)])))
 const gaps=[]
 for(const [dimension,fn] of [['سطح',j=>[j.level]],['شهر',j=>[j.location]],['مهارت',j=>j.primary||[]],['شیوه کار',j=>[j.mode]]]){
   const buckets=group(jobs,j=>salaryFloor(j)!==null?fn(j).filter(Boolean).map(v=>JSON.stringify([j.type,knownPeriod(j)?j.salary.period:'',v])):[])
   for(const [key,rows] of buckets){const [role,period,value]=JSON.parse(key);gaps.push({dimension,role,period,value,n:rows.length,medianToman:rows.length>=3?median(rows.map(j=>j.salary.minToman)):null})}
 }
 gaps.sort((a,b)=>a.dimension.localeCompare(b.dimension)||a.role.localeCompare(b.role)||a.period.localeCompare(b.period)||b.medianToman-a.medianToman)
 if(!gaps.length){for(const j of jobs.filter(j=>salaryFloor(j)!==null)){gaps.push({dimension:'آگهی',role:j.type,period:knownPeriod(j)?j.salary.period:'',value:j.title,n:1,medianToman:null})}}
 page('salary-gap/','مقایسه شکاف حقوقی','<p>میانه کف حقوق به میلیون تومان؛ گروه‌های کم‌نمونه نمایش داده می‌شوند ولی میانه آن‌ها گزارش نمی‌شود. مقایسه فقط در حوزه و دوره پرداخت یکسان معتبر است.</p>'+table(['معیار','حوزه','دوره','گروه','نمونه','میانه'],gaps.map(x=>[x.dimension,labels[x.role],x.period||'—',x.value,fa(x.n),x.medianToman===null?'نمونه ناکافی':money(x.medianToman)])))
 const datasets={schemaVersion:1,generatedAt:now,skillCombinations:combinations,listingObservationDuration:lifetime,salaryGroups:gaps,methodology:{salary:'Disclosed lower bounds in tomans, grouped by pay period; median requires minimum 3 observations; unknown periods grouped separately, not assumed monthly.',duration:'First to last observation, inactive listings unseen for at least 7 days.',skills:'Co-occurrence of extracted primary skills in active listings.'}}
 write('analysis.json',JSON.stringify(datasets,null,2))
 const reportLinks=[]
 const reportGroups=new Map()
 for(const j of all){const t=Date.parse(j.first);if(!Number.isFinite(t)||t>end)continue;const d=new Date(t),month=d.toISOString().slice(0,7);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));for(const key of ['monthly/'+month,'weekly/'+d.toISOString().slice(0,10)]){if(!reportGroups.has(key))reportGroups.set(key,[]);reportGroups.get(key).push(j)}}
 const counts=(rows,fn)=>[...group(rows,fn)].map(([name,items])=>({name,count:items.length})).sort((a,b)=>b.count-a.count)
 for(const [key,rows] of [...reportGroups].sort((a,b)=>b[0].localeCompare(a[0]))){
   const path='reports/'+key+'/',weekly=key.startsWith('weekly/'),date=key.split('/')[1],start=Date.parse(date+(weekly?'':'-01')),stop=weekly?start+weekMs:Date.UTC(new Date(start).getUTCFullYear(),new Date(start).getUTCMonth()+1,1)
   const salary=Object.entries(labels).flatMap(([role,name])=>[...group(rows.filter(j=>j.type===role&&Number.isFinite(j.salary?.minToman)&&j.salary.minToman>0),j=>[knownPeriod(j)?j.salary.period:'\u00a0'])].map(([period,items])=>({role,name,period,n:items.length,medianToman:items.length>=3?median(items.map(j=>j.salary.minToman)):null})))
   const report={schemaVersion:1,generatedAt:now,periodStart:new Date(start).toISOString(),periodEndExclusive:new Date(stop).toISOString(),partial:end<stop,count:rows.length,roles:counts(rows,j=>[labels[j.type]]),skills:counts(rows,j=>j.primary||[]),companies:counts(rows,j=>[j.company]),remoteOrHybrid:rows.filter(j=>j.remote||j.mode==='ترکیبی').length,junior:rows.filter(j=>/junior|جونیور|مبتدی/i.test(j.level||'')).length,salary,methodology:'Grouped by first observation UTC; latest archived listing fields, not frozen historical snapshots. Source coverage varies.'}
   const title=(weekly?'گزارش هفتگی ':'گزارش ماهانه ')+date
   const frozen=fs.existsSync('frozen-reports/'+key+'/report.json')
   page(path,title,'<p>'+fa(rows.length)+' آگهی اولین‌بار مشاهده‌شده · '+(report.partial?'بازه هنوز کامل نیست':'بازه پایان یافته')+'</p><p>بر اساس آخرین نسخه آرشیو؛ پوشش منابع متغیر است.</p><p><a href="report.json">JSON</a> · <a href="report.md">Markdown</a>'+(report.partial||!frozen?'':' · <a href="frozen.json">نسخه ثابت</a>')+'</p>'+[['حوزه‌ها',report.roles],['مهارت‌ها',report.skills],['شرکت‌ها',report.companies]].map(([label,items])=>'<h2>'+label+'</h2>'+table(['عنوان','تعداد'],items.slice(0,20).map(x=>[x.name,fa(x.count)]))).join('')+'<p>دورکاری یا ترکیبی: '+fa(report.remoteOrHybrid)+' · جونیور: '+fa(report.junior)+'</p>'+table(['حوزه','دوره حقوق','نمونه','میانه میلیون تومان'],salary.map(x=>[x.name,x.period.trim()||'—',fa(x.n),x.medianToman===null?'—':money(x.medianToman)])))
   write(path+'report.json',JSON.stringify(report,null,2))
   write(path+'report.md','# '+title+'\n\n'+report.methodology+'\n\n```json\n'+JSON.stringify(report,null,2)+'\n```\n')
   reportLinks.push({path,title,count:rows.length,partial:report.partial})
 }
 fs.mkdirSync('dist/reports',{recursive:true})
 write('reports/index.json',JSON.stringify({generatedAt:now,reports:reportLinks},null,2))
 page('reports/','آرشیو گزارش‌های بازار کار','<div class="plots">'+reportLinks.map(x=>'<a class="plot" href="../'+x.path+'"><h2>'+esc(x.title)+'</h2><p>'+fa(x.count)+' آگهی'+(x.partial?' · ناقص':'')+'</p></a>').join('')+'</div>')
 const addGraph=(path,html)=>{const x=bodies.get(path);if(x)bodies.set(path,{...x,body:html+x.body})}
 addGraph('skill-opportunity/',graph('ترکیب‌های پرتکرار',combinations.map(x=>[x.skills.join(' + '),x.count])))
 addGraph('lifetime/',graph('میانه مدت مشاهده',lifetime.filter(x=>x.medianDays!==null).map(x=>[x.name,x.medianDays]),'روز'))
 addGraph('salary-gap/',graph('تعداد نمونه‌های حقوق بر اساس حوزه',Object.entries(labels).map(([k,v])=>[v,jobs.filter(j=>j.type===k&&j.salary?.minToman>0).length])))
 addGraph('career/',roleGraph(jobs))
 addGraph('radar/',graph('آگهی‌های تازه در هفت روز اخیر',radar(j=>[labels[j.type]]).map(x=>[x.name,x.current])))
 addGraph('weekly/',roleGraph(recent))
 addGraph('skill-trends/',graph('مهارت‌های پرتکرار آرشیو',popular.map(s=>[s,all.filter(j=>(j.primary||[]).includes(s)).length])))
 addGraph('hiring/',graph('شرکت‌های فعال در هفته اخیر',hiring.map(x=>[x.name,x.counts[7]])))
 addGraph('salaries/',graph('پوشش حقوق اعلام‌شده',Object.entries(labels).map(([k,v])=>[v,jobs.filter(j=>j.type===k&&j.salary?.minToman>0).length])))
 for(const [key,rows] of reportGroups){const path='reports/'+key+'/';addGraph(path,roleGraph(rows));const x=bodies.get(path);page(path,x.title,x.body)}
 addGraph('health/',graph('آگهی‌های دریافت‌شده در آخرین اجرا',Object.entries(status||{}).map(([k,v])=>[k,Number(v?.count)||0])))
 for(const path of ['health/']){const x=bodies.get(path);if(x)page(path,x.title,x.body)}
 const previousWeek=all.filter(j=>Date.parse(j.first)>=since-7*86400000&&Date.parse(j.first)<since)
 const insights=[fa(recent.length)+' آگهی در هفت روز اخیر برای اولین بار مشاهده شده است.']
 if(previousWeek.length>=10)insights.push('تغییر تعداد اولین مشاهده نسبت به هفت روز قبل: '+fa(Math.round((recent.length-previousWeek.length)*100/previousWeek.length))+'٪؛ پوشش منابع ممکن است تغییر کرده باشد.')
 const leading=top[0];if(leading)insights.push('پرتکرارترین مهارت اصلی در آگهی‌های تازه: '+leading[0]+' ('+fa(leading[1].length)+' آگهی).')
 const insightHtml='<div class="plot market-insights"><h2>خلاصه هفت روز اخیر</h2>'+insights.map(x=>'<p>'+esc(x)+'</p>').join('')+'</div>'
 const mergeGroups=[
 ['compensation/','حقوق و مسیر شغلی',['salaries/','salary-gap/','career/']],
 ['demand/','مهارت و تقاضا',['skill-opportunity/','skill-trends/','roadmap/']],
 ['market-trends/','روند بازار',['radar/','hiring/','lifetime/','weekly/']]
 ]
 for(const [path,title,items] of mergeGroups){
   page(path,title,'<div class="market-tabs">'+items.map(k=>'<a href="#'+k.slice(0,-1)+'">'+esc(bodies.get(k).title)+'</a>').join('')+'</div>'+items.map(k=>{const x=bodies.get(k);return '<div class="merged-section" id="'+k.slice(0,-1)+'"><h2>'+esc(x.title)+'</h2>'+x.body+'</div>'}).join(''))
   for(const k of items){const x=bodies.get(k);page(k,x.title,'<p><a href="../'+path+'#'+k.slice(0,-1)+'">مشاهده تحلیل در داشبورد یکپارچه ←</a></p>'+x.body)}
 }
 const intel=require('./intelligence.cjs').intelligence(jobs,all,now,status)
 fs.mkdirSync('dist/intelligence',{recursive:true})
 write('intelligence/data.json',JSON.stringify(intel))
 page('intelligence/','هوش بازار کار','<p>بر اساس اولین مشاهده و نسخه فعلی آرشیو؛ تغییر پوشش منابع بر نتایج اثر دارد. <a href="data.json">داده JSON</a></p><h2>هوش استخدام شرکت‌ها</h2>'+table(['شرکت','فعال','تازه در ۷ روز','آرشیو','دارای تغییر'],intel.companies.slice(0,30).map(x=>[x.name,fa(x.active),fa(x.recent),fa(x.archived),fa(x.revised)]))+'<h2>رادار تغییر تقاضا</h2><p>مقایسه دو بازه هفت روزه؛ در صورت اختلال یا نبود پوشش منابع، درصد تغییر منتشر نمی‌شود. حداقل ۵ نمونه قبلی و ۲۰ آگهی کل در هر بازه. تغییر تعداد، نه پیش‌بینی.</p>'+table(['مهارت','قبلی','فعلی','تغییر درصد'],intel.radar.slice(0,30).map(x=>[x.skill,fa(x.before),fa(x.current),fa(x.change)]))+'<h2>مقایسه حقوق مشابه</h2><p>میانه حد پایین حقوق اعلام‌شده به تومان، حداقل ۵ نمونه در گروه همسان تخصص، شهر، سطح و دوره پرداخت.</p>'+table(['تخصص / شهر / سطح / دوره','نمونه','میانه تومان'],intel.salary.map(x=>[x.group.join(' / '),fa(x.n),fa(x.median)])))
 const topics=[['python','بازار کار Python',j=>(j.primary||[]).some(s=>entityKey('skill',s)==='python')],['react','بازار کار React',j=>(j.primary||[]).some(s=>entityKey('skill',s)==='react')],['backend','بازار کار Backend',j=>j.type==='back'],['frontend','بازار کار Frontend',j=>j.type==='front'],['remote','استخدام دورکار فناوری',j=>j.remote||j.mode==='دورکاری'],['salary','حقوق پیشنهادی فناوری',j=>!!j.salary?.raw]]
 for(const [key,title,filter] of topics){
   const rows=jobs.filter(filter),path='insights/'+key+'/'
   const sources=[...group(rows,j=>[j.source])].map(([name,v])=>[name,fa(v.length)])
   page(path,title,'<p>در تصویر داده '+esc(now)+'، '+fa(rows.length)+' آگهی از '+fa(jobs.length)+' آگهی فعال مشاهده‌شده با این موضوع مرتبط است؛ نه سرشماری بازار.</p>'+kpis(rows)+table(['منبع','تعداد'],sources)+roleGraph(rows)+'<p>حقوق پیشنهادی آگهی معادل دریافتی کارکنان نیست. <a href="../../methodology/">روش‌شناسی</a> · <a href="../../data/jobs.json">داده خام</a> · <a href="../../intelligence/">تحلیل حقوق</a></p>'+cards(rows.slice(0,20)))
   write(path+'evidence.json',JSON.stringify({generatedAt:now,count:rows.length,population:jobs.length,jobIds:rows.map(j=>j.id),sources:Object.fromEntries([...group(rows,j=>[j.source])].map(([n,v])=>[n,v.length]))}))
 }
 page('insights/','گزارش‌های تخصصی بازار فناوری','<div class="plots">'+topics.map(([key,title])=>'<a class="plot" href="'+key+'/">'+esc(title)+'</a>').join('')+'</div>')
 const sectionsUI=[
 ['حقوق و مسیر شغلی',[['compensation','داشبورد حقوق و مسیر شغلی']]],
 ['مهارت و تقاضا',[['demand','داشبورد مهارت‌ها']]],
 ['روند بازار',[['market-trends','داشبورد روند بازار'],['charts','نمودارها']]],
 ['گزارش‌ها و داده',[['reports','آرشیو گزارش‌ها'],['weekly','هفت روز اخیر'],['data','دانلود داده']]]
 ]
 const navGroup=(title,items)=>'<div class="plot market-group"><h2>'+esc(title)+'</h2>'+items.map(([k,v])=>'<a href="../'+k+'/">'+esc(v)+' <span aria-hidden="true">←</span></a>').join('')+'</div>'
 page('analysis/','تحلیل بازار کار',kpis(jobs)+insightHtml+'<div class="plots">'+sectionsUI.map(([title,items])=>navGroup(title,items)).join('')+'</div><p><a href="../analysis.json">JSON تحلیل‌ها</a> · <a href="../reports/index.json">فهرست گزارش‌ها</a></p>')
 page('market/','بازار کار فناوری',kpis(jobs)+insightHtml+'<div class="plots">'+[
 ['تحلیل و گزارش',[['insights','گزارش‌های تخصصی'],['intelligence','هوش بازار کار'],['analysis','تحلیل بازار کار'],['reports','گزارش‌های هفتگی و ماهانه']]],
 ['جست‌وجو در بازار',[['companies','شرکت‌ها'],['cities','شهرها'],['skills','تکنولوژی‌ها']]],
 ['داده و منابع',[['data','دانلود داده'],['feeds','RSS'],['health','سلامت منابع'],['duplicates','آگهی‌های احتمالاً تکراری']]]
 ].map(([title,items])=>navGroup(title,items)).join('')+'</div>')
 write('analysis.md','# Iran Tech Jobs — Analytics\\n\\n'+sectionsUI.map(([title,items])=>'## '+title+'\\n'+items.map(([k,v])=>'- ['+v+']('+base+k+'/)').join('\\n')).join('\\n\\n')+'\\n\\n- [Structured data]('+base+'analysis.json)\\n- [Report index]('+base+'reports/index.json)\\n')
 return paths
}
