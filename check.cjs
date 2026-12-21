const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
async function check(){
  const data=require('./dist/jobs.json')
  const history=require('./snapshot/archive.json')
  const map=fs.readFileSync('dist/sitemap.xml','utf8')
  const home=fs.readFileSync('dist/index.html','utf8')
  const pages=Math.max(1,Math.ceil(data.jobs.length/20))
  const html=[home,...Array.from({length:pages-1},(_,i)=>fs.readFileSync('dist/page/'+(i+2)+'/index.html','utf8'))].join('')
  assert.ok(html.includes('utm_source=irantechjobs'))
  assert.ok(html.includes('takhfifbazaar.ir/'))
  assert.ok(html.includes('تخفیف بازار'))
  assert.ok(fs.readFileSync('dist/data/index.html','utf8').includes('mcp.mjs'))
  assert.ok(fs.statSync('dist/jobs.csv').size>100)
  assert.ok(home.includes('app.js?v='+require('./dist/version.json').version))
  const download=fs.readFileSync('dist/data/index.html','utf8')
  assert.ok(download.includes('utm_campaign=github')&&download.includes('آرش رسول‌زاده'))
  for(const file of fs.readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('index.html'))){
    const src=fs.readFileSync('dist/'+file,'utf8')
    const root='https://test.invalid/irantechjobs/'
    const resolve=href=>new URL(href,root+file).href.split('?')[0]
    assert.equal(resolve(src.match(/class="brand" href="([^"]+)"/)[1]),root)
    assert.equal(resolve(src.match(/<img src="([^"]+logo.svg[^"]*|logo.svg[^"]*)"/)[1]),root+'logo.svg')
    assert.equal(resolve(src.match(/rel="icon"[^>]+href="([^"]+)"/)[1]),root+'logo.svg')
  }
  assert.ok(fs.statSync('dist/jobs.json').size<20*1024*1024,'jobs payload budget')
  assert.ok(fs.statSync('dist/style.css').size<512*1024,'CSS budget')
  for(let n=1;n<=pages;n++){const src=fs.readFileSync('dist/'+(n===1?'':'page/'+n+'/')+'index.html','utf8');assert.ok(new RegExp('data-page="'+n+'"').test(src),'page metadata '+n)}
  const ids=new Set()
  for(const j of history.jobs){
    assert.ok(!ids.has(j.id))
    ids.add(j.id)
    const page=fs.readFileSync('dist/jobs/'+j.id+'/index.html','utf8')
    const schema=JSON.parse(page.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(schema.isBasedOn,j.url)
    assert.ok(fs.existsSync('dist/jobs/'+j.id+'/job.md'))
    assert.ok(page.includes('utm_campaign=apply'))
    assert.ok(schema.url.endsWith('/jobs/'+j.id+'/'))
    if(!page.includes('noindex')){
      assert.ok(map.includes(schema.url))
      assert.ok(html.includes('jobs/'+j.id+'/'))
    }
  }
  const canonicalSet=new Set()
  for(const file of fs.readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('index.html'))){
    const src=fs.readFileSync('dist/'+file,'utf8')
    const canonical=src.match(/rel="canonical" href="([^"]+)"/)?.[1]
    assert.ok(canonical?.startsWith('https://'),file+' canonical')
    assert.ok(!canonicalSet.has(canonical),file+' duplicate canonical');canonicalSet.add(canonical)
    assert.ok(src.match(/<meta name="description" content="[^"]+"/),file+' description')
    const schema=JSON.parse(src.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(schema['@context'],'https://schema.org')
    assert.ok(schema['@graph'].some(n=>n['@type']==='BreadcrumbList'))
    if(schema.mainEntity?.['@type']==='JobPosting'){const j=schema.mainEntity;assert.ok(!src.includes('noindex')&&j.title&&j.description&&j.hiringOrganization?.name&&Number.isFinite(Date.parse(j.datePosted)),file+' JobPosting eligibility')}
  }
  const locations=[...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
  assert.equal(new Set(locations).size,locations.length)
  const directories=fs.readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('index.html')&&!f.startsWith('jobs/')&&!f.startsWith('page/')&&f!=='index.html')
  assert.equal(locations.length,data.jobs.length+pages+directories.length)
  for(const file of directories)assert.ok(locations.some(u=>u.endsWith('/'+file.replace(/index\.html$/,''))),file+' sitemap entry')
  for(const name of ['jobs','companies','skills','cities','salaries','statistics','changelog']){const d=JSON.parse(fs.readFileSync('dist/data/'+name+'.json','utf8'));assert.ok(d.generatedAt||d.now,name+' timestamp')}
  assert.ok(fs.existsSync('dist/sitemap-index.xml'))
  assert.ok(fs.existsSync('dist/llms-full.txt'))
  assert.ok(home.includes('<div id="list"><article')||!data.jobs.length)
  if(!process.argv.includes('--browser')||!data.jobs.length)return
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:375,height:812},serviceWorkers:'block'})
    p.setDefaultTimeout(6000)
    await p.route('**/*',r=>{
      const u=new URL(r.request().url())
      if(u.origin!=='https://test.invalid')return r.abort()
      return r.fulfill({path:'dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'')})
    })
    await p.goto('https://test.invalid/')
    await p.waitForSelector('.mark')
    if(pages>1){
      await p.click('#pager [rel=next]')
      await p.waitForSelector('.mark')
      assert.equal(new URL(p.url()).pathname,'/page/2/')
      assert.ok(await p.locator('#list .badge svg').count())
      await p.waitForSelector('#select2-sort-container')
      if(await p.evaluate(()=>matchMedia('(min-width: 1000px)').matches))await p.waitForSelector('#select2-company-container');else assert.equal(await p.locator('.pickers .select2').count(),0)
      await p.click('#pager [rel=prev]')
      await p.waitForSelector('.mark')
    }
    await p.waitForSelector('#select2-sort-container')
    if(await p.evaluate(()=>matchMedia('(min-width: 1000px)').matches))await p.waitForSelector('#select2-company-container');else assert.equal(await p.locator('.pickers .select2').count(),0)
    if(await p.getAttribute('#toggle','aria-expanded')==='false')await p.click('#toggle')
    await p.waitForSelector('#select2-sort-container')
    await p.waitForSelector('#pay')
    assert.equal(await p.locator('.pickers .select2').count(),6)
    for(const width of [320,375,768,1280]){
      await p.setViewportSize({width,height:820})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await p.setViewportSize({width:375,height:812})
    const activeJobs=data.jobs.filter(j=>Date.now()-Date.parse(j.seen)<7*86400000&&(!j.expires||Date.parse(j.expires)>Date.now()))
    const totals=new Map()
    for(const j of activeJobs)if(j.company)totals.set(j.company,(totals.get(j.company)||0)+1)
    const collator=new Intl.Collator('fa',{numeric:true,sensitivity:'base'})
    const top=new Set([...totals].sort((a,b)=>b[1]-a[1]||collator.compare(a[0],b[0])).slice(0,15).map(([name])=>name))
    const group=j=>top.has(j.company)?j.company:'__other_companies__'
    const verifyCounts=async company=>{
      const groups=await p.evaluate(()=>Array.from(document.querySelectorAll('.pickers select'),el=>({
        key:el.id,options:Array.from(el.options).slice(1).map(o=>[o.value,Number(o.dataset.count),o.hidden,o.disabled,o.selected])
      })))
      for(const {key,options} of groups){
        const eligible=activeJobs.filter(j=>!company||key==='company'||group(j)===company)
        if(key==='company'){
          assert.ok(options.length<=16)
          assert.deepEqual(new Set(options.filter(o=>o[0]!=='__other_companies__').map(o=>o[0])),top)
          if(options.some(o=>o[0]==='__other_companies__'))assert.equal(options.at(-1)[0],'__other_companies__')
        }
        let prev=Infinity
        for(const [value,n,hidden,disabled,selected] of options){
          if(key!=='company'||value!=='__other_companies__'){assert.ok(n<=prev,key+' descending order');prev=n}
          assert.equal(hidden,!selected&&n===0,key+' visibility')
          assert.equal(disabled,hidden,key+' disabled')
          const expected=eligible.filter(j=>{
            if(key==='company')return group(j)===value
            if(key==='floor')return j.salary?.minToman>=Number(value)*1000000
            if(key==='tech')return j.primary?.includes(value)
            return j[key==='city'?'location':key]===value
          }).length
          assert.equal(n,expected,key+' '+value)
        }
      }
    }
    await verifyCounts()
    for(const key of ['tech','level','floor','source','city']){
      if(await p.locator('#'+key+' option:not([disabled])').count()<2)continue
      await p.click('#select2-'+key+'-container')
      await p.waitForSelector('.select2-results__option .choice span')
      await p.keyboard.press('Escape')
    }
    await p.click('#select2-company-container')
    await p.locator('.select2-results__option .choice').first().click()
    const selected=await p.inputValue('#company')
    assert.ok(selected)
    await verifyCounts(selected)
    assert.equal(new URL(p.url()).searchParams.get('company'),selected)
    assert.equal(await p.locator('article').count(),Math.min(20,activeJobs.filter(j=>group(j)===selected).length))
    await p.click('#reset')
    assert.equal(await p.inputValue('#company'),'')
    const paid=activeJobs.filter(j=>j.salary)
    if(paid.length){
      await p.check('#pay')
      assert.equal(await p.locator('article').count(),Math.min(20,paid.length))
      await p.click('#select2-sort-container')
      await p.getByRole('option',{name:'بیشترین کف حقوق'}).click()
      assert.equal(await p.inputValue('#sort'),'salary')
      await p.waitForSelector('.pay')
    }
    await p.locator('.open').first().click()
    await p.waitForSelector('.apply')
    assert.equal(await p.getAttribute('.md','href'),'job.md')
    await p.waitForSelector('#bookmark[aria-pressed]')
    await p.click('#bookmark')
    assert.equal(await p.getAttribute('#bookmark','aria-pressed'),'true')
    await p.reload()
    await p.waitForSelector('#bookmark[aria-pressed=true]')
    assert.ok((await p.locator('.apply').getAttribute('href')).startsWith('https://'))
    for(const width of [320,375,1280]){
      await p.setViewportSize({width,height:820})
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    assert.ok(await p.locator('.brand img').evaluate(img=>img.complete&&img.naturalWidth>0))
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
    await p.click('.brand img')
    await p.waitForURL('https://test.invalid/')
    await p.goto('https://test.invalid/data/')
    await p.click('.brand strong')
    await p.waitForURL('https://test.invalid/')
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
