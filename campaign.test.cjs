// Exercise the shipped JS rules with the real Wasm physics, without a browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const files=['display.js','campaign.js','combat.js'].map(f=>fs.readFileSync(f,'utf8'))
const [ui,campaign,combat]=files
const binary=fs.readFileSync('game.wasm').toString('base64')
const storage=new Map()
vm.runInNewContext([
 ui.slice(0,ui.indexOf('const $=')),
 ui.slice(ui.indexOf('const colors='),ui.indexOf('const buttons=')),
 campaign.slice(0,campaign.indexOf('const panel=')),combat,
 `let terrainDirty=false,dirty=false,losses=[],bursts=[]
 const sound={cue(){},fire(){},hit(){}}
 const clearFlight=()=>{bursts=[]},recordDamage=()=>{}
 function trackFlight(id){
  const n=id===1?5:1
  for(let j=0;j<n;j++){
   const k=n===5?1018+j*5:968
   if(s[k+4]===2&&s[k]>=0&&s[k]<960&&!bursts.some(b=>b.j===j))bursts.push({x:s[k],y:s[k+1],j})
  }
 }
 function restart(){
  seats().forEach(syncPlayer)
  e.ridge_start(...args,1,count())
  newField()
  bursts=[]
 }
 localStorage.setItem(saveKey(),JSON.stringify([325,55,7,2]))
 load()
 const p=profile(0)
 assert.equal(p.kit,7)
 assert.equal(p.lifetime,325)
 p.ammo[7]=1
 p.xp=310;syncPlayer(0)
 assert.equal(p.kit,6)
 gain(p,15)
 assert.equal(p.ammo[7],1)
 p.lifetime=499
 gain(p,1)
 assert.equal(p.ammo[7],5)
 gain(p,300)
 assert.equal(p.ammo[7],8)
 p.name='PILOT';save()
 load()
 assert.equal(profile(0).name,'PILOT')
 for(let id=0;id<12;id++){
  const tank=profile(0)
  tank.xp=800;gain(tank,0);tank.kit=id
  restart()
  const ammo=tank.ammo[id]
  launch()
  assert.equal(tank.ammo[id],ammo-(id?1:0))
  s[968]=pos(1);s[969]=s[961]-6;s[971]=1
  for(let n=0;s[972]===1&&n<2000;n++)combatTick()
  assert.equal(s[972],2)
  if(id===10)assert.equal(bombs.length,6)
  if(id===8)assert.equal(fires[0].left,2)
  if(id===9)assert.ok(bolts.length)
  if(id!==1)assert.ok(hp(1)<100,'hit '+id)
  const before=tank.lifetime
  resolveShot()
  if(hp(1)<100)assert.ok(tank.lifetime>=before+15)
  else assert.equal(tank.lifetime,before)
  assert.ok([0,3].includes(s[972]))
 }
 // A full damage-to-demotion cycle must preserve ammo and award positive XP once.
 const victim=profile(1)
 victim.xp=325;gain(victim,0);victim.kit=7;victim.ammo[7]=2
 victim.ammo[6]=0
 restart()
 const attacker=profile(0)
 attacker.kit=0;syncPlayer(0)
 const earned=attacker.lifetime
 launch()
 s[968]=pos(1);s[969]=s[961]-6;s[971]=1
 combatTick();resolveShot()
 assert.equal(victim.xp,303)
 assert.equal(victim.kit,5)
 assert.equal(victim.ammo[7],2)
 assert.equal(attacker.lifetime,earned+20)
 gain(victim,22)
 assert.equal(victim.ammo[7],2)
 restart()
 // A clean miss at the supply boundary counts for accuracy only.
 attacker.lifetime=999
 const xp=attacker.xp,rounds=attacker.ammo.slice(),shots=attacker.shots
 launch()
 s[968]=-5
 combatTick();resolveShot()
 assert.equal(attacker.shots,shots+1)
 assert.equal(attacker.xp,xp)
 assert.equal(attacker.lifetime,999)
 assert.deepEqual(attacker.ammo,rounds)
 // Round once per target across the volley and award one hit bonus.
 restart();launch()
 const victimBefore=victim.xp,career=victim.lifetime
 damageAt(0,1,1)
 damageAt(0,1,2)
 s[972]=2
 resolveShot()
 assert.equal(victim.xp,victimBefore-1)
 assert.equal(victim.lifetime,career)
 assert.equal(attacker.lifetime,1014)
 restart()
 const crate=crates.find(q=>q.owner===0)
 s[1011]=crate.x
 collect(0);restart()
 assert.ok(!crates.some(q=>q.owner===0))
 const tank=profile(0)
 tank.kit=11;tank.ammo[11]=0;syncPlayer(0)
 assert.ok(tank.kit<11)
 rules='Unlimited';tank.kit=11;restart();launch()
 assert.equal(tank.ammo[11],0)
 rules='Limited';tank.lifetime=999;gain(tank,1)
 assert.equal(tank.ammo[11],0)
 `
].join('\n'),{assert,binary,atob,$:()=>({selectedIndex:1}),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
console.log('Campaign, migration, ammunition and combat checks passed')

// Run the actual worker entry point against a separate Wasm instance.
const worker={self:{postMessage:result=>{worker.result=result}}}
vm.runInNewContext(fs.readFileSync('aiming.js','utf8')+'\nbotThread()',worker)
const moduleBytes=new WebAssembly.Module(fs.readFileSync('game.wasm'))
const wasm=new WebAssembly.Instance(moduleBytes).exports
const ptr=wasm.blood_alloc(1145*8,8),scratch=wasm.blood_alloc(1145*8,8)
const state=new Float64Array(wasm.memory.buffer,ptr,1145)
for(const id of [0,1,6,10]){
 wasm.ridge_start(ptr,1145,2+id,2)
 state[966]=1;state[981]=id
 const copy=state.slice()
 worker.self.onmessage({data:{module:id===0?moduleBytes:null,state,id,error:2}})
 assert.deepEqual(state,copy)
 wasm.ridge_bot(ptr,1145,scratch,1145,2)
 assert.equal(worker.result.id,id)
 assert.equal(worker.result.angle,state[997])
 assert.equal(worker.result.power,state[998])
}
console.log('Worker aiming matches synchronous search')
