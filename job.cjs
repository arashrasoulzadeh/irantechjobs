module.exports=function job({j,esc,labels,names,detail,head,base,link,schema,title,desc,current,related}){
  const pay=j.salary?.raw?.replace(/Million Toman/i,'میلیون تومان').replace(/and more/i,'و بیشتر').replace(/\d/g,n=>Number(n).toLocaleString('fa-IR'))
  const search=(value,key='q')=>'../../?'+new URLSearchParams({[key]:value}).toString()+'#results'
  const chips=arr=>'<div class="tags">'+arr.map(k=>'<a class="job-tag" href="'+esc(search(k))+'">'+esc(k)+'</a>').join('')+'</div>'
  const block=(t,html)=>html?'<div class="jobblock"><h2>'+t+'</h2>'+html+'</div>':''
  const facts=[j.company,j.location,j.district!==j.location&&j.district,j.mode,j.level].filter(Boolean)
  const intro=[j.company?'شرکت '+j.company:'کارفرما','برای موقعیت «'+j.title+'» در '+j.location+' نیرو می‌پذیرد.'].join(' ')
  const skills=(j.skills||[]).filter(k=>!j.primary.includes(k))
  return `<!doctype html><html lang="fa-IR" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${head(title,desc,base+link(j),schema)}${current?'':'<meta name="robots" content="noindex">'}<link rel="alternate" type="text/markdown" href="job.md"><link rel="stylesheet" href="../../style.css?v=4"></head>
<body><header><nav><a class="brand" href="../../" rel="home" aria-label="ایران تک جابز، صفحهٔ اصلی"><img src="../../logo.svg" width="42" height="42" alt=""><strong>ایران تک جابز</strong></a><a class="chartlink" href="../../charts/">نمودارها</a><a href="../../">آگهی‌ها ←</a></nav></header>
<main><div class="crumb"><a href="../../" id="back">بازگشت به نتایج</a> / <a href="../../?role=${j.type}">${labels[j.type]}</a> / ${names[j.source]}</div>
<div class="jobhead"><div class="badge ${j.type}">${require('./site/icons.js')(j)}</div><small>${labels[j.type]} · ${names[j.source]}</small><h1 dir="auto">${esc(j.title)}</h1><p>${facts.map(t=>'<a class="job-fact" href="'+esc(search(t,t===j.location?'city':t===j.level?'level':'q'))+'"><bdi>'+esc(t)+'</bdi></a>').join('  ·  ')}</p>
<div class="jobactions"><a target="_blank" rel="noopener" href="https://github.com/arashrasoulzadeh/irantechjobs/tree/history/jobs/${j.source}/${j.id}">تاریخچه · نسخهٔ ${j.revision.toLocaleString('fa-IR')} ↗</a><button id="bookmark" data-url="${esc(j.url)}">نشان کردن</button><a class="md" href="job.md">Markdown ↓</a><button id="share">کپی لینک</button></div></div>
<div class="single"><article>
${!current?'<p role="status">این آگهی در آرشیو است و ممکن است دیگر فعال نباشد.</p>':''}
${block('دربارهٔ موقعیت',j.summary?'<p dir="auto">'+esc(j.summary)+'…</p>':current?'<p>'+esc(intro)+'</p>':'')}
${j.primary.length?block('فناوری‌های اصلی',chips(j.primary)):''}
${skills.length?block('مهارت‌های ذکرشده',chips(skills)):''}
${j.benefits?.length?block('مزایای ذکرشده',chips(j.benefits)):''}
${j.tags?.length?chips(j.tags):''}
${j.changes?.length&&j.revision>1?block('تغییرات آخرین نسخه','<p>'+esc(j.changes.map(k=>({salary:'حقوق',primary:'فناوری اصلی',skills:'مهارت‌ها',mode:'شیوه همکاری',title:'عنوان',location:'شهر',summary:'شرح موقعیت'}[k]||k)).join('، '))+'</p>'):''}
${Number(j.revision)>1?block('سابقه تغییر آگهی','<p>نسخه فعلی: '+esc(Number(j.revision).toLocaleString('fa-IR'))+' · نسخه‌های ثبت‌شده: '+esc(Number(j.revision).toLocaleString('fa-IR'))+'</p><p><a href="https://github.com/arashrasoulzadeh/irantechjobs/tree/history/jobs/'+esc(j.source)+'/'+esc(j.id)+'" target="_blank" rel="noopener noreferrer">مشاهده نسخه‌های ثبت‌شده ↗</a></p>'):''}
${block('مشخصات آگهی','<dl>'+detail+'</dl>')}
</article><div><aside class="actionbox"><small>حقوق اعلامی</small><h2>${esc(pay||'اعلام نشده')}</h2>
<a class="apply" href="${esc(j.url)}" rel="noopener noreferrer" target="_blank">${current?'ارسال رزومه':'بررسی آگهی'} در ${names[j.source]} ↖</a>
<p>شرح کامل و وضعیت پذیرش رزومه را در سایت اصلی بررسی کنید.</p></aside>
${related?'<aside><h2>فرصت‌های مشابه</h2>'+related+'</aside>':''}</div></div></main>
<script src="../../job.js?v=4"></script></body></html>`
}
