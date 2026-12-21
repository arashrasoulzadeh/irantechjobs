const assert=require('node:assert/strict'),fs=require('node:fs'),{spawnSync}=require('node:child_process')
const base='https://meetarash.ir/irantechjobs/'
async function get(path,type){const r=await fetch(base+path,{signal:AbortSignal.timeout(30000),cache:'no-store'});assert.ok(r.ok,path+' '+r.status);assert.ok((r.headers.get('content-type')||'').includes(type),path+' content type');return r}
async function main(){
 const stats=await (await get('data/statistics.json','json')).json()
 const jobs=await (await get('data/jobs.json','json')).json()
 assert.equal(stats.active,jobs.jobs.length)
 assert.equal(stats.generatedAt,jobs.generatedAt)
 const sitemap=await (await get('sitemap.xml','xml')).text();assert.match(sitemap,/<loc>/)
 const feed=await (await get('feed.xml','xml')).text();assert.match(feed,/<rss/)
 const mcp=await (await get('mcp.mjs','')).text()
 fs.mkdirSync('reports',{recursive:true});fs.writeFileSync('reports/live-mcp.mjs',mcp)
 const calls=[['job_stats',{}],['dataset_metadata',{}],['search_jobs',{limit:1}],['get_job',{id:jobs.jobs[0].id}],['list_entities',{kind:'city'}],['salary_stats',{}],['get_entity',{kind:'city',name:jobs.jobs[0].location||'تهران'}]]
 const index=await (await get('reports/index.json','json')).json()
 const entry=index.reports.find(x=>/^reports\/weekly\/\d{4}-\d{2}-\d{2}\/$/.test(x.path))
 assert.ok(entry,'Published weekly report required')
 const date=entry.path.split('/')[2]
 const report=await (await get(entry.path+'report.json','json')).json()
 assert.equal(report.count,entry.count)
 calls.push(['get_report',{period:'weekly',date}])
 const env={...process.env};delete env.IRANTECHJOBS_FILE;delete env.IRANTECHJOBS_REPORT_DIR
 const p=spawnSync(process.execPath,['reports/live-mcp.mjs'],{input:calls.map(([name,args],id)=>JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}})).join('\n')+'\n',encoding:'utf8',timeout:90000,env})
 assert.equal(p.status,0,p.stderr);const results=p.stdout.trim().split('\n').map(JSON.parse);assert.equal(results.length,calls.length)
 for(const x of results)assert.ok(!x.error&&!x.result?.isError,JSON.stringify(x))
 const remoteStats=JSON.parse(results[0].result.content[0].text)
 assert.equal(remoteStats.now,stats.generatedAt)
 assert.equal(remoteStats.count,stats.active)
 assert.equal(remoteStats.withSalary,stats.salaryDisclosed)
 const remoteReport=JSON.parse(results.at(-1).result.content[0].text).report
 assert.equal(remoteReport.count,report.count)
 assert.equal(remoteReport.periodStart,report.periodStart)
 const summary={checkedAt:new Date().toISOString(),snapshot:stats.generatedAt,active:stats.active,mcpCalls:calls.map(x=>x[0]),status:'passed'}
 fs.writeFileSync('reports/live-verification.json',JSON.stringify(summary,null,2));console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
