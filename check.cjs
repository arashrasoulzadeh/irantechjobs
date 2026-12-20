const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
async function check(){
  const data=require('./dist/jobs.json')
  const history=require('./snapshot/archive.json')
  const map=fs.readFileSync('dist/sitemap.xml','utf8')
  const home=fs.readFileSync('dist/index.html','utf8')
  const ids=new Set()
  for(const j of history.jobs){
    assert.ok(!ids.has(j.id))
    ids.add(j.id)
    const page=fs.readFileSync('dist/jobs/'+j.id+'/index.html','utf8')
    const schema=JSON.parse(page.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(schema.isBasedOn,j.url)
    assert.ok(schema.url.endsWith('/jobs/'+j.id+'/'))
    if(!page.includes('noindex')){
      assert.ok(map.includes(schema.url))
      assert.ok(home.includes('jobs/'+j.id+'/'))
    }
  }
  assert.equal((map.match(/<loc>/g)||[]).length,data.jobs.length+2)
  if(!process.argv.includes('--browser')||!data.jobs.length)return
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:375,height:812}})
    p.setDefaultTimeout(6000)
    await p.route('**/*',r=>{
      const u=new URL(r.request().url())
      if(u.origin!=='https://test.invalid')return r.abort()
      return r.fulfill({path:'dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'')})
    })
    await p.goto('https://test.invalid/')
    await p.waitForSelector('.mark')
    await p.click('#toggle')
    await p.waitForSelector('#pay')
    const paid=data.jobs.filter(j=>j.salary)
    if(paid.length){
      await p.check('#pay')
      assert.equal(await p.locator('article').count(),paid.length)
      await p.selectOption('#sort','salary')
      await p.waitForSelector('.pay')
    }
    await p.locator('.open').first().click()
    await p.waitForSelector('.apply')
    await p.click('#bookmark')
    assert.equal(await p.getAttribute('#bookmark','aria-pressed'),'true')
    await p.reload()
    await p.waitForSelector('#bookmark[aria-pressed=true]')
    assert.ok((await p.locator('.apply').getAttribute('href')).startsWith('https://'))
    for(const width of [320,375,1280]){
      await p.setViewportSize({width,height:820})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await p.click('.chartlink')
    await p.waitForSelector('#series button')
    await p.selectOption('#metric','newJobs')
    assert.ok((await p.locator('#readout').innerText()).includes('آگهی'))
    for(const width of [320,375,1280]){
      await p.setViewportSize({width,height:820})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await p.locator('a.meter').first().click()
    await p.waitForSelector('#roles button[aria-pressed=true]')
    assert.equal(await p.locator('#roles button[aria-pressed=true]').getAttribute('value'),new URL(p.url()).searchParams.get('role'))
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
