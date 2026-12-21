// Only an explicitly authorized HTTPS feed; no challenge bypass or inferred endpoints.
async function approvedJobinjaFeed(url,parse,now,fetcher=fetch){
 const u=new URL(url)
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Invalid approved feed URL')
 const response=await fetcher(u,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{accept:'application/json'}})
 if(!response.ok)throw Error('Feed HTTP '+response.status)
 const data=await response.json()
 if(!Array.isArray(data.jobs)||data.jobs.length>20000)throw Error('Invalid feed envelope')
 const jobs=[],seen=new Set();let rejected=0
 for(const row of data.jobs){
   try{
     if(!row||typeof row.url!=='string'||typeof row.title!=='string'||typeof row.company!=='string'||typeof row.location!=='string'||row.active!==true)throw Error('Invalid active listing')
     const j=parse('jobinja',{url:row.url,jobTitle:row.title,company:row.company,lines:[row.title,row.company,row.location,...(Array.isArray(row.lines)?row.lines.filter(x=>typeof x==='string'):[])]})
     if(!j)throw Error('Invalid source or role')
     if(seen.has(j.url))continue
     seen.add(j.url);jobs.push({...j,seen:now})
   }catch{rejected++}
 }
 return {source:'jobinja',jobs,pages:1,reason:jobs.length?'':'no matching feed records',attempted:1,lastHttp:response.status,rawCards:data.jobs.length,rejected}
}
module.exports={approvedJobinjaFeed}
