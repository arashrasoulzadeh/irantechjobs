const fs=require('node:fs')
const crypto=require('node:crypto')
module.exports=function({jobs,all,status,now,base,head,esc,write,finish,link,labels}){
 const paths=[]
 const fa=n=>n.toLocaleString('fa-IR')
 const slug=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16)
 function page(path,title,body){
   fs.mkdirSync('dist/'+path,{recursive:true})
   const prefix='../'.repeat(path.split('/').filter(Boolean).length)
   finish(path+'index.html','<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head(title,title+' | ایران تک جابز',base+path,{'@type':'CollectionPage',name:title,dateModified:now})+'<link rel="stylesheet" href="'+prefix+'style.css"></head><body><header><nav><a class="brand" href="'+prefix+'"><img src="'+prefix+'logo.svg" width="42" height="42" alt=""><strong>ایران تک جابز</strong></a><a href="'+prefix+'market/">بازار کار</a></nav></header><main class="dash market-page"><div class="market-breadcrumb"><a href="'+prefix+'">خانه</a> / <a href="'+prefix+'market/">بازار کار</a></div><h1>'+esc(title)+'</h1>'+body+'</main></body></html>')
   paths.push(path)
 }
 const cards=rows=>rows.map(j=>'<article><div class="info"><a href="'+esc(base+link(j))+'">'+esc(j.title)+'</a><div class="meta">'+esc([j.company,j.location,j.salary?.raw].filter(Boolean).join(' · '))+'</div></div></article>').join('')
 const group=(rows,fn)=>{const m=new Map();for(const j of rows)for(const v of new Set(fn(j).filter(Boolean))){if(!m.has(v))m.set(v,[]);m.get(v).push(j)}return m}
 const sections=[['companies','شرکت‌ها',j=>[j.company]],['cities','شهرها',j=>[j.location]],['skills','تکنولوژی‌ها',j=>j.primary||[]]]
 for(const [key,title,fn] of sections){
   const current=group(jobs,fn),history=group(all,fn)
   const entries=[...current].sort((a,b)=>b[1].length-a[1].length)
   for(const [name,rows] of entries){
     const path=key+'/'+slug(name)+'/'
     page(path,name,'<p>'+fa(rows.length)+' فرصت فعال · '+fa(history.get(name)?.length||0)+' آگهی در آرشیو</p>'+cards(rows))
   }
   page(key+'/',title,'<div class="plots">'+entries.map(([name,rows])=>'<a class="plot" href="'+slug(name)+'/"><h2>'+esc(name)+'</h2><p>'+fa(rows.length)+' فرصت فعال</p></a>').join('')+'</div>')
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
 page('weekly/','گزارش هفت روز اخیر','<div class="plot"><h2>'+fa(recent.length)+' آگهی تازه مشاهده‌شده</h2><p>تا '+esc(now)+'</p></div><div class="plot"><h2>مهارت‌های پرتکرار</h2>'+top.map(([k,v])=>'<p>'+esc(k)+' · '+fa(v.length)+'</p>').join('')+'</div>')
 const median=values=>{const a=values.slice().sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2}
 const salaryRows=[]
 for(const [dimension,fn] of [['حوزه',j=>labels[j.type]],['سطح',j=>j.level],['شهر',j=>j.location]]){
   const groups=group(jobs,j=>j.salary?.period&&Number.isFinite(j.salary.minToman)&&j.salary.minToman>0&&fn(j)?[JSON.stringify([fn(j),j.salary.period])]:[])
   for(const [key,rows] of groups){
     const [name,period]=JSON.parse(key)
     const values=rows.map(j=>j.salary.minToman)
     salaryRows.push({dimension,name,period,n:values.length,min:Math.min(...values),median:median(values),max:Math.max(...values)})
   }
 }
 const money=n=>(n/1e6).toLocaleString('fa-IR',{maximumFractionDigits:2})
 write('salary-stats.json',JSON.stringify({now,metric:'disclosed salary lower bounds',groups:salaryRows}))
 page('salaries/','تحلیل حقوق','<p>میانه و بازهٔ کف حقوق اعلام‌شده، به میلیون تومان. دوره‌های پرداخت جدا هستند؛ گروه‌های کمتر از سه آگهی نمایش داده نمی‌شوند.</p>'+['حوزه','سطح','شهر'].map(d=>'<div class="plot"><h2>'+d+'</h2><div style="overflow-x:auto"><table><thead><tr><th>گروه</th><th>دوره</th><th>تعداد</th><th>کمینه</th><th>میانه</th><th>بیشینه</th></tr></thead><tbody>'+salaryRows.filter(x=>x.dimension===d&&x.n>=3).sort((a,b)=>b.n-a.n).map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.period)+'</td><td>'+fa(x.n)+'</td><td>'+money(x.min)+'</td><td>'+money(x.median)+'</td><td>'+money(x.max)+'</td></tr>').join('')+'</tbody></table></div></div>').join(''))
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
   const paid=rows.filter(j=>j.salary?.period==='monthly'&&Number.isFinite(j.salary.minToman)&&j.salary.minToman>0)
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
 page('market/','مرجع بازار کار فناوری','<div class="plots">'+[['companies','شرکت‌ها'],['cities','شهرها'],['skills','تکنولوژی‌ها'],['feeds','RSS'],['health','سلامت منابع'],['weekly','گزارش هفتگی'],['charts','نمودارها'],['salaries','تحلیل حقوق'],['skill-trends','ترند تکنولوژی‌ها'],['duplicates','آگهی‌های احتمالاً تکراری'],['radar','رادار بازار'],['roadmap','اولویت یادگیری'],['career','مقایسه مسیر شغلی'],['hiring','تقویم استخدام']].map(([k,v])=>'<a class="plot" href="../'+k+'/"><h2>'+v+'</h2></a>').join('')+'</div>')
 return paths
}
