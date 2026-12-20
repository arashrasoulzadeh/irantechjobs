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
function jobIcon(type){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[type]+'"/></svg>'
}
if(typeof module!=='undefined')module.exports=jobIcon
