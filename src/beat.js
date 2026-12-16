import {c,txt,line,box,bar,bg,glow,colors,clamp,audio,fx,spark} from './lib.js'
// Music and hit chart use the same 16th-note index. No licensed recordings.
export const songs=[
 {title:'PRISM RUN',bpm:128,roots:[45,41,48,43],scale:[0,3,7,10,12,15,19,22],hook:[2,4,5,4,2,1,2,0,2,3,2,1,4,3,2,1],beat:[0,4,8,12,14]},
 {title:'REDLINE',bpm:150,roots:[40,43,45,48],scale:[0,3,5,7,10,12,15,17],hook:[0,0,3,0,4,0,3,1,0,0,3,5,4,3,1,3],beat:[0,3,6,8,10,12,14]},
 {title:'SEOUL SODA',bpm:112,roots:[41,43,40,45],scale:[0,2,4,7,9,12,14,16],hook:[4,5,4,3,1,3,4,3,5,4,6,5,4,3,1,0],beat:[0,2,5,8,12,14]}
]
export function chart(id){
 const s=songs[id],notes=[]
 for(let m=0;m<24;m++)for(const j of s.beat){
  if(m<4&&j%4&&j!==6)continue
  const t=(16*m+j)*15/s.bpm,lane=(s.hook[(m%2)*8+(j>>1)]+m+(j>>2))%4
  notes.push({t,lane})
  if(m>=12&&j===8&&m%2)notes.push({t,lane:(lane+2)%4})
 }
 return notes
}
const hz=n=>440*2**((n-69)/12)
function sound(id,s,k,at){
 const j=k%16,m=k>>4,r=s.roots[m%4],f=hz(r),lead=hz(12+r+s.scale[s.hook[(k>>1)%16]]),tone=(f,d,type,v,to)=>audio.tone(f,d,type,v,at,to)
 if(j%4===0&&!(id===1&&j%8===4)||id===1&&j===6)tone(155,.24,'sine',.34,39)
 if(j%8===4){tone(234,.15,'triangle',.15,98);for(let n=0;n<5;n++)tone(1450+n*457,.09,'square',.013,680)}
 if(j%2===0||m>=16){tone(9200,.04,'square',.012,5200);tone(6800,.038,'triangle',.024,4000)}
 if(j%4===(id===0?2:0)||id===1&&j%2===0)tone(f/2,.24,id===1?'sawtooth':'triangle',.14)
 if(j===0||j===10)for(const off of [0,id===1?7:3,12,19])tone(hz(r+off),.7,id===1?'sawtooth':'triangle',.035)
 if(j%2===0&&!(m%4===3&&j>=14)){
  tone(lead,id===1?.14:.31,['triangle','sawtooth','sine'][id],.078)
  if(m%8>=4)tone(lead*2,.19,'triangle',.035)
  if(id===2)audio.tone(lead,.26,'sine',.025,at+.23)
 }
}
export function beat(g){
 const id=g.v,s=songs[id],notes=chart(id),end=24*240/s.bpm,sec=15/s.bpm
 g.t??=-2.35
 g.p??=Array.from({length:g.n},()=>({combo:0,max:0,score:0,done:{},flash:[0,0,0,0]}))
 let epoch=null,next=0
 function judge(p,n,delta,i){
  const pts=delta<.072?100:delta<.16?60:0
  p.done[n]=true;p.combo=pts?p.combo+1:0;p.max=Math.max(p.combo,p.max)
  p.score+=pts+Math.min(50,p.combo*2);p.tag=pts===100?'PERFECT':pts?'GOOD':'MISS';p.when=g.t
  if(pts){spark(g,(g.n===1?640:i?950:330)+(notes[n].lane-1.5)*119,575,colors[notes[n].lane]);audio.tone(550+notes[n].lane*85,.075,'sine',.05)}
 }
 return {pause(){epoch=null},step(dt,buttons){
  const now=audio.ctx?.currentTime
  if(now!=null&&audio.ctx.state==='running'&&!g.demo){
   if(epoch===null){epoch=now-g.t;next=Math.max(0,Math.ceil(g.t/sec))}
   g.t=now-epoch
   while(next<384&&next*sec<g.t+.1){if(next*sec>=g.t-.08)sound(id,s,next,epoch+next*sec);next++}
  }else g.t+=dt
  g.p.forEach((p,i)=>{
   for(let l=0;l<4;l++)if(buttons[i].tap[l+4]){
    p.flash[l]=g.t+.14
    const j=notes.findIndex((n,k)=>!p.done[k]&&n.lane===l&&Math.abs(n.t-g.t)<.16)
    if(j>=0)judge(p,j,Math.abs(notes[j].t-g.t),i)
    else if(g.t>0){p.combo=0;p.score=Math.max(0,p.score-35);p.when=g.t;p.tag='MISS'}
   }
   notes.forEach((n,j)=>{if(!p.done[j]&&(g.t-n.t>.16||g.demo&&g.t>=n.t))judge(p,j,g.demo?0:1,i)})
  })
  if(g.t>end+.55)g.finish(g.p.map(p=>p.score),g.p.map((p,i)=>(i+1)+'P  최고 '+p.max+' 콤보').join('    /    '))
 },draw(){
  bg(0);box(0,0,1280,720,'#07071a95')
  const pulse=1-((g.t+10*sec*4)/(sec*4)%1)
  c.save();c.globalCompositeOperation='lighter'
  for(let i=0;i<14;i++){
   const x=(i%2)*1280,y=(Math.sin(g.t*1.7+i*.42)+1)*320
   line(x,690,640+(x?1:-1)*y,0,colors[i%4]+'45',2+pulse*4)
  }c.restore()
  for(let j=0;j<100;j++)box(j*13,687,9,-(18+Math.sin(j*1.8+g.t*10)*11)*(1+pulse*1.6),colors[(j>>3)%4]+'88')
  g.p.forEach((p,i)=>{
   const x=g.n===1?640:i?950:330,w=y=>.40+.6*(y-115)/460,loc=(l,y)=>x+(l-2)*119*w(y)
   function quad(a,b,y,Y,col){c.beginPath();c.moveTo(loc(a,y),y);c.lineTo(loc(b,y),y);c.lineTo(loc(b,Y),Y);c.lineTo(loc(a,Y),Y);c.closePath();c.fillStyle=col;c.fill()}
   quad(0,4,115,659,'#09091eec')
   for(let l=0;l<=4;l++)line(loc(l,115),115,loc(l,659),659,l===0||l===4?'#8cfaff':'#958bd666',l===0||l===4?4:2)
   for(let l=0;l<4;l++){
    const col=colors[l],down=p.flash[l]>g.t&&p.flash[l]!==0
    if(down)quad(l,l+1,180,652,col+'59')
    quad(l+.03,l+.97,566,646,col+(down?'ed':'61'));line(loc(l,575),575,loc(l+1,575),575,col,7)
    txt(g.keys(i)[l+4],loc(l+.5,615),615,32)
   }
   for(let j=0;j<notes.length;j++){
    let {t,lane:l}=notes[j],a=1-(t-g.t)/1.52
    if(p.done[j]||a<0||a>1.115)continue
    const y=115+460*a**1.45
    quad(l+.04,l+.96,y-8*w(y),y+11*w(y),colors[l]);quad(l+.07,l+.93,y-6*w(y),y-2*w(y),'white')
   }
   if(p.combo>1){txt(p.combo,x,276,64);txt('COMBO',x,323,23,colors[0])}
   if(g.t-p.when<.44){c.save();c.shadowBlur=14;c.shadowColor='#000';txt(p.tag,x,420,40,p.tag==='MISS'?colors[1]:colors[2]);c.restore()}
   txt((i+1)+'P   '+String(p.score).padStart(6,'0'),x,75,38,colors[i])
  })
  box(0,0,1280,43,'#080919ee');txt(s.title+'    /    '+s.bpm+' BPM',26,22,22,'white','left')
  bar(370,18,660,6,g.t/end,colors[0]);if(g.t< -1.5)txt('READY',640,371,50)
 }}
}
