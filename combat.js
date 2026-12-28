// The Wasm module owns trajectory, ground contact, excavation and turn order.
// Resolve career rewards once per completed volley, including delayed damage.
let shot, bombs=[], fires=[], crates=[], deliveries=[], alerts=[], bolts=[]
const hp=j=>s[993+3*j]
const pos=j=>s[1011+j]
function notice(text,color='#ffe09a'){
 alerts.push({text,color,end:now+3000})
 dirty=true
}
function newField(){
 bombs=[];fires=[];crates=[];deliveries=[];alerts=[];bolts=[]
 stockField()
}
function stockField(){
 if(rules==='Unlimited')return
 for(const j of seats()){
  const epoch=Math.floor(profile(j).lifetime/100)
  if(!hp(j)||profile(j).cache===epoch||crates.some(q=>!q.salvage&&q.owner===j))continue
  const x=pos(j)+(pos(j)<480?65:-65)
  crates.push({x,owner:j,rare:epoch%3===order[j]%3})
 }
}
function consumeCache(q){
 if(!q.salvage)profile(q.owner).cache=Math.floor(profile(q.owner).lifetime/100)
}
function collect(j){
 crates=crates.filter(q=>{
  if(Math.abs(q.x-pos(j))>21)return true
  consumeCache(q)
  const p=profile(j)
  for(let i=1;i<=rankOf(p.xp);i++)p.ammo[i]=Math.min(caps[i],p.ammo[i]+(q.salvage?1:refill[i]))
  if(q.rare)p.rare++
  sound.cue('pickup',q.x)
  notice(p.name+(q.rare?' • Rare splash round':q.salvage?' • Salvage +1':' • Ammo cache'),colors[j])
  save()
  return false
 })
}
function launch(){
 const j=s[966],p=profile(j),id=p.kit
 if(s[972]||!available(p,id)||costs[id]>p.xp)return
 e.ridge_input(...args,0,0,1)
 if(s[972]!==1)return
 if(id&&rules!=='Unlimited')p.ammo[id]--
 shot={j,id,rare:p.rare>0&&rules!=='Unlimited',events:[],ticks:0,snapshot:[],axles:[]}
 if(shot.rare)p.rare--
 if(id===1)for(let k=1;k<5;k++)s[1022+5*k]=0
 clearFlight()
 losses=[]
 bombs=[];bolts=[]
 sound.fire(id,pos(j),shot.rare)
 save()
}
function damageAt(owner,j,amount,direct=false,burn=false){
 const lost=Math.min(hp(j),Math.max(0,amount))
 if(!lost)return
 s[993+3*j]-=lost
 shot.events.push({owner,j,lost,direct,burn,kill:!hp(j)})
}
function specialImpact(x,y,id,axles){
 const {j:owner}=shot
 const distance=j=>Math.hypot(pos(j)-x,axles[j]-5-y)
 const live=seats().filter(hp)
 if(id===8){
  shot.newFire={owner,x,left:2}
  fires.push(shot.newFire)
 }
 if(id===11){
  // Move through the normal collision and tread solver without spending fuel.
  const fuel=s[1017]
  s[972]=0
  for(const j of live.sort((a,b)=>distance(a)-distance(b))){
   if(distance(j)>165)continue
   s[966]=j;s[1017]=24
   for(let k=0;k<24;k++)e.ridge_move(...args,Math.sign(x-pos(j)))
  }
  s[966]=owner;s[1017]=fuel;s[972]=2
 }
 if(id===9){
  let a=x,b=y
  for(let n=0;n<3&&live.length;n++){
   const d=j=>Math.hypot(pos(j)-a,axles[j]-5-b)
   const j=live.sort((l,r)=>d(l)-d(r)).shift()
   if(d(j)>(n?200:78))break
   bolts.push([a,b,pos(j),s[960+j]-5])
   damageAt(owner,j,[70,40,22][n],!n&&d(j)<=16)
   a=pos(j);b=s[960+j]-5
  }
 }else for(const j of live){
  const d=distance(j)
  const amount=id===8?Math.min(50,78-d):id===10?Math.min(21,(49-d)*.61):Math.min(88,111-d*.75)
  damageAt(owner,j,amount,d<=16)
 }
}
function extras(x,y){
 const p=profile(shot.j)
 if(shot.rare&&!shot.detonated)for(const j of seats())if(Math.hypot(pos(j)-x,s[960+j]-y)<75)damageAt(shot.j,j,8)
 shot.detonated=true
 crates=crates.filter(q=>{
  if(Math.hypot(q.x-x,q.surface-y)>42)return true
  consumeCache(q)
  if(q.owner!==shot.j){
   for(let i=1;i<=rankOf(p.xp);i++)p.ammo[i]=Math.min(caps[i],p.ammo[i]+1)
   if(q.rare)p.rare++
   sound.cue('pickup',q.x)
   notice(p.name+' • Supply stolen',colors[shot.j])
  }
  return false
 })
}
function blastStep(){
 const {id,j}=shot
 const before=shot.snapshot,axles=shot.axles
 for(let i=0;i<count();i++){before[i]=hp(i);axles[i]=s[960+i]}
 // Use Quake's small excavation for bomblets and Nova's for Blackstar.
 s[980+j]=id===10?5:id===11?7:0
 e.ridge_tick(...args)
 s[980+j]=id
 if(s[972]!==2||s[968]<0||s[968]>=960)return
 s.fill(0,1049,1067)
 for(const i of seats())s[993+i*3]=before[i]
 specialImpact(s[968],s[969],id,axles)
 for(const i of seats()){
  const k=1049+3*i
  s[k]=before[i]-hp(i);s[k+1]=s[968]-pos(i);s[k+2]=s[969]-axles[i]+5
 }
}
function combatTick(){
 const {id,j}=shot
 const firstEvent=shot.events.length
 shot.ticks++
 // Release one Scatter tube every 33 ms. A close hit must not end the volley early.
 if(id===1&&shot.ticks<=32&&shot.ticks%8===0){
  s[1022+5*(shot.ticks/8)]=1
 }
 if(id===10&&!bombs.length&&s[971]>=0){
  sound.cue('split',s[968])
  bombs=Array.from({length:6},(_,n)=>[s[968],s[969],s[970]*.78+(n-2.5)*39,8+n*8,1])
 }
 for(const q of crates)q.surface=s[q.x]
 if(bombs.length){
  for(const [n,b] of bombs.entries()){
   if(b[4]!==1)continue
   s.set(b,968)
   blastStep()
   b.splice(0,5,...s.slice(968,973))
   if(b[4]===2&&b[0]>=0&&b[0]<960){
    bursts.push({x:b[0],y:b[1],id,j:n,start:now})
    recordDamage(0,b[0],b[1],id)
    extras(b[0],b[1])
    sound.hit(id,b[0]);terrainDirty=true
   }
  }
  s.set(bombs.find(b=>b[4]===1)||bombs[2],968)
 }else{
  const start=bursts.length
  if(id>=8)blastStep()
  else e.ridge_tick(...args)
  if(id===1&&shot.ticks<32)s[972]=1
  trackFlight(id)
  for(const b of bursts.slice(start)){
   if(id<8)for(const i of seats()){
    const k=1049+3*(b.j*6+i)
    if(s[k])shot.events.push({owner:j,j:i,lost:s[k],direct:id!==5&&Math.hypot(s[k+1],s[k+2])<=16,kill:!hp(i)})
   }
   extras(b.x,b.y)
  }
 }
 // Ignore legacy XP and fallback choices. Campaign owns the two balances.
 for(const i of seats()){
  s[974+i]=profile(i).xp;s[980+i]=profile(i).kit
 }
 if(s[972]===2){
  for(const f of fires){
   if(f===shot.newFire)continue
   for(const i of seats())if(Math.abs(pos(i)-f.x)<=62)damageAt(f.owner,i,12,false,true)
   f.left--
  }
  fires=fires.filter(f=>f.left)
 }
 for(let k=firstEvent;k<shot.events.length;k++){
  const event=shot.events[k]
  if(event.kill)sound.cue('kill',pos(event.j))
  else if(event.direct)sound.cue('direct',pos(event.j))
 }
}
function resolveShot(){
 const {j:actor,events}=shot
 const earned=seats().map(i=>i===actor?10:0)
 const self=seats().map(()=>0),enemy=self.slice(),hits=new Set(),kills=new Set()
 profile(actor).shots++
 for(const {owner,j,lost,direct,kill} of events){
  if(owner===j)self[j]+=lost
  else{
   enemy[j]+=lost
   const key=owner+'-'+j
   if(!hits.has(key))earned[owner]+=15
   hits.add(key)
   if(kill&&!kills.has(j)){profile(owner).kills++;earned[owner]+=20}
  }
  if(kill&&!kills.has(j)){
   if(rules!=='Unlimited')crates.push({x:pos(j),owner:j,salvage:true})
   kills.add(j)
  }
 }
 if(events.some(v=>v.owner===actor&&v.j!==actor&&!v.burn))profile(actor).hits++
 if(events.some(v=>v.owner===actor&&v.j!==actor&&v.direct))earned[actor]+=5
 e.ridge_tick(...args)
 if(s[972]===3&&hp(s[966])){profile(s[966]).wins++;earned[s[966]]+=25}
 losses=[]
 for(const i of seats()){
  const p=profile(i),old=rankOf(p.xp)
  losses[i]=Math.min(p.xp,Math.ceil(self[i]/10)+Math.ceil(enemy[i]/5))
  p.xp=Math.max(0,p.xp-losses[i])
  const oldAmmo=p.ammo.slice()
  const packs=gain(p,earned[i])
  const rank=rankOf(p.xp)
  const lostWeapon=p.kit>rank?p.kit:old
  if(rank!==old)sound.cue(rank<old?'rankDown':'rankUp')
  if(rank<old)notice(p.name+' • RANK DOWN − '+weapons[lostWeapon]+' • '+(costs[lostWeapon]-p.xp)+' XP to recover','#ff977d')
  if(rank>old)notice(p.name+' • '+ranks[rank]+' • '+weapons[rank],colors[i])
  if(Math.floor((p.lifetime-earned[i])/1000)<Math.floor(p.lifetime/1000))notice(p.name+' • Armor '+Math.floor(p.lifetime/1000),colors[i])
  if(packs&&rules==='Progression'){
   const rounds=p.ammo.reduce((sum,n,k)=>sum+n-oldAmmo[k],0)
   deliveries.push({i,start:now,packs,rounds})
  }
  if(i===actor&&p.kit&&!available(p,p.kit))sound.cue('empty')
  syncPlayer(i)
 }
 if(!s[972])stockField()
 else if(s[972]===3)sound.cue(hp(s[966])?'win':'draw')
 save()
 dirty=true
}
