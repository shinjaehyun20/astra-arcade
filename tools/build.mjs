import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import './art.mjs'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync('docs/'+f,s)
for(let f of ['kanit','barlow-condensed','rajdhani']){
 const suffix=f==='rajdhani'?'700-normal':'900-italic'
 fs.copyFileSync('node_modules/@fontsource/'+f+'/files/'+f+'-latin-'+suffix+'.woff2','docs/'+f+'.woff2')
}
write('THIRD-PARTY.txt',['three','@fontsource/kanit','@fontsource/barlow-condensed','@fontsource/rajdhani'].map(n=>n+'\n'+read('node_modules/'+n+'/LICENSE')).join('\n'))
for(let f of ['index.html','style.css'])write(f,read('src/'+f))
for(const name of ['cars','tracks','seoul'])fs.copyFileSync('apex/assets/'+name+'.png','docs/art/'+name+'.png')
const fonts=['kanit','barlow-condensed','rajdhani'].map((f,i)=>'@font-face{font-family:f'+i+';src:url('+f+'.woff2)}').join('')
write('apex.html',read('apex/src/game.html').replace('/*css*/',()=>fonts+read('apex/src/game.css')).replace('<!--images-->',()=>['cars','tracks','seoul'].map(n=>'<img id="'+n+'" src="art/'+n+'.png">').join('')).replace(/<script>\s*\/\*js\*\/\s*<\/script>/,'<script src="apex.js"></script>').replace('<!--licenses-->','<!-- See THIRD-PARTY.txt -->'))
if(!read('docs/apex.html').includes('src="apex.js"'))throw Error('Missing race entry')
await build({entryPoints:{app:'src/app.js',apex:'apex/src/main.js'},bundle:true,minify:true,outdir:'docs',target:'es2020',format:'iife'})
write('.nojekyll','')
const files=fs.readdirSync('docs',{recursive:true}).map(p=>p.replaceAll('\\','/')).filter(p=>!['sw.js','.nojekyll'].includes(p)&&fs.statSync('docs/'+p).isFile()).sort()
const hash=createHash('sha256')
for(const f of files)hash.update(f).update(fs.readFileSync('docs/'+f))
hash.update(read('src/sw.js'))
const rev=hash.digest('hex').slice(0,16)
write('sw.js','const version="astra-'+rev+'",files='+JSON.stringify(files)+';\n'+read('src/sw.js'))
console.log('Built',files.length,'offline assets',rev)
