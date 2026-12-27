const e=new WebAssembly.Instance(new WebAssembly.Module(require('fs').readFileSync('game.wasm'))).exports
const ptr=e.blood_alloc(1145*8,8),s=new Float64Array(e.memory.buffer,ptr,1145)
const assert=require('node:assert/strict')
const scratch=e.blood_alloc(1145*8,8)
function shoot(){
 e.ridge_input(ptr,1145,0,0,1)
 assert.equal(s[972],1)
 for(let i=0;i<2000&&s[972]===1;i++)e.ridge_tick(ptr,1145)
 assert.equal(s[972],2)
 e.ridge_tick(ptr,1145)
}
for(let seed=1;seed<=20;seed++){
 e.ridge_start(ptr,1145,seed,2)
 let terrain=s.slice(0,960)
 for(let turn=0;turn<20&&s[972]!==3;turn++){
  assert.equal(s[966],turn%2)
  if(s[966])e.ridge_bot(ptr,1145,scratch,1145,0)
  shoot()
 }
 assert.equal(s[972],3)
 assert.ok(!s[993]||!s[996])
 assert.ok(terrain.some((y,x)=>s[x]>y))
}
console.log('20 battles passed')
s.fill(0)
e.ridge_start(ptr,1145,3,2)
e.ridge_equip(ptr,1145,1)
assert.equal(s[980],0)
shoot()
assert.deepEqual([...s.slice(974,976)],[10,0])
for(let id=0;id<8;id++){
 s[974]=e.ridge_cost(id)
 e.ridge_start(ptr,1145,3,2)
 e.ridge_equip(ptr,1145,id)
 assert.equal(s[980],id)
 e.ridge_input(ptr,1145,0,0,1)
 const vx=s[970]
 const vy=s[971];s[993]=40
 e.ridge_tick(ptr,1145)
 assert.equal(s[970]===vx,id===2)
 assert.ok(Math.abs(s[971]-vy-(id===6?125:200)/240)<1e-8)
 s[968]=853;s[969]=s[853]-9
 if(id===1){
  for(let j=0;j<5;j++){
   const slot=1018+j*5
   s[slot]=j===2?853:-20
   s[slot+1]=s[969]
  }
 }
 e.ridge_tick(ptr,1145)
 assert.equal(s[996],100-[65,24,65,95,50,40,75,85][id])
 assert.equal(s[993],id===4?65:40)
 e.ridge_tick(ptr,1145)
 assert.equal(s[974],e.ridge_cost(id)+25)
 assert.equal(s[977],0)
}
console.log('Weapon and XP checks passed')
for(let n=2;n<=6;n++){
 s.fill(0)
 e.ridge_start(ptr,1145,4,n)
 for(let j=0;j<n;j++){
  assert.equal(s[966],j)
  const dir=s[986+j]
  e.ridge_flip(ptr,1145)
  assert.equal(s[986+j],-dir)
  s[972]=2
  e.ridge_tick(ptr,1145)
 }
 assert.equal(s[966],0)
 for(let j=1;j<n-1;j++)s[993+3*j]=0
 s[972]=2
 e.ridge_tick(ptr,1145)
 assert.equal(s[966],n-1)
 s[993]=0;s[972]=2
 e.ridge_tick(ptr,1145)
 assert.equal(s[972],3)
 assert.equal(s[974+n-1],45)
}
console.log('Turn, direction, elimination and winner checks passed')
s.fill(0)
e.ridge_start(ptr,1145,4,6)
const move=d=>e.ridge_move(ptr,1145,d)
move(-1)
assert.equal(s[1011],105)
move(1)
assert.equal(s[1011],106)
for(let i=0;i<100;i++)move(1)
assert.equal(s[1011],194)
assert.equal(s[1017],0)
shoot()
assert.equal(s[1017],90)
for(let i=0;i<100;i++)move(-1)
assert.equal(s[1012],240)
e.ridge_input(ptr,1145,0,0,1)
const incline=Math.atan(s[1140])
assert.ok(Math.abs(s[968]-240-9.5*Math.sin(incline)-29*Math.cos(Math.PI/4))<.001)
assert.ok(Math.abs(s[969]-s[961]+9.5*Math.cos(incline)+29*Math.sin(Math.PI/4))<.001)
move(1)
assert.equal(s[1012],240)
e.ridge_start(ptr,1145,3,2)
for(let i=0;i<100;i++)move(-1)
assert.equal(s[1011],23)
console.log('Driving, fuel, collision and launch checks passed')

