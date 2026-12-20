const fs=require('node:fs')
const crypto=require('node:crypto')
module.exports=function({jobs,all,status,now,base,head,esc,write,finish,link,labels}){
 const paths=[]
 const fa=n=>n.toLocaleString('fa-IR')
 const slug=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16)
 function page(path,title,body){
   fs.mkdirSync('dist/'+path,{recursive:true})
   const prefix='../'.repeat(path.split('/').filter(Boolean).length)
   finish(path+'index.html','<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+head(title,title+' | ایران تک جابز',base+path,{'@type':'CollectionPage',name:title,dateModified:now})+'<link rel="stylesheet" href="'+prefix+'style.css"></head><body><header><nav><a href="'+prefix+'">ایران تک جابز</a><a href="'+prefix+'market/">بازار کار</a></nav></header><main class="dash"><h1>'+esc(title)+'</h1>'+body+'</main></body></html>')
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
 page('market/','مرجع بازار کار فناوری','<div class="plots">'+[['companies','شرکت‌ها'],['cities','شهرها'],['skills','تکنولوژی‌ها'],['feeds','RSS'],['health','سلامت منابع'],['weekly','گزارش هفتگی'],['charts','نمودارها']].map(([k,v])=>'<a class="plot" href="../'+k+'/"><h2>'+v+'</h2></a>').join('')+'</div>')
 return paths
}
