import {cars,timer,rank,clamp} from './race.js'
export function overlay(canvas,r,i){
 const t=r.route,c=r.list[i],ctx=canvas.getContext('2d'),color=cars[c.id].color
 const {min,max,PI}=Math,black='#090911',white='#fff',red='#ff3045'
 function grad(y,h,...colors){
  const g=ctx.createLinearGradient(0,y,0,y+h)
  colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a))
  return g
 }
 function fill(style){ctx.fillStyle=style;ctx.fill()}
 function stroke(col,width=1){ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()}
 function rect(x,y,w,h,col,rad=0){
  ctx.beginPath();ctx.roundRect(x,y,w,h,rad);fill(col)
 }
 function circle(x,y,r,col){ctx.beginPath();ctx.arc(x,y,r,0,PI*2);fill(col)}
 function path(d,col,edge,width){const p=new Path2D(d);ctx.fillStyle=col;ctx.fill(p);if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(p)}}
 function label(txt,x,y,size,col=white,face='f2',align='center'){
  ctx.fillStyle=col;ctx.font=size+'px '+face+', sans-serif';ctx.textAlign=align;ctx.fillText(txt,x,y)
 }
 function wheel(){
  ctx.save();ctx.translate(0,677);ctx.rotate(c.steer*.33)
  rect(-153,-84,306,180,black,45);stroke('#414253',4)
  rect(-118,-81,236,166,grad(-80,168,'#474958','#15151c','#222633'),23)
  rect(-87,-69,174,119,'#05050b',12);stroke('#646678',2)
  for(let j=0;j<15;j++)circle(-70+j*10,-55,3.35,j/15<((c.v%12)/12)?j<6?'#3affb1':j<11?red:'#69aaff':'#303141')
  label(Math.round(c.v*3.6),-25,7,60,white,'f1')
  label('KM/H',-25,30,16,'#96b0c7')
  rect(30,-37,45,68,'#262b35',4);label(c.gear,52,13,52,'#76ffd2','f1')
  for(const s of [-1,1]){
   ctx.save();ctx.scale(s,1)
   for(let j=0;j<4;j++){
    circle(103,-55+29*j,11,black);circle(103,-55+29*j,7,['#ff4249','#ffdf4a','#60c6ff','#75778b'][j])
   }
   path('M 119 -44 Q 120 -86 145 -88 Q 170 -93 183 -53 L 235 78 L 150 93 L 134 28 Q 120 15 119 -44',grad(-85,142,'#50505b','#181825','#080810'),'#090911',4)
   path('M 125 -39 Q 115 -66 129 -75 Q 149 -88 163 -60 L 166 -28 Q 162 -14 143 -17 Z',color)
   path('M 141 25 L 180 1 L 185 13 L 151 42 Z',white)
   ctx.restore()
  }
  ctx.restore()
 }
 function cockpit(w){
  ctx.save();ctx.scale(w/1280,1);ctx.translate(640,0)
  if(c.id===0){
   for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1)
    path('M 20 565 L 360 450 L 390 460 L 135 568 Z',black)
    rect(255,398,130,188,grad(398,160,'#50505c','#181823','#06060f'),45);stroke('#181723',5)
    rect(267,410,6,153,red,4);rect(362,411,4,135,'#83808d',3)
    path('M 76 566 Q 341 488 640 428 L 640 720 H 120Z',grad(486,195,'#ff6854','#d50e22','#490519','#0e0914'),'#540913',4)
    path('M 213 550 L 640 448 L 640 461 Z','#ffbd88')
    path('M 215 545 L 396 428 L 415 427 L 300 541 Z','#2f2630')
    rect(384,379,184,66,grad(380,64,'#f74034','#a50b1b','#200d1e'),14);stroke(black,4)
    rect(393,388,166,47,grad(388,47,'#ffd3ae','#c29084','#525364','#2e303f'),8)
    path('M 396 431 L 465 406 L 480 406 L 422 431Z','#dedad3aa')
    const behind=r.list.find(b=>b!==c&&b.d<c.d&&b.d>c.d-31&&(b.x-c.x)*s>=0)
    if(behind){rect(461,410,37,11,cars[behind.id].color);rect(455,406,9,17,black);rect(495,406,9,17,black)}
    ctx.restore()
   }
   path('M -640 -39 Q 0 152 640 -39 L 640 -8 Q 0 201 -640 -8 Z',grad(0,118,'#380718','#e02930','#6a0b14','#0b0a11'))
   path('M -55 88 Q -7 102 -9 175 L -5 513 H 5 L 9 175 Q 7 102 55 88Z',grad(92,388,'#090911','#33212b','#161521'))
  }else{
   path('M -640 0 H 640 V 720 H 492 L 610 470 L 452 36 H -452 L -610 470 L -492 720 H -640Z','#14141e')
   path('M -640 460 Q 0 411 640 460 V720 H-640Z',grad(445,210,color,'#23252e','#0c0d14'))
  }
  path('M -640 720 L -640 606 Q -355 545 -186 510 Q 0 467 186 510 Q 355 545 640 606 V720Z',grad(489,166,'#161626','#44404c','#13131d','#06060b'),black,9)
  path('M -640 720 V 650 Q 0 370 640 650 V720Z','#0b0b14')
  label('A P E X',0,544,21,'#e1e4ed','f0')
  ctx.restore()
  ctx.save();ctx.translate(w/2,720);const res=min(1.16,w/840);ctx.scale(res,res);ctx.translate(0,-720);wheel();ctx.restore()
 }
 const map=new Path2D()
 const xs=t.p.map(p=>p.x),zs=t.p.map(p=>p.z),x0=min(...xs),z0=min(...zs),f=126/max(max(...xs)-x0,max(...zs)-z0)
 t.p.forEach((p,j)=>{if(j%6===0)map.lineTo((p.x-x0)*f,(p.z-z0)*f)});map.closePath()
 return (chase)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=min(1.5,devicePixelRatio)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h)
  if(!chase){
   ctx.save();ctx.scale(h/720,h/720);cockpit(w*720/h);ctx.restore()
  }
  const unit=clamp(min(w/770,h/680),.7,1.6),W=w/unit,H=h/unit
  ctx.scale(unit,unit)
  const pos=rank(r,c)
  rect(17,18,204,64,'#080a17cf',8)
  rect(17,18,5,64,i?'#60baff':red,4)
  label(pos,46,69,49,white,'f1');label('/ '+r.list.length,79,67,21,'#c1c1d1')
  label((i+1)+'P   LAP '+min(t.laps,1+Math.floor(c.d/t.len))+' / '+t.laps,110,42,18,i?'#6cceff':'#ff7479','f2','left')
  label(timer(c.finish||r.elapsed),110,68,24,white,'f2','left')
  ctx.save();ctx.translate(32,105);ctx.scale(.85,.85)
  ctx.lineJoin='round';ctx.strokeStyle='#080918bc';ctx.lineWidth=13;ctx.stroke(map);ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke(map)
  for(const a of [...r.list].reverse()){
   const q=t.at(a.d)
   circle((q.x-x0)*f,(q.z-z0)*f,a===c?8:5,a===c?'#ff3545':a.ai?'#10101c':'#46bdff');stroke('white',2)
  }
  ctx.restore()
  if(chase){
   const lift=matchMedia('(pointer:coarse)').matches&&r.count===1?Math.max(0,(h*.04+Math.min(86,Math.max(50,w*.09))+15)/unit-74):0
   ctx.save();ctx.translate(0,-lift)
   rect(W-159,H-145,137,71,'#090917ca',9);label(Math.round(c.v*3.6),W-100,H-93,54,white,'f1');label('KM/H',W-46,H-95,16);ctx.restore()
  }
  if(c.hit>0){ctx.strokeStyle='rgba(255,40,0,'+c.hit+')';ctx.lineWidth=25;ctx.strokeRect(0,0,W,H)}
  if(c.finish){rect(W/2-130,H*.36-35,260,90,'#080916db',10);label('FINISH   '+timer(c.finish),W/2,H*.36+4,27,white,'f0');label(Math.ceil(r.remaining)+' s',W/2,H*.36+36,21)}
  else if(r.remaining>0)label(Math.ceil(r.remaining)+' s',W*.5,115,32,red,'f0')
 }
}
