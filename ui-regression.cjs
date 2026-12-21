const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const html=fs.readFileSync('dist/index.html','utf8'),css=fs.readFileSync('dist/style.css','utf8')
assert.ok(fs.statSync('dist/vendor/vazirmatn.woff2').size>1000)
assert.match(html,/<link rel="preload" href="[^"]*vazirmatn\.woff2"/)
assert.match(css,/font-display:optional/)
assert.ok(!html.includes('fonts.googleapis.com'))
const url=new URL('https://example.org/irantechjobs/?role=qa&_v=1#results')
let clean,interval,notice,reloads=0
const ctx={URL,Date,Number,location:{href:url.href,reload(){reloads++}},history:{replaceState(s,t,u){clean=u.href}},document:{currentScript:{src:'https://example.org/irantechjobs/fresh.js'},body:{dataset:{build:'1'},append(n){notice=n}},addEventListener(){},createElement(){return {}}},window:{addEventListener(){}},setInterval(fn){interval=fn},fetch:async()=>({ok:true,json:async()=>({version:'2'})})}
vm.runInNewContext(fs.readFileSync('dist/fresh.js','utf8'),ctx)
assert.equal(clean,'https://example.org/irantechjobs/?role=qa#results')
assert.equal(reloads,0)
;(async()=>{await interval();assert.equal(reloads,0);assert.ok(notice);notice.onclick();assert.equal(reloads,1);console.log('Font and version regression checks passed')})().catch(e=>{console.error(e);process.exitCode=1})
