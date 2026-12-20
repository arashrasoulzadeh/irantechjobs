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
