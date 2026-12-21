const test=require('node:test')
const assert=require('node:assert/strict')
const {role,parse,merge}=require('./collect.cjs')
test('roles',()=>{
  for(const [t,r] of Object.entries({'توسعه‌دهنده فرانت‌اند':'front','بک اند':'back','DevOps':'devops','QA Engineer':'qa','مالک محصول':'product'}))assert.equal(role(t),r)
  assert.equal(role('React Native Developer'),'mobile')
  for(const job of require('./seed.json'))assert.ok(role(job.title))
})
test('country and origin',()=>{
  const listing={url:'https://www.linkedin.com/jobs/view/123',lines:['QA Engineer','Acme','Tehran, Iran']}
  assert.equal(parse('linkedin',listing).location,'تهران')
  assert.equal(parse('linkedin',{...listing,url:'https://example.com/jobs/view/123'}),undefined)
  assert.equal(parse('linkedin',{...listing,lines:['QA Engineer','London']}),undefined)
})
test('retention and deduplication',()=>{
  const [job]=require('./seed.json')
  assert.equal(merge([job],[job],job.seen).length,1)
  assert.equal(merge([job],[],new Date(Date.parse(job.seen)+8*86400000)).length,0)
})
test('use Jobvision slug even when a promoted label appears first',()=>{
  const listing={url:'https://jobvision.ir/jobs/123/استخدام-front-end-developer?row=1',title:'فوری',lines:['فوری','Front-End Developer','تهران ، ونک'],company:'Acme'}
  const job=parse('jobvision',listing)
  assert.equal(job.type,'front')
  assert.equal(job.company,'Acme')
  assert.ok(!job.url.includes('?'))
})
test('remote outside Iran is excluded',()=>{
  assert.equal(parse('irantalent',{url:'https://www.irantalent.com/en/job/devops/123',lines:['DevOps Engineer','Acme','Melbourne','remote']}),undefined)
})
const {salary,fields,id}=require('./fields.cjs')
test('salary handles Persian, English, ranges and missing values',()=>{
  assert.equal(salary('۴۰ تا ۶۵ میلیون تومان').maxToman,65000000)
  assert.equal(salary('35 - 45 Million Toman').minToman,35000000)
  assert.equal(salary('حداقل ۵۰ میلیون تومان').maxToman,null)
  assert.equal(salary('۴۰۰٬۰۰۰٬۰۰۰ ریال').minToman,40000000)
  assert.equal(salary('حقوق توافقی'),null)
  assert.equal(salary('تا ۶۰ میلیون تومان').minToman,null)
})
test('metadata and stable permalinks',()=>{
  const f=fields('Senior React Developer',['تهران ، ونک','امکان دورکاری','۲ روز پیش'],'تهران')
  assert.equal(f.level,'ارشد')
  assert.equal(f.district,'ونک')
  assert.deepEqual(f.skills,['React'])
  assert.equal(id({source:'jobvision',url:'https://jobvision.ir/jobs/123/title'}),'jobvision-123')
})
test('do not treat lower bounds as fixed salaries',()=>{
  const pay=salary('Over a month ago 100 Million Toman and more')
  assert.equal(pay.minToman,100000000)
  assert.equal(pay.maxToman,null)
  assert.equal(pay.raw,'100 Million Toman and more')
})
test('timer follows workflow schedule',()=>{
  const schedule=require('./schedule.cjs')
  assert.deepEqual(schedule('17 */6 * * *'),{period:360,offset:17})
  assert.deepEqual(schedule('*/15 * * * *'),{period:15,offset:0})
  assert.deepEqual(schedule('7,22,37,52 * * * *'),{period:15,offset:7})
})
test('role precedence and technology signals',()=>{
  const {rank}=require('./taxonomy.cjs')
  for(const [t,k] of Object.entries({'React Native Engineer':'mobile','توسعه دهنده اندروید':'mobile','Technical Lead Backend':'lead','Data Analyst':'data','مهندس داده':'data','Full-stack React Developer':'full','Machine Learning Engineer':'ai','QA Engineer Android':'qa'}))assert.equal(role(t),k)
  assert.deepEqual(rank('React Native Engineer').primary,['React Native'])
  assert.deepEqual(rank('Go Backend Developer','Python and Redis').primary,['Golang','Python'])
  assert.equal(rank('Backend Developer','Ready to go to production').primary.length,0)
  assert.equal(rank('React Developer','Vue Vue Vue, Angular').primary[0],'React')
})
test('append-only Markdown, observation changes, date, pay, and rollbacks',()=>{
  const fs=require('node:fs')
  const tmp=fs.mkdtempSync('./md-test-')
  try{
    const store=require('./markdown.cjs').createStore(tmp+'/jobs',tmp+'/delta')
    const job={...require('./seed.json')[0],type:'front',age:'امروز'}
    const save=()=>store.save({jobs:[job],now:job.seen,status:{}}).jobs[0]
    const first=save()
    assert.equal(first.posted,null)
    const file=tmp+'/jobs/'+job.source+'/'+first.id+'/r00001.md'
    const original=fs.readFileSync(file,'utf8')
    job.seen='2026-12-21T12:00:00Z'
    job.age='دیروز'
    assert.equal(save().revision,1)
    job.posted='2026-12-19'
    assert.equal(save().revision,2)
    job.salary={minToman:50000000}
    assert.deepEqual(save().changes,['salary'])
    delete job.salary
    assert.equal(save().revision,4)
    assert.equal(fs.readFileSync(file,'utf8'),original)
    assert.throws(()=>store.save({jobs:[],now:job.seen,status:{}}))
  }finally{fs.rmSync(tmp,{recursive:true})}
})
test('card publication date takes precedence; unrelated timestamps ignored',()=>{
  const found=new Map()
  require('./meta.cjs').dates({list:[{id:2,title:'React',datePosted:'2026-09-10',createdAt:'2026-09-09'},{id:3,updatedAt:'2026-06-11'}]},found)
  assert.equal(found.get('2').posted,'2026-09-10')
  assert.equal(found.size,1)
  assert.equal(require('./taxonomy.cjs').rank('Senior Nest.Js Backend Developer','Node.js').primary[0],'NestJS')
})
test('source age is only a calendar estimate in Tehran',()=>{
  const {estimate}=require('./meta.cjs')
  const seen='2026-12-20T21:30:00Z'
  assert.equal(estimate('امروز',seen),'2026-12-21')
  assert.equal(estimate('۱۵ روز پیش',seen),'2026-12-06')
  assert.equal(estimate('About a month ago',seen),null)
})
const search=require('./site/search.js')
test('multi-field Persian and English search, typos and role synonyms',()=>{
  const entry=search.index({title:'Senior Front-End Engineer',company:'تپسی‌شاپ',location:'تهران',type:'front',primary:['React'],mode:'دورکاری'})
  for(const q of ['react تهران ارشد','تپسي senior','تهران فرانت اند ریکت','Tehran remOte','React تپسی','raect','ری‌اکت','Reactjs','ری اکت ریموت']){
    assert.ok(search.score(entry,search.words(q)),q)
  }
  assert.equal(search.score(entry,search.words('ریکت شیراز')),0)
  assert.ok(search.matches('شرکت گسترش فناوری','فناوري شركت'))
  assert.ok(search.matches('Golang','گو لنگ'))
  assert.ok(search.matches('موبایل140','موبایل۱۴۰'))
  assert.equal(search.matches('JavaScript','Java'),false)
  const title=search.index({title:'React Developer'})
  assert.ok(search.score(title,['react'])>search.score(entry,['react']))
})
test('counts ignore their own selection and include the other filters, search and bookmarks',()=>{
  const rows=[
    {company:'A',location:'Tehran',primary:['React','TypeScript'],salary:{minToman:75000000},remote:true,type:'front',url:'a'},
    {company:'B',location:'Tehran',primary:['React'],mode:'ترکیبی',type:'front',url:'b'},
    {company:'A',location:'Karaj',primary:['Go'],type:'back',url:'c'},
    {company:'A',location:'Tehran',primary:['Go'],type:'back',url:'d'}
  ]
  const run=s=>search.facets(rows,{marks:new Set(['a']),...s},['30','50','70','100'],j=>j.url==='d'?0:1)
  const {counts,ranked}=run({company:'A',city:'Tehran'})
  assert.equal(ranked.length,1)
  assert.equal(counts.company.get('B'),1)
  assert.equal(counts.city.get('Karaj'),1)
  assert.equal(counts.role.get(''),1)
  assert.equal(counts.tech.get('TypeScript'),1)
  assert.equal(counts.floor.get('70'),1)
  assert.equal(counts.floor.has('100'),false)
  assert.equal(counts.pay.get(true),1)
  assert.equal(run({pay:true}).counts.saved.get(true),1)
  assert.equal(run({role:'back'}).counts.role.get('front'),2)
  assert.equal(run({}).counts.remote.get(true),2)
  assert.equal(run({floor:'100'}).counts.floor.get('30'),1)
  assert.equal(run({saved:true}).counts.company.has('B'),false)
  assert.equal(run({tech:'Go'}).ranked.length,1)
})

