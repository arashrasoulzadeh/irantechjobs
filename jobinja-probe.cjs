const {chromium}=require('playwright-core')
const {collect}=require('./collect.cjs')
;(async()=>{const browser=await chromium.launch({channel:'chrome'});try{const r=await collect(browser,'jobinja',new Date().toISOString());console.log(JSON.stringify({count:r.jobs.length,pages:r.pages,reason:r.reason,rawCards:r.rawCards,rejected:r.rejected,lastHttp:r.lastHttp}));if(!r.jobs.length)process.exitCode=1}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
