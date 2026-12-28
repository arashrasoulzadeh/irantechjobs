const fs=require('node:fs')
const path=require('node:path')
const root='jobs'
let ids=0,revisions=0
for(const source of fs.readdirSync(root)){if(source==='state.md')continue;const dir=path.join(root,source);if(!fs.statSync(dir).isDirectory())continue
  for(const id of fs.readdirSync(dir)){const jobDir=path.join(dir,id);if(!fs.statSync(jobDir).isDirectory())continue
    const files=fs.readdirSync(jobDir).filter(x=>/^r\d+\.md$/.test(x)).sort((a,b)=>Number(a.match(/\d+/)[0])-Number(b.match(/\d+/)[0]))
    if(!files.length)throw Error('Missing revisions for '+source+'/'+id)
    ids++
    files.forEach((file,index)=>{const expected=index+1,n=Number(file.match(/\d+/)[0]);if(n!==expected)throw Error('Revision gap for '+source+'/'+id);const text=fs.readFileSync(path.join(jobDir,file),'utf8');const m=text.match(/^---\n([\s\S]*?)\n---\n/);if(!m)throw Error('Invalid metadata '+source+'/'+id+'/'+file);const meta=Object.fromEntries(m[1].split('\n').map(line=>{const i=line.indexOf(':');return [line.slice(0,i),JSON.parse(line.slice(i+1))]}));if(meta.id!==id||meta.source!==source||meta.revision!==n)throw Error('Metadata mismatch '+source+'/'+id+'/'+file);revisions++})
  }
}
const archive=JSON.parse(fs.readFileSync('snapshot/archive.json','utf8')),state=fs.readFileSync('jobs/state.md','utf8'),trends=JSON.parse(fs.readFileSync('snapshot/trends.json','utf8'))
if(!Array.isArray(archive.jobs)||archive.jobs.length!==ids)throw Error('archive.json does not match revision index')
if(!state.includes('entries:'))throw Error('jobs/state.md has no entries index')
if(!Array.isArray(trends)||!trends.length)throw Error('trends.json is empty')
console.log(JSON.stringify({jobIds:ids,revisions,trends:trends.length,archiveJobs:archive.jobs.length,latestTrend:trends.at(-1).now}))
