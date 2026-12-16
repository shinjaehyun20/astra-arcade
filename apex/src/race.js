import {Vector3, CatmullRomCurve3} from 'three'
export const cars=[
 {name:'VORTEX',no:'07',type:'FORMULA',color:'#ff2534',values:[91,86,82]},
 {name:'FALCON',no:'23',type:'GT COUPE',color:'#ebefff',values:[79,80,94]},
 {name:'SOLAR',no:'88',type:'HYPERCAR',color:'#ffb512',values:[96,94,77]}
]
export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
export const tracks=[
 {name:'서울 한강',laps:1,half:9,path:[[0,0],[0,-310],[80,-490],[370,-520],[635,-460],[720,-290],[620,-170],[420,-125],[370,60],[515,215],[434,385],[123,398],[0,290]]},
 {name:'강원 산길',laps:1,half:7.6,path:[[0,0],[0,-155],[60,-275],[225,-210],[326,-265],[266,-414],[398,-482],[625,-346],[570,-146],[445,-40],[555,93],[680,164],[604,312],[404,248],[291,387],[92,310],[0,152]]},
 {name:'에이펙스 서킷',laps:2,half:8.5,path:[[0,0],[0,-230],[88,-323],[409,-320],[500,-235],[401,-150],[203,-147],[133,-60],[248,40],[489,25],[539,174],[374,242],[234,167],[64,227],[0,152]]},
 {name:'스위스 알프스',laps:1,half:8.2,path:[[0,0],[0,-260],[175,-455],[305,-295],[503,-378],[744,-173],[588,11],[370,-45],[276,150],[482,302],[354,458],[145,278],[0,142]]}
]
export function course(id){
 const t=tracks[id],curve=new CatmullRomCurve3(t.path.map(([x,z])=>new Vector3(x,0,z)),true)
 curve.arcLengthDivisions=1600
 const len=Math.round(curve.getLength()),p=[]
 for(let i=0;i<len;i++){
  const u=i/len,a=u*Math.PI*2,v=curve.getPointAt(u)
  if(id===1)v.y=17*Math.sin(2*a)+6*Math.sin(5*a+.3)+2*Math.cos(8*a)
  if(id===3)v.y=32*Math.sin(2*a+.3)+11*Math.cos(6*a)
  if(id===0)v.y=3*Math.sin(3*a)
  p.push(v)
 }
 const get=d=>p[((d%len)+len)%len]
 for(let i=0;i<len;i++){
  const v=get(i),a=get(i-1),b=get(i+1)
  v.angle=Math.atan2(b.x-a.x,a.z-b.z)
  v.slope=(b.y-a.y)/2
 }
 function at(d,x=0){
  const i=Math.floor(d),a=get(i),b=get(i+1),f=d-i,c=Math.cos(a.angle),s=Math.sin(a.angle)
  return {x:a.x+(b.x-a.x)*f+x*c,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f+x*s,a:a.angle,slope:a.slope}
 }
 function bend(d,span=6){
  const i=Math.floor(d),v=get(i+span).angle-get(i-span).angle
  return Math.atan2(Math.sin(v),Math.cos(v))/(2*span)
 }
 return {...t,id,len,at,bend,p,total:len*t.laps}
}
export const routes=tracks.map((_,i)=>course(i))
export function levelValue(id,i,level){
 const base=cars[id].values[i]
 return base+Math.round(Math.min(9,100-base)*level/3)
}
export function stats(id,profile){return cars[id].values.map((v,i)=>levelValue(id,i,profile.up[id][i]))}
export const initial=()=>({pts:0,owned:[true,true,false],up:[[0,0,0],[0,0,0],[0,0,0]],best:[0,0,0,0],choice:[0,1],map:0,sound:true})
export function purchase(profile,id,part){
 const lvl=profile.up[id][part],cost=part===-1?900:200*(lvl+1)
 if(profile.pts<cost || (part===-1?profile.owned[id]:!profile.owned[id]||lvl>=3))return false
 profile.pts-=cost
 if(part===-1)profile.owned[id]=true
 else profile.up[id][part]++
 return true
}
export function startRace(profile,count){
 const route=routes[profile.map]
 const list=Array.from({length:count+4},(_,i)=>{
  const ai=i>=count,id=ai?(i+1)%3:profile.choice[i],s=stats(id,profile)
  const d=ai?15+(i-count)*17:0
  return {id,ai,d,x:(i%2?1:-1)*2.2,v:0,vel:0,steer:0,max:33+s[0]*.56,acc:1.1+s[1]*.16,grip:s[2]/85,finish:0,hit:0,gear:1,i}
 })
 return {route,list,count,elapsed:0,remaining:0,over:false}
}
export function rank(r,c){return 1+r.list.filter(a=>a!==c&&(c.finish?a.finish&&a.finish<c.finish:a.finish||a.d>c.d)).length}
export function tick(r,h,keys){
 if(r.over)return
 r.elapsed+=h
 const t=r.route
 for(const c of r.list){
  if(c.finish)continue
  const k=t.bend(c.d),old=c.d
  if(c.ai){
   const target=(52+c.i*2.9)/(1+Math.abs(t.bend(c.d+29,20))*35)
   c.v+=clamp(target-c.v,-20*h,(8+c.i*.55)*h)
   c.x=(c.i%2?1:-1)*2.65+Math.sin(c.d*.013+c.i)*1.15
  }else{
   const {gas,brake,turn}=keys[c.i]
   c.steer+=(turn-c.steer)*(1-Math.exp(-h*10))
   c.v=clamp(c.v+h*(brake?-25:gas?c.acc*(1-.68*(c.v/c.max)**2):-5-c.v*.045),0,c.max)
   const target=(c.steer*12*c.grip-k*c.v*c.v*.21/c.grip)*Math.min(1,c.v/13)
   c.vel+=(target-c.vel)*(1-Math.exp(-h*6*c.grip))
   c.x+=c.vel*h
   c.hit=Math.max(0,c.hit-h)
   if(Math.abs(c.x)>t.half-1.18){
    c.x=Math.sign(c.x)*(t.half-1.2)
    if(c.hit<=0){c.v*=.72;c.hit=.32}
    c.vel=-Math.sign(c.x)*2.6
   }
   c.gear=Math.min(7,1+Math.floor(c.v/12))
  }
  c.d+=c.v*h
  if(c.d>=t.total){
   c.finish=r.elapsed-h+(t.total-old)/Math.max(c.v,.01)
   c.d=t.total
   if(!c.ai&&!r.remaining)r.remaining=25
  }
 }
 for(let i=0;i<r.count;i++){
  const a=r.list[i]
  for(const b of r.list.slice(i+1)){
   if(a.finish||b.finish||Math.abs(a.d-b.d)>4.3||Math.abs(a.x-b.x)>2.04)continue
   const side=a.x<b.x?-1:1
   a.x=clamp(a.x+side*(2.06-Math.abs(a.x-b.x)),-t.half+1.2,t.half-1.2)
   if(a.d<b.d&&a.v>b.v){a.v=Math.max(0,b.v-3);a.hit=.22}
   if(!b.ai&&b.d<a.d&&b.v>a.v){b.v=Math.max(0,a.v-3);b.hit=.22}
   if(b.ai&&b.d<a.d)b.v=Math.min(b.v,a.v*.82)
  }
 }
 if(r.remaining)r.remaining-=h
 r.over=r.list.slice(0,r.count).every(c=>c.finish)||r.remaining<0
}
export function reward(r,profile){
 if(!r.over||r.paid)return 0
 const t=r.route,drivers=r.list.slice(0,r.count),best=Math.min(...drivers.filter(c=>c.finish).map(c=>c.finish))
 if(!isFinite(best))return 0
 r.paid=true
 const prize=drivers.reduce((sum,c)=>sum+(c.finish?400+(r.list.length-rank(r,c))*50+(t.laps-1)*150:0),0)
 profile.best[t.id]=Math.min(profile.best[t.id]||Infinity,best)
 profile.pts+=prize
 return prize
}
export function timer(s){const cs=Math.round(s*100);return Math.floor(cs/6000)+':'+((cs%6000)/100).toFixed(2).padStart(5,'0')}
