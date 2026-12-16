import test from 'node:test'
import assert from 'node:assert/strict'
import {routes} from '../apex/src/race.js'
globalThis.document={querySelector:()=>({getContext:()=>({})})}
const {games}=await import('../src/catalog.js')
const {chart}=await import('../src/beat.js')
const key=(x=0,y=0,press=[],hold=press)=>({x,y,tap:Array.from({length:8},(_,i)=>press.includes(i)),held:Array.from({length:8},(_,i)=>hold.includes(i))})
function session(id,n=2,v=0,ids=[0,1]){
 let g={id,n,v,ids,demo:id===4,finish:(scores,label,winner)=>g.end={scores,label,winner}}
 const engine=games[id].create(g)
 g.demo=false
 return [g,(a=key(),b=key(),dt=1/60)=>{if(!g.end)engine.step(dt,[a,b]);g.fx=[]}]
}
test('four unique tracks and aligned environments',()=>assert.deepEqual(routes.map(r=>r.name),['서울 한강','강원 산길','에이펙스 서킷','스위스 알프스']))
for(let v=0;v<3;v++)test('complete chart, second player misses '+v,()=>{
 const notes=chart(v),[g,step]=session(0,2,v)
 for(let f=0;f<7500&&!g.end;f++){
  const due=notes.filter(o=>o.t>g.t&&o.t<=g.t+1/120)
  step(key(0,0,due.map(n=>4+n.lane)),key(),1/120)
 }
 assert(g.end);assert.equal(g.p[0].max,notes.length);assert.equal(g.end.scores[1],0)
})
for(const id of [1,2])for(let n of [1,2])test(games[id].name+' full campaign '+n+'P',()=>{
 const [g,step]=session(id,n,0,id===2?[0,1]:[2,1])
 const closest=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)*2
 for(let f=0;f<18000&&!g.end;f++){
  const input=g.heroes.map(h=>{
   const t=g.field.slice().sort((a,b)=>closest(a,h)-closest(b,h))[0]
   if(!t)return key(1,0,[4])
   const dx=t.x-h.x,dy=t.y-h.y
   return key(Math.abs(dx)>(h.id===3?445:86)?Math.sign(dx):0,Math.abs(dy)>9?Math.sign(dy):0,[],h.power>=60&&Math.abs(dx)<230?[7]:[4])
  })
  step(...input)
 }
 assert(g.end,JSON.stringify(g.heroes));assert.equal(g.room,id===1?3:4);assert(!g.field.length,g.end.label)
 if(id===2)assert.equal(g.loot.length,4)
})
test('zero impact independent input, specials and first to two',()=>{
 const [g,step]=session(5)
 for(let i=0;i<4000&&!g.end;i++)step(key(1,0,[],g.heroes[0].power>=60?[7]:[4]))
 assert.deepEqual(g.wins,[2,0]);assert(g.end.scores[0]>g.end.scores[1])
})
for(let v of [0,1,2])test('real ball physics to five '+v,()=>{
 const [g,step]=session(7,2,v)
 for(let f=0;f<16000&&!g.end;f++){
  const a=g.p[0],b=g.b,own=b.owner===0
  const x=own?1:Math.sign(b.x-a.x-30)
  step(key(x,0,[],own&&a.x<790?[]:[4]))
 }
 assert(g.end,JSON.stringify(g.b));assert.equal(Math.max(...g.score),5)
})
for(let [n,v] of [[1,0],[2,0],[2,1]])test('orbital ore, swarm, hold objective '+n+'/'+v,()=>{
 const [g,step]=session(4,n,v)
 const p=g.sides[0]
 step(key(0,0,[6]));assert.equal(g.nodes[0].build,2);assert(p.ore<31)
 step(key(0,0,[1]));assert.notEqual(p.cursor,0)
 step(key(0,0,[4]));assert(g.units.length>20)
 for(let f=0;f<190;f++)step()
 assert.equal(g.nodes[p.cursor].o,0)
 // Fixture isolates the 12-second win rule from variable CPU choices.
 for(const a of g.nodes.slice(0,6)){a.o=0;a.pop=99}
 for(let f=0;f<735;f++)step()
 assert(g.end?.label.includes('장악'));if(v)assert.equal(g.end.winner,0)
})

const {neon}=await import('../src/neon.js')
for(let v of [0,1])for(let n of [1,2])test('neon time / duel and split state '+v+' / '+n,()=>{
 const g={n,v,finish:scores=>g.end=scores}
 const world=neon(g,orbit=>{assert.equal(orbit,!!v);return {}})
 for(let i=0;i<6100&&!g.end;i++){world.step(1/60,[key(0,0,[4]),key()]);g.fx=[]}
 assert(g.end);assert(g.end[0]>0);assert.equal(g.end.length,n)
 if(n===2)assert.equal(g.units[1].hp,0)
})
