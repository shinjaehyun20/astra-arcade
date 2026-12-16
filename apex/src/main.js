import {cars,routes,stats,levelValue,initial,purchase,startRace,tick,reward,timer,rank} from './race.js'
import {renderer} from './scene.js'
import {overlay} from './hud.js'
const $=id=>document.getElementById(id)
const paths={
 sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15M22 9L16 15',
 help:'M8 17L5 20Q1 22 2 14L3 9Q4 4 8 5Q12 6 16 5Q20 4 21 9L22 14Q23 22 19 20L16 17Z M6 11H10M8 9V13M15 12H15.2M18 10H18.2',
 full:'M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15',next:'M9 5L16 12L9 19',prev:'M15 5L8 12L15 19',
 shop:'M21 5L17 9L14 6L18 2Q10 1 11 10L3 18Q1 20 4 22L6 21L14 13Q23 14 21 5Z',
 solo:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21Q4 14 12 14Q20 14 20 21Z',
 duo:'M12 7A3.5 3.5 0 1 1 5 7A3.5 3.5 0 1 1 12 7 M2 20Q2 14 8.5 14Q15 14 15 20Z M16 4Q22 7 16 11M17 14Q22 14 22 20H19',
 check:'M5 12L10 17L20 6',start:'M4 5L11 12L4 19M13 5L20 12L13 19',pause:'M8 5V19M16 5V19',camera:'M2 7H7L9 4H15L17 7H22V20H2Z M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
 lock:'M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10'
}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(n==='pause'||n==='start'?3.3:2)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[n]+'"/></svg>'
const profileKey='astra.1.garage.'+new URLSearchParams(location.search).get('profile')
let p=initial(),mode=1,driver=0,run,gl,state='menu',views=[false,false],cashMsg,boxes,drawers,ready=0,last,accum,ctx,voice=[],dialog=$('modal')
const keys=new Set(),touches=new Map()
let saved=true
try{
 const data=JSON.parse(localStorage.getItem(profileKey))
 if(data&&Array.isArray(data.owned)&&data.up?.length===3&&data.choice.every(n=>cars[n])&&routes[data.map])p=data
}catch{saved=false}
function notify(msg){clearTimeout(cashMsg);$('note').textContent=msg;cashMsg=setTimeout(()=>$('note').textContent='',3000)}
function save(){try{localStorage.setItem(profileKey,JSON.stringify(p))}catch{if(saved)notify('이 브라우저에서는 이번 실행 동안만 기록이 유지됩니다.');saved=false}}
const art=i=>'url("'+$(i?'tracks':'seoul').src+'")'
const params=['최고 속도','가속력','핸들링'],parts=['엔진','변속기','타이어']
for(const n of ['help','full','prev','next','pause','camera'])$(n).innerHTML=icon(n)
$('solo').innerHTML=icon('solo')+'1인';$('duo').innerHTML=icon('duo')+'2인'
$('vehicle').style.backgroundImage='url("'+$('cars').src+'")'
routes.forEach((t,i)=>{
 const b=document.createElement('button');b.className='track';b.style.backgroundImage=art(i);b.style.setProperty('--scale',i?'112% 320%':'119% 168%');b.style.setProperty('--pos',['80% 15%','50% 3%','50% 76%','65% 6%'][i])
 b.innerHTML='<span class="check">'+icon('check')+'</span><b>'+t.name+'</b><small>'+(t.len/1000).toFixed(2)+' KM / '+t.laps+' LAP'+(t.laps>1?'S':'')+'</small>'
 b.onclick=()=>{p.map=i;update()};$('maps').append(b)
})
function update(){
 save()
 const id=p.choice[driver],a=cars[id]
 $('points').textContent=p.pts.toLocaleString()
 $('sound').innerHTML=icon(p.sound?'sound':'mute');$('sound').ariaLabel=p.sound?'소리 끄기':'소리 켜기'
 $('number').innerHTML='0'+(id+1)+' <span>/ 03</span>'
 $('driver').innerHTML=mode===1?'차량 선택':[0,1].map(i=>'<button class="driver '+(i===driver?'active':'')+'">'+(i+1)+'P · '+cars[p.choice[i]].no+'</button>').join('')
 Array.from($('driver').children).forEach((b,i)=>b.onclick=()=>{driver=i;update()})
 $('model').textContent=a.type
 $('name').innerHTML=a.name+' <span>'+a.no+'</span>'
 $('vehicle').style.backgroundPosition='50% '+id*50+'%'
 $('stats').innerHTML=stats(id,p).map((v,i)=>'<div class="stat">'+params[i]+'<i><u style="width:'+v+'%"></u></i><b>'+v+'</b></div>').join('')
 $('shop').innerHTML=p.owned[id]?icon('shop')+'차량 튜닝':icon('lock')+'차량 구매 · 900 P'
 const bg=document.querySelector('.panorama')
 bg.style.backgroundImage=art(p.map)
 bg.style.backgroundSize=(matchMedia('(max-aspect-ratio:11/10)').matches?'auto ':'100% ')+(p.map?'200%':'100%')
 bg.style.backgroundPosition='66% '+(p.map===2?'100%':'0%')
 Array.from($('maps').children).forEach((el,i)=>{el.classList.toggle('selected',p.map===i);el.setAttribute('aria-pressed',p.map===i)})
 $('solo').classList.toggle('on',mode===1);$('duo').classList.toggle('on',mode===2)
 $('start').innerHTML='주행 시작 '+icon('start')
}
function select(delta){
 p.choice[driver]=(p.choice[driver]+3+delta)%3
 update()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('vehicle').animate([{opacity:.35,transform:'translateX(3%)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})
}
$('prev').onclick=()=>select(-1);$('next').onclick=()=>select(1)
$('solo').onclick=()=>{mode=1;driver=0;update()}
$('duo').onclick=()=>{mode=2;driver=1;update();notify('키보드 2인 대전 · 1P와 2P 버튼으로 각자의 차량을 선택하세요.')}
$('full').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{notify('브라우저의 전체 화면 기능을 사용해 주세요.')}}
$('sound').onclick=()=>{p.sound=!p.sound;update();if(p.sound)beep(660)}
function popup(tag,title,body,buttons){
 dialog.innerHTML='<h4>'+tag+'</h4><h3>'+title+'</h3>'+body
 for(const [txt,fn,style] of buttons){
  const b=document.createElement('button');b.className=style||'outline';b.textContent=txt;b.onclick=()=>{dialog.close();fn?.()};dialog.append(b)
 }
 if(!dialog.open)dialog.showModal()
}
function garage(note=''){
 const id=p.choice[driver],own=p.owned[id],lvl=p.up[id]
 popup('GARAGE   /   '+p.pts.toLocaleString()+' P',cars[id].name+' '+cars[id].no,own?
 '<p>장착한 부품은 이 차에 계속 적용됩니다.</p>'+lvl.map((n,j)=>'<div class="row"><div>'+parts[j]+'　<small>Lv. '+n+' / 3</small><br><small>'+params[j]+'　'+stats(id,p)[j]+(n<3?' → '+levelValue(id,j,n+1):'')+'</small></div><button class="buy" '+(n>=3||p.pts<(n+1)*200?'disabled':'')+'>'+(n===3?'최대':(n+1)*200+' P')+'</button></div>').join('')+'<p>'+(note||'완주할 때마다 순위에 따라 400 P 이상을 받습니다.')+'</p>':
 '<p>900 P로 구매하면 두 플레이어 모두 이 차량을 이용할 수 있습니다.</p><p>'+(p.pts<900?'구매까지 '+(900-p.pts)+' P 남았습니다. 다른 차로 완주해 포인트를 모으세요.':'')+'</p>',
 [...(!own&&p.pts>=900?[['900 P로 구매',()=>{purchase(p,id,-1);update();garage('구매했습니다.')},'red']]:[]),['차고로 돌아가기']])
 dialog.querySelectorAll('.buy').forEach((b,j)=>b.onclick=()=>{if(purchase(p,id,j)){update();garage(parts[j]+' 장착 완료')}})
}
$('shop').onclick=()=>garage()
const controls='<div class="row"><b>1P</b><span>W 가속 · S 제동 · A / D 조향</span></div><div class="row"><b>2P</b><span>↑ 가속 · ↓ 제동 · ← / → 조향</span></div><p>혼자 할 때는 방향키도 쓸 수 있습니다. C는 1P, M은 2P의 시점을 바꿉니다. Esc로 일시정지합니다.</p>'
$('help').onclick=()=>popup('DRIVER GUIDE','주행 방법',controls+'<p>커브에서는 속도를 줄이고 안쪽으로 조향하세요. 도로를 따라 진행 방향이 맞춰지며, 벽과 부딪히면 감속합니다.</p><p>2인 대전은 한 PC와 키보드를 사용합니다. 한 명이 완주하면 25초 후 경기가 끝납니다. 포인트와 차고는 공유합니다.</p><p>개인 최고 기록<br>'+routes.map((t,i)=>t.name+'　'+(p.best[i]?timer(p.best[i]):'—')).join('<br>')+'</p>',[['확인',null,'red']])
function audio(){
 if(!p.sound||!window.AudioContext)return
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
 return ctx
}
function beep(freq){
 if(!audio())return
 const o=ctx.createOscillator(),g=ctx.createGain()
 o.frequency.value=freq;g.gain.value=.075;g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.26);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.27)
}
function engines(){
 for(const v of voice)v.o.stop()
 voice=[]
 if(!audio())return
 for(let i=0;i<mode;i++){
  const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter(),pan=ctx.createStereoPanner()
  pan.pan.value=mode===1?0:i?.65:-.65
  o.type='sawtooth';o.frequency.value=38;f.frequency.value=320;g.gain.value=0;o.connect(f).connect(g).connect(pan).connect(ctx.destination);o.start();voice.push({o,g,f})
 }
}
function quiet(){voice.forEach(({g})=>g.gain.setTargetAtTime(0,ctx.currentTime,.02))}
const progressKey=()=>profileKey+'.run.'+mode
let checkpointAt=0
function checkpoint(){
 if(!run||run.over||!['race','paused'].includes(state))return
 const {route,...race}=run
 try{localStorage.setItem(progressKey(),JSON.stringify({map:route.id,views,race}))}catch{}
}
window.astraCheckpoint=checkpoint
window.addEventListener('pagehide',checkpoint)
function start(resumeData=null){
 if(!resumeData?.race)resumeData=null
 if(resumeData){p.map=resumeData.map;p.choice.splice(0,mode,...resumeData.race.list.slice(0,mode).map(c=>c.id));views=resumeData.views;update()}
 const missing=p.choice.slice(0,mode).findIndex(id=>!p.owned[id])
 if(missing!==-1){driver=missing;update();garage();return}
 if(!$('seoul').complete||!$('tracks').complete){notify('코스를 불러오는 중입니다.');return}
 try{gl??=renderer($('world'));run=resumeData?{...resumeData.race,route:routes[p.map]}:startRace(p,mode);gl.open(run);checkpointAt=run.elapsed;checkpoint()}catch(e){
  console.error(e);popup('GRAPHICS','3D 화면을 열 수 없습니다','<p>Chrome 또는 Edge에서 그래픽 가속과 WebGL 2를 사용할 수 있는지 확인하세요.</p>',[['닫기']]);return
 }
 $('hud').innerHTML='<div class="screen"><canvas></canvas></div>'.repeat(mode)
 boxes=[...$('hud').children];drawers=boxes.map((el,i)=>overlay(el.firstChild,run,i))
 $('home').hidden=true;$('game').hidden=false;$('touch').hidden=mode===2
 keys.clear();touches.clear();state='race';checkpoint();ready=3;accum=0;last=performance.now();engines();beep(420)
 notify(mode===1?'WASD 또는 방향키로 운전 · C 시점 변경 · Esc 일시정지':'1P  WASD · C　 /　 2P  방향키 · M')
 requestAnimationFrame(frame)
}
$('start').onclick=start
function home(){
 state='menu';quiet();keys.clear();$('game').hidden=true;$('home').hidden=false;update()
}
function resume(){state='race';last=performance.now();requestAnimationFrame(frame)}
function pause(){
 if(state!=='race')return
 state='paused';checkpoint();quiet();keys.clear();touches.clear()
 popup('PIT STOP','일시정지',controls,[['계속 주행',resume,'red'],['다시 시작',start],['차고로 돌아가기',home]])
}
$('pause').onclick=pause;$('camera').onclick=()=>{views[0]=!views[0]}
function results(){
 state='result';quiet();try{localStorage.removeItem(progressKey())}catch{}
 const best=p.best[p.map],pts=reward(run,p);save();beep(880)
 const list=run.list.slice(0,mode).sort((a,b)=>(a.finish||1e6)-(b.finish||1e6))
 run.list.slice(0,mode).forEach((v,i)=>{if(v.finish)parent.astraRecord?.(i,Math.floor(run.route.total/v.finish*100))})
 const title=mode===1?rank(run,list[0])+'위로 완주':list[0].finish===list[1].finish?'공동 완주':(list[0].i+1)+'P 승리'
 popup('FINISH   /   '+routes[p.map].name,title,list.map(c=>'<div class="row"><b>'+(c.i+1)+'P　'+cars[c.id].name+'</b><span>'+(c.finish?rank(run,c)+'위　'+timer(c.finish):'미완주')+'</span></div>').join('')+'<p>코스 최고 기록　'+timer(p.best[p.map])+(!best||p.best[p.map]<best?'　NEW':'')+'</p><div class="row">획득 포인트 <em>+ '+pts+' P</em></div>',[['차고로 돌아가기',home,'red'],['다시 주행',start]])
}
dialog.oncancel=e=>{e.preventDefault();dialog.close();if(state==='paused')resume();else if(state==='result')home()}
const input=()=>[0,1].map(i=>{
 const held=(s,a)=>(i===0&&keys.has('Key'+s))||((i===1||mode===1)&&keys.has('Arrow'+a))
 return {gas:held('W','Up'),brake:held('S','Down'),turn:+held('D','Right')-held('A','Left')}
})
function frame(now){
 if(state!=='race')return
 const delta=Math.max(0,Math.min(.2,(now-last)/1000));last=now
 const prev=ready
 ready-=delta
 if(prev>0&&Math.ceil(prev)!==Math.ceil(ready))beep(ready>0?420:840)
 $('count').textContent=ready>0?Math.min(3,Math.ceil(ready)):ready>-.62?'GO!':''
 const actions=input()
 if(ready<0){
  accum+=Math.min(delta,-ready)
  while(accum>=1/120){tick(run,1/120,actions);accum-=1/120}
 }
 if(run.elapsed-checkpointAt>=3){checkpoint();checkpointAt=run.elapsed}
 gl.draw(run,boxes,views)
 drawers.forEach((fn,i)=>fn(views[i]))
 voice.forEach(({o,g,f},i)=>{
  const c=run.list[i],rpm=c.v-(c.gear-1)*10
  o.frequency.setTargetAtTime(43+rpm*10+28*c.id,ctx.currentTime,.06)
  f.frequency.value=(actions[i].gas?520:230)+rpm*16
  g.gain.setTargetAtTime(c.finish?0:(actions[i].gas?.048:.017),ctx.currentTime,.05)
 })
 if(run.over)results();else requestAnimationFrame(frame)
}
window.addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return
 const k=e.code
 if(state==='menu'){
  if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();select(k==='ArrowLeft'?-1:1)}
  if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();p.map=(p.map+(k==='ArrowUp'?3:1))%4;update()}
  if(k==='Enter'&&e.target===document.body&&!e.repeat)start()
 }else if(state==='race'){
  e.preventDefault();keys.add(k)
  if(e.repeat)return
  if(k==='Escape'||k==='KeyP')pause()
  if(k==='KeyC')views[0]=!views[0]
  if(k==='KeyM')views[1]=!views[1]
 }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',pause)