test('exact specification filters and Tehran calendar boundary',()=>{
 const {extraMatches}=require('./site/search.js')
 const j={industry:'بانکداری',district:'ونک',contract:'تمام‌وقت',first:'2026-12-20T21:00:00Z',salary:null,benefits:['بیمه']}
 for(const [k,v] of Object.entries({industry:'بانکداری',district:'ونک',contract:'تمام وقت',firstDay:'2026-12-21',salaryStatus:'unknown',benefit:'بیمه'}))assert.ok(extraMatches(j,new URLSearchParams({[k]:v})),k)
 assert.ok(!extraMatches(j,new URLSearchParams({industry:'بانک'})))
 assert.ok(!extraMatches(j,new URLSearchParams({salaryStatus:'disclosed'})))
})
test('normalized entity aliases',()=>{
 const {entityKey}=require('./entity-key.cjs')
 assert.equal(entityKey('city','Tehran'),'تهران');assert.equal(entityKey('skill','ReactJS'),'react');assert.equal(entityKey('company','  شركت  نمونه '),'شرکت نمونه')
})

test('approved Jobinja feed validates source and active records',async()=>{
 const {approvedJobinjaFeed}=require('./jobinja-feed.cjs')
 const row={url:'https://jobinja.ir/companies/acme/jobs/abc',title:'QA Engineer',company:'Acme',location:'تهران',active:true}
 const r=await approvedJobinjaFeed('https://example.org/approved',parse,'2026-12-21T00:00:00Z',async()=>({ok:true,status:200,json:async()=>({jobs:[row,row,{...row,active:false},{...row,url:'https://example.org/companies/acme/jobs/abc'}]})}))
 assert.equal(r.jobs.length,1);assert.equal(r.rejected,2);assert.equal(r.jobs[0].source,'jobinja')
})

