// Fixed intervals used by jobs.yml. Return minutes relative to midnight UTC.
module.exports=cron=>{
  const [minute,hour]=cron.split(' ')
  if(hour==='*'&&minute.startsWith('*/'))return {period:Number(minute.slice(2)),offset:0}
  if(hour==='*'&&minute.includes(',')){
    const mins=minute.split(',').map(Number)
    const gap=60/mins.length
    if(mins.every((m,i)=>m===mins[0]+i*gap))return {period:gap,offset:mins[0]}
  }
  if(/^\d+$/.test(minute)&&(hour==='*'||hour.startsWith('*/')))return {period:60*Number(hour.slice(2)||1),offset:Number(minute)}
  return {period:0,offset:0}
}
