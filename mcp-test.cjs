const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const data=require('./snapshot/archive.json')
const job=data.jobs[0]
const req=[['initialize',{protocolVersion:'2025-11-25'}],['notifications/initialized'],['tools/list'],...['job_stats','search_jobs','get_job','bad'].map(name=>['tools/call',{name,arguments:name==='get_job'?{id:job.id}:{}}])]
const input=req.map(([method,params],i)=>JSON.stringify({jsonrpc:'2.0',id:i===1?undefined:i,method,params})).join('\n')+'\n'
const p=spawnSync(process.execPath,['mcp.mjs'],{input,encoding:'utf8',env:{...process.env,IRANTECHJOBS_FILE:'snapshot/archive.json'}})
assert.equal(p.status,0,p.stderr)
const [hello,list,stats,search,one,bad]=p.stdout.trim().split('\n').map(l=>JSON.parse(l))
assert.equal(hello.result.protocolVersion,'2025-11-25')
assert.equal(list.result.tools.length,3)
const parsed=r=>JSON.parse(r.result.content[0].text)
assert.equal(parsed(stats).count,parsed(search).total)
assert.equal(parsed(one).id,job.id)
assert.equal(bad.error.code,-32602)
console.log('MCP stdio passed',parsed(stats).count)
