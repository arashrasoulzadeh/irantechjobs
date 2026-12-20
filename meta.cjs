// Pick only dates explicitly attached to a public job card. Do not retain response bodies.
function dates(value,found,depth=0){
  if(!value||typeof value!=='object'||depth>9)return
  const key=value.jobPositionId??value.jobId??value.id
  if(key&&(value.title||value.jobTitle||value.jobPositionTitle||value.jobPositionId)){
    for(const field of ['datePosted','publishDate','publishedAt','published_at','firstPublishDate','publicationDate','publishDateTime','creationDate','createdAt','created_at']){
      const date=value[field]
      if(typeof date==='string'&&/^20\d\d-\d\d-\d\d/.test(date)&&Number.isFinite(Date.parse(date))){
        found.set(String(key),{posted:date,postedField:field})
        break
      }
    }
  }
  for(const item of Object.values(value))dates(item,found,depth+1)
}
function publicDates(page,host){
  const found=new Map()
  page.on('response',async r=>{
    try{
      const h=new URL(r.url()).hostname
      if(h!==host&&!h.endsWith('.'+host))return
      if(!['xhr','fetch'].includes(r.request().resourceType())||!r.headers()['content-type']?.includes('json'))return
      dates(await r.json(),found)
    }catch{}
  })
  return found
}
module.exports={dates,publicDates}
