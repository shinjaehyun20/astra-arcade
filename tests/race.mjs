import test from 'node:test'
import assert from 'node:assert/strict'
import {cars,routes,initial,startRace,stats,tick,rank,reward,purchase,timer} from '../apex/src/race.js'
const step=1/120
function drive(r,control){
 while(!r.over&&r.elapsed<200){
  const input=r.list.slice(0,r.count).map(control)
  tick(r,step,input)
 }
 assert(r.over)
}
const auto=c=>({gas:true,turn:Math.abs(c.x)<1?0:-Math.sign(c.x)})
for(const t of routes)for(let id=0;id<cars.length;id++){
 test(t.name+' / '+cars[id].name,()=>{
  const p=initial();p.map=t.id;p.owned[id]=true;p.choice[0]=id
  const r=startRace(p,1),c=r.list[0]
  assert.equal(reward(r,p),0)
  drive(r,auto)
  assert.equal(c.d,t.total)
  assert(c.finish>t.total/c.max&&rank(r,c)>=1&&rank(r,c)<=5)
  assert(reward(r,p)>=400)
  assert.equal(reward(r,p),0)
  assert.equal(p.best[t.id],c.finish)
 })
}
test('Independent 2P input, collision and timeout',()=>{
 const p=initial(),r=startRace(p,2),[a,b]=r.list
 for(let i=0;i<480;i++)tick(r,step,[{gas:true,turn:-1},{gas:false,turn:1}])
 assert(a.hit>0||a.x<-5)
 assert.equal(b.d,0)
 drive(r,c=>c===a?auto(c):{gas:false,turn:0})
 assert(a.finish&&!b.finish)
 assert(r.elapsed-a.finish>24.99)
 assert(reward(r,p)<=650)
})
test('Braking, speed cap and better time with steering',()=>{
 const p=initial(),r=startRace(p,1),c=r.list[0]
 for(let j=0;j<300;j++)tick(r,step,[auto(c)])
 const v=c.v
 for(let j=0;j<60;j++)tick(r,step,[{brake:true,turn:0}])
 assert(c.v<v&&c.v>=0)
 drive(r,auto)
 const straight=startRace(p,1)
 drive(straight,()=>({gas:true,turn:0}))
 assert(r.elapsed<straight.elapsed)
})
test('Balance, unlock and upgrades',()=>{
 const p=initial()
 assert.equal(purchase(p,2,-1),false)
 p.pts=900
 assert(purchase(p,2,-1));assert.equal(p.pts,0);assert(p.owned[2])
 p.pts=3000
 assert(!purchase(p,2,-1))
 for(let j=0;j<3;j++){
  const before=stats(2,p)[j]
  assert(purchase(p,2,j));assert(stats(2,p)[j]>before)
 }
 assert.equal(p.pts,2400)
 assert.equal(timer(124.5),'2:04.50')
})
