const fs=require('node:fs')
const path=require('node:path')
const {isDeepStrictEqual:same}=require('node:util')
const labels={salary:'حقوق',primary:'فناوری اصلی',skills:'مهارت‌ها',mode:'شیوه همکاری',title:'عنوان',location:'شهر',summary:'شرح موقعیت',company:'شرکت',level:'سطح شغلی',contract:'نوع قرارداد',posted:'تاریخ انتشار',estimatedPosted:'تاریخ تقریبی انتشار',expires:'مهلت درخواست',benefits:'مزایا',tags:'برچسب‌ها',district:'محله',description:'توضیحات',type:'گروه شغلی'}
function read(file){const m=fs.readFileSync(file,'utf8').match(/^---\n([\s\S]*?)\n---\n/);if(!m)throw Error('Missing revision metadata');return Object.fromEntries(m[1].split('\n').map(l=>{const i=l.indexOf(':');return [l.slice(0,i),JSON.parse(l.slice(i+1))]}))}
function history(j,root='jobs'){const dir=path.join(root,j.source,j.id);const versions=fs.readdirSync(dir).filter(n=>/^r\d+\.md$/.test(n)).map(n=>read(path.join(dir,n))).filter(v=>v.id===j.id&&v.revision<=j.revision).sort((a,b)=>a.revision-b.revision);return versions.slice(1).map((v,i)=>{const prev=versions[i];return {revision:v.revision,previousRevision:prev.revision,observedAt:v.revised,changes:Object.keys(labels).filter(k=>!same(prev[k],v[k])).map(k=>({field:k,label:labels[k],before:prev[k]??null,after:v[k]??null}))}}).filter(v=>v.changes.length).reverse()}
module.exports={history}
