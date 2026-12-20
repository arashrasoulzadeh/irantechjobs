const test=require('node:test')
const assert=require('node:assert/strict')
const {role,parse,merge}=require('./collect.cjs')
test('roles',()=>{
  for(const [t,r] of Object.entries({'توسعه‌دهنده فرانت‌اند':'front','بک اند':'back','DevOps':'devops','QA Engineer':'qa','مالک محصول':'product'}))assert.equal(role(t),r)
  assert.equal(role('React Native Developer'),undefined)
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
