const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {role,extract,parse,sources}=require('./collect.cjs')
const jobs=require('./seed.json').map(j=>({...j,type:role(j.title),seen:new Date().toISOString()}))
async function test(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage()
    p.setDefaultTimeout(5000)
    await p.route('**/*',r=>{
      const u=new URL(r.request().url())
      if(u.origin!=='https://test.invalid')return r.abort()
      if(u.pathname==='/jobs.json')return r.fulfill({json:{jobs,status:{},now:new Date().toISOString()}})
      return r.fulfill({path:'site'+u.pathname})
    })
    await p.goto('https://test.invalid/index.html')
    await p.waitForSelector('article')
    for(const width of [1280,375,320]){
      await p.setViewportSize({width,height:820})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await p.locator('#q').fill('React')
    assert.equal(await p.locator('article').count(),1)
    await p.locator('.mark').click()
    await p.reload()
    await p.waitForSelector('article')
    await p.locator('#saved').click()
    assert.equal(await p.locator('article').count(),1)
    await p.locator('#reset').click()
    await p.locator('[value="devops"]').click()
    assert.equal(await p.locator('article').count(),2)
    await p.setContent('<li><h2><a href="https://jobinja.ir/companies/acme/jobs/abc/title">Senior Frontend</a></h2><div>Acme</div><div>تهران</div></li>')
    const [row]=await p.evaluate(extract,sources.jobinja[0].source)
    assert.equal(parse('jobinja',row).company,'Acme')
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
