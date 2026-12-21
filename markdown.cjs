const fs=require('node:fs')
const path=require('node:path')
const {isDeepStrictEqual:same}=require('node:util')
const {labels,role,rank}=require('./taxonomy.cjs')
const {id}=require('./fields.cjs')
const hosts={telegram:'t.me',jobinja:'jobinja.ir',jobvision:'jobvision.ir',irantalent:'irantalent.com',linkedin:'linkedin.com'}
const name=n=>'r'+String(n).padStart(5,'0')+'.md'
function read(file){
  const text=fs.readFileSync(file,'utf8')
  const m=text.match(/^---\n([\s\S]*?)\n---\n/)
  if(!m)throw Error('Missing metadata '+file)
  return Object.fromEntries(m[1].split('\n').map(l=>{
    const i=l.indexOf(':')
    return [l.slice(0,i),JSON.parse(l.slice(i+1))]
  }))
}
function encode(data,body){
  return '---\n'+Object.entries(data).filter(([,v])=>v!==undefined).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+body+'\n'
}
function validate(j){
  const u=new URL(j.url)
  if(u.protocol!=='https:'||u.hostname.replace(/^www\./,'')!==hosts[j.source]||id(j)!==j.id||!Object.hasOwn(labels,j.type))throw Error('Invalid job '+j.id)
}
function publication(j){
  return j.posted?.slice(0,10)||(j.estimatedPosted?'حدود '+j.estimatedPosted:'نامشخص')
}
function describe(j){
  const safe=s=>String(s||'').replace(/[<>\[\]#\n]/g,' ')
  const lines=['# '+safe(j.title),'',safe(j.company)+' · '+safe(j.location)+' · '+labels[j.type],'',
    '- انتشار در منبع: '+publication(j),'- نخستین مشاهده: '+j.first,
    '- نسخه: '+j.revision+' · '+j.revised,
    '- تغییرات: '+j.changes.join('، '),
    '- حقوق: '+safe(j.salary?.raw||'اعلام نشده'),
    '- فناوری‌های اصلی: '+(j.primary.join('، ')||'نامشخص'),
    '- مهارت‌ها: '+j.skills.join('، '),'',safe(j.summary),'','[آگهی اصلی]('+j.url+')']
  if(j.revision>1)lines.push('','[نسخهٔ قبل](./'+name(j.revision-1)+')')
  return lines.join('\n')
}
function createStore(root='jobs',out='snapshot/jobs'){
  const dest=file=>path.join(root,file)
  const put=(file,text,exclusive=false)=>{
    for(const dir of [root,out]){
      const target=path.join(dir,file)
      fs.mkdirSync(path.dirname(target),{recursive:true})
      fs.writeFileSync(target,text,{flag:exclusive?'wx':'w'})
    }
  }
  function load(){
    if(!fs.existsSync(dest('state.md')))return {jobs:[],trends:[]}
    const {entries,...state}=read(dest('state.md'))
    const jobs=Object.entries(entries).map(([key,entry])=>{
      if(!/^[a-z]+-[\w-]+$/.test(key)||!Number.isInteger(entry.revision))throw Error('Invalid index')
      const file=key.split('-')[0]+'/'+key+'/'+name(entry.revision)
      const j=read(dest(file))
      validate(j)
      if(j.id!==key||j.revision!==entry.revision)throw Error('Revision mismatch '+key)
      return {...j,...entry}
    })
    return {...state,jobs}
  }
  function save({now,status,jobs,trends=[]}){
    const previous=new Map(load().jobs.map(j=>[j.id,j]))
    const entries={}
    for(const input of jobs){
      const key=id(input),old=previous.get(key)
      const {age,seen,detailsAt,revision,revised,changes,...raw}=input
      const type=role(input.title)||input.type
      const core=JSON.parse(JSON.stringify({...raw,id:key,type,first:old?.first||input.first||seen,posted:input.posted||old?.posted||null}))
      if(core.posted)delete core.estimatedPosted
      else{
        const estimated=old?.estimatedPosted||require('./meta.cjs').estimate(age,seen)
        if(estimated)core.estimatedPosted=estimated
      }
      if(!core.primary)Object.assign(core,rank(core.title,core.summary,type,core.skills))
      validate(core)
      const keys=new Set([...Object.keys(core),...Object.keys(old||{})])
      const diff=old?[...keys].filter(k=>!['age','seen','detailsAt','revision','revised','changes'].includes(k)&&!same(old[k],core[k])):['initial']
      const n=(old?.revision||0)+(diff.length?1:0)
      if(diff.length){
        const j={...core,revision:n,revised:now,changes:diff}
        put(j.source+'/'+key+'/'+name(n),encode(j,describe(j)),true)
      }
      entries[key]={revision:n,seen,detailsAt,age}
      previous.delete(key)
    }
    if(previous.size)throw Error('Archive cannot silently discard jobs')
    put('state.md',encode({now,status,entries,trends},'# وضعیت مشاهده و آمار اجراها'))
    const state=load()
    for(const site of Object.keys(hosts)){
      const rows=state.jobs.filter(j=>j.source===site).sort((a,b)=>(b.posted||b.estimatedPosted||'').localeCompare(a.posted||a.estimatedPosted||''))
      put(site+'/README.md','# '+site+' · '+rows.length+'\n\n| انتشار | آگهی | نسخه |\n|---|---|---|\n'+rows.map(j=>'| '+publication(j)+' | ['+j.title.replace(/[|\[\]<>\n]/g,' ')+'](./'+j.id+'/'+name(j.revision)+') | [ '+j.revision+' ](./'+j.id+'/) |').join('\n')+'\n')
    }
    return state
  }
  return {load,save}
}
function active(jobs,now){
  const rows=jobs.filter(j=>!j.unrelated&&Date.parse(now)-Date.parse(j.seen)<7*86400000&&(!j.expires||Date.parse(j.expires)>Date.parse(now))).sort((a,b)=>b.first.localeCompare(a.first))
  const key=j=>{try{const u=new URL(j.source==='linkedin'?j.url:j.linkedinUrl);if(!/(^|\.)linkedin\.com$/.test(u.hostname))return null;return u.pathname.match(/^\/jobs\/view\/(?:[^/]*-)?(\d+)\/?$/)?.[1]||null}catch{return null}}
  const direct=new Set(rows.filter(j=>j.source==='linkedin').map(key).filter(Boolean)),seen=new Set()
  return rows.filter(j=>{if(j.source!=='telegram')return true;const k=key(j);if(!k)return true;if(direct.has(k)||seen.has(k))return false;seen.add(k);return true})
}
module.exports={createStore,active}
