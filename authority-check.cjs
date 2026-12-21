const fs=require('node:fs'),crypto=require('node:crypto')
const data=JSON.parse(fs.readFileSync('dist/data/jobs.json','utf8'))
const groups=new Map()
for(const j of data.jobs){if(!j.companyKey||!j.cityKey||!j.title)continue;const key=JSON.stringify([j.companyKey,j.cityKey,j.title.normalize('NFKC').toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ').trim()]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(j)}
const candidates=[...groups.values()].filter(g=>new Set(g.map(j=>j.source)).size>1).map(g=>({jobIds:g.map(j=>j.id),sources:[...new Set(g.map(j=>j.source))],reason:'Same normalized title, company and city; manual review required'}))
const report={schemaVersion:2,generatedAt:data.generatedAt,methodology:data.methodology,coverage:data.coverage,count:candidates.length,results:candidates}
fs.writeFileSync('dist/data/duplicate-candidates.json',JSON.stringify(report))
const files=fs.readdirSync('dist/reports',{recursive:true}).filter(p=>/(?:^|\/)(?:report|frozen)\.json$/.test(p)).sort()
const manifest={snapshot:data.generatedAt,reports:files.map(p=>({path:p,sha256:crypto.createHash('sha256').update(fs.readFileSync('dist/reports/'+p)).digest('hex')}))}
fs.mkdirSync('snapshot',{recursive:true});fs.writeFileSync('snapshot/report-manifest.json',JSON.stringify(manifest,null,2))