window.addEventListener('resize',()=>{if(state==='menu')update()})
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
for(const pair of [[['A',icon('prev')],['D',icon('next')]],[['S','제동'],['W','가속']]]){
 const el=document.createElement('div')
 for(const [k,txt] of pair){
  const b=document.createElement('button');b.innerHTML=txt
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add('Key'+k);touches.set(e.pointerId,k)}
  b.onlostpointercapture=e=>{touches.delete(e.pointerId);keys.delete('Key'+k)}
  el.append(b)
 }
 $('touch').append(el)
}
update()
if(!saved)notify('현재 브라우저에서는 기록을 저장할 수 없습니다.')


const args=new URLSearchParams(location.search)
mode=args.get('players')==='2'?2:1
if(args.get('mute')==='1')p.sound=false
let nav=0
window.astraKey=(i,j,down)=>{
 const code=(i?['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ArrowUp','ArrowDown']:['KeyA','KeyD','KeyW','KeyS','KeyW','KeyS'])[j]
 if(!down){if(code)keys.delete(code);return}
 if(dialog.open){
  const a=Array.from(dialog.querySelectorAll('button:enabled'))
  if(j<4){nav=(nav+(j===0||j===2?-1:1)+a.length)%a.length;a[nav]?.focus()}
  if(j===4||j===8){a[nav%a.length]?.click();nav=0}
  if(j===5){a.at(-1)?.click();nav=0}
 }else if(state==='menu'){
  if(j<2)select(j?1:-1)
  if(j===2||j===3){p.map=(p.map+(j===2?3:1))%4;update()}
  if(j===4||j===8)start()
  if(j===5)parent.astraHome?.()
  if(j===6)garage()
  if(j===7&&mode===2){driver=1-driver;update()}
 }else if(state==='race'){
  if(code)keys.add(code)
  if(j===6)views[i]=!views[i]
  if(j===7)pause()
  if(j===8)pause()
 }
}
let mapping=[['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH','KeyT'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyI']]
try{mapping=JSON.parse(localStorage.getItem('astra.1.keys'))||mapping}catch{}
if(mapping)for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
 if(state!=='race')return
 for(let i=0;i<mode;i++){const j=mapping[i].indexOf(e.code);if(j>=0){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)window.astraKey(i,j,event==='keydown');break}}
},true)
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&state==='menu'&&!dialog.open)parent.astraHome?.()})
update()
try{
 const savedRun=JSON.parse(localStorage.getItem(progressKey()))
 if(savedRun?.race?.count===mode&&routes[savedRun.map]&&!savedRun.race.over){
  popup('PIT STOP',routes[savedRun.map].name,'<p>'+timer(savedRun.race.elapsed)+' · 중단한 경기에서 이어 달릴까요?</p>',[['이어 달리기',()=>start(savedRun),'red'],['차고 열기']])
 }
}catch{}
