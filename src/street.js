import {c,txt,box,bar,bg,glow,colors,clamp,dist,sprite,circle,line,fx,spark,banner} from './lib.js'
export function street(g){
 const hoops=g.v===0,tennis=g.v===2,floor=596
 function reset(i){
  g.serve=i;g.b={x:640,y:340,vx:0,vy:0,last:-1,owner:hoops?i:-1,wait:.85}
  g.p=[0,1].map(j=>({x:j?925:355,y:floor,v:0,cd:0,dir:j?-1:1,anim:0,boost:0,charge:0}))
 }
 if(!g.b){g.t=0;g.score=[0,0];reset(0)}
 function point(i){
  g.score[i]++;fx(2);spark(g,640,240,colors[i],50,450)
  if(g.score[i]===5)g.finish(g.score.map(x=>x*500),(i+1)+'P  ·  '+g.score.join(' : '))
  else reset(1-i)
 }
 function step(dt,btn){
  g.t+=dt
  let b=g.b
  if(b.wait>0){b.wait-=dt;if(b.wait<=0&&tennis){b.vx=g.serve?-380:380;b.vy=-300}return}
  for(let i=0;i<2;i++){
   const a=g.p[i],dir=i?-1:1,own=b.owner===i,goal=i?110:1170
   const ai=i>=g.n||g.demo
   let k=btn[i],x=k.x,jump=k.tap[2]||k.tap[5],hit=k.held[4],dash=k.tap[6]
   if(ai){
    let aim=own?goal-dir*275:b.x-dir*(tennis?70:43)
    x=Math.abs(a.x-aim)<24?0:Math.sign(aim-a.x)
    jump=b.y<405&&Math.abs(a.x-b.x)<145&&b.vy>0
    hit=own?Math.abs(a.x-goal)<360:a.cd===0&&Math.abs(b.x-a.x)<105
    dash=false
   }
   a.cd=Math.max(0,a.cd-dt);a.anim=Math.max(0,a.anim-dt);a.boost=Math.max(0,a.boost-dt)
   if(jump&&a.y>=floor)a.v=-585
   a.v+=dt*1420;a.y=Math.min(floor,a.y+a.v*dt)
   if(dash&&a.boost<=0)a.boost=1.25
   a.x=clamp(a.x+x*dt*(a.boost>1.07?650:ai?229:333),tennis&&i?684:59,tennis&&!i?596:1221)
   a.run=x;a.dir=own?dir:Math.sign(b.x-a.x)||dir
   if(own){
    b.x=a.x+dir*53;b.y=a.y-56+Math.abs(Math.sin(g.t*10))*33
    if(hit&&a.cd<=0){
     a.anim=.42;b.owner=-1;b.last=i;b.x=a.x+dir*50;b.y=a.y-137
     const t=.97,miss=Math.abs(a.x-goal)>486?-dir*145:0
     b.vx=(goal-b.x+miss)/t;b.vy=(353-b.y)/t-640*t;a.cd=.66;fx(0)
    }
    continue
   }
   const close=Math.abs(b.x-a.x)<(tennis?140:105)&&Math.abs(b.y-(a.y-83))<(tennis?145:114)
   if(!close||a.cd)continue
   if(hoops){
    if((b.owner<0&&b.vy>=0||b.owner>=0&&hit&&g.p[b.owner].cd===0)&&b.last!==i){
     b.owner=i;b.vx=b.vy=0;a.cd=.54;b.last=-1;fx(0)
    }
   }else if(tennis){
    if(b.last!==i&&hit){
     b.vx=dir*(a.y<floor?765:620);b.vy=a.y<floor?-340:-470;b.last=i;b.bounce=0;a.cd=.41;a.anim=.33;fx(0)
    }
   }else if(hit||Math.abs(a.x-b.x)<62){
    b.vx=dir*(hit?703:346);b.vy=hit?-300:-160;b.last=i;a.anim=.26;a.cd=.29;fx(0)
   }
  }
  if(b.owner>=0)return
  let old=b.y,oldX=b.x;b.vy+=(tennis?930:1280)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt
  if(hoops&&b.vy>0&&old<=353&&b.y>353){
   if(Math.abs(b.x-1170)<56)return point(0)
   if(Math.abs(b.x-110)<56)return point(1)
  }
  if(b.y>floor-18){
   b.y=floor-18;b.vy=-Math.abs(b.vy)*.73;b.vx*=.95;b.last=tennis?b.last:-1
   if(tennis){b.bounce=(b.bounce||0)+1;if(b.bounce>1)return point(b.x>640?0:1)}
  }
  if(tennis&&(b.x-640)*(oldX-640)<=0&&b.y>491)return point(b.vx>0?1:0)
  if(b.x<35||b.x>1245){
   if(tennis||!hoops&&b.y>429)return point(b.x>640?0:1)
   b.x=clamp(b.x,35,1245);b.vx*=-.76
  }
 }
 return {step,draw(){
  bg(11);box(0,0,1280,720,'#120e2d29')
  line(0,floor,1280,floor,'white',5);circle(640,floor,149,'#ffffffa9',4,49)
  if(tennis){box(630,493,20,104,'#062e45');box(624,490,32,9,'white')}
  for(let i=0;i<2;i++){
   let a=g.p[i],dir=i?-1:1,col=colors[i],x=i?1170:110
   if(hoops){box(x-dir*67,250,14,347,'#142746');box(x-dir*67,217,17,136,'white')
    for(let j=-4;j<=4;j++)line(x+j*14,353,x+j*9,401,'white',2);circle(x,353,57,'#ff6424',7,8)
   }else if(!tennis){
    for(let j=0;j<7;j++)line(i?1220:0,430+j*25,i?1280:60,430+j*25,'#fff9')
    box(i?1220:50,430,10,166,col)
   }
   circle(a.x,floor,70,'#361e4270',0,14)
   const pose=a.y<floor-10?3:a.anim?2:a.run&&Math.sin(g.t*17)>-.4?1:0
   sprite(5,pose,a.x,a.y,163,a.dir,i?260:0)
   if(tennis){let tip=a.x+a.dir*(a.anim?98:58);line(a.x,a.y-76,tip,a.y-118,'#fff',6);circle(tip,a.y-128,24,col,6,36)}
   txt((i>=g.n?'CPU':(i+1)+'P'),a.x,a.y-186,22,'#101122')
   bar(a.x-36,a.y-169,72,5,1-a.boost/1.25,col)
  }
  let b=g.b,r=tennis?13:22
  circle(b.x,b.y,r+3,'#19203e');circle(b.x,b.y,r,tennis?'#eeff62':hoops?'#ff822c':'#fff')
  if(!tennis){c.save();c.translate(b.x,b.y);c.rotate(b.x*.03);circle(0,0,8,'#262139',hoops?2:0,hoops?21:8);line(-21,0,21,0,'#262139',3);c.restore()}
  box(410,28,460,84,'#090f22ef',17)
  txt('1P    '+g.score[0],494,70,42,colors[0]);txt(g.score[1]+'    '+(g.n===2?'2P':'CPU'),776,70,42,colors[1])
  txt('FIRST 5',640,70,24)
  if(b.wait>0)banner(['STREET   HOOPS','FUTSAL','TENNIS'][g.v],'먼저 5점을 따세요')
 }}
}
