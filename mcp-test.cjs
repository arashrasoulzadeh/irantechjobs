const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const data=require('./snapshot/archive.json')
const job=data.jobs[0]
const req=[['initialize',{protocolVersion:'2025-11-25'}],['notifications/initialized'],['tools/list'],...['job_stats','search_jobs','get_job','bad'].map(name=>['tools/call',{name,arguments:name==='get_job'?{id:job.id}:{}}])]
const input=req.map(([method,params],i)=>JSON.stringify({jsonrpc:'2.0',id:i===1?undefined:i,method,params})).join('\n')+'\n'
const p=spawnSync(process.execPath,['mcp.mjs'],{input,encoding:'utf8',env:{...process.env,IRANTECHJOBS_FILE:'dist/archive.json'}})
assert.equal(p.status,0,p.stderr)
const [hello,list,stats,search,one,bad]=p.stdout.trim().split('\n').map(l=>JSON.parse(l))
assert.equal(hello.result.protocolVersion,'2025-11-25')
assert.ok(list.result.tools.length>=8)
const parsed=r=>JSON.parse(r.result.content[0].text)
assert.equal(parsed(stats).count,parsed(search).total)
assert.equal(parsed(one).id,job.id)
assert.equal(bad.error.code,-32602)
console.log('MCP stdio passed',parsed(stats).count)

const fs=require('node:fs')
const reportDate=fs.readdirSync('dist/reports/weekly').find(x=>/^\d{4}-\d{2}-\d{2}$/.test(x))
assert.ok(reportDate,'weekly report fixture')
const calls=[['dataset_metadata',{}],['list_entities',{kind:'city'}],['salary_stats',{}],['get_entity',{kind:'city',name:job.location||'تهران'}],['get_report',{period:'weekly',date:reportDate}]]
const p2=spawnSync(process.execPath,['mcp.mjs'],{input:calls.map(([name,args],id)=>JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}})).join('\n')+'\n',encoding:'utf8',env:{...process.env,IRANTECHJOBS_FILE:'dist/archive.json',IRANTECHJOBS_REPORT_DIR:'dist/reports'}})
assert.equal(p2.status,0,p2.stderr)
const results=p2.stdout.trim().split('\n').map(JSON.parse)
assert.equal(results.length,calls.length)
for(const [idx,res] of results.entries()){assert.ok(!res.error&&!res.result.isError,calls[idx][0]+': '+JSON.stringify(res));assert.ok(parsed(res))}
assert.ok(parsed(results[4]).report)
assert.ok(Number.isInteger(parsed(results[4]).report.count))
assert.ok(parsed(results[4]).report.periodStart)

assert.equal(parsed(stats).count,require('./dist/data/statistics.json').active)
assert.equal(parsed(stats).now,require('./dist/data/statistics.json').generatedAt)
