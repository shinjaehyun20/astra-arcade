import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {cars,clamp} from './race.js'
const PI=Math.PI
const box=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,8),ball=new T.IcosahedronGeometry(1,0)
function paint(w,h,fn){
 const can=document.createElement('canvas');can.width=w;can.height=h;fn(can.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
}
function mesh(scene,geometry,material){
 const m=new T.Mesh(geometry,material);scene.add(m);return m
}
const basic=o=>new T.MeshBasicMaterial({side:T.DoubleSide,...o})
const lit=o=>new T.MeshLambertMaterial({side:T.DoubleSide,...o})
function staticBatch(scene){
 const groups=new Map()
 function put(geo,mat,x,y,z,w,h,d,angle=0,tilt=0,color='#ffffff'){
  const key=mat.uuid+geo.uuid
  if(!groups.has(key))groups.set(key,{geo,mat,instances:[]})
  const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,-angle,0,'YXZ'))
  groups.get(key).instances.push([new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d)),new T.Color(color)])
 }
 function end(){
  for(const {geo,mat,instances} of groups.values()){
   const m=new T.InstancedMesh(geo,mat,instances.length)
   instances.forEach(([v,c],i)=>{m.setMatrixAt(i,v);m.setColorAt(i,c)})
   scene.add(m)
  }
 }
 return {put,end}
}
function car(id){
 const g=new T.Group(),color=cars[id].color,black='#11111b',dark='#282939',white='#edf5ff'
 const parts=[]
 function shape(geo,x,y,z,w,h,d,col,tilt=0){
  const a=geo.clone().scale(w,h,d).rotateX(tilt).translate(x,y,z),c=new T.Color(col),cs=[]
  for(let i=0;i<a.attributes.position.count;i++)cs.push(c.r,c.g,c.b)
  a.setAttribute('color',new T.Float32BufferAttribute(cs,3));parts.push(a.index?a.toNonIndexed():a)
 }
 const b=(...args)=>shape(box,...args)
 b(0,.18,0,1.9,.14,4.4,black)
 for(const s of [-1,1])for(const end of [-1,1]){
  const cyl=new T.CylinderGeometry(1,1,1,20).rotateZ(PI/2)
  shape(cyl,s*.93,.41,end*1.5,.43,.412,.412,black)
  shape(cyl,s*1.15,.41,end*1.5,.04,.28,.28,dark)
  shape(cyl,s*1.18,.41,end*1.5,.04,.14,.14,color)
 }
 if(!id){
  b(0,.46,0,.69,.51,3.7,color)
  b(0,.55,-1.57,.42,.3,1.72,color,-.19)
  b(0,.41,.47,1.78,.47,1.6,color)
  b(0,.73,.9,.46,.53,1.6,color,.22)
  b(0,1.05,.45,.41,.33,.36,black)
  b(0,.8,0,.52,.31,.67,black)
  shape(ball,0,.98,-.06,.25,.24,.28,'#ffda56')
  b(0,.72,1.96,.2,.92,.15,dark)
  b(0,.42,2.14,.18,.2,.08,'#ff0932')
  b(0,.23,-2.24,2.15,.14,.46,color)
  for(const s of [-1,1])b(s*.95,1.05,1.94,.08,.52,.72,color)
 }else{
  b(0,.55,0,2.02,.59,4.26,color)
  b(0,.84,.28,1.89,.21,3.6,color)
  b(0,1,.14,1.61,.56,1.84,'#25354b')
  b(0,1.31,.16,1.54,.08,1.58,color)
  b(0,1.08,1.24,1.64,.12,.92,'#36415a',.57)
  b(0,1.05,-.99,1.6,.1,.9,'#36415a',-.62)
  b(0,.54,2.14,1.88,.38,.1,black)
  b(0,.55,2.21,.46,.16,.04,white)
  for(const s of [-1,1]){
   b(s*.63,.77,2.16,.67,.095,.12,'#ff1932')
   b(s*.63,.66,-2.14,.64,.12,.07,white)
   b(s*.66,1.06,1.83,.08,.36,.17,black)
   b(s*1.05,.94,-.64,.33,.11,.19,color)
  }
 }
 b(0,1.25,1.95,1.95,.17,.53,black)
 b(0,1.33,2.16,1.92,.04,.11,color)
 mesh(g,mergeGeometries(parts),lit({vertexColors:true}))
 const brand=paint(256,48,(c,w,h)=>{c.fillStyle='#11111b';c.fillRect(0,0,w,h);c.fillStyle='white';c.textAlign='center';c.font='italic 900 40px Arial';c.fillText('A P E X',128,39)})
 const plate=mesh(g,new T.PlaneGeometry(1.22,.205),basic({map:brand}));plate.position.set(0,1.25,2.225)
 const shadow=mesh(g,new T.PlaneGeometry(3.3,6),basic({map:paint(64,64,(c,w,h)=>{const gr=c.createRadialGradient(32,32,14,32,32,32);gr.addColorStop(0,'#000c');gr.addColorStop(1,'#0000');c.fillStyle=gr;c.fillRect(0,0,w,h)}),transparent:true,depthWrite:false}));shadow.rotation.x=-PI/2;shadow.position.y=.06
 return g
}
function environment(t,scene){
 let seed=51
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {put,end}=staticBatch(scene),mat=lit({}),flat=basic({})
 const city=t.id===0,hills=t.id===1||t.id===3,H=t.half,L=t.len
 const fog=t.id===3?0xe9ecff:city?0xffab91:hills?0xabcdd7:0xc2e3f6
 scene.fog=new T.FogExp2(fog,city?.0037:.0043)
 scene.background=new T.Color(fog)
 scene.add(new T.HemisphereLight(city?0xffecdc:0xfffaff,0x86829d,1.85))
 const sun=new T.DirectionalLight(city?0xffc28a:0xfff5df,2.1);sun.position.set(70,95,18);scene.add(sun)
 const skyMap=paint(city?6144:2048,512,(c,w,h)=>{
  const img=document.getElementById(city?'seoul':'tracks'),height=city?img.height:img.height/2
  function horizon(){const g=c.createLinearGradient(0,0,0,h*.21);const color=city?"#4d305d":hills?"#338896":"#1b5db1";g.addColorStop(0,color);g.addColorStop(.12,color);g.addColorStop(1,color+"00");c.fillStyle=g;c.fillRect(0,0,w,h*.21)}
  if(city){
   for(let j=0;j<4;j++){
    c.save();c.translate((j+j%2)*w/4,0);if(j%2)c.scale(-1,1)
    c.drawImage(img,0,0,img.width*(j===1?1:.625),height*.546,0,0,w/4,h)
    if(j===0){
     const edge=w/4,fade=Math.floor(edge*.11)
     for(let x=0;x<fade;x++){
      c.globalAlpha=x/fade
      c.drawImage(img,img.width*(1-(fade-x)/edge),0,img.width/edge+1,height*.546,edge-fade+x,0,1,h)
     }
    }
    c.restore()
   }
   horizon();return
  }
  c.drawImage(img,hills?img.width*.236:0,t.id===2?height:0,img.width*(hills?.55:1),height*(hills?.47:.475),0,0,w,h);horizon()
 })
 skyMap.repeat.y=city?2.58:1.8;skyMap.offset.y=city?-.13:-.04;skyMap.wrapS=T.MirroredRepeatWrapping;skyMap.repeat.x=city?1:4;skyMap.wrapT=T.ClampToEdgeWrapping
 const sky=mesh(scene,new T.CylinderGeometry(620,620,1040,96,1,true),basic({map:skyMap,fog:false,depthWrite:false}));sky.renderOrder=-10;sky.rotation.y=1.025
 const asphalt=paint(512,512,(c,w,h)=>{
  c.fillStyle=city?'#4b4353':'#494c54';c.fillRect(0,0,w,h)
  for(let i=0;i<48000;i++){
   c.fillStyle=rand()<.5?'#fcfffe13':'#080a1a2a';c.fillRect(rand()*w,rand()*h,rand()*2,rand()*3)
  }
  for(const x of [60,190,320,450]){
   const g=c.createLinearGradient(x-28,0,x+28,0);g.addColorStop(0,'#09091c00');g.addColorStop(.5,'#09091935');g.addColorStop(1,'#09091c00');c.fillStyle=g;c.fillRect(x-28,0,56,h)
  }
 })
 // Every ribbon uses the same distance samples to keep road markings on the surface.
 function strip(left,right,y,material,repeat=10,period=0,span=0,start=0,limit=L){
  const pts=[],uv=[],idx=[]
  for(let d=start;d<=limit;d++){
   const i=pts.length/3
   for(const x of [left,right]){
    const q=t.at(d,x);pts.push(q.x,q.y+y,q.z);uv.push(x===left?0:1,d/repeat)
   }
   if(d<limit&&(!period||(d-start)%period<span))idx.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx)
  mesh(scene,geom,material)
 }
 strip(-H,H,0,basic({map:asphalt}),16)
 strip(-H-(city?1:30),H+(city?1:30),-.18,basic({color:city?0x544759:hills?(t.id===3?0xd3dceb:0x838444):0x7d944f}))
 if(city){
  const water=paint(512,512,(c,w,h)=>{
   c.fillStyle='#725275';c.fillRect(0,0,w,h)
   for(let j=0;j<2000;j++){
    c.fillStyle=j%3?'#ffa37d55':'#20295288'
    c.fillRect((j*147.1)%w,((Math.sin(j*5.2)+1)*257+j*1.01)%h,3+j%48,1+j%3)
   }
  })
  water.repeat.set(21,21)
  const river=mesh(scene,new T.PlaneGeometry(2200,2200),basic({map:water}))
  river.position.set(300,-5,0);river.rotation.x=-PI/2
  strip(-H-31,H+31,-.27,basic({color:0x504251}),10,0,0,260,L-115)
 }
 const white=basic({color:0xfff9ea}),red=basic({color:0xea2432}),gold=basic({color:0xffba36})
 for(const s of [-1,1]){
  strip(s*(H-.74),s*(H-.55),.027,white)
  if(city)strip(s*H*.33-.075,s*H*.33+.075,.018,white,1,10,5)
  if(hills)strip(s*.1,s*.22,.02,gold)
  if(!city){
   strip(s*(H-.51),s*H,.026,white)
   strip(s*(H-.51),s*H,.041,red,1,6,3)
  }
 }
 const flag=basic({map:paint(128,128,(c,w,h)=>{c.fillStyle='white';c.fillRect(0,0,w,h);c.fillStyle='#171828';c.fillRect(0,0,64,64);c.fillRect(64,64,64,64)})})
 flag.map.repeat.x=14;strip(-H,H,.04,flag,1,0,0,0,1)
 function place(d,x,y,w,h,l,color,material=mat,geo=box,rot=0){
  const q=t.at(d,x)
  put(geo,material,q.x,q.y+y,q.z,w,h,l,q.a+rot,q.slope,color)
 }
 const windowMap=paint(256,512,(c,w,h)=>{
  c.fillStyle='#29283f';c.fillRect(0,0,w,h)
  for(let x=2;x<w;x+=16)for(let y=3;y<h;y+=16){
   c.fillStyle=rand()<.19?['#ffcc82','#ffe0ac','#ff9b68'][Math.floor(rand()*3)]:rand()>.4?'#494761':'#373953'
   c.fillRect(x,y,12,10)
  }
 })
 const tower=basic({map:windowMap})
 const sign=(txt,bg,sub='')=>basic({map:paint(768,128,(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle='#ffffff88';c.lineWidth=4;c.strokeRect(5,5,w-10,h-10);c.fillStyle='white';c.textAlign='center'
  c.font=sub?'bold 59px sans-serif':'italic 900 78px Arial';c.fillText(txt,384,sub?69:91,705)
  c.font='bold 28px Arial';c.fillText(sub,384,109)
 })})
 const banner=sign('APEX    / / /    DRIVE','#d91b33'),sponsor=sign('V O R T E X','#161830')
 const arrow=dir=>sign((dir+'   ').repeat(6),'#e03325')
 const left=arrow('❮'),right=arrow('❯')
 const boards=t.id===3?[sign('ALPENPASS   /    07','#235575','BERN      ·      SUSTEN')]:city?[sign('↑   한강대교     서울역   ↗','#087b64','Hangangdaegyo Bridge       Seoul Station'),sign('↑   여의도       올림픽대로   ↑','#1164a2','Yeouido               Olympic-daero')]:hills?[sign('↑    대관령      강릉    ↑','#137e67','Daegwallyeong         Gangneung')]:[sponsor]
 for(let d=0;d<L;d+=4){
  const bend=t.bend(d,15)
  for(const s of [-1,1]){
   const x=s*(H+.23)
   place(d,x,.35,.43,.94,4.15+Math.abs(bend)*H*4.2,city?'#b3a2ac':hills?'#6c7278':d%16<8?'#d32c3a':'#e7e6e5')
   place(d,x,.94,.26,.12,4.14+Math.abs(bend)*H*4.2,'#edf0f2')
   place(d,x,1.08,.1,.16,.42,d%8?'#ff7b33':'#fff6dc',flat)
   if(!hills){
    place(d,x,1.38,.12,.11,4.18,'#3f4152')
    place(d,x,1.1,.13,.64,.13,'#444354')
   }
   if(d%12===0&&Math.abs(bend)>.009&&bend*s<0)place(d,x,1.95,4.6,.95,.12,'white',bend<0?left:right,box,s*1.03)
   if(d%32===0&&!hills){
    place(d,s*(H+.8),4.6,.19,9.4,.19,'#343549')
    place(d,s*(H-.45),9,2.7,.15,.22,'#494856')
    place(d,s*(H-1.4),8.86,1.03,.13,.42,'#fff3bf',flat)
   }
   if(city){
    if(d<250||d>L-110){
     const h=1.8+12*Math.abs(Math.sin(d*PI/120))
     const a=t.at(d-2,s*(H+1.85)),b=t.at(d+2,s*(H+1.85))
     const dh=1.8+12*Math.abs(Math.sin((d+2)*PI/120)),dl=1.8+12*Math.abs(Math.sin((d-2)*PI/120))
     const dist=Math.hypot(b.x-a.x,b.z-a.z),rise=b.y+dh-a.y-dl
     put(box,mat,(a.x+b.x)/2,(a.y+b.y+dl+dh)/2,(a.z+b.z)/2,.8,.85,Math.hypot(dist,rise)+.3,Math.atan2(b.x-a.x,a.z-b.z),Math.atan2(rise,dist),'#e45036')
     place(d,s*(H+1.85),h/2,.34,h,.36,'#c53d30')
     if(d%120===60)place(d,0,h,H*2+4,.62,.58,'#bf3927')
    }else if(d%24===0){
     const h=16+rand()*61
     if((s===1||d>670)&&d>340)place(d,s*(30+rand()*18),h/2-8,14+rand()*8,h+8,13+rand()*8,'white',tower)
     if(s===1&&d%48===0)place(d,s*16,3,8,7,20,'#928092')
    }
   }else if(hills){
    const height=3+rand()*8
    const pos=s*(H+2.5+rand()*11)
    place(d,pos,height*.36,.42,height,.42,'#52392b')
    const tint=['#b64227','#f09622','#ffc63c','#d8641e','#236244','#305840'][Math.floor(rand()*6)]
    if(rand()<.28)place(d,pos,height*.76,3.3,height,3.3,'#215c4b',mat,cone)
    else for(let j=0;j<3;j++)place(d+j-1,pos+rand()*2,height*(.62+j*.18),2.9+rand(),3,2.8,tint,mat,ball,rand()*3)
    if(d%8===0)place(d,s*(H+21),-3,16,rand()*17+5,14,'#7c714b',mat,ball)
   }else{
    if(d%12===0){
     if(d<230||d>L-126||d%620<230){
      for(let j=0;j<6;j++)place(d,s*(16+j*1.55),.46+j*.8,1.74,1.1,12.02,j%3?'#c43738':'#d1d9e4')
      place(d,s*21,8.3,15,.48,12.16,'#e0e3ed')
      place(d,s*25,4.3,.48,8.6,.48,'#454758')
     }else place(d,s*25,3,3.1,8,3.1,'#44824a',mat,cone)
     place(d,s*(H+1),2.8,.12,5.7,.12,'#404353')
     place(d,s*(H+1),4.93,.11,1.14,2.4,d%24?'#f32740':'#f5f4fa')
    }
    if(d%16===0)place(d,s*(H+.39),1.98,7.5,1.32,.1,'white',d%32?banner:sponsor,box,s*PI/2)
   }
  }
 }
 for(let d=9,i=0;d<L-90;d+=city?452:610,i++){
  for(const s of [-1,1])place(d,s*(H+.61),3.8,.44,7.8,.49,'#484459')
  place(d,0,7,H*2+1.6,.55,.55,'#424151')
  place(d,0,6.62,14,2.32,.6,'white',i?boards[i%boards.length]:banner)
 }
 end()
 return sky
}
export function renderer(canvas){
 const gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 gl.setScissorTest(true)
 let scene,sky,models,cam=new T.PerspectiveCamera(72,1,.12,990)
 function open(r){
  if(scene){
   const set=new Set()
   scene.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry)set.add(m.geometry);if(m.material){set.add(m.material);if(m.material.map)set.add(m.material.map)}})
   set.forEach(a=>a.dispose())
  }
  scene=new T.Scene();sky=environment(r.route,scene)
  models=r.list.map(c=>{const m=car(c.id);scene.add(m);return m})
 }
 function draw(r,panels,views){
  const scale=Math.min(window.devicePixelRatio,1.45,Math.sqrt(2200000/(innerWidth*innerHeight)))
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
  if(canvas.width!==w||canvas.height!==h)gl.setSize(w,h,false)
  const t=r.route
  r.list.forEach((c,i)=>{
   const q=t.at(c.d,c.x),m=models[i]
   m.position.set(q.x,q.y+.035,q.z);m.rotation.set(q.slope,-q.a-c.vel*.016,0,'YXZ')
  })
  panels.forEach((panel,i)=>{
   const rect=panel.getBoundingClientRect(),x=Math.round(rect.left*scale),y=Math.round((innerHeight-rect.bottom)*scale),vw=Math.ceil(rect.width*scale),vh=Math.ceil(rect.height*scale)
   const c=r.list[i],chase=views[i],v=c.v/c.max
   const q=t.at(c.d-(chase?8.4:0),c.x),f=t.at(c.d+(chase?13:15),c.x+c.vel*.21)
   cam.position.set(q.x,q.y+(chase?3.95:1.33)+Math.sin(r.elapsed*33)*c.hit*.18,q.z)
   cam.lookAt(f.x,f.y+(chase?.9:1.15),f.z)
   cam.rotateZ(-c.steer*v*.019)
   cam.fov=(chase?58:69)+v*9+clamp(1.2-vw/vh,0,.6)*26
   cam.aspect=vw/vh;cam.updateProjectionMatrix()
   sky.position.set(q.x,q.y+420,q.z)
   models.forEach((m,j)=>{m.visible=(j!==i||chase)&&(!r.list[j].finish||j===i)&&Math.abs(r.list[j].d-c.d)<480})
   gl.setViewport(x,y,vw,vh);gl.setScissor(x,y,vw,vh);gl.render(scene,cam)
  })
 }
 return {open,draw}
}
