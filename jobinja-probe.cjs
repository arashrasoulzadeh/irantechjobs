const fs=require('node:fs')
const {chromium}=require('playwright-core')
const {collect,parse}=require('./collect.cjs')
const {approvedJobinjaFeed}=require('./jobinja-feed.cjs')
;(async()=>{
 const now=new Date().toISOString(),feed=process.env.JOBINJA_APPROVED_FEED_URL
 let browser,r
 try{
   if(feed)r=await approvedJobinjaFeed(feed,parse,now)
   else{browser=await chromium.launch({channel:'chrome'});r=await collect(browser,'jobinja',now)}
   const {jobs,...diagnostics}=r
   const report={checkedAt:now,method:feed?'approved-feed':'public-listings',count:jobs.length,...diagnostics}
   fs.writeFileSync('jobinja-probe-report.json',JSON.stringify(report,null,2))
   console.log(JSON.stringify(report))
   if(!jobs.length)process.exitCode=1
 }catch{
   fs.writeFileSync('jobinja-probe-report.json',JSON.stringify({checkedAt:now,method:feed?'approved-feed':'public-listings',count:0,reason:'probe failed'},null,2))
   console.error('Jobinja probe failed');process.exitCode=1
 }finally{if(browser)await browser.close()}
})()
