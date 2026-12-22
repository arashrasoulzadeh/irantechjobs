module.exports=function job({j,esc,labels,names,detail,head,base,link,schema,title,desc,current,related,revisions=[]}){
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
<div class="jobactions"><button id="bookmark" data-url="${esc(j.url)}">نشان کردن</button><a class="md" href="job.md">Markdown ↓</a><button id="share">کپی لینک</button></div></div>
<div class="single"><article>
${!current?'<p role="status">این آگهی در آرشیو است و ممکن است دیگر فعال نباشد.</p>':''}
${block('دربارهٔ موقعیت',j.summary?'<p dir="auto">'+esc(j.summary)+'…</p>':current?'<p>'+esc(intro)+'</p>':'')}
${j.primary.length?block('فناوری‌های اصلی',chips(j.primary)):''}
${skills.length?block('مهارت‌های ذکرشده',chips(skills)):''}
${j.benefits?.length?block('مزایای ذکرشده',chips(j.benefits)):''}
${j.tags?.length?chips(j.tags):''}
${block('مشخصات آگهی','<dl>'+detail+'</dl>')}
${revisions.length?'<details class="revision-history"><summary>سابقه تغییرات آگهی</summary><p>زمان ثبت تغییر در آرشیو، نه لزوماً زمان ویرایش در منبع.</p>'+revisions.map(v=>'<h3>نسخه '+esc(v.revision)+' · '+esc(v.observedAt||'')+'</h3><div class="revision-table-wrap"><table class="revision-table"><thead><tr><th scope="col">بخش</th><th scope="col">قبل</th><th scope="col">بعد</th></tr></thead><tbody>'+v.changes.map(c=>'<tr><th scope="row">'+esc(c.label)+'</th>'+[c.before,c.after].map(value=>{const t=value==null?'ثبت نشده':typeof value==='object'?(Array.isArray(value)?value.join('، '):value.raw||JSON.stringify(value)):String(value);return '<td>'+esc(t.length>100?t.slice(0,100)+'…':t)+(t.length>100?'<button type="button" class="revision-expand">متن کامل</button><span hidden class="revision-full">'+esc(t)+'</span>':'')+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>').join('')+'<a href="history.json">داده ساختاریافته تاریخچه (JSON)</a></details><dialog id="revision-dialog" aria-label="متن کامل تغییر"><button type="button" class="revision-close">بستن</button><p class="revision-text"></p></dialog>':''}
</article><div><aside class="actionbox"><small>حقوق اعلامی</small><h2>${esc(pay||'اعلام نشده')}</h2>
<a class="apply" href="${esc(j.url)}" rel="noopener noreferrer" target="_blank">${current?'ارسال رزومه':'بررسی آگهی'} در ${names[j.source]} ↖</a>
<p>شرح کامل و وضعیت پذیرش رزومه را در سایت اصلی بررسی کنید.</p></aside>
${related?'<aside><h2>فرصت‌های مشابه</h2>'+related+'</aside>':''}</div></div></main>
<script src="../../job.js?v=4"></script></body></html>`
}
