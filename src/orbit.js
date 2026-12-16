import * as T from 'three'
import {c,txt,box,circle,bar,line,clamp,fx,colors,glow,dist,tau,banner,bg,spark,mix,audio} from './lib.js'
const factions=['인류 연합','네뷸라','이오닉']
const fcolor=['#48d4ff','#ff657c','#c3a1ff']
let gl
function cinematic(){
 gl??=new T.WebGLRenderer({antialias:true});gl.setSize(1280,720)
 const s=new T.Scene(),cam=new T.PerspectiveCamera(50,16/9,.05,180),ship=new T.Group()
 const v=new T.DirectionalLight(0xffddbf,3);v.position.set(-4,6,-3)
 s.add(v,new T.HemisphereLight(0xaccfff,0x2a3455,.65),ship)
 let stars=new T.BufferGeometry()
 stars.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:12000},()=>Math.random()*130-65),3))
 s.add(new T.Points(stars,new T.PointsMaterial({size:.09,color:0xcae2ff})))
 const earth=new T.Mesh(new T.SphereGeometry(5,96,64),new T.ShaderMaterial({
 vertexShader:'varying vec3 v;varying vec3 n;void main(){v=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;varying vec3 n;
 float hash(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,38.1)))*43758.5);}
 float noise(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(a),hash(a+vec3(1,0,0)),f.x),mix(hash(a+vec3(0,1,0)),hash(a+vec3(1,1,0)),f.x),f.y),mix(mix(hash(a+vec3(0,0,1)),hash(a+vec3(1,0,1)),f.x),mix(hash(a+vec3(0,1,1)),hash(a+vec3(1)),f.x),f.y),f.z);}
 float fb(vec3 p){return .5*noise(p)+.25*noise(p*2.1)+.125*noise(p*4.2)+.063*noise(p*8.6)+.04*noise(p*20.);}
 void main(){float a=fb(v*1.4);float b=fb(v*3.8+9.);
 vec3 col=mix(vec3(.02,.13,.44),vec3(.18,.43,.32),smoothstep(.493,.53,a));
 col=mix(col,vec3(1.),smoothstep(.51,.69,b)*.9);
 float day=max(dot(normalize(n),normalize(vec3(-.65,.62,.12))),0.);
 col*=.1+day;col+=vec3(.06,.49,1.)*pow(1.-max(n.z,0.),4.);
 gl_FragColor=vec4(col,1.);}`}))
 earth.position.z=-6;s.add(earth)
 const cube=new T.BoxGeometry(),mats=[0x59647b,0xe0e7f4,0x272f45,0xff9521].map(color=>new T.MeshStandardMaterial({color}))
 // Tapered ceramic hull, command canopy, freight rails and two banks of running lights.
 const hull=new T.Mesh(new T.LatheGeometry([[0,-3.8],[.29,-3.43],[.58,-2.48],[.61,-1.5],[.5,1.8],[.66,2.7],[.45,3.25],[0,3.25]].map(p=>new T.Vector2(...p)),48),mats[1])
 hull.rotation.z=-Math.PI/2;hull.scale.z=1.12;ship.add(hull)
 const canopy=new T.Mesh(new T.SphereGeometry(1,36,16),new T.MeshStandardMaterial({color:0x16436a,emissive:0x086791,metalness:.65}))
 canopy.position.set(-2.1,.39,0);canopy.scale.set(.89,.34,.48);ship.add(canopy)
 const lights=new T.MeshBasicMaterial({color:0x9bf7ff})
 for(let side of [-1,1])for(let k=0;k<12;k++){
  const panel=new T.Mesh(cube,k%4===0?mats[3]:mats[0]);panel.scale.set(.27,.43,.12);panel.position.set(-1.7+.34*k,-.08,.6*side);ship.add(panel)
  const strip=new T.Mesh(cube,lights);strip.scale.set(.17,.042,.11);strip.position.set(-1.7+.34*k,.21,.59*side);ship.add(strip)
 }
 for(let j of [-1,1]){
  const r=new T.Mesh(new T.TorusGeometry(1.04,.105,8,48),mats[0]);r.rotation.y=1.57;r.position.x=j;ship.add(r)
  const f=new T.Mesh(cube,mats[1]);f.scale.set(.5,2.2,.18);f.position.set(2.1,j*.6,0);f.rotation.z=.39;ship.add(f)
  const jet=new T.Mesh(new T.SphereGeometry(.36),new T.MeshBasicMaterial({color:0x40eaff}));jet.position.set(3.52,j*.29,0);jet.scale.x=1.9;ship.add(jet)
 }
 return {draw(t){
  let u=clamp((t-7)/3.5,0,1);cam.position.set(mix(1.2,0,u),mix(1,0,u),11-4*t/10-7.9*u*u);cam.lookAt(0,0,-6)
  ship.position.set(8.8-t*2.35,1.72-t*.27,2.5-t*.22);ship.rotation.set(.17,-.44+t*.085,.14)
  earth.rotation.y=t*.046;gl.render(s,cam);c.drawImage(gl.domElement,0,0)
  if(t>4.7){const a=clamp((t-4.7)/1.2,0,1);glow(640,360,185*a,'#00d5ff');line(640,360,640,360-360*a,'#8effff',5*a)
   for(let j=0;j<3;j++)circle(640,360,(t*74+j*46)%140,'#73ecff80',2)}
  if(u>.47)box(0,0,1280,720,'rgba(169,235,255,'+((u-.47)*1.9)+')')
  box(0,0,1280,66,'#01020b');box(0,651,1280,69,'#01020b')
  txt(t<3?'ARK  07     /     외곽 궤도':t<5?'함교와의 교신이 끊겼습니다.':t<8.6?'사령관님, 저건 우리가 알던 행성이 아닙니다.':'신호 추적 중  ·  전초기지로 하강',640,684,24)
  txt('A   SKIP',42,35,19,colors[0],'left')
 },dispose(){s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}}
}
const coords=[[135,351],[336,195],[336,509],[526,349],[735,178],[735,518],[903,348],[1120,195],[1120,506]]
const edges=[[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[4,6],[5,6],[6,7],[6,8],[1,4],[2,5],[7,8]]
export function orbital(g){
 const coop=g.n===2&&g.v===0,versus=g.n===2&&!coop
 const team=i=>coop&&i===1?0:i,allies=(a,b)=>a>=0&&b>=0&&team(a)===team(b)
 if(!g.nodes){
  g.t=0;g.intro=g.demo?11:0;g.units=[];g.nodes=coords.map(([x,y],i)=>({x,y,id:i,o:-1,pop:8,build:0,clock:0}))
  g.sides=[0,1,2].map((i)=>{
   const home=[0,7,8][i];Object.assign(g.nodes[home],{o:i,pop:48,build:1})
   return {f:i<g.n?g.ids[i]:(g.ids[0]+i)%3,ore:75,score:0,cursor:home,src:home,think:5+i,cd:0}
  })
  if(coop){Object.assign(g.nodes[7],{o:2,pop:45});Object.assign(g.nodes[2],{o:1,pop:32,build:1});g.sides[1].cursor=g.sides[1].src=2}
  g.hold=0;g.total=0;g.objective=0;g.notice=0
 }
 let movie=g.intro<10.5?cinematic():null
 function build(i,type){
  const p=g.sides[i],a=g.nodes[p.cursor],cost=type===2?45:35
  if(a.o!==i||a.build===type||p.ore<cost)return
  p.ore-=cost;a.build=type;fx(2);spark(g,a.x,a.y,fcolor[p.f])
 }
 function send(i){
  const p=g.sides[i],a=g.nodes[p.src],b=g.nodes[p.cursor]
  if(a.o!==i||a===b||a.pop<3||p.cd>0)return
  let n=Math.ceil(a.pop*.66);a.pop-=n;p.cd=.48
  for(let j=0;j<n;j++)g.units.push({o:i,from:a.id,to:b.id,u:-j*.006,dx:Math.sin(j*8)*15,dy:Math.cos(j*2)*15})
  fx(0)
 }
 function step(dt,btn){
  if(g.intro<10.5){
   if(g.intro===0)audio.tone(51,5,'triangle',.25,0,84)
   if(g.intro<4.7&&g.intro+dt>=4.7)audio.tone(160,3,'sine',.17,0,880)
   g.intro+=dt;if(btn.some(b=>b.tap[4]))g.intro=10.5
   if(g.intro>=10.5){movie?.dispose();movie=null}return
  }
  g.t+=dt;g.notice=Math.max(0,g.notice-dt)
  g.sides.forEach((p,i)=>{
   p.cd=Math.max(0,p.cd-dt)
   let owned=g.nodes.filter(a=>a.o===i)
   if(!owned.length)return
   if(g.nodes[p.src].o!==i)p.src=owned[0].id
   for(const a of owned){
    p.ore+=dt*(a.build===1?6:1)
    a.clock+=dt*(a.build===2?3.75:1.18)*(p.f===1?1.34:1)
    if(a.clock>=1){a.pop=Math.min(100,a.pop+1);a.clock--}
   }
   if(i>=g.n||g.demo){
    p.think-=dt;if(p.think>0)return
    p.think=4.8+Math.random()*2.2
    const a=owned.sort((a,b)=>b.pop-a.pop)[0];p.cursor=p.src=a.id;build(i,2)
    const cost=b=>b.pop+dist(a,b)*.04
    const t=g.nodes.filter(b=>!allies(b.o,i)).sort((a,b)=>cost(a)-cost(b))[0]
    if(t&&a.pop>t.pop*1.3){p.cursor=t.id;send(i)}
   }else{
    const b=btn[i],a=g.nodes[p.cursor]
    if(b.tap[0]||b.tap[1]||b.tap[2]||b.tap[3]){
     const dx=+!!b.tap[1]-!!b.tap[0],dy=+!!b.tap[3]-!!b.tap[2]
     const dot=t=>(t.x-a.x)*dx+(t.y-a.y)*dy,rank=t=>dist(t,a)**2/dot(t)
     p.cursor=g.nodes.filter(t=>dot(t)>45).sort((u,v)=>rank(u)-rank(v))[0]?.id??p.cursor
    }
    if(b.tap[4]){if(a.o===i)p.src=a.id;else send(i)}
    if(b.tap[5])build(i,1)
    if(b.tap[6])build(i,2)
    if(b.tap[7])send(i)
   }
  })
  g.units=g.units.filter(u=>{
   const a=g.nodes[u.from],b=g.nodes[u.to],p=g.sides[u.o]
   u.u+=dt*(p.f===2?260:172)/dist(a,b)
   if(u.u<1)return true
   if(allies(b.o,u.o))b.pop=Math.min(100,b.pop+1)
   else{
    b.pop-=p.f===0?1.22:1;p.score+=5
    if(b.pop<=0){b.pop=1;b.o=u.o;b.build=0;p.score+=120;g.total++;spark(g,b.x,b.y,fcolor[p.f]);fx(3)}
   }
   return false
  })
  const count=i=>g.nodes.filter(n=>allies(n.o,i)).length
  if(!versus&&g.objective<3){
   const friends=g.nodes.filter(n=>allies(n.o,0))
   const hit=[friends.length>=(coop?3:2),friends.some(n=>n.build===2),allies(0,g.nodes[3].o)]
   if(hit[g.objective]){
    g.objective++;g.notice=2.1;fx(2)
    for(const p of g.sides.slice(0,g.n)){p.ore+=25;p.score+=80}
   }
  }
  const lead=[0,1,2].find(i=>count(i)>=5&&allies(i,g.nodes[3].o))
  g.hold=lead==null?0:g.lead===lead?g.hold+dt:0;g.lead=lead
  if(g.hold>=12||g.t>200||!g.sides.slice(0,g.n).some((p,i)=>count(i)||g.units.some(u=>u.o===i))){
   const winner=g.hold>=12?lead:[0,1,2].sort((a,b)=>count(b)-count(a)||g.sides[b].score-g.sides[a].score)[0]
   g.finish(g.sides.slice(0,g.n).map((p,i)=>p.score+count(i)*180+(allies(i,winner)?1500:0)),(winner>=g.n?'CPU':coop?'연합군':(winner+1)+'P')+' 궤도 장악',versus?winner:null)
  }
 }
 return {step,dispose(){movie?.dispose()},draw(){
  if(movie)return movie.draw(g.intro)
  c.save()
  const zoom=1+Math.max(0,1-g.t/1.2)*1.2;c.translate(640,360);c.scale(zoom,zoom);c.translate(-640,-360)
  bg(4);box(0,0,1280,720,'#030e20db')
  for(let i=0;i<22;i++)for(let j=0;j<14;j++)circle(i*60,j*54,1.7,'#85afd955')
  const col=i=>i<0?'#8babc9':fcolor[i]
  for(const [i,j] of edges){let a=g.nodes[i],b=g.nodes[j];line(a.x,a.y,b.x,b.y,'#52759888',2)}
  for(const u of g.units)if(u.u>=0){
   let a=g.nodes[u.from],b=g.nodes[u.to],x=mix(a.x,b.x,u.u)+u.dx,y=mix(a.y,b.y,u.u)+u.dy
   line(x,y,x+(b.x-a.x)*.022,y+(b.y-a.y)*.022,col(u.o),4)
  }
  for(const a of g.nodes){
   let color=col(a.o)
   glow(a.x,a.y,83,color+'6a');circle(a.x,a.y,44,'#0b162e');circle(a.x,a.y,44,color,3)
   if(a.id===3)circle(a.x,a.y,53,'#ffcb4a',2)
   for(let i=0;i<Math.min(36,Math.ceil(a.pop));i++){let z=i*2.4+g.t*.35;circle(a.x+36*Math.cos(z),a.y+36*Math.sin(z),2.4,color)}
   txt(Math.ceil(a.pop),a.x,a.y,33)
   txt(a.o===-1?'광맥':(a.o>=g.n?'AI '+a.o:(a.o+1)+'P')+' · '+['전초','채굴','생산'][a.build],a.x,a.y+68,18,color)
  }
  g.sides.slice(0,g.n).forEach((p,i)=>{
   const a=g.nodes[p.cursor],b=g.nodes[p.src],color=colors[i]
   line(a.x,a.y,b.x,b.y,color+'85',3);circle(a.x,a.y,58+i*4+Math.sin(g.t*4)*3,color,3)
   txt((i+1)+'P ▼',a.x,a.y-75,20,color);txt('◆',b.x-46,b.y-38,26,color)
  });c.restore()
  box(0,0,1280,84,'#061324f2')
  g.sides.slice(0,g.n).forEach((p,i)=>{
   txt((i+1)+'P   '+factions[p.f]+'   ◈ '+Math.floor(p.ore),i?1240:40,42,23,colors[i],i?'right':'left')
  })
  const tasks=['01   인접 광맥 점령','02   생산소 건설','03   금빛 중앙 거점 점령','04   중앙 포함 5곳을 12초 사수']
  const info=g.notice?'임무 달성   +25 ◈   +80 PT':tasks[g.objective]
  txt(g.hold?(g.lead>=g.n?'CPU':coop?'연합군':(g.lead+1)+'P')+' 점령까지  '+Math.ceil(12-g.hold)+'초':versus?tasks[3].slice(5):info,640,42,21,colors[2])
  const alliesCount=g.nodes.filter(a=>allies(0,a.o)).length
  txt('ARK 07    /    '+alliesCount+' OF 9',640,93,17,'#bdc8df')
  const k=g.keys(0)
  txt(k[4]+' 출발지·출격      '+k[5]+' 채굴소 35      '+k[6]+' 생산소 45      '+k[7]+' 증원       '+Math.ceil(200-g.t)+'s',640,669,22)
  if(g.t<.7)box(0,0,1280,720,'rgba(161,238,255,'+(1-g.t/.7)+')')
 }}
}
