const labels={front:'فرانت‌اند',back:'بک‌اند',mobile:'کلاینت موبایل',lead:'تک‌لید',data:'دیتا',full:'فول‌استک',ai:'هوش مصنوعی',devops:'دواپس',product:'محصول',qa:'تست و QA'}
function role(t){
  const words=t.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک')
  t=words.replace(/[\s‌_/-]/g,'')
  if(/tech(nical)?lead|lead(software|backend|frontend|mobile|platform|fullstack)(engineer|developer)|engineering(manager|lead)|software(team)?lead|تکلید|رهبرفنی|سرپرست(فنی|تیمتوسعه|تیمبرنامه)|مدیرفنیتوسعه/.test(t))return 'lead'
  if(/machinelearning|deeplearning|artificialintelligence|هوشمصنوعی|یادگیریماشین|بیناییماشین|computervision|پردازشزبان/.test(t)||/\b(ai|ml|nlp|llm)[ -]?(engineer|developer|researcher|specialist|scientist)\b/i.test(words))return 'ai'
  if(/data(engineer|analyst|analytics|scien|architect|warehouse)|businessintelligence|تحلیل(گر)?(داده|دیتا)|مهندس(داده|دیتا)|دانشمندداده|علمداده|هوشتجاری|bigdata|powerbi|bideveloper/.test(t))return 'data'
  if(/devops|^sre$|^seniorsre|دواپس|دواُپس|sitereliability/.test(t))return 'devops'
  if(/softwaretest|testautomation|testengineer|qualityassurance|sdet|^qa|seniorqa|juniorqa|تستنرم|تضمینکیفیتنرم|تستر|کارشناسqa/.test(t))return 'qa'
  if(/product(manager|owner|designer|lead|analyst|management)|مدیرمحصول|مالکمحصول|طراحمحصول|پروداکت/.test(t))return 'product'
  if(/fullstack|فولاستک/.test(t))return 'full'
  if(/reactnative|flutter|android|iosdeveloper|iosengineer|mobile(app|client|developer|engineer)|اندروید|فلاتر|اپلیکیشنموبایل|برنامهنویسموبایل|توسعهدهندهموبایل|کلاینتموبایل/.test(t)||/\bios\b/.test(words))return 'mobile'
  if(/frontend|react|vue\.?js|angular|فرانت/.test(t))return 'front'
  if(/backend|بکاند|laravel|golang|node\.?js|django|\.netdeveloper|phpdeveloper/.test(t))return 'back'
}
const groups={
  front:['React','Next.js','Vue','Nuxt','Angular','Svelte','TypeScript','JavaScript'],
  back:['Golang','Node.js','NestJS','Django','FastAPI','Laravel','Spring','.NET','Java','Python','C#','PHP','Rust','Ruby'],
  mobile:['React Native','Flutter','Swift','Kotlin','Android','iOS','Dart'],
  data:['SQL','Python','Spark','Airflow','Kafka','Power BI','Tableau','dbt','ClickHouse'],
  ai:['PyTorch','TensorFlow','Python','LangChain','LLM','NLP','OpenCV'],
  qa:['Selenium','Cypress','Playwright','Postman','Appium'],
  devops:['Kubernetes','Docker','Terraform','Ansible','Linux','Jenkins','GitLab','AWS','Azure'],
  product:['Figma','Jira','Scrum','SQL']
}
const aliases={
  'NestJS':'nest\\.?js','Nuxt':'nuxt(?:\\.?js)?',
  'React Native':'react[ -]?native|ریکت نیتیو','React':'react(?![ -]?native)(?:\\.?js)?|ری[‌ ]?اکت|ریکت(?! نیتیو)',
  'Vue':'vue(?:\\.?js)?|ویو جی اس','Next.js':'next\\.?js|نکست جی اس','Node.js':'node\\.?js|نود جی اس',
  'Golang':'golang|گو[ ‌]?لنگ|go(?=\\s+(?:developer|engineer|programmer|language))|go(?=\\s*[,/)])',
  'Python':'python|پایتون','Flutter':'flutter|فلاتر','Android':'android|اندروید','Java':'java|جاوا(?![ ‌]?اسکریپت)',
  'Kotlin':'kotlin|کاتلین','Swift':'swift|سوییفت','Django':'django|جنگو','Laravel':'laravel|لاراول',
  '.NET':'\\.net|dotnet|دات نت','Power BI':'power\\s?bi','Kubernetes':'kubernetes|k8s','Spark':'(?:apache )?spark',
  'Spring':'spring(?:[ -]?boot)?','TypeScript':'typescript|تایپ اسکریپت','JavaScript':'javascript|جاوا[ ‌]?اسکریپت'
}
const patterns=[...new Set([...Object.values(groups).flat(),'Redis','PostgreSQL','MongoDB','MySQL','GraphQL','C++','Elasticsearch'])].map(k=>{
  const pattern=aliases[k]||k.replace(/[.+]/g,'\\$&')
  return [k,new RegExp('(?<![a-z0-9])(?:'+pattern+')(?![a-z0-9])','gi')]
})
function rank(title,body='',type=role(title),known=[]){
  const scores=[]
  const preferred=groups[type]||[]
  for(const [skill,re] of patterns){
    const hits=[...body.matchAll(re)].filter(m=>!/(?:optional|nice.to.have|مزیت|الزامی نیست)/i.test(body.slice(Math.max(0,m.index-22),m.index+20)))
    const titleHit=skill==='Golang'&&/\bgo\b/i.test(title)?title.search(/\bgo\b/i):title.search(re)
    const existing=known.includes(skill)
    if(titleHit<0&&!hits.length&&!existing)continue
    const weight=(titleHit>=0?1000-titleHit:0)+Math.min(hits.length,6)*6+(existing?2:0)+(preferred.includes(skill)?28:0)
    scores.push({skill,weight})
  }
  const skills=scores.sort((a,b)=>b.weight-a.weight).map(x=>x.skill)
  const primary=skills.filter(k=>!['Scrum','Jira'].includes(k)&&!(k==='React'&&skills.includes('React Native')&&type==='mobile')).slice(0,2)
  return {skills,primary}
}
module.exports={labels,role,rank}
