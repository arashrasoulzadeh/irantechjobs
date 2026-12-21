const fs=require('node:fs')
module.exports=function({jobs,all,now,base,head,esc,write,finish,link}){
 const provenance={schemaVersion:1,generatedAt:now,source:base+'data/',methodology:base+'methodology/',salaryUnit:'toman',coverage:'Observed technology vacancies in Iran; not a census'}
 const save=(name,rows)=>write('data/'+name+'.json',JSON.stringify({...provenance,count:rows.length,results:rows}))
 const group=(fn)=>{const m=new Map();for(const j of jobs)for(const k of new Set(fn(j).filter(Boolean))){if(!m.has(k))m.set(k,[]);m.get(k).push(j)}return [...m].map(([name,rows])=>({name,count:rows.length,jobIds:rows.map(j=>j.id)})).sort((a,b)=>b.count-a.count)}
 fs.copyFileSync('dist/jobs.json','dist/data/jobs.json');fs.copyFileSync('dist/jobs.csv','dist/data/jobs.csv')
 save('companies',group(j=>[j.company]));save('skills',group(j=>j.skills||[]));save('cities',group(j=>[j.location]))
 const groups=new Map()
 for(const j of jobs){const s=j.salary;if(!Number.isFinite(s?.minToman)||s.minToman<=0)continue;const key=JSON.stringify([j.type,s.period||null]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(s.minToman)}
 save('salaries',[...groups].map(([k,v])=>{v.sort((a,b)=>a-b);const [role,period]=JSON.parse(k);return {role,period,n:v.length,medianLowerBoundToman:v.length>=3?(v[Math.floor((v.length-1)/2)]+v[Math.ceil((v.length-1)/2)])/2:null}}))
 save('changelog',all.filter(j=>j.revision>1).map(j=>({id:j.id,revision:j.revision,fields:j.changes||[],lastObserved:j.seen,url:base+link(j)})))
 write('data/statistics.json',JSON.stringify({...provenance,active:jobs.length,archived:all.length-jobs.length,roles:group(j=>[j.type]),salaryDisclosed:jobs.filter(j=>j.salary?.raw).length}))
 const endpoints=['jobs.json','jobs.csv','companies.json','skills.json','cities.json','salaries.json','statistics.json','changelog.json']
 const methodology='آگهی‌ها از جابینجا، جاب‌ویژن، ایران‌تلنت و لینکدین گردآوری می‌شوند. تاریخ اولین و آخرین مشاهده با تاریخ انتشار متفاوت است. آگهی پس از هفت روز عدم مشاهده یا پایان مهلت از فهرست فعال خارج می‌شود. عدم مشاهده به معنی تأیید بسته شدن موقعیت نیست. حقوق به تومان است؛ دوره نامشخص جداگانه محاسبه می‌شود. میانه کف حقوق با حداقل سه نمونه گزارش می‌شود و معادل میانه حقوق واقعی کارکنان نیست. پوشش منابع کامل نیست و خطاهای دسترسی می‌توانند بر نتایج اثر بگذارند. شناسه‌های پایدار و نسخه‌های آرشیو برای پیگیری تغییرات استفاده می‌شوند؛ تکرار بین منابع ممکن است باقی بماند.'
 fs.mkdirSync('dist/methodology',{recursive:true})
 finish('methodology/index.html','<!doctype html><html lang="fa-IR" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head('روش‌شناسی داده','روش جمع‌آوری و محدودیت داده‌های بازار کار فناوری ایران',base+'methodology/',{'@type':'WebPage',dateModified:now})+'<link rel="stylesheet" href="../style.css"></head><body><header><nav><a class="brand" href="../"><img src="../logo.svg" width="42" height="42" alt=""><strong>ایران تک جابز</strong></a></nav></header><main class="dash"><h1>روش‌شناسی و اعتبار داده</h1><p>'+esc(methodology)+'</p><p>آخرین مشاهده مجموعه: <time datetime="'+esc(now)+'">'+esc(now)+'</time></p><h2>داده‌های قابل بررسی</h2>'+endpoints.map(p=>'<p><a href="../data/'+p+'">'+p+'</a></p>').join('')+'<p><a href="https://github.com/arashrasoulzadeh/irantechjobs/issues">گزارش خطا و اصلاح داده</a></p></main></body></html>')
 write('methodology/page.md','# روش‌شناسی\n\n'+methodology+'\n')
 const index='\n## Methodology and datasets\n- '+base+'methodology/\n'+endpoints.map(p=>'- '+base+'data/'+p).join('\n')+'\n'
 fs.appendFileSync('dist/llms.txt',index)
 write('llms-full.txt',fs.readFileSync('dist/llms.txt','utf8')+'\n'+methodology+'\n')
 return ['methodology/']
}
