// Persistent careers are indexed by profile, never by the active turn.
const ranks=['Recruit','Private','Corporal','Sergeant','Lieutenant','Captain','Major','Commander','Colonel','General','Warlord','Legend']
const initial=[0,8,7,6,5,4,4,3,3,3,2,2]
const refill=[0,5,4,3,3,2,2,2,2,1,1,1]
const caps=[0,25,20,15,15,12,10,8,8,6,5,4]
const defaults=['Jade','Rust','Gold','Iris','Azure','Rose']
const palette=['#73f8e1','#ff966f','#ffe266','#c9a4ff','#74bbff','#ff86bd']
const rankOf=xp=>costs.findLastIndex(cost=>cost<=xp)
const seats=()=>Array.from({length:count()},(_,i)=>i)
let roster,order,rules
const profile=j=>roster[order[j]]
const campaignKey=()=>saveKey().replace('v2','v3')
const fresh=i=>({name:defaults[i].toUpperCase(),color:palette[i],hull:i,xp:0,kit:0,wins:0,
 lifetime:0,highest:0,ammo:initial.map(()=>0),shots:0,hits:0,kills:0,rare:0})
function gain(p,amount){
 const old=p.lifetime
 p.lifetime+=amount
 p.xp=Math.max(0,p.xp+amount)
 const rank=rankOf(p.xp)
 for(let i=p.highest+1;i<=rank;i++)p.ammo[i]=initial[i]
 p.highest=Math.max(p.highest,rank)
 let packs=0
 for(let n=Math.floor(old/100)+1;n<=Math.floor(p.lifetime/100);n++)packs+=n%5?1:2
 if(packs&&rules==='Progression')for(let i=1;i<=rank;i++)p.ammo[i]=Math.min(caps[i],p.ammo[i]+packs*refill[i])
 return packs
}
function importScores(data){
 return defaults.map((_,i)=>{
  const p=fresh(i)
  p.xp=p.lifetime=data[i]
  gain(p,0)
  p.kit=costs[data[i+6]]<=p.xp?data[i+6]:0
  p.wins=data[i+12]
  return p
 })
}
function readCampaign(key){
 try{
  const d=JSON.parse(localStorage.getItem(key))
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  if(d?.roster?.length===6&&d.order.length===6&&new Set(d.order).size===6&&
   d.order.every(i=>valid(i)&&i<6)&&['Progression','Limited','Unlimited'].includes(d.rules)&&
   d.roster.every(p=>typeof p.name==='string'&&p.name.length<=12&&/^#[a-f0-9]{6}$/i.test(p.color)&&
    [p.hull,p.xp,p.lifetime,p.kit,p.highest,p.shots,p.hits,p.wins,p.kills,p.rare].every(valid)&&
    p.hull<6&&p.kit<12&&p.highest<12&&p.ammo.length===12&&p.ammo.every((n,i)=>valid(n)&&n<=caps[i])))return d
 }catch{}
}
function save(key=campaignKey()){
 try{localStorage.setItem(key,JSON.stringify({order,roster,rules}));return true}
 catch{return false}
}
function load(){
 const d=readCampaign(campaignKey())
 roster=d?.roster||importScores(readScores(saveKey())||readScores(saveKey().replace('v2','v1'))||Array(18).fill(0))
 order=d?.order||defaults.map((_,i)=>i)
 rules=d?.rules||'Progression'
 s.fill(0)
 starter=0
 restart()
}
const available=(p,id)=>!id||rules==='Unlimited'||p.ammo[id]>0
function syncPlayer(j){
 const p=profile(j)
 if(costs[p.kit]>p.xp||!available(p,p.kit)){
  p.kit=rankOf(p.xp)
  while(!available(p,p.kit))p.kit--
 }
 names[j]=p.name
 colors[j]=p.color
 s[974+j]=p.xp
 s[980+j]=p.kit
}
function equip(id){
 const j=s[966],p=profile(j)
 if(s[972]||handoff||p.xp<costs[id]||!available(p,id))return
 if(!bot()&&p.kit!==id)sound.cue('equip')
 p.kit=id
 syncPlayer(j)
 save()
}
const panel=$('panel')
function optionList(values,value,aria){
 const el=document.createElement('select')
 el.setAttribute('aria-label',aria)
 values.forEach((v,i)=>el.add(new Option(v,i)))
 el.selectedIndex=value
 return el
}
function showScores(message){
 $('title').textContent=$('mode').selectedIndex?'Local crews':'Solo crew'
 $('rows').replaceChildren()
 $('rules').value=rules
 for(const j of seats()){
  const p=profile(j),row=document.createElement('article')
  const pick=optionList(roster.map(q=>q.name),order[j],'Profile '+(j+1))
  pick.disabled=!$('mode').selectedIndex
  pick.onchange=()=>{
   const other=order.indexOf(pick.selectedIndex)
   ;[order[j],order[other]]=[order[other],order[j]]
   starter=0;s[972]=0;restart()
   showScores(save()?'Seats swapped. New map ready.':'Seats swapped for this session.')
  }
  const input=document.createElement('input')
  input.value=p.name;input.maxLength=12;input.setAttribute('aria-label','Callsign '+(j+1))
  const paint=document.createElement('input')
  paint.type='color';paint.value=p.color;paint.title='Team color'
  const hull=optionList(defaults.map(n=>n+' hull'),p.hull,'Tank '+(j+1))
  const update=()=>{
   p.name=input.value.trim()||defaults[order[j]]
   input.value=p.name
   p.color=paint.value;p.hull=hull.selectedIndex
   syncPlayer(j);dirty=true
   for(const select of $('rows').querySelectorAll('article > select:first-of-type'))select.options[order[j]].textContent=p.name
   $('message').textContent=save()?'Crew saved.':'Changes available this session only.'
  }
  input.onchange=paint.onchange=hull.onchange=update
  const stats=document.createElement('p')
  stats.textContent=ranks[rankOf(p.xp)]+' · '+p.xp+' XP · '+weapons[p.kit]+' · '+p.wins+' wins · '+p.kills+' KOs · '+p.hits+'/'+p.shots+' hits ('+Math.round(100*p.hits/Math.max(1,p.shots))+'%) · '+p.lifetime+' earned · Armor '+Math.floor(p.lifetime/1000)+' · Camo '+Math.floor(p.lifetime/2500)+' · Prestige '+Math.floor(p.lifetime/5000)+
   (p.kills?' · First blood':'')+(p.wins>=10?' · Veteran':'')+(p.shots>=10&&p.hits>=p.shots*.7?' · Sharpshooter':'')
  row.append(!j||$('mode').selectedIndex?'P'+(j+1):'CPU',pick,input,paint,hull,stats)
  $('rows').append(row)
 }
 $('message').textContent=message
 $('restoreScores').disabled=!(readCampaign(checkpoint())||readScores(legacyCheckpoint()))
}
$('scores').onclick=()=>{
 stopDrive()
 showScores('Rename or recolor any crew. Swapping profiles or changing rules starts a new map.')
 panel.showModal()
}
$('closeScores').onclick=()=>panel.close()
$('storeScores').onclick=()=>showScores(save(checkpoint())?'Checkpoint saved.':'Browser storage unavailable.')
function changeScores(reset){
 const data=readCampaign(checkpoint()),old=readScores(legacyCheckpoint())
 if(!reset&&!data&&!old)return
 if(!confirm((reset?'Clear active careers':'Restore active careers and seats')+' and start a new map?'))return
 if(!reset&&data){
  const active=data.order.slice(0,count())
  order=active.concat(order.filter(i=>!active.includes(i)))
  rules=data.rules
 }
 for(const j of seats()){
  const i=order[j],{name,color,hull}=profile(j)
  roster[i]=reset?{...fresh(i),name,color,hull}:data?data.roster[i]:importScores(old)[j]
 }
 starter=0;s[972]=0;restart()
 showScores(save()?'Updated.':'Updated for this session only.')
}
$('clearScores').onclick=()=>changeScores(true)
$('restoreScores').onclick=()=>changeScores(false)
$('rules').onchange=()=>{
 rules=$('rules').value
 restart()
 showScores(save()?'New match ready.':'Session only.')
}
