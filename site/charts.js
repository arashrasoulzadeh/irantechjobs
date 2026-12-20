const data=JSON.parse(document.querySelector('#points').textContent)
const metric=document.querySelector('#metric')
const series=document.querySelector('#series')
const output=document.querySelector('#readout')
function draw(){
  series.replaceChildren()
  const key=metric.value
  const max=Math.max(1,...data.map(t=>t[key]))
  const step=Math.ceil(data.length/6)
  data.forEach((t,i)=>{
    const value=t[key].toLocaleString('fa-IR')
    const stamp=new Date(t.now).toLocaleString('fa-IR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tehran'})
    const button=document.createElement('button')
    button.title=stamp+' · '+value+' آگهی'
    button.setAttribute('aria-label',button.title)
    const bar=document.createElement('span')
    bar.style.height=t[key]/max*85+'%'
    if(!(i%step)){
      const label=document.createElement('small')
      label.textContent=value
      label.style.bottom=bar.style.height
      button.append(label)
    }
    button.append(bar)
    function show(){
      for(const b of series.children)b.classList.toggle('selected',b===button)
      output.textContent=button.title
    }
    button.onclick=button.onfocus=button.onmouseenter=show
    series.append(button)
    if(i===data.length-1)show()
  })
}
metric.onchange=draw
draw()
