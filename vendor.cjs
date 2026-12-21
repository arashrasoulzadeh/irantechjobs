const fs=require('node:fs')
const assets={
  'jquery.min.js':'jquery/dist/jquery.min.js',
  'select2.min.js':'select2/dist/js/select2.min.js',
  'select2.min.css':'select2/dist/css/select2.min.css',
  'jquery-license.txt':'jquery/LICENSE.txt',
  'select2-license.txt':'select2/LICENSE.md'
}
fs.mkdirSync('site/vendor',{recursive:true})
for(const [file,source] of Object.entries(assets)){
  const dir='node_modules/'+source.split('/')[0]
  const target=source.includes('LICENSE')?dir+'/'+fs.readdirSync(dir).find(f=>/^licen[cs]e(\.|$)/i.test(f)):'node_modules/'+source
  fs.copyFileSync(target,'site/vendor/'+file)
}

const fontRoot='node_modules/vazirmatn'
const font=fontRoot+'/fonts/webfonts/Vazirmatn[wght].woff2'
fs.copyFileSync(font,'site/vendor/vazirmatn.woff2')
const license=fs.readdirSync(fontRoot).find(f=>/^(ofl|license)(\.|$)/i.test(f))
if(license)fs.copyFileSync(fontRoot+'/'+license,'site/vendor/vazirmatn-license.txt')
