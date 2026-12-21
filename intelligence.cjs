const {entityKey}=require('./entity-key.cjs')
const day=86400000
function intelligence(jobs,all,now,status={}){
 const end=Date.parse(now),recent=all.filter(j=>Date.parse(j.first)>=end-7*day&&Date.parse(j.first)<=end),prior=all.filter(j=>Date.parse(j.first)>=end-14*day&&Date.parse(j.first)<end-7*day)
 const group=(rows,keys)=>{const m=new Map();for(const j of rows)for(const k of new Set(keys(j).filter(Boolean))){if(!m.has(k))m.set(k,[]);m.get(k).push(j)}return m}
 const companies=[...group(all,j=>[entityKey('company',j.company)])].map(([key,rows])=>({key,name:rows[0].company,archived:rows.length,active:jobs.filter(j=>entityKey('company',j.company)===key).length,recent:recent.filter(j=>entityKey('company',j.company)===key).length,revised:rows.filter(j=>j.revision>1).length})).sort((a,b)=>b.recent-a.recent||b.active-a.active)
 const counts=rows=>Object.fromEntries([...group(rows,j=>[j.source])].map(([key,v])=>[key,v.length]))
 const coverage={recent:counts(recent),prior:counts(prior),currentStatus:status}
 const comparable=Object.keys(status).length>0&&Object.entries(status).every(([key,v])=>v.count>0&&!v.reason&&coverage.recent[key]>0&&coverage.prior[key]>0)
 const old=group(prior,j=>(j.primary||[]).map(s=>entityKey('skill',s))),fresh=group(recent,j=>(j.primary||[]).map(s=>entityKey('skill',s)))
 const radar=[...new Set([...old.keys(),...fresh.keys()])].map(skill=>{const before=old.get(skill)?.length||0,current=fresh.get(skill)?.length||0;return {skill,before,current,change:comparable&&before>=5&&recent.length>=20&&prior.length>=20?Math.round(100*(current-before)/before):null}}).filter(x=>x.change!==null).sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))
 const salary=[...group(jobs.filter(j=>j.salary?.minToman>0&&j.salary.period&&j.type&&j.level&&j.location),j=>[JSON.stringify([j.type,entityKey('city',j.location),j.level,j.salary.period])])].map(([key,rows])=>{const v=rows.map(j=>j.salary.minToman).sort((a,b)=>a-b),n=v.length;return {group:JSON.parse(key),n,median:n>=5?(v[Math.floor((n-1)/2)]+v[Math.floor(n/2)])/2:null}}).filter(x=>x.median!==null)
 return {generatedAt:now,coverage,comparable,recent:recent.length,prior:prior.length,companies,radar,salary}
}
module.exports={intelligence}
