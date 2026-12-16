import {$,all,cv,c,images,load,save,particles,audio,fx,clamp} from './lib.js'
import {games} from './catalog.js'
const defaultKeys=[['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH','KeyT'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyI']]
const keymap=load('keys',defaultKeys.map(k=>k.slice())),padmap=load('pad',[[0,1,2,3],[0,1,2,3]])
const profile=load('profile',[0,1]),modes=['1P','2P 협동','2P 대전']
const names=['NOVA','SOL','VEGA','LUNA']
const labels=['←','→','↑','↓','A','B','X','Y']
const lobby=$('#lobby'),screenEl=$('#screen'),modal=$('dialog'),panel=$('article'),iframe=$('iframe')
const keys=i=>keymap[i].map(k=>k.replace('Key','').replace('Arrow','').toUpperCase())
const slug=location.hash.slice(1)
let index=Math.max(0,games.findIndex(item=>item.slug===slug)),mode=0,ids=[0,1],variant=0
let current=games[index],game,engine,phase='lobby',view='',busy=false,pending,elapsed=0,last=0,since=performance.now(),focus=0
const slots=[0,1].map(()=>({tap:[],held:[],x:0,y:0}))
const sources=new Map()
function available(){return [1,2,4].includes(index)?index===4?[0,1,2]:[0,1]:[0,2]}
function action(i,j,down,source){
 const key=i+'-'+j+'-'+source,b=slots[i],was=b.held[j]
 if(down)sources.set(key,true);else sources.delete(key)
 b.held[j]=[...sources.keys()].some(s=>s.startsWith(i+'-'+j+'-'))
 if(!was&&b.held[j])b.tap[j]=true
 b.x=+!!b.held[1]-!!b.held[0];b.y=+!!b.held[3]-!!b.held[2]
}
function reset(){sources.clear();for(const s of slots){s.tap=[];s.held=[];s.x=s.y=0}}
function slotKey(){return ['continue',index,mode,...profile].join('.')}
function bestKey(i){return 'high.'+index+'.'+profile[i]}
function refresh(){
 current=games[index];document.documentElement.style.setProperty('--pop',current.color)
 $('#hero').style.backgroundImage='url(art/'+index+'.webp)'
 const parts=current.name.split(' ');$('h1').innerHTML=parts[0]+(parts[1]?'<span>'+parts[1]+'</span>':'')
 $('#blurb').textContent=current.desc;$('#genre').textContent=current.genre
 $('#players').textContent=['1P',...available().slice(1).map(k=>modes[k])].join('   /   ')
 $('#mode').textContent=modes[mode]+'  ⇄'
 $('#record').textContent=names[profile[0]]+'   BEST  '+load(bestKey(0),0).toLocaleString()
 $('#position').textContent=String(index+1).padStart(2,'0')+'  /  '+String(games.length).padStart(2,'0')
 all('nav button').forEach((b,i)=>b.setAttribute('aria-current',i===index))
 $('#sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3Z '+(audio.mute?'M17 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')+'"/></svg>'
}
function choose(i){
 if(busy)return
 index=(i+games.length)%games.length;ids=[0,1];variant=0;if(mode)mode=available()[1]
 history.replaceState(null,'','#'+games[index].slug);refresh();fx()
}
function toggle(){let a=available();mode=a[(a.indexOf(mode)+1)%a.length];refresh();fx()}
function openPanel(title,detail,type){
 view=type;focus=0;pending=null;reset()
 panel.innerHTML='<h2>'+title+'</h2><p>'+detail+'</p>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;focus=-1
}
function button(title,fn,cls='',root=panel){
 const b=document.createElement('button');b.textContent=title;b.onclick=()=>{since=performance.now();audio.unlock();fn()};b.className=cls;root.append(b);return b
}
function row(label,opts,selected,fn){
 const labelEl=document.createElement('label');labelEl.textContent=label;panel.append(labelEl)
 let div=document.createElement('div');div.className='opts';panel.append(div)
 opts.forEach((v,i)=>button(v,()=>{fn(i);[...div.children].forEach((b,j)=>b.classList.toggle('on',j===i));fx()},i===selected?'on':'',div))
}
function picker(){
 if(busy)return
 openPanel(current.name,current.help,'pick')
 if(current.options.length)row('플레이 선택',current.options,variant,v=>variant=v)
 if(current.roster.length)for(let i=0;i<(mode?2:1);i++)row((i+1)+'P',current.roster,ids[i],v=>ids[i]=v)
 if(mode)panel.insertAdjacentHTML('beforeend','<small>한 기기에서 두 사람의 키보드 또는 패드를 사용하세요. 터치는 1인용입니다.</small>')
 for(let i=0;i<(mode?2:1);i++){
  const k=keys(i),guide=document.createElement('small')
  guide.textContent=(i+1)+'P  '+k.slice(0,4).join(' ')+'    /    '+current.actions.map((a,j)=>a?k[j+4]+' '+a:'').join('   ')
  panel.append(guide)
 }
 const old=load(slotKey(),null)
 if(old&&index!==6){
  const savedLabel=current.options[old.v]||old.ids.slice(0,old.n).map(id=>current.roster[id]).join(' · ')
  button('이어하기  ·  '+savedLabel,()=>launch(old),'go')
 }
 button((index===6?'차고 열기':old?'새로 시작':'플레이')+'   ·   '+modes[mode],()=>launch(),old?'':'go')
 button('돌아가기',back);panel.querySelector('.go')?.focus({preventScroll:true})
}
function settings(){
 openPanel('CONTROLS','저장할 프로필을 고르세요. 버튼을 누른 뒤 키보드 키나 연결된 패드 버튼을 눌러 바꿀 수 있어요.','settings')
 for(let i=0;i<2;i++){
  row((i+1)+'P  프로필',names,profile[i],v=>{if(profile[1-i]===v){profile[1-i]=profile[i];profile[i]=v;save('profile',profile);settings()}else{profile[i]=v;save('profile',profile)}refresh()})
  const div=document.createElement('div');div.className='keys';panel.append(div)
  labels.forEach((l,j)=>button(l+'  '+keys(i)[j]+(j>3?'  ·  '+padmap[i][j-4]:''),()=>{pending=[i,j];$('article p').textContent=(i+1)+'P  '+l+' 입력 대기 중  ·  Esc 취소'},'',div))
 }
 button('기본 버튼으로 초기화',()=>{for(let i=0;i<2;i++){keymap[i]=defaultKeys[i].slice();padmap[i]=[0,1,2,3]}save('keys',keymap);save('pad',padmap);settings()})
 button('저장하고 닫기',back,'go')
}
function bind(code,pad=-1){
 const [i,j]=pending
 if(pad!==-1){
  if(j<4||code===9||code>=12&&code<=15||pad!==i)return
  const k=padmap[i].indexOf(code);if(k>=0)padmap[i][k]=padmap[i][j-4];padmap[i][j-4]=code;save('pad',padmap)
 }else{
  for(let k of keymap){let n=k.indexOf(code);if(n>=0)k[n]=keymap[i][j]}
  keymap[i][j]=code;save('keys',keymap)
 }
 settings()
}
async function picture(name){
 if(images[name])return
 const im=new Image();im.src='art/'+name+'.webp';await im.decode();images[name]=im
}
function touch(){
 const t=$('#touch');t.replaceChildren();t.className=index===0?'rhythm':''
 const groups=index===0?[4]:[0,4]
 for(let start of groups){
  const div=document.createElement('div');t.append(div)
  for(let j=start;j<start+4;j++){
   const b=document.createElement('button');b.textContent=j<4?labels[j]:current.actions[j-4]
   if(!b.textContent)b.style.visibility='hidden'
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('down');action(0,j,true,e.pointerId)}
   b.onlostpointercapture=e=>{b.classList.remove('down');action(0,j,false,e.pointerId)}
   div.append(b)
  }
 }
 t.hidden=game.demo||!!mode
}
function snapshot(){if(phase==='play'&&!game.demo)save(slotKey(),game)}
function finish(scores,detail,winner=null){
 if(game.demo){home();return}
 phase='result';save(slotKey(),null)
 const ranked=mode===2
 const title=winner!==null?(winner>=game.n?'CPU':(winner+1)+'P')+' WINS':ranked?(scores[0]===scores[1]?'DRAW':(scores[0]>scores[1]?'1P':'2P')+' WINS'):'RESULT'
 openPanel(title,detail,'result')
 scores.slice(0,game.n).forEach((score,i)=>{
  let prev=load(bestKey(i),0);save(bestKey(i),Math.max(score,prev))
  const el=document.createElement('p');el.textContent=names[profile[i]]+'    '+score.toLocaleString()+' PT'+(score>prev?'    NEW BEST':'');panel.append(el)
 })
 button('다시 플레이',()=>{dispose();launch()},'go');button('게임 선택',home)
}
function dispose(){engine?.dispose?.();engine=null;game=null}
async function launch(old=null,demo=false){
 if(busy)return
 modal.close();view='';busy=true;reset();audio.unlock();elapsed=0
 if(index===6){
  iframe.onload=()=>{if(phase==='race')iframe.contentWindow.focus()}
  phase='race';lobby.hidden=true;$('#race').hidden=false
  iframe.src='apex.html?players='+(mode?2:1)+'&profile='+profile.join('-')+'&mute='+(+audio.mute)
  busy=false;return
 }
 try{
  const roster={1:[0,1,2,4],2:[0,2,3,4],5:[0,1,2],7:[5]}[index]||[]
  const needed={0:0,1:8,2:10,4:4,5:9,7:11}[index]
  const files=roster.flatMap(i=>[0,1,2,3].map(j=>'s'+i+'-'+j))
  if(needed!=null)files.push(needed)
  await Promise.all(files.map(picture))
  game={id:index,n:mode?2:1,v:index===4?+(mode===2):variant,ids:ids.slice(),...old,keys,finish,demo}
  ids=[...game.ids];if(index!==4)variant=game.v
  engine=current.create(game);phase='play';touch();lobby.hidden=true;screenEl.hidden=false;$('#demo').hidden=!demo
  last=performance.now();since=last
 }catch(e){console.error(e);home();openPanel('LOAD ERROR','그림을 불러오지 못했거나 3D 가속을 사용할 수 없습니다. '+e.message,'error');button('게임 선택',home)}
 finally{busy=false}
}
function home(){
 if(phase==='play')snapshot()
 if(phase==='race'){iframe.contentWindow?.astraCheckpoint?.();iframe.src='about:blank';$('#race').hidden=true}
 dispose();phase='lobby';reset();view='';modal.close();pending=null;screenEl.hidden=true;lobby.hidden=false;since=performance.now();refresh()
}
function pause(){
 if(phase!=='play')return
 if(game.demo)return home()
 snapshot();engine.pause?.();phase='pause';openPanel('PAUSE',current.help,'pause')
 button('계속하기',resume,'go');button('다시 시작',()=>{dispose();launch()});button('저장하고 게임 선택',home)
}
function resume(){modal.close();reset();phase='play';view='';last=performance.now()}
function back(){
 if(pending){settings();return}
 if(phase==='pause')resume();else if(phase==='play')pause();else home()
}
modal.oncancel=e=>{e.preventDefault();back()}
function menuInput(i){
 if(!modal.open){
  if(i===0||i===1)choose(index+(i?1:-1));else if(i===2||i===3||i===6)toggle();else if(i===4||i===8)picker();else if(i===7)settings()
 }else{
  const a=all('article button');if(!a.length)return
  if(i===5){back();return}
  if(i===8){(panel.querySelector('.go')||a[0]).click();return}
  if(i===4){(a.find(b=>b.classList.contains('focus'))||panel.querySelector('.go')||a[0]).click();return}
  if(i>3)return
  if(focus===-1&&(i===0||i===2))focus=0
  focus=(focus+(i===0||i===2?-1:1)+a.length)%a.length
  a.forEach((b,j)=>b.classList.toggle('focus',j===focus));a[focus].scrollIntoView({block:'nearest'})
 }
}
function activity(){
 since=performance.now()
 if(game?.demo){home();return true}return false
}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||phase==='race'||e.code==='Tab')return
 if(activity())return
 audio.unlock()
 if(pending){e.preventDefault();if(e.code==='Escape')settings();else if(!['Enter','Space'].includes(e.code))bind(e.code);return}
 if(e.code==='Escape'){if(!modal.open){e.preventDefault();if(!e.repeat)back()}return}
 if(e.repeat){if(e.code!=='Tab')e.preventDefault();return}
 if(phase!=='play'){
  if(e.code==='Enter'&&modal.open&&panel.querySelector('.focus')){e.preventDefault();menuInput(4);return}
  let j=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].indexOf(e.code)
  if(j!==-1&&!(e.code==='Enter'&&e.target.matches('button:focus-visible')&&modal.open)){e.preventDefault();menuInput(j)}
  return
 }
 e.preventDefault()
 for(let i=0;i<game.n;i++){const j=keymap[i].indexOf(e.code);if(j>=0)action(i,j,true,'kb')}
})
document.addEventListener('keyup',e=>keymap.forEach((k,i)=>{const j=k.indexOf(e.code);if(j>=0)action(i,j,false,'kb')}))
document.addEventListener('pointerdown',e=>{if(activity()){e.preventDefault();e.stopPropagation()}else audio.unlock()},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();reset()}})
window.addEventListener('pagehide',snapshot)
window.addEventListener('blur',()=>{reset();if(phase==='play')pause()})
const previous=[[],[]]
function pads(){
 let list=[]
 try{list=Array.from(navigator.getGamepads?.()||[]).filter(Boolean).slice(0,2)}catch{}
 const badge=list.length?'PAD  ×  '+list.length:''
 if($('#pads').textContent!==badge)$('#pads').textContent=badge
 for(let i=0;i<2;i++){
  const pad=list[i],btn=n=>!!pad?.buttons[n]?.pressed,axis=n=>pad?.axes[n]||0
  if(!pad&&!previous[i].some(Boolean))continue
  const val=[axis(0)<-.45||btn(14),axis(0)>.45||btn(15),axis(1)<-.45||btn(12),axis(1)>.45||btn(13),...padmap[i].map(btn),btn(9)]
  if(pending&&pad){const k=pad.buttons.findIndex(b=>b.pressed);if(k>=0&&!previous[i].some(Boolean)){bind(k,i);val.splice(4,4,...padmap[i].map(btn))}previous[i]=val;continue}
  val.forEach((v,j)=>{
   if(!!previous[i][j]===v)return
   if(v&&activity())return
   if(phase==='race'){iframe.contentWindow?.astraKey?.(i,j,v);return}
   if(phase==='play'){
    if(j===8){if(v)pause()}else action(i,j,v,'pad')
   }else if(v)menuInput(j)
  });previous[i]=val
 }
}
window.astraHome=home
window.astraRecord=(i,n)=>save(bestKey(i),Math.max(load(bestKey(i),0),n))
function frame(now){
 requestAnimationFrame(frame);pads()
 const dt=clamp((now-last)/1000,0,.08);last=now
 if(phase==='lobby'&&!modal.open&&!busy&&!document.hidden&&now-since>50000){choose([0,1,5,7,2,4][Math.floor(now/65000)%6]);launch(null,true)}
 if(phase!=='play'||!engine)return
 if(game.demo&&now-since>14500){home();return}
 elapsed+=dt;engine.step(dt,slots);for(let s of slots)s.tap=[]
 if(phase!=='play'||!engine)return
 c.save();engine.draw();particles(game,dt);c.restore()
 if(elapsed>=3){elapsed=0;snapshot()}
}
for(const t of games){
 const b=button('',()=>choose(t.id),'',$('nav'));b.innerHTML='<b>'+t.name+'</b>';b.style.backgroundImage='url(art/'+t.id+'.webp)'
}
$('#mode').onclick=toggle;$('#start').onclick=picker;$('#pause').onclick=pause;$('#return').onclick=home
$('#prev').onclick=()=>choose(index-1);$('#next').onclick=()=>choose(index+1);$('#settings').onclick=settings
$('#sound').onclick=()=>{audio.mute=!audio.mute;save('mute',audio.mute);refresh();fx()}
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{openPanel('FULL SCREEN','이 브라우저에서는 전체 화면 전환이 제한됩니다. 홈 화면에 추가해 실행해 보세요.','error');button('닫기',back)}}
refresh();requestAnimationFrame(frame)
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('#offline').textContent='OFFLINE READY').catch(()=>{})
