export const $=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)]
export const cv=$('#surface'), c=cv.getContext('2d'), images={}, PI=Math.PI, tau=2*PI
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),rnd=(a,b)=>a+Math.random()*(b-a),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const colors=['#49f4e3','#ff8766','#ffcf5d','#e6a3ff'],ink='#090c1b'
export function txt(str,x,y,size=24,color='white',align='center',font='Bar'){
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font='bold '+size+'px '+font+', "Malgun Gothic",sans-serif';c.fillText(str,x,y)
}
export function box(x,y,w,h,col,r=0){
 c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
}
export function bar(x,y,w,h,p,col){box(x,y,w,h,'#0009',3);box(x,y,clamp(p,0,1)*w,h,col,3)}
export function line(x,y,X,Y,col,w=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
}
export function circle(x,y,r,col,stroke=0,ry=r){
 c.beginPath();c.ellipse(x,y,Math.max(.01,r),Math.max(.01,ry),0,0,tau)
 if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
export function glow(x,y,r,col){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 box(x-r,y-r,r*2,r*2,g)
}
export function bg(id,dx=0,dy=0,w=1280,h=720){
 const im=images[id];if(im)c.drawImage(im,dx,dy,w,h)
}
export function sprite(id,pose,x,y,h,dir=1,hue=0,flash=false,tilt=0){
 let im=images['s'+id+'-'+pose];if(!im)return
 c.save();c.translate(x,y);c.scale(dir,1);c.rotate(tilt)
 if(flash)c.filter='brightness(3)';else if(hue)c.filter='hue-rotate('+hue+'deg)'
 const w=h*im.width/im.height;c.drawImage(im,-w*.5,-h,w,h);c.restore()
}
export function banner(a,b='',y=325){
 box(0,y-63,1280,133,'#090c1bd9');txt(a,640,y-14,49);txt(b,640,y+36,22,colors[0])
}
export const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('astra.1.'+k))??d}catch{return d}}
export const save=(k,v)=>{try{localStorage.setItem('astra.1.'+k,JSON.stringify(v))}catch{}}
export const audio={mute:load('mute',false),ctx:null,unlock(){
 if(!window.AudioContext)return
 this.ctx??=new AudioContext();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
},tone(f,d=.14,type='sine',v=.08,at=0,to=0){
 let a=this.ctx;if(!a||this.mute)return
 let o=a.createOscillator(),g=a.createGain(),t=Math.max(at,a.currentTime);o.type=type;o.frequency.value=f
 if(to){o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d)}
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.01)
}}
export function fx(i=0){audio.tone([380,165,690,66,870][i],i===3?.43:.17,i===3?'sawtooth':'triangle',.11,0,[650,50,1200,27,320][i])}
export function spark(g,x,y,col,n=14,force=220){
 g.fx??=[];for(let i=0;i<n;i++)g.fx.push({x,y,vx:rnd(-force,force),vy:rnd(-force,force),life:rnd(.12,.46),col})
}
export function particles(g,dt){
 if(!g.fx)return
 g.fx=g.fx.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=270*dt;return p.life>0})
 for(const p of g.fx)line(p.x,p.y,p.x-p.vx*.045,p.y-p.vy*.045,p.col,p.life*10)
}
