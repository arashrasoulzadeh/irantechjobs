const shapes={
  mobile:'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 5h4m-3 14h2',
  lead:'M3 7l5 4 4-7 4 7 5-4-2 10H5ZM6 20h12',
  data:'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0Zm0 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
  full:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  ai:'M10 3c0 6 3 9 9 9-6 0-9 3-9 9 0-6-3-9-9-9 6 0 9-3 9-9ZM19 2v6m-3-3h6m-3 12v4m-2-2h4',
  front:'M3 4h18v16H3ZM3 8h18M6 6h.1M9 6h.1M9 12l-2 2 2 2m6-4 2 2-2 2m-2-5-2 6',
  back:'M3 3h18v7H3ZM3 14h18v7H3ZM6 6.5h1m-1 11h1m6-11h5m-5 11h5',
  devops:'M12 12C9 7 8 6 6 6c-6 0-6 12 0 12 4 0 8-12 12-12 6 0 6 12 0 12-2 0-3-1-6-6Z',
  product:'M12 2l9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5V13',
  qa:'M12 2l9 4v5c0 6-5 10-9 11-4-1-9-5-9-11V6ZM8 12l3 3 5-6'
}
Object.assign(shapes,{
 python:'M12 3H7a3 3 0 0 0-3 3v4h8V8H8m4-5h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-5m0 7h5a3 3 0 0 0 3-3v-4h-8v2h4m-4 5H7a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h5M8 6h.1M16 18h.1',
 security:'M12 2l9 4v6c0 5-4 9-9 10-5-1-9-5-9-10V6ZM9 12v-2a3 3 0 0 1 6 0v2m-7 0h8v5H8Z',
 design:'M4 4h16v16H4ZM4 9h16M9 9v11m3-8h5v5h-5Z',
 network:'M9 3h6v5H9ZM3 16h6v5H3Zm12 0h6v5h-6ZM12 8v4M6 16v-4h12v4',
 support:'M4 13v-2a8 8 0 0 1 16 0v2M4 12h4v7H4Zm12 0h4v7h-4Zm4 7v2h-8',
 code:'M8 6l-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
 database:'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0Zm0 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
 cloud:'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 13-1 6 6 0 0 1 0 11Z',
 briefcase:'M3 7h18v14H3ZM8 7V3h8v4M3 12h18m-11 0v3h4v-3'
})
function jobIcon(job){
  const type=typeof job==='string'?job:job?.type
  const title=typeof job==='object'?String(job.title||'').toLowerCase():''
  const skills=typeof job==='object'?(job.primary||[]).join(' ').toLowerCase():''
  const key=/security|امنیت/.test(title)?'security':/ui.?ux|ux.?ui|طراح رابط|طراح تجربه/.test(title)?'design':/network|شبکه/.test(title)?'network':/support|پشتیبانی/.test(title)?'support':/database|dba|پایگاه داده/.test(title)?'database':/cloud|ابر/.test(title)?'cloud':type==='back'&&/python|پایتون/.test(title+' '+skills)?'python':shapes[type]?type:'briefcase'

  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[key]+'"/></svg>'
}
if(typeof module!=='undefined')module.exports=jobIcon
