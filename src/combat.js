import {c,txt,box,glow,circle,bar,bg,sprite,fx,spark,colors,clamp,rnd,dist,line,banner} from './lib.js'
export const fighters=['ROOK','RIN','KITE','LUNE','TITAN']
const rooms=['바람의 회랑','핏빛 정원','별의 무덤','왕좌의 문','월식의 제단']
const effects=['공격력 +5','받는 피해 28% 감소','최대 체력 +40','공격력 +5']
const gear=['달빛 반지','서리 망토','별의 심장','새벽 왕관']
function unit(id,x,y,hp,team,idx,boss=false){
 return {id,x,y,hp,max:hp,team,idx,boss,dir:team?-1:1,cd:0,hit:0,power:30,pose:0,anim:0,z:0,vz:0,roll:0,combo:0,chain:0,score:0,warn:0,guard:false}
}
export function combat(g){
 const duel=g.id===5,rpg=g.id===2,duo=g.n===2,H=duel?270:154
 const hero=i=>rpg?[3,0,2][g.ids[i]]:g.ids[i]
 const player=(i)=>unit(hero(i),duel?(i?865:415):170+120*i,duel?605:495+i*85,rpg&&hero(i)===0?155:115,duel?i:0,i)
 if(!g.heroes){
  Object.assign(g,{room:0,loot:[],field:[],drops:[],shots:[],offset:0,t:0,round:1,wins:[0,0],heroes:Array.from({length:duel?2:g.n},(_,i)=>player(i))})
  enter()
 }
 function enter(){
  g.show=1.25;g.time=60;g.status='active';g.shots=[];g.drops=[];g.field=[]
  if(duel)return
  let big=g.room===(rpg?4:3),n=big?1:(2+g.room+(duo?1:0))
  for(let i=0;i<n;i++){
   let enemy=unit(big?4:rpg?(i%2?2:4):(i+g.room+2)%3,790+105*(i%4),455+i%3*74,
     (big?310:42+6*g.room)*(duo?1.45:1),1,i,big)
   enemy.cd=.65+i*.2;g.field.push(enemy)
  }
 }
 function strike(a,b,dmg,push=23){
  if(b.hp<=0||b.roll>0||b.z>86||b.hit>.16)return
  const defended=b.guard&&b.dir===-a.dir
  dmg=Math.ceil(dmg*(defended?.14:1)*(rpg&&!b.team&&g.loot.includes(1)?.72:1))
  b.hp=Math.max(0,b.hp-dmg);b.hit=defended?.08:b.boss?.11:.2
  b.x=clamp(b.x+a.dir*(defended?6:push)*(b.boss?.22:1),65,1215)
  a.combo=a.chain>0?a.combo+1:1;a.chain=.93
  a.score+=dmg*10+(b.hp?0:250);a.power=Math.min(100,a.power+9)
  b.power=Math.min(100,b.power+4);spark(g,b.x,b.y-(b.boss?150:H*.55),defended?'#8af7ff':colors[2],defended?7:17)
  g.shake=defended?2:7;fx(defended?0:1)
 }
 function act(a,kind,opponents){
  const special=kind===3,heavy=kind===2,magic=rpg&&a.id===3
  if(a.hit>0||a.cd>0||a.roll>0||special&&a.power<60)return
  a.pose=heavy||special?3:2;a.anim=heavy?.32:.22;a.cd=(heavy?.52:special?.66:.3)*(a.id===2?.78:1)
  if(special){a.power-=60;a.burst=.4;fx(3)}
  let range=special?(a.id===0?305:255):duel?(heavy?210:172):(heavy?155:130)
  let dmg=(special?[41,38,30,48,45][a.id]:heavy?18:11)+(rpg&&g.loot.includes(0)?5:0)+(rpg&&g.loot.includes(3)?5:0)
  if(magic&&!special){
   g.shots.push({x:a.x,y:a.y,dir:a.dir,owner:a.idx,dmg,life:.97});fx(0);return
  }
  if(special&&a.id===2){a.roll=.23;a.x=clamp(a.x+a.dir*115,65,1215)}
  if(special&&magic)g.heroes.forEach(h=>{if(h.hp)h.hp=Math.min(h.max,h.hp+20)})
  for(const b of opponents)if(Math.abs(a.y-b.y)<(special?165:75)&&Math.abs(a.x-b.x)<range&&(special||a.dir*(b.x-a.x)>-32))
   strike(a,b,dmg,special?100:heavy?47:20)
 }
 function step(dt,buttons){
  g.t+=dt;g.shake=Math.max(0,(g.shake||0)-dt*64);g.show-=dt
  if(g.show>0)return
  if(g.status==='round'){
   const win=g.wins.indexOf(2)
   if(win!==-1)return g.finish(g.heroes.map((h,i)=>g.wins[i]*1000+h.hp),fighters[g.heroes[win].id]+'  ·  '+g.wins.join(' : '))
   g.heroes=[player(0),player(1)];g.round++;enter();return
  }
  if(g.status==='exit'){
   if(g.room===(rpg?4:3))return g.finish(g.heroes.map(h=>h.score),rpg?'월식이 끝났습니다 · 장비 '+g.loot.length+'개':'마지막 열차를 지켰습니다')
   if(rpg){
    if(!buttons.slice(0,g.n).some(b=>b.tap[4]||b.tap[5])&&!g.demo)return
    const heal=buttons.slice(0,g.n).some(b=>b.tap[5])
    if(!heal)g.loot.push(g.room)
    g.heroes.forEach(h=>{if(!heal&&g.room===2)h.max+=40;h.hp=Math.min(h.max,Math.max(35,h.hp)+(heal?70:14))})
   }else{
    let moving=false
    for(const a of g.heroes)if(a.hp){
     const b=buttons[a.idx]
     a.anim=a.roll=a.z=a.hit=0;a.guard=false;a.dir=1;a.moving=g.demo||b.x>0
     if(a.moving){moving=true;a.x=Math.min(950,a.x+dt*220)}
     a.y=clamp(a.y+b.y*dt*170,432,630)
    }
    if(moving){g.offset+=dt*500;g.travel+=dt*500;g.drops.forEach(d=>d.x-=dt*500)}
    if(g.travel<680)return
   }
   g.room++;g.heroes.forEach((h,i)=>{h.x=160+i*110;h.y=490+i*75;h.dir=1;h.hp=Math.max(35,h.hp)});enter();return
  }
  const all=g.heroes.concat(g.field)
  if(duel)g.time-=dt
  for(const a of all){
   for(const k of ['roll','cd','hit','chain','anim','burst'])a[k]=Math.max(0,(a[k]||0)-dt)
   a.z=Math.max(0,a.z+a.vz*dt);a.vz=a.z?a.vz-dt*1420:0;a.moving=false;a.guard=false
  }
  for(const a of all){
   if(a.hp<=0)continue
   const foes=all.filter(b=>b.team!==a.team&&b.hp>0).sort((b,d)=>dist(a,b)-dist(a,d))
   const b=foes[0]
   if(!b)continue
   const dx=b.x-a.x,dy=b.y-a.y,ai=duel?a.idx>=g.n||g.demo:a.team||g.demo
   if(!a.anim&&!a.roll)a.dir=Math.sign(dx)||a.dir
   if(ai){
    const gap=duel?135:a.boss?152:91
    if(a.warn>0){
     a.warn-=dt
     if(a.warn<=0){
      a.warn=0;a.anim=.32;a.pose=2;a.cd=duel?.52:a.boss?1.05:1.12
      if(duel&&a.power>=60){a.cd=0;act(a,3,foes)}
      else for(const t of foes)if(Math.abs(t.x-a.x)<gap+45&&Math.abs(t.y-a.y)<(a.boss?108:55))
       strike(a,t,duel?11:a.boss?18:7)
     }
    }else if(!a.hit&&Math.abs(dx)<gap+6&&Math.abs(dy)<40&&a.cd<=0)a.warn=duel?.2:a.boss?.77:.47
    else if(!a.hit&&!a.anim){
     const speed=dt*(duel?226:a.boss?85:100+g.room*9)
     if(Math.abs(dx)>gap){a.x+=Math.sign(dx)*speed;a.moving=true}
     a.y+=clamp(dy,-speed,speed)
     a.guard=duel&&a.cd>0&&Math.sin(g.t*5)>.52
    }
   }else{
    const p=buttons[a.idx],speed=(a.id===2?385:307)*dt
    a.guard=p.held[6]&&!a.anim&&!a.z
    if(a.hit||a.guard)continue
    if(p.tap[2]&&!a.z&&duel)a.vz=600
    if(!duel&&p.tap[7]&&a.power<60&&!a.roll&&!a.cd){a.roll=.24;a.cd=.55;a.dir=p.x||a.dir}
    a.x+=a.roll?a.dir*665*dt:p.x*speed*(a.anim?.45:1)
    if(!duel){a.y=clamp(a.y+p.y*speed*.67,432,630);if(p.x&&!a.anim)a.dir=p.x}
    a.moving=p.x||p.y
    if(p.held[7]&&a.power>=60)act(a,3,foes)
    else if(p.held[5])act(a,2,foes)
    else if(p.held[4])act(a,1,foes)
   }
   a.x=clamp(a.x,65,1215)
  }
  if(duel){
   let [a,b]=g.heroes,d=b.x-a.x
   if(Math.abs(d)<94&&Math.abs(a.z-b.z)<80){let f=(94-Math.abs(d))*.5*(Math.sign(d)||1);a.x=clamp(a.x-f,65,1215);b.x=clamp(b.x+f,65,1215)}
   if(!a.hp||!b.hp||g.time<=0){if(a.hp!==b.hp)g.wins[a.hp>b.hp?0:1]++;g.status='round';g.show=1.55;fx(3)}
   return
  }
  g.shots=g.shots.filter(o=>{
   o.x+=dt*665*o.dir;o.life-=dt
   let hit=g.field.find(b=>b.hp>0&&Math.abs(o.y-b.y)<65&&Math.abs(b.x-o.x)<48)
   if(hit){strike(g.heroes[o.owner],hit,o.dmg);return false}return o.life>0
  })
  for(const enemy of g.field)if(!enemy.hp&&enemy.idx%2===0)g.drops.push({x:enemy.x,y:enemy.y})
  g.field=g.field.filter(a=>a.hp>0)
  g.drops=g.drops.filter(o=>{
   const a=g.heroes.find(h=>h.hp&&dist(h,o)<57);if(!a)return true
   a.hp=Math.min(a.max,a.hp+18);a.power=Math.min(100,a.power+16);fx(2);return false
  })
  if(!g.heroes.some(h=>h.hp>0))return g.finish(g.heroes.map(h=>h.score),'다시 도전해 보세요')
  if(!g.field.length){g.show=.9;g.status='exit';g.travel=0;fx(2)}
  if(!rpg&&g.field.length){
   const advance=Math.min(Math.max(0,Math.max(...g.heroes.map(h=>h.hp?h.x:0))-740),dt*210)
   if(advance>0){
    g.offset+=advance
    for(const unit of [...all,...g.drops])unit.x=Math.max(65,unit.x-advance)
   }
  }
 }
 function draw(){
  c.save()
  if(g.shake)c.translate(rnd(-g.shake,g.shake),rnd(-3,3))
  if(duel||rpg)bg(rpg?10:9)
  else{
   const shift=g.offset%1280
   bg(8,-shift);c.save();c.translate(2560-shift,0);c.scale(-1,1);bg(8);c.restore()
   if(Math.floor(g.offset/1280)%2){bg(8,1280-shift);c.save();c.translate(1280-shift,0);c.scale(-1,1);bg(8);c.restore()}
   for(let i=0;i<120;i++){const x=(i*271+g.t*120)%1280,y=(i*177+g.t*600)%720;line(x,y,x+3,y+17,'#baecff66',1)}
  }
  if(rpg){box(0,0,1280,720,['#0000','#b10f2533','#4623aa44','#27815633','#ff110033'][g.room])
   for(let j=0;j<58;j++)circle(j*229%1280,720-(g.t*36+j*131)%720,j%3+1,'#9bfffe99')}
  for(const o of g.drops){glow(o.x,o.y-12,38,'#68ffd5bb');txt('+',o.x,o.y-18,38,colors[0])}
  for(const o of g.shots){glow(o.x,o.y-81,40,'#00ffff');circle(o.x,o.y-81,11,'#fff')}
  for(const a of [...g.field,...g.heroes].sort((a,b)=>a.y-b.y)){
   const h=a.boss?300:H,x=a.x,y=a.y-a.z,teamCol=colors[duel?a.team:a.team?1:a.idx?3:0]
   circle(x,a.y,h*.38,'#07061988',0,h*.068)
   if(!a.hp){txt('OUT',x,y-20,26);continue}
   if(a.warn>0){circle(x+a.dir*72,a.y,115,'#ff453477',0,41);txt('!',x,y-h-45,45,'#ffda6b')}
   if(a.burst>0)glow(x,y-h*.53,265,teamCol+'ca')
   const move=a.moving&&Math.sin(g.t*19)>-.33
   const pose=a.anim?a.pose:a.warn>0&&a.boss?3:a.z?3:move||a.roll?1:0
   sprite(a.id,pose,x+(a.anim?20*a.dir:0),y,h*(1+.013*Math.sin(g.t*6)-(move?.05:0)),a.dir,(a.team&&!duel&&!a.boss?145:duel&&g.ids[0]===g.ids[1]&&a.idx?150:0),a.hit>.09,-a.dir*(a.hit?.19:0))
   if(a.guard)circle(x,y-h*.5,h*.55,teamCol,5)
   if(a.anim>.1){c.beginPath();c.arc(x,y-h*.5,h*.56,a.dir>0?-.87:2.35,a.dir>0?.77:3.95);c.lineWidth=a.burst?16:5;c.strokeStyle=teamCol;c.stroke()}
   if(!duel){if(a.team)bar(x-51,y-h-15,102,7,a.hp/a.max,teamCol);else txt((a.idx+1)+'P',x,y-h-19,23,teamCol)}
   if(a.chain&&a.combo>1&&!a.team||duel&&a.combo>1&&a.chain)txt(a.combo+' HIT',x,y-h-48,32,'#ffed86')
  }c.restore()
  g.heroes.forEach((a,i)=>{
   let x=i?813:25
   box(x,22,440,85,'#070819de',10);txt((i>=g.n?'CPU':(i+1)+'P')+'   '+fighters[a.id],x+17,45,25,colors[i],'left')
   txt(duel?'◆'.repeat(g.wins[i]):a.score,x+413,44,23,'white','right')
   bar(x+16,63,405,14,a.hp/a.max,colors[i]);bar(x+16,84,405,7,a.power/100,a.power>=60?'#ffda62':'#8f9dc9')
  })
  box(478,22,324,70,'#080b1fe3',9)
  txt(duel?'ROUND  '+g.round+'    '+Math.ceil(g.time):rpg?rooms[g.room]:'DISTRICT  0'+(g.room+1),640,57,28)
  if(rpg)txt('장비  '+(g.loot.map(x=>gear[x]).join(' · ')||'없음'),24,692,19,'#ffefbd','left')
  if(g.status==='round')banner('K.O.',g.wins.join('  :  '))
  else if(g.status==='exit'&&rpg&&g.show<=0)banner(gear[g.room]+'  ·  '+effects[g.room],g.keys(0)[4]+' 공격으로 장착  /  '+g.keys(0)[5]+' 강타로 회복 +70')
  else if(g.status==='exit'&&g.show<=0){box(424,138,432,76,'#10122ad9',9);txt('다음 구역으로 이동   →',640,169,29,colors[2]);bar(449,196,382,5,g.travel/680,colors[0])}
  else if(g.show>0)banner(g.status==='exit'?'CLEAR':duel?'ROUND '+g.round:rpg?rooms[g.room]:'DISTRICT  0'+(g.room+1),g.status==='exit'?'다음 구역으로':duel?'먼저 두 번 승리하세요':rpg?'문지기를 쓰러뜨리고 장비를 모으세요':'도시의 남은 수송로를 확보하세요')
 }
 return {draw,step}
}