// Force a stationary impact at a tank's center.
function hit(seat){
 s[968]=s[1011+seat]
 s[969]=s[s[968]]-9
 s[970]=s[971]=0
 s[972]=1
 e.ridge_tick(ptr,1145)
 assert.equal(s[972],2)
}
for(const [hp,xp,expected] of [[100,33,20],[100,32,19],[6,20,18],[0.2,3,2],[100,4,0],[100,0,0]]){
 s.fill(0)
 e.ridge_start(ptr,1145,2,2)
 s[996]=hp;s[975]=xp;s[981]=xp>=20?1:0
 hit(1)
 assert.equal(s[975],expected)
 assert.equal(s[981],expected>=20?1:0)
 e.ridge_tick(ptr,1145)
 assert.equal(s[975],expected)
 assert.equal(s[974],hp<=65?50:25)
}
s.fill(0)
e.ridge_start(ptr,1145,2,6)
s[974]=200;s[980]=5
s[975]=s[976]=100
hit(1)
assert.equal(s[974],230)
assert.equal(s[975],92)
assert.equal(s[976],97)
s.fill(0)
e.ridge_start(ptr,1145,2,2)
s[974]=100
hit(0)
assert.equal(s[974],100)
console.log('XP penalties, splash, weapon thresholds and self-damage passed')
for(const seat of [0,1]){
 s.fill(0)
 e.ridge_start(ptr,1145,2,2)
 s[966]=seat;s[974+seat]=20
 e.ridge_equip(ptr,1145,1)
 e.ridge_input(ptr,1145,0,-25,1)
 const slots=[1018,1023,1028,1033,1038]
 assert.equal(new Set(slots.map(k=>s[k+2])).size,5)
 let partial=false
 for(let t=0;t<2000&&s[972]===1;t++){
  e.ridge_tick(ptr,1145)
  const flying=slots.filter(k=>s[k+4]===1).length
  if(flying&&flying<5)partial=true
  assert.equal(s[972],flying?1:2)
  assert.equal(s[966],seat)
 }
 assert.ok(partial)
 assert.equal(s[972],2)
 assert.ok(slots.every(k=>s[k+4]===2))
 e.ridge_tick(ptr,1145)
 assert.equal(s[966],1-seat)
}
s.fill(0)
e.ridge_start(ptr,1145,4,2)
s[974]=20;s[975]=100;s[980]=1
e.ridge_input(ptr,1145,0,0,1)
for(let k=1018;k<1043;k+=5){
 s[k]=853;s[k+1]=s[853]-9;s[k+2]=s[k+3]=0
}
e.ridge_tick(ptr,1145)
assert.equal(s[972],2)
assert.equal(s[974],35)
assert.equal(s[975],100-Math.ceil((100-s[996])/5))
console.log('Volley timing and XP checks passed')
const volleyLoss=[0,1,2,3,4].reduce((sum,j)=>sum+s[1049+18*j+3],0)
assert.ok(Math.abs(volleyLoss-(100-s[996]))<1e-8)
s.fill(0)
e.ridge_start(ptr,1145,3,2)
assert.ok(s.slice(1049,1139).every(x=>x===0))
const original=s[853]
s[968]=847;s[969]=original-20;s[972]=1
e.ridge_tick(ptr,1145)
assert.deepEqual([...s.slice(1052,1055)],[65,-6,-11])
assert.ok(s[853]>original)
e.ridge_tick(ptr,1145)
e.ridge_input(ptr,1145,0,0,1)
assert.ok(s.slice(1049,1139).every(x=>x===0))
console.log('Impact positions, pre-crater heights and volley damage passed')

// Validate the rotated lower track tangent and both rounded ends against
// every terrain column in reach. Both directions use the same resting pose.
let checked=0
function checkSupport(j){
 const x=s[1011+j],z=s[960+j],m=s[1139+j]
 const scale=Math.hypot(1,m)
 let nearest=Infinity
 assert.ok(Number.isFinite(z)&&Math.abs(m)<=1)
 for(let offset=-22;offset<=22;offset++){
  const foot=Math.min(17/scale,Math.max(-17/scale,offset+4.5*m/scale))
  const radicand=4.5**2-(offset-foot)**2
  if(radicand<0)continue
  const gap=s[x+offset]-(z+foot*m+Math.sqrt(radicand))
  nearest=Math.min(nearest,gap)
 }
 assert.ok(Math.abs(nearest)<1e-6,'track must contact soil without penetration')
 checked++
}
for(let n=2;n<=6;n++)for(let seed=0;seed<12;seed++){
 s.fill(0)
 e.ridge_start(ptr,1145,seed,n)
 for(let j=0;j<n;j++){
  s[966]=j;s[1017]=90
  for(let step=0;step<90;step++){
   const h=s[960+j],a=Math.atan(s[1139+j])
   move((seed+j)%2?1:-1)
   checkSupport(j)
   assert.ok(Math.abs(s[960+j]-h)<1.5)
   assert.ok(Math.abs(Math.atan(s[1139+j])-a)<.065)
  }
  const old=[s[960+j],s[1139+j]]
  e.ridge_flip(ptr,1145)
  assert.deepEqual([s[960+j],s[1139+j]],old)
 }
}
for(const weapon of [0,1,3,7]){
 s.fill(0);e.ridge_start(ptr,1145,3,2)
 s[974]=320;s[980]=weapon
 const x=143
 s[968]=x;s[969]=s[x]+1;s[972]=1
 if(weapon===1)for(let k=1018;k<1043;k+=5){
  s[k]=x+(k-1028)*2;s[k+1]=s[s[k]]+4;s[k+4]=1
 }
 for(let t=0;s[972]===1&&t<400;t++)e.ridge_tick(ptr,1145)
 assert.equal(s[972],2)
 s[972]=0
 for(let step=0;step<90;step++){
  move(1)
  checkSupport(0)
 }
}
console.log(checked+' support checks passed on slopes and crater rims')
