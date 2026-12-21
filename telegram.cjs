const {fields}=require('./fields.cjs')
const {role,rank}=require('./taxonomy.cjs')
const channels=['job_farsi']
function linkedinJob(links){
 for(const link of links||[]){try{const u=new URL(link);if(u.protocol!=='https:'||!/(^|\.)linkedin\.com$/.test(u.hostname))continue;const id=u.pathname.match(/^\/jobs\/view\/(?:[^/]*-)?(\d+)\/?$/)?.[1];if(id)return 'https://www.linkedin.com/jobs/view/'+id}catch{}}
 return null
}
function parseMessage(row,channel,now){
 if(!channels.includes(channel)||!/^\d+$/.test(row.id)||!Number.isFinite(Date.parse(row.date)))return
 if(Date.parse(row.date)>Date.parse(now)||Date.parse(now)-Date.parse(row.date)>=7*86400000)return
 const linkedinUrl=linkedinJob(row.links)
 const lines=row.text.split(/\n/).map(x=>x.trim()).filter(Boolean)
 const clean=x=>x.replace(/^[^\p{L}\p{N}]+/u,'').replace(/^(?:استخدام|عنوان شغلی|موقعیت شغلی|job title)\s*[:：]?\s*/i,'').trim()
 const title=lines.slice(0,10).map(clean).find(x=>x.length<=120&&role(x)&&/developer|engineer|programmer|devops|frontend|backend|full.?stack|software|data scientist|data analyst|product manager|qa|برنامه.?نویس|توسعه.?دهنده|مهندس نرم.?افزار|تست نرم.?افزار|مدیر محصول/i.test(x))
 if(!title||(!linkedinUrl&&!/استخدام|فرصت شغلی|رزومه|hiring|vacancy|apply|job opening/i.test(row.text)))return
 if(/خارج از ایران|مهاجرت|ترکیه|امارات|دبی|canada|germany|dubai|turkey/i.test(row.text))return
 const location=row.text.match(/تهران|کرج|اصفهان|مشهد|شیراز|تبریز|یزد|قم|رشت|قزوین|اراک|اهواز|ایران/)?.[0]||(/\btehran\b/i.test(row.text)?'تهران':/\biran\b/i.test(row.text)?'ایران':null)
 if(!location)return
 const company=lines.map(x=>x.match(/^(?:نام شرکت|شرکت|company)\s*[:：]\s*(.{2,95})$/i)?.[1]).find(Boolean)||''
 const safe=lines.filter(x=>!/@|https?:|www\.|[۰-۹0-9]{7,}/i.test(x))
 const type=role(title)
 return {...fields(title,safe,location),...rank(title,safe.join(' '),type),source:'telegram',linkedinUrl,title,company,location,type,remote:/دور\s*کار|remote/i.test(row.text),url:'https://t.me/'+channel+'/'+row.id,posted:new Date(row.date).toISOString(),postedField:'telegramMessageDate',seen:now}
}
async function collectTelegram(browser,now){
 const jobs=[],seen=new Set();let pages=0,rawCards=0,rejected=0,attempted=0,lastHttp=null,reason=''
 const page=await browser.newPage()
 try{
 await page.route('**/*',r=>['image','media','font'].includes(r.request().resourceType())?r.abort():r.continue())
 for(const channel of channels){
 let before=''
 for(let i=0;i<25;i++){
 attempted++
 const res=await page.goto('https://t.me/s/'+channel+(before?'?before='+before:''),{waitUntil:'domcontentloaded',timeout:20000})
 lastHttp=res?.status()??null
 if(!res?.ok()){reason='HTTP '+lastHttp;break}
 const rows=await page.locator('.tgme_widget_message[data-post]').evaluateAll(nodes=>nodes.map(n=>({id:n.getAttribute('data-post').split('/').pop(),date:n.querySelector('time')?.dateTime,text:n.querySelector('.tgme_widget_message_text')?.innerText||'',links:[...n.querySelectorAll('.tgme_widget_message_text a[href]')].map(a=>a.href)})))
 if(!rows.length){reason='no public messages';break}
 pages++
 const fresh=rows.filter(x=>/^\d+$/.test(x.id)&&!seen.has(channel+'/'+x.id))
 if(!fresh.length)break
 for(const row of fresh){seen.add(channel+'/'+row.id);rawCards++;const j=parseMessage(row,channel,now);if(j)jobs.push(j);else rejected++}
 before=String(Math.min(...fresh.map(x=>Number(x.id))))
 if(fresh.some(x=>Date.parse(now)-Date.parse(x.date)>=7*86400000))break
 }
 }
 }catch(e){reason='collection failed';console.warn('telegram',e.message.split('\n')[0])}finally{await page.close()}
 if(!jobs.length&&!reason)reason='no matching tech posts'
 console.log('telegram diagnostics',JSON.stringify({pages,rawCards,rejected,count:jobs.length,attempted,lastHttp,reason}))
 return {source:'telegram',jobs,pages,rawCards,rejected,attempted,lastHttp,reason}
}
module.exports={parseMessage,collectTelegram,linkedinJob}
