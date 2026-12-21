const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const read=p=>JSON.parse(fs.readFileSync('dist/'+p,'utf8'))
const data=read('data/jobs.json'),ids=new Set(data.jobs.map(j=>j.id)),warnings=[]
assert.equal(ids.size,data.jobs.length)
assert.ok(Number.isFinite(Date.parse(data.generatedAt)))
for(const name of ['companies','skills','cities','findings','salaries','changelog']){
 const d=read('data/'+name+'.json');assert.equal(d.schemaVersion,2);assert.equal(d.generatedAt,data.generatedAt);assert.equal(d.count,d.results.length)
 for(const row of d.results){if(row.jobIds){assert.equal(new Set(row.jobIds).size,row.jobIds.length);assert.ok(row.jobIds.every(id=>ids.has(id)))}if(name==='salaries'){assert.ok(row.n>0);if(row.n<3)assert.equal(row.medianLowerBoundToman,null)}}
}
for(const j of data.jobs){if(!Number.isFinite(Date.parse(j.first))||!Number.isFinite(Date.parse(j.seen))||Date.parse(j.first)>Date.parse(j.seen))warnings.push({id:j.id,issue:'observation dates'});if(j.salary&&((j.salary.minToman!=null&&j.salary.minToman<=0)||(j.salary.maxToman!=null&&j.salary.maxToman<=0)||(j.salary.minToman!=null&&j.salary.maxToman!=null&&j.salary.minToman>j.salary.maxToman)))warnings.push({id:j.id,issue:'salary range'})}
const files=fs.readdirSync('dist',{recursive:true}).filter(p=>p.endsWith('index.html'))
for(const p of files){const s=fs.readFileSync('dist/'+p,'utf8');if(!/<html[^>]+dir="rtl"/.test(s))warnings.push({page:p,issue:'RTL missing'});if(!/<meta name="viewport"/.test(s))warnings.push({page:p,issue:'viewport missing'});if(!/<h1\b/.test(s))warnings.push({page:p,issue:'H1 missing'})}
const ageHours=(Date.now()-Date.parse(data.generatedAt))/3600000
if(ageHours>3)warnings.push({issue:'snapshot older than three hours',ageHours})
const report={checkedAt:new Date().toISOString(),snapshot:data.generatedAt,active:data.jobs.length,pages:files.length,ageHours,warnings}
fs.mkdirSync('snapshot',{recursive:true});fs.writeFileSync('snapshot/quality-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))

assert.equal(data.count,data.jobs.length)
for(const j of data.jobs){assert.equal(typeof j.id,'string');assert.equal(typeof j.title,'string');assert.ok(/^https?:\/\//.test(j.url));assert.ok(Array.isArray(j.skillKeys));assert.equal(new Set(j.skillKeys).size,j.skillKeys.length)}

const stats=read('data/statistics.json');assert.equal(stats.active,data.jobs.length);assert.equal(stats.salaryDisclosed,data.jobs.filter(j=>j.salary?.raw).length)
const findings=read('data/findings.json');for(const f of findings.results){assert.equal(f.value,f.jobIds.length);assert.equal(f.n,data.jobs.length)}
for(const j of data.jobs){assert.ok(j.companyKey===null||typeof j.companyKey==='string');assert.ok(j.cityKey===null||typeof j.cityKey==='string')}
