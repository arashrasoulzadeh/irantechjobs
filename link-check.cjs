const fs=require('node:fs'),path=require('node:path')
const root=path.resolve('dist'),base=(process.env.SITE_URL||'https://meetarash.ir/irantechjobs').replace(/\/+$/,'')+'/'
const warnings=[],files=fs.readdirSync(root,{recursive:true}).filter(p=>p.endsWith('index.html'))
for(const file of files){const html=fs.readFileSync(path.join(root,file),'utf8');const canonical=html.match(/rel="canonical" href="([^"]+)"/)?.[1]||base+file;for(const m of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)){try{const u=new URL(m[1].replaceAll('&amp;','&'),canonical);if(!u.href.startsWith(base))continue;const rel=decodeURIComponent(u.pathname.slice(new URL(base).pathname.length));const dest=path.resolve(root,rel);if(!dest.startsWith(root+path.sep)&&dest!==root)continue;if(!fs.existsSync(dest)||fs.statSync(dest).isDirectory()&&!fs.existsSync(path.join(dest,'index.html')))warnings.push({file,href:m[1]})}catch{warnings.push({file,href:m[1],issue:'invalid URL'})}}}
fs.mkdirSync('snapshot',{recursive:true});fs.writeFileSync('snapshot/link-report.json',JSON.stringify({pages:files.length,warnings},null,2));console.log('Internal link warnings:',warnings.length)

if(warnings.length){console.error(JSON.stringify(warnings.slice(0,30),null,2));process.exitCode=1}
