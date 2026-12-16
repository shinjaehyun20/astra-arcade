import * as T from 'three'
import {c,txt,box,circle,bar,line,clamp,fx,colors,glow,dist,tau,banner} from './lib.js'
const angle=n=>Math.atan2(Math.sin(n),Math.cos(n))
const blocks=[[-8,-7,4,2],[8,7,4,2],[-7,7,2,4],[7,-7,2,4],[0,-10,3,2],[0,10,3,2],[-11,0,2,3],[11,0,2,3]]
function solid(x,y,r=.36){return Math.max(Math.abs(x),Math.abs(y))>15-r||blocks.some(([a,b,w,h])=>Math.abs(x-a)<w/2+r&&Math.abs(y-b)<h/2+r)}
function ray(p,a){
 let d=0
 while(d<43&&!solid(p.x+Math.sin(a)*d,p.y-Math.cos(a)*d,0))d+=.14
 return d
}
let renderer
function arena(orbit){
 if(!renderer){renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setSize(1280,720)}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,16/9,.06,200),palette=orbit?[0xffab38,0x8ae9ff]:[0xfe267c,0x32f7ff]
 scene.background=new T.Color(orbit?0x090f26:0x24123d);scene.fog=new T.FogExp2(scene.background,.018)
 const light=new T.DirectionalLight(0xffefff,2.1);light.position.set(3,8,-2)
 scene.add(light,new T.HemisphereLight(0xd3dfff,0x352071,1.9))
 const chunks=[],cube=new T.BoxGeometry(),dummy=new T.Object3D()
 function brick(x,y,z,w,h,d,color,lit=false){chunks.push({x,y,z,w,h,d,color,lit})}
 brick(0,-.2,0,31,.4,31,orbit?0x424d70:0x161932)
 for(let i=-15;i<=15;i+=3){
  brick(i,.004,0,.026,.01,30,0x5d7ab2,true);brick(0,.004,i,30,.01,.026,0x5d7ab2,true)
  for(const s of [-1,1]){
   for(let j=0;j<2;j++){
    const size=orbit?2:6+((i+15)*7+j*9)%24
    const add=(h,d,w,Y,col,l)=>j?brick(i,Y,s*d,2.75,h,w,col,l):brick(s*d,Y,i,w,h,2.75,col,l)
    add(1,15.3,.6,.5,0x1f263d);add(.09,15,.2,1,palette[j],true)
    if(!orbit||i%2){add(size,22,5,size/2-1,0x181635);for(let k=0;k<size;k+=1.2){
     add(.07,19.48,.08,k,palette[(j+Math.abs(i))%2],true)
     for(let q=-2;q<=2;q++)if((k*5+q+Math.abs(i))%4>1){
      const off=i+q*.49,cc=q%2?0xb996df:0xffdfad
      if(j)brick(off,k+.48,s*19.45,.23,.31,.09,cc,true)
      else brick(s*19.45,k+.48,off,.09,.31,.23,cc,true)
     }
    }}
    if(i%2===0){add(5,15.6,.8,2.5,0x263453);add(.16,15.1,.12,4.6,palette[j],true);add(.13,15.1,.12,1.3,palette[1-j],true)}
   }
  }
 }
 for(const [x,y,w,d] of blocks){
  brick(x,1.52,y,w,3.04,d,orbit?0x737d96:0x282340)
  for(let j of [.19,.33,2.72,3.06])brick(x,j,y,w+.08,.055,d+.08,palette[+(x>0)],true)
  brick(x,1.5,y,w+.05,1.78,d+.05,0x101832)
  for(let j=-1;j<=1;j++)brick(x+w*.19*j,1.5,y,.1,1,d+.08,palette[0],true)
 }
 for(const lit of [false,true]){
  const data=chunks.filter(b=>b.lit===lit),mesh=new T.InstancedMesh(cube,lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({metalness:.3,roughness:.46}),data.length)
  data.forEach(({x,y,z,w,h,d,color},i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(color))})
  scene.add(mesh)
 }
 // Horizon beacons and concentric pressure arches frame the exterior gallery.
 for(let i=0;i<(orbit?5:2);i++){
  const ring=new T.Mesh(new T.TorusGeometry(18+i*1.3,.09,8,80,Math.PI),new T.MeshBasicMaterial({color:palette[i%2]}))
  ring.position.set(0,0,-14-i*4);scene.add(ring)
 }
 const points=new T.BufferGeometry();points.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:4800},()=>Math.random()*156-78),3));scene.add(new T.Points(points,new T.PointsMaterial({color:0x95bbff,size:.17,fog:false})))
 if(orbit){
  const planet=new T.Mesh(new T.SphereGeometry(25,48,24),new T.MeshStandardMaterial({color:0x147dda,emissive:0x103575}))
  planet.position.set(-13,18,-57);scene.add(planet)
  const ring=new T.Mesh(new T.RingGeometry(30,33,96),new T.MeshBasicMaterial({color:0x8bb8fc,side:T.DoubleSide}));ring.position.copy(planet.position);ring.rotation.set(-1.2,.3,.2);scene.add(ring)
 }
 const models=Array.from({length:7},(_,i)=>{
  const node=new T.Group()
  for(let k=0;k<3;k++){
   const piece=new T.Mesh(k===0?new T.IcosahedronGeometry(.5,1):new T.TorusGeometry(.71,.047,7,26),new T.MeshStandardMaterial({color:0x111a3c,emissive:k?0xf84876:0x40162a}))
   piece.rotation.x=k===2?Math.PI/2:0;node.add(piece)
  }
  scene.add(node);return node
 })
 return {view(g){
  const w=1280/g.n;cam.aspect=w/720;cam.updateProjectionMatrix()
  g.units.forEach((p,i)=>{let m=models[i];m.position.set(p.x,1.42+.12*Math.sin(g.t*3+i),p.y);m.rotation.y=g.t*2+i;m.rotation.z=g.t*.9
   m.children[0].material.emissive.set(p.hit>0?0xffffff:0x40162a)
   for(let k=1;k<3;k++)m.children[k].material.emissive.set(i===0?0x31fff4:0xff3264)
  })
  renderer.setScissorTest(true)
  for(let i=0;i<g.n;i++){
   const p=g.units[i];models.forEach((m,j)=>m.visible=i!==j&&!!g.units[j]&&g.units[j].hp>0)
   cam.position.set(p.x,1.48+.04*Math.sin(11*g.t),p.y);cam.rotation.y=-p.a;renderer.setScissor(i*w,0,w,720);renderer.setViewport(i*w,0,w,720);renderer.render(scene,cam)
  }
  c.drawImage(renderer.domElement,0,0)
 },dispose(){scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}}
}
export function neon(g,makeWorld=arena){
 const world=makeWorld(g.v===1),duo=g.n>1
 function spawn(i){
  let [x,y]=[[0,6],[0,-6],[-8,2],[7,-1],[4,10],[-4,-10],[12,12]][i]
  return {x,y,a:i?Math.PI:0,hp:duo||!i?100:45,score:0,cd:!duo&&i?.8*i:0,dash:0,hit:0,flash:0,lock:false}
 }
 if(!g.units){g.units=Array.from({length:duo?2:7},(_,i)=>spawn(i));g.t=0;g.time=100}
 function move(p,a,d){let x=p.x+Math.sin(a)*d,y=p.y-Math.cos(a)*d;if(!solid(x,p.y))p.x=x;if(!solid(p.x,y))p.y=y}
 function hurt(p,b,amount){
  b.hp=Math.max(0,b.hp-amount);b.hit=.22;p.score+=amount
  if(!b.hp){p.score+=100;fx(3)}else fx(1)
 }
 return {dispose:world.dispose,step(dt,btn){
  g.t+=dt;g.time-=dt
  g.units.forEach((p,i)=>{
   if(!p.hp)return
   for(const k of ['cd','flash','hit','dash'])p[k]=Math.max(0,p[k]-dt)
   if(i>=g.n){
    let a=g.units[0],d=dist(a,p);p.a=Math.atan2(a.x-p.x,p.y-a.y)
    move(p,p.a+(d>6?0:Math.PI/2),dt*1.34)
    if(!p.cd&&d<12&&ray(p,p.a)>d-.5){p.cd=2.9;hurt(p,a,5)}return
   }
   let b=btn[i];p.a=angle(p.a+b.x*dt*2.36);move(p,p.a,-b.y*dt*6.5)
   if(b.tap[5]&&!p.dash){p.dash=1.9;for(let j=0;j<17;j++)move(p,p.a,.23);fx(2)}
   if(b.held[6]||b.held[7])move(p,p.a+Math.PI/2,(b.held[7]?1:-1)*dt*5)
   const target=g.units.filter(q=>q!==p&&q.hp>0&&Math.abs(angle(Math.atan2(q.x-p.x,p.y-q.y)-p.a))<.08+.68/Math.max(.5,dist(q,p))&&dist(q,p)<ray(p,Math.atan2(q.x-p.x,p.y-q.y))+.3).sort((a,b)=>dist(p,a)-dist(p,b))[0]
   p.lock=!!target
   if((b.held[4]||g.demo)&&!p.cd){p.cd=.28;p.flash=.095;fx(0);if(target)hurt(p,target,duo?14:24)}
  })
  if(g.time<=0||!g.units[0].hp||g.units.slice(1).every(b=>!b.hp))g.finish(g.units.slice(0,g.n).map(p=>p.score),duo?'코어 대결 종료':g.units.slice(1).every(b=>!b.hp)?'구역 정화 성공':'신호 끊김')
 },draw(){
  world.view(g)
  for(let i=0;i<g.n;i++){
   let p=g.units[i],w=1280/g.n,x=i*w,mid=x+w/2,col=colors[i]
   if(i)box(x-3,0,6,720,'#000')
   if(p.hit)box(x,0,w,720,'#ff00302b')
   box(x+21,23,272,65,'#080e21de',10);txt((i+1)+'P     CORE  '+p.hp,x+40,46,22,col,'left');bar(x+40,65,234,8,p.hp/100,col)
   circle(mid,360,19,p.lock?colors[1]:col,3);circle(mid,360,3,'white')
   if(p.flash){glow(mid,360,85,'#33faffbb');for(let j of [-1,1])line(mid+j*180,720,mid,360,col,5)}
   const rx=x+w-92,ry=94;circle(rx,ry,71,'#06091bcc');circle(rx,ry,71,col,2)
   g.units.forEach((q,j)=>{if(!q.hp)return;circle(rx+q.x*3.25,ry+q.y*3.25,i===j?6:4,j===i?col:'#ff477b')})
   line(rx+p.x*3.25,ry+p.y*3.25,rx+p.x*3.25+19*Math.sin(p.a),ry+p.y*3.25-19*Math.cos(p.a),col,3)
   txt((p.dash?p.dash.toFixed(1):'READY')+'   /   '+p.score+' PT',mid,667,24,col)
   if(!duo)txt('DRONES  '+g.units.slice(1).filter(q=>q.hp).length,mid,94,22)
  }txt(Math.ceil(g.time),640,41,36)
 }}
}