test('duplicate matching normalizes aliases consistently in browser and report',()=>{
 for(const path of ['site/app.js','authority-check.cjs']){
 const source=require('node:fs').readFileSync(path,'utf8');const fn=source.match(/function duplicateKey\(j\)\{[\s\S]*?\n\}/)[0];
 const key=new Function(fn+';return duplicateKey')();const a={company:'شركت نمونه',title:'QA Engineer',location:'Tehran'};
 assert.equal(key(a),key({company:'شرکت نمونه',title:'qa engineer',location:'تهران'}));assert.equal(key({...a,company:''}),null);assert.notEqual(key(a),key({...a,title:'Senior QA Engineer'}));
 }
})

test('market intelligence suppresses small salary groups and zero-baseline trends',()=>{const {intelligence}=require('./intelligence.cjs');const j={company:'Acme',type:'qa',location:'تهران',level:'Senior',primary:['Python'],salary:{minToman:100,period:'monthly'},first:'2026-12-20T00:00:00Z'};const r=intelligence([j],[j],'2026-12-21T00:00:00Z');assert.equal(r.companies[0].active,1);assert.equal(r.salary.length,0);assert.equal(r.radar.length,0)})

test('telegram accepts recent explicit tech vacancy and rejects unrelated or stale messages',()=>{
 const {parseMessage}=require('./telegram.cjs'),now='2026-12-21T12:00:00Z',row={id:'123',date:now,text:'استخدام Backend Developer\nشرکت: Acme\nتهران\nارسال رزومه'}
 const j=parseMessage(row,'job_farsi',now);assert.equal(j.source,'telegram');assert.equal(j.company,'Acme');assert.equal(j.location,'تهران');assert.equal(require('./fields.cjs').id(j),'telegram-job_farsi-123');assert.equal(parseMessage({...row,text:'تبلیغات فروش تهران'},'job_farsi',now),undefined);assert.equal(parseMessage({...row,date:'2026-12-01T00:00:00Z'},'job_farsi',now),undefined)
})

test('telegram LinkedIn links require real job URL',()=>{const {linkedinJob}=require('./telegram.cjs');assert.equal(linkedinJob(['https://www.linkedin.com/jobs/view/backend-123?trk=x']),'https://www.linkedin.com/jobs/view/123');assert.equal(linkedinJob(['https://linkedin.com/in/person','https://fake-linkedin.com/jobs/view/123']),null)})
