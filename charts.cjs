const fa=v=>v.toLocaleString('fa-IR')
const time=v=>new Date(v).toLocaleString('fa-IR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tehran'})
function charts({jobs,trends,labels,esc,base,head,now}){
  const count=fn=>jobs.filter(fn).length
  const paid=jobs.filter(j=>j.salary)
  const remote=count(j=>j.remote||j.mode==='ترکیبی')
  const kpis=[[jobs.length,'آگهی در فهرست'],[new Set(jobs.map(j=>j.company).filter(Boolean)).size,'نام شرکت'],[paid.length,'حقوق اعلام‌شده'],[remote,'دورکاری یا ترکیبی']]
  const group=items=>{
    const counts=new Map()
    for(const v of items.filter(Boolean))counts.set(v,(counts.get(v)||0)+1)
    return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,7)
  }
  function bars(title,entries,caption,theme=''){
    const max=Math.max(1,...entries.map(x=>x[1]))
    const rows=entries.map(([label,n,path])=>{
      const tag=path?'a':'div'
      return '<'+tag+' class="meter" '+(path?'href="../?'+esc(path)+'"':'')+'><bdi>'+esc(label)+'</bdi><span><u style="width:'+n/max*100+'%"></u></span><b>'+fa(n)+'</b></'+tag+'>'
    }).join('')
    return '<div class="plot '+theme+'"><h2>'+title+'</h2><p>'+caption+'</p>'+(rows||'هنوز داده‌ای ثبت نشده است.')+'</div>'
  }
  const roles=Object.entries(labels).map(([k,v])=>[v,count(j=>j.type===k),'role='+k]).sort((a,b)=>b[1]-a[1])
  const skills=group(jobs.flatMap(j=>j.skills||[])).map(([k,n])=>[k,n,'q='+encodeURIComponent(k)])
  const cities=group(jobs.map(j=>j.location)).map(([k,n])=>[k,n,'city='+encodeURIComponent(k)])
  const salary=[0,30,50,70,100].map((v,i,a)=>[i===0?'کمتر از ۳۰':i===4?'۱۰۰ و بیشتر':fa(v)+' تا زیر '+fa(a[i+1]),paid.filter(j=>j.salary.minToman!=null&&j.salary.minToman>=v*1e6&&j.salary.minToman<(a[i+1]||Infinity)*1e6).length])
  const salaryGroups=new Map()
  for(const j of jobs){
    const s=j.salary
    if(!s||!labels[j.type])continue
    const values=[s.minToman,s.maxToman].filter(v=>Number.isFinite(v)&&v>0)
    if(!values.length)continue
    const period=s.period||'نامشخص'
    if(!salaryGroups.has(period))salaryGroups.set(period,new Map())
    const roles=salaryGroups.get(period)
    if(!roles.has(j.type))roles.set(j.type,[])
    roles.get(j.type).push(values)
  }
  const money=n=>fa(Math.round(n/10000)/100)
  const salaryPlots=[...salaryGroups].map(([period,groups])=>{
    const rows=[...groups].map(([key,values])=>({key,n:values.length,lo:Math.min(...values.flat()),hi:Math.max(...values.flat())})).sort((a,b)=>b.hi-a.hi)
    const max=Math.max(1,...rows.map(r=>r.hi))
    return '<div class="plot gold"><h2>بازهٔ حقوق به تفکیک حوزهٔ شغلی</h2><p>میلیون تومان · دوره: '+esc(period)+' · مقادیر اعلام‌شده، نه برآورد بازار</p>'+rows.map(r=>'<a href="../?role='+encodeURIComponent(r.key)+'" style="display:block;margin:1rem 0;text-decoration:none"><bdi>'+esc(labels[r.key])+'</bdi> · '+money(r.lo)+' تا '+money(r.hi)+' · '+fa(r.n)+' آگهی<div dir="ltr" style="position:relative;height:12px;background:#dce7e5;border-radius:6px;margin-top:6px"><span style="position:absolute;left:'+r.lo/max*100+'%;width:'+Math.max(0.5,(r.hi-r.lo)/max*100)+'%;max-width:100%;height:100%;background:#a16a16;border-radius:6px"></span></div></a>').join('')+'<p>مقیاس مشترک: صفر تا '+money(max)+' میلیون تومان. سقف‌های نامشخص تخمین زده نشده‌اند.</p></div>'
  }).join('')||'<div class="plot"><h2>حقوق به تفکیک حوزهٔ شغلی</h2><p>هنوز مبلغ قابل مقایسه‌ای ثبت نشده است.</p></div>'
  const title='نمودارهای بازار کار فناوری ایران'
  const meta=head(title,'تغییر تعداد آگهی‌ها، شهرها، مهارت‌ها و بازه‌های حقوق در ایران تک جابز',base+'charts/',{'@type':'WebPage',name:title,dateModified:now})
  return `<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${meta}<link rel="stylesheet" href="../style.css?v=3"></head>
<body><header><nav><a class="brand" href="../" rel="home" aria-label="ایران تک جابز، صفحهٔ اصلی"><img src="../logo.svg" width="42" height="42" alt=""><strong>ایران تک جابز</strong></a><a href="../">همهٔ آگهی‌ها ←</a></nav></header>
<main class="dash"><h1>نمودارهای بازار کار</h1><p>آگهی‌های ایران تک جابز در ${time(now)} به وقت تهران</p>
<div class="stats">${kpis.map(([n,k])=>'<div><b>'+fa(n)+'</b>'+k+'</div>').join('')}</div>
<div class="plot trend"><div class="bar"><h2>تغییر تعداد آگهی‌ها</h2><select id="metric" aria-label="شاخص نمودار"><option value="active">کل فهرست</option><option value="observed">مشاهده در هر اجرا</option><option value="newJobs">تازه پیدا شده</option><option value="paid">با حقوق در هر اجرا</option></select></div>
<p>حداکثر ۳۰ اجرای اخیر به ترتیب زمان، از چپ به راست. نتیجهٔ هر اجرا به دسترسی منابع بستگی دارد.</p>
<div id="series" dir="ltr"></div><output id="readout"></output>
<details><summary>جدول داده‌ها</summary><table><thead><tr><th>زمان</th><th>فهرست</th><th>مشاهده</th><th>جدید</th><th>با حقوق</th></tr></thead><tbody>${trends.slice(-30).reverse().map(t=>'<tr><td>'+time(t.now)+'</td>'+[t.active,t.observed,t.newJobs,t.paid].map(n=>'<td>'+fa(n)+'</td>').join('')+'</tr>').join('')}</tbody></table></details></div>
<div class="plots">
${bars('حوزه‌های شغلی',roles,'برای دیدن آگهی‌ها روی هر ردیف بزنید.')}
${bars('کف حقوق اعلامی',salary,'میلیون تومان، بدون آگهی‌های فاقد کف مشخص. دورهٔ پرداخت همیشه مشخص نیست.','gold')}
${salaryPlots}
${bars('مهارت‌های پرتکرار',skills,'هر آگهی می‌تواند چند مهارت داشته باشد.','blue')}
${bars('شهرها',cities,'پرتکرارترین مکان‌های ثبت‌شده در فهرست.')}
</div><footer><a href="../trends.json">دریافت تاریخچهٔ آماری</a><a href="../">بازگشت به فرصت‌ها</a></footer>
</main><script type="application/json" id="points">${JSON.stringify(trends.slice(-30)).replaceAll('<','\\u003c')}</script><script src="../charts.js?v=3"></script></body></html>`
}
module.exports=charts
