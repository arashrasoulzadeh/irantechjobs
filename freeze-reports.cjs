const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root='frozen-reports'
fs.mkdirSync(root,{recursive:true})
for(const file of fs.readdirSync('dist/reports',{recursive:true}).filter(x=>x.endsWith('/report.json'))){
 const src=path.join('dist/reports',file),dest=path.join(root,file),report=JSON.parse(fs.readFileSync(src))
 if(report.partial)continue
 if(!fs.existsSync(dest)&&process.env.GITHUB_EVENT_NAME==='push')continue
 if(!fs.existsSync(dest)){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(src,dest)}
 const frozen=JSON.parse(fs.readFileSync(dest));assert.equal(frozen.partial,false);assert.equal(frozen.periodStart,report.periodStart)
 const target=path.join('dist/reports',path.dirname(file),'frozen.json');fs.copyFileSync(dest,target)
}
fs.cpSync(root,'snapshot/frozen-reports',{recursive:true})
