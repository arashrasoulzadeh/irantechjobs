const JobSearch=(()=>{
  function normalize(value){
    return String(value??'').normalize('NFKC').toLowerCase()
      .replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا')
      .replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
      .replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[\u200c\u200d]/g,' ')
      .replace(/[^a-z0-9\u0621-\u06ff+#]+/g,' ').trim().replace(/\s+/g,' ')
  }
  const synonyms={
    frontend:['front end','فرانت اند','فرانت','فرانتند'],backend:['back end','بک اند','بکند'],
    fullstack:['full stack','فول استک'],devops:['dev ops','دواپس','دو اپس'],
    qa:['کیو ای','تست','تضمین کیفیت','testing','tester'],data:['داده','دیتا'],ai:['هوش مصنوعی','artificial intelligence'],
    mobile:['موبایل','کلاینت موبایل'],lead:['tech lead','تک لید','راهبر فنی'],product:['محصول','پروداکت'],
    senior:['ارشد','سینیور','sr'],junior:['جونیور','تازه کار','jr'],midlevel:['mid level','میانی','میدل'],
    intern:['کاراموز','کار اموز','internship'],remote:['دورکاری','دور کاری','ریموت'],hybrid:['ترکیبی','هیبرید'],onsite:['حضوری','on site'],
    react:['reactjs','react js','ری اکت','ریکت'],native:['نیتیو'],nextjs:['next js','نکست','نکست جی اس'],
    nodejs:['node js','نود جی اس','نود'],vue:['vue js','vuejs','ویو جی اس'],angular:['انگولار'],
    golang:['go','گولنگ','گو لنگ'],python:['پایتون'],php:['پی اچ پی'],typescript:['تایپ اسکریپت','ts'],
    javascript:['جاوا اسکریپت','جاوااسکریپت','js'],java:['جاوا'],dotnet:['دات نت','net'], 'c#':['سی شارپ','c sharp'],
    flutter:['فلاتر'],android:['اندروید'],ios:['ای او اس'],kotlin:['کاتلین'],swift:['سویفت'],django:['جنگو'],laravel:['لاراول'],
    docker:['داکر'],kubernetes:['k8s','کوبرنتیز'],sql:['اس کیو ال'],
    tehran:['تهران'],karaj:['کرج'],isfahan:['اصفهان','esfahan'],shiraz:['شیراز'],mashhad:['مشهد'],tabriz:['تبریز'],
    snapp:['اسنپ'],tapsi:['تپسی'],digikala:['دیجی کالا','دیجیکالا'],azki:['ازکی'],wallex:['والکس'],sadad:['سداد']
  }
  const aliases=new Map()
  for(const [key,values] of Object.entries(synonyms)){
    for(const word of [key,...values]){
      const normal=normalize(word)
      aliases.set(normal,key)
      aliases.set(normal.replaceAll(' ',''),key)
    }
  }
  function words(value){
    const tokens=normalize(value).split(' ').filter(Boolean),out=[]
    for(let i=0;i<tokens.length;){
      let end=Math.min(i+3,tokens.length),word
      while(end>i){
        word=aliases.get(tokens.slice(i,end).join(' '))
        if(word)break
        end--
      }
      if(word){out.push(word);i=end}
      else out.push(tokens[i++])
    }
    return out
  }
  // One insertion, deletion, substitution or adjacent transposition on long words.
  function near(a,b){
    if(Math.min(a.length,b.length)<4||Math.max(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false
    if(a.length>b.length)return near(b,a)
    let i=0
    while(i<a.length&&a[i]===b[i])i++
    if(a.length!==b.length)return a.slice(i)===b.slice(i+1)
    return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
  }
  function field(text,weight){
    const tokens=words(text)
    return {tokens,joined:tokens.join(''),weight}
  }
  const roles={front:'frontend',back:'backend',full:'fullstack'}
  function index(j){
    return [
      field(j.title,12),field(j.company,11),field(j.primary?.join(' '),10),
      field(roles[j.type]||j.type,9),field(j.skills?.join(' '),8),field([...(j.tags||[]),...(j.benefits||[]),j.industry,j.education,j.requirements].join(' '),5),
      field([j.location,j.district,j.level,j.mode,j.remote?'remote':'',j.contract,j.employment].join(' '),7)
    ]
  }
  function score(fields,terms){
    let total=0
    for(const term of terms){
      let best=0
      for(const {tokens,joined,weight} of fields){
        if(tokens.includes(term))best=Math.max(best,weight*10)
        else if(term.length>=2&&term!=='java'&&tokens.some(t=>t.startsWith(term)))best=Math.max(best,weight*6)
        else if(term.length>=3&&!['java','sql','net'].includes(term)&&joined.includes(term))best=Math.max(best,weight*4)
        else if(term.length>=4&&tokens.some(t=>near(t,term)))best=Math.max(best,weight)
      }
      if(!best)return 0
      total+=best
    }
    return total||1
  }
  const matches=(value,q)=>!!score([field(value,1)],words(q))
  // Count each option against the other filters, before pagination.
  function facets(jobs,selected,floors,scoreJob){
    const keys=['company','tech','city','level','floor','source','role','pay','remote','saved']
    const counts=Object.fromEntries(keys.map(k=>[k,new Map()]))
    const ranked=[]
    for(const j of jobs){
      const relevance=scoreJob(j)
      if(!relevance)continue
      const values={
        company:[selected.companyGroup?selected.companyGroup(j):j.company],tech:[...new Set(j.primary||[])],city:[j.location],level:[j.level],
        floor:floors.filter(v=>j.salary?.minToman>=Number(v)*1e6),source:[j.source],role:[j.type],
        pay:[!!j.salary],remote:[!!j.remote||j.mode==='ترکیبی'],saved:[selected.marks.has(j.url)]
      }
      const missed=keys.filter(k=>selected[k]&&!values[k].includes(selected[k]))
      if(missed.length>1)continue
      if(!missed.length)ranked.push({j,score:relevance})
      for(const key of missed.length?missed:keys){
        const map=counts[key]
        for(const v of ['',...values[key].filter(Boolean)])map.set(v,(map.get(v)||0)+1)
      }
    }
    return {ranked,counts}
  }
  function intent(q){
    let rest=String(q).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[\u200c\u200d]/g,' ')
    const rules=[],labels=[]
    rest=rest.replace(/(زیر|کمتر از|حداکثر|بالای|بالاتر از|بیشتر از|حداقل|تا)\s*(\d+(?:[.٫]\d+)?)\s*(?:میلیون\s*)?(?:تومان|تومن|تومن|تومانی)?/g,(_,op,n)=>{
      const upper=/زیر|کمتر|حداکثر|^تا$/.test(op),strict=/زیر|کمتر|بیشتر|بالا/.test(op),amount=Number(n.replace('٫','.'))*1e6
      rules.push(j=>{const s=j.salary;if(!s||/hour|daily|year|ساعت|روزانه|سالانه/i.test(s.period||''))return false;const v=upper?(s.maxToman??(s.minToman===s.maxToman?s.minToman:null)):s.minToman;return Number.isFinite(v)&&v>0&&(upper?(strict?v<amount:v<=amount):(strict?v>amount:v>=amount))})
      labels.push(op+' '+n+' میلیون تومان');return ' '
    })
    for(const [re,label,fn] of [[/بدون\s+(?:سابقه|تجربه)/g,'بدون سابقه',j=>/بدون سابقه|بدون تجربه/.test([j.requirements,j.summary].join(' '))],[/حقوق\s+(?:مشخص|اعلام شده)/g,'حقوق مشخص',j=>!!j.salary?.raw],[/دور\s*کاری|ریموت/g,'دورکاری',j=>!!j.remote||/دورکاری/.test(j.mode||'')],[/حضوری/g,'حضوری',j=>/حضوری/.test(j.mode||'')&&!j.remote],[/ترکیبی|هیبرید/g,'ترکیبی',j=>/ترکیبی|hybrid/i.test(j.mode||'')]]){
      rest=rest.replace(re,()=>{rules.push(fn);labels.push(label);return ' '})
    }
    return {rest:rest.trim(),labels,test:j=>rules.every(fn=>fn(j))}
  }
  function extraMatches(j,filters){
    const day=x=>x&&Number.isFinite(Date.parse(x))?new Date(x).toLocaleDateString('en-CA',{timeZone:'Asia/Tehran'}):'unknown'
    const contract=j.contract||({'full time':'تمام‌وقت','part time':'پاره‌وقت','intern':'کارآموزی','contractor':'قراردادی'}[j.employment?.toLowerCase().replace(/[-_]/g,' ')]||j.employment)
    const values={salaryStatus:j.salary?.raw?'disclosed':'unknown',mode:j.mode,contract,industry:j.industry,education:j.education,requirements:j.requirements,district:j.district,benefit:j.benefits||[],postedDay:day(j.posted||j.estimatedPosted),expiresDay:day(j.expires),firstDay:day(j.first),seenDay:day(j.seen)}
    return [...filters].every(([k,v])=>Object.hasOwn(values,k)&&[].concat(values[k]??[]).some(x=>normalize(x)===normalize(v)))
  }
  return {index,score,words,matches,normalize,facets,intent,extraMatches}
})()
if(typeof module!=='undefined')module.exports=JobSearch
