const e=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(binary),c=>c.charCodeAt(0)))).exports
const ptr=e.blood_alloc(1145*8,8), scratch=e.blood_alloc(1145*8,8)
const s=new Float64Array(e.memory.buffer,ptr,1145), args=[ptr,1145]
const $=id=>document.getElementById(id), c=document.querySelector('canvas').getContext('2d')
c.scale(3,3)
function setView(on){
 use3D=on&&!!renderer
 dirty=true
 $('view').disabled=!renderer
 $('view').textContent=use3D?'2.5D ✓':'2D'
 $('view').title=renderer?'Toggle live models and pre-rendered sprites':'WebGL 2 unavailable'
}
$('view').onclick=()=>setView(!use3D)
const full=$('full')
full.onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{full.textContent='Use F11'}
 full.blur()
}
document.onfullscreenchange=()=>full.textContent=document.fullscreenElement?'Exit fullscreen':'⛶ Fullscreen'
function sprite(ctx,id,x,y,size){
 const tile=atlas.naturalWidth/4
 ctx.drawImage(atlas,id%4*tile,Math.floor(id/4)*tile,tile,tile,x-size/2,y-size/2,size,size)
}
let shotXP=[], losses=[]
let dirty=true
let zoom=1, muted=false, drive=0, step=0
engine.loop=true
engine.volume=.22
cannon.volume=.55
impact.volume=.6
function play(clip){
 if(muted)return
 clip.currentTime=0
 clip.play().catch(()=>{})
}
$('sound').onclick=()=>{
 muted=!muted
 for(const clip of [engine,cannon,impact])clip.muted=muted
 $('sound').textContent=muted?'Sound off':'Sound on'
}
function magnify(change){
 zoom=change===0?1:Math.max(1,Math.min(3,zoom+change*.25))
 $('zoom').textContent=Math.round(zoom*100)+'%'
 $('out').disabled=zoom===1
 $('in').disabled=zoom===3
}
magnify(0)
$('zoom').onclick=()=>magnify(0)
$('out').onclick=()=>magnify(-1)
$('in').onclick=()=>magnify(1)
c.canvas.addEventListener('wheel',ev=>{
 ev.preventDefault()
 magnify(-Math.sign(ev.deltaY))
},{passive:false})
function stopDrive(){
 drive=0;step=0;engine.pause()
}
function move(){
 const j=s[966],before=s[1017],grade=s[1139+j]
 e.ridge_move(...args,drive)
 if(s[1017]===before)stopDrive()
 else{
  wheelTravel[j]+=drive*Math.hypot(1,grade)
  if(Math.abs(Math.trunc(wheelTravel[j]))%3===0){
   const x=s[1011+j]-drive*14
   dust.push({x,y:s[x],v:-drive,start:now})
  }
  if(engine.paused)play(engine)
 }
}
window.addEventListener('blur',stopDrive)
window.onkeyup=ev=>{
 if((ev.code==='KeyA'&&drive<0)||(ev.code==='KeyD'&&drive>0))stopDrive()
}
const background=document.createElement('canvas')
background.width=2880;background.height=1560
const colors=['#73f8e1','#ff966f','#ffe266','#c9a4ff','#74bbff','#ff86bd'], names=['JADE','RUST','GOLD','IRIS','AZURE','ROSE']
let trail=[], last=Array.from({length:6},()=>[]), wait=0, planned=false, now=0, previous=0, ticks=0
const bot=()=>!$('mode').selectedIndex && s[966]===1
const weapons=['Shell','Scatter','Gyro','Hammer','Siphon','Quake','Comet','Nova']
const details=['65 max damage','5 rockets · 24 each','Ignores wind · 65 max','Close hit · 95 max','Drain 50% · 50 max','Ground wave · 40 max','Low gravity · 75 max','Huge blast · 85 max']
const costs=weapons.map((_,j)=>e.ridge_cost(j))
let handoff=false, starter=0
const count=()=>Math.max(2,$('mode').selectedIndex+1)
const saveKey=()=>'ember-ridge-v2-'+Number(!!$('mode').selectedIndex)
const wins=Array(6).fill(0)
const checkpoint=()=>saveKey()+'-checkpoint-'+count()
const scores=()=>[...s.slice(974,986),...wins]
function readScores(key){
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(!Array.isArray(data)||![4,12,18].includes(data.length)||
     !data.every(x=>Number.isSafeInteger(x)&&x>=0))return null
  if(data.length===4)return [...data.slice(0,2),0,0,0,0,...data.slice(2),0,0,0,0,...Array(6).fill(0)]
  return data.length===12?[...data,...Array(6).fill(0)]:data
 }catch{return null}
}
function applyScores(data,n){
 for(let j=0;j<n;j++){
  s[974+j]=data[j]
  s[980+j]=costs[data[j+6]]<=data[j]?data[j+6]:0
  wins[j]=data[j+12]
 }
}
function load(){
 s.fill(0)
 applyScores(readScores(saveKey())||readScores(saveKey().replace('v2','v1'))||Array(18).fill(0),6)
 starter=0
 restart()
}
function save(key=saveKey()){
 try{localStorage.setItem(key,JSON.stringify(scores()));return true}
 catch{return false}
}
const panel=$('panel')
function showScores(message){
 $('title').textContent=$('mode').selectedIndex?count()+' player scores':'Solo scores'
 $('rows').textContent=['PLAYER       WINS      XP   WEAPON',...names.slice(0,count()).map((name,j)=>
  name.padEnd(10)+String(wins[j]).padStart(7)+String(s[974+j]).padStart(8)+'   '+weapons[s[980+j]])].join('\n')
 $('message').textContent=message
 $('restoreScores').disabled=!readScores(checkpoint())
}
$('scores').onclick=()=>{
 stopDrive()
 showScores('Save a checkpoint for this player count. Reset and Restore start a new map. Your checkpoint survives a reset.')
 panel.showModal()
}
$('closeScores').onclick=()=>panel.close()
$('storeScores').onclick=()=>showScores(save(checkpoint())?'Scores saved in this browser.':'Could not save. Check browser storage.')
function changeScores(reset){
 const data=reset?Array(18).fill(0):readScores(checkpoint())
 if(!data)return showScores('No saved checkpoint available.')
 if(!confirm((reset?'Clear wins, XP and weapons':'Restore saved scores')+' for these players and start a new map?'))return
 applyScores(data,count())
 starter=0;s[972]=0
 restart()
 showScores(save()?(reset?'Scores reset.':'Scores restored.'):'Scores changed for this session only. Browser storage unavailable.')
}
$('clearScores').onclick=()=>changeScores(true)
$('restoreScores').onclick=()=>changeScores(false)
const buttons=weapons.map((name,j)=>{
 const b=document.createElement('button')
 const preview=document.createElement('canvas')
 preview.width=256;preview.height=140
 atlas.decode().then(()=>sprite(preview.getContext('2d'),6+j,128,70,256))
 b.append(preview,document.createElement('span'))
 b.onclick=()=>{if(!bot()&&!handoff){e.ridge_equip(...args,j);save()}}
 $('armory').append(b)
 return b
})
function restart(){
 resetDamage()
 wheelTravel.fill(0)
 dust.length=0
 clearFlight()
 losses=[]
 stopDrive()
 dirty=true
 if(s[972]===3 && $('mode').selectedIndex)starter=(starter+1)%count()
 handoff=false
 e.ridge_start(...args,Math.random()*100,count())
 s[966]=starter
 for(let j=0;j<count();j++)facing[j]=s[986+j]
 trail=[];last=Array.from({length:6},()=>[]);planned=false;wait=0
}
$('reset').onclick=restart
function input(a=0,p=0,f=0){
 if(s[972]===3 && f)return restart()
 if(handoff){if(f)handoff=false;return}
 if(!bot())e.ridge_input(...args,a,p,f)
}
function aim(direction){
 if(!handoff&&!bot()&&!s[972]&&direction!==s[986+s[966]])e.ridge_flip(...args)
}
$('aimLeft').onclick=()=>aim(-1)
$('aimRight').onclick=()=>aim(1)
let cameraLeft=0,cameraTop=0
c.canvas.onclick=ev=>{
 if(handoff||bot()||s[972])return
 const rect=c.canvas.getBoundingClientRect()
 const scale=Math.min(rect.width/960,rect.height/520)
 const x=(ev.clientX-rect.left-rect.width/2)/scale+480
 const y=(ev.clientY-rect.top-rect.height/2)/scale+260
 if(x<0||x>960||y<0||y>520)return
 const {gunX,gunY}=vehiclePose(s[966])
 const dx=cameraLeft+x/zoom-gunX,dy=gunY-cameraTop-y/zoom
 if(Math.abs(dx)>0.1)aim(Math.sign(dx))
 if(dy>0)input(Math.round(Math.atan2(dy,Math.abs(dx))*180/Math.PI)-s[994+3*seat])
}
$('fire').onclick=()=>input(0,0,1)
document.querySelectorAll('button[data-a],button[data-p]').forEach(b=>b.onclick=()=>input(+b.dataset.a||0,+b.dataset.p||0))
window.onkeydown=ev=>{
 if(panel.open||ev.target.tagName==='SELECT'||ev.ctrlKey||ev.metaKey)return
 if(['KeyA','KeyD'].includes(ev.code)&&!ev.repeat&&!bot()&&!handoff&&!s[972]){
  drive=ev.code==='KeyA'?-1:1
  move()
 }
 if(['Equal','NumpadAdd'].includes(ev.code))magnify(1)
 if(['Minus','NumpadSubtract'].includes(ev.code))magnify(-1)
 if(ev.code==='Digit0')magnify(0)
 const actions={ArrowUp:[1],ArrowDown:[-1],ArrowRight:[0,1],ArrowLeft:[0,-1],Space:[0,0,1]}
 if(ev.code==='KeyR'&&!ev.repeat)restart()
 if(ev.code==='KeyF'&&!ev.repeat)aim(-s[986+s[966]])
 if(ev.code==='KeyQ')aim(-1)
 if(ev.code==='KeyE')aim(1)
 if(/^Digit[1-8]$/.test(ev.code))buttons[+ev.key-1]?.click()
 if(actions[ev.code]){ev.preventDefault();if(!ev.repeat||ev.code!=='Space')input(...actions[ev.code])}
}
$('mode').onchange=()=>{$('mode').blur();load()}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function label(t,x,y,size,color='#ffefd7'){
 c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(t,x,y)
}
function draw(){
 const turn=s[966],phase=s[972],i=993+turn*3
 if(dirty){
 const sky=c.createLinearGradient(0,0,0,360)
 for(const [t,col] of [[0,'#1a2543'],[.29,'#555581'],[.49,'#cc7983'],[.63,'#ffb476'],[.78,'#ffd58c'],[1,'#362f48']])sky.addColorStop(t,col)
 box(0,0,960,520,sky)
 const sunset=c.createRadialGradient(592,217,14,592,217,245)
 sunset.addColorStop(0,'#fff5b4');sunset.addColorStop(.24,'#ffb059aa');sunset.addColorStop(1,'#ff995300')
 box(0,0,960,520,sunset)
 dot(592,217,36,'#ffefb6')
 for(let j=0;j<20;j++){
  const x=(j*337)%1050-40,y=117+(j*97)%109,w=30+(j*31)%82
  const glow=c.createLinearGradient(x-w,y,x+w,y)
  glow.addColorStop(0,'#ffc79400');glow.addColorStop(.54,'#ffd1a02b');glow.addColorStop(1,'#ffb47b00')
  c.fillStyle=glow;c.beginPath();c.ellipse(x,y,w,1+j%4,-.035,0,Math.PI*2);c.fill()
 }
 c.drawImage(mesa,0,0,960,520)
 const haze=c.createLinearGradient(0,285,0,390)
 haze.addColorStop(0,'#29214100');haze.addColorStop(1,'#24253e')
 box(0,285,960,235,haze)
 c.save()
 c.beginPath();c.moveTo(0,520)
 for(let x=0;x<960;x++)c.lineTo(x,s[x])
 c.lineTo(960,s[959]);c.lineTo(960,520);c.closePath();c.clip()
 c.drawImage(rock,0,284,960,240)
 const depth=c.createLinearGradient(0,310,0,520)
 depth.addColorStop(0,'#34172a52');depth.addColorStop(1,'#100e20c7')
 box(0,280,960,240,depth)
 c.beginPath();c.moveTo(0,s[0]);for(let x=1;x<960;x++)c.lineTo(x,s[x])
 c.lineJoin='round'
 for(const [w,col] of [[20,'#80332466'],[8,'#b4593799'],[2,'#ffbc74']]){
  c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 // Layered rock chips follow the live surface, including new crater walls.
 for(let n=0;n<3700;n++){
  const x=n*397%960, d=Math.abs(Math.sin(n*127.1)*43758.5453)%1
  const y=s[x]+d*d*17, w=.4+(n%13)*.17
  c.fillStyle=n%4?'#471d2399':'#f3a05d99'
  c.beginPath();c.moveTo(x-w,y+.4);c.lineTo(x-.3,y-w*.62)
  c.lineTo(x+w,y);c.lineTo(x+w*.45,y+w*.42);c.fill()
 }
 c.restore()
 background.getContext('2d').drawImage(c.canvas,0,0)
 dirty=false
 }
 const focusX=phase===1||phase===2?s[968]:s[1011+turn]
 const focusY=phase===1||phase===2?s[969]:s[960+turn]-16
 const left=Math.max(0,Math.min(960-960/zoom,focusX-480/zoom))
 const top=Math.max(0,Math.min(520-520/zoom,focusY-300/zoom))
 c.save()
 cameraLeft=left;cameraTop=top
 c.scale(zoom,zoom);c.translate(-left,-top)
 c.drawImage(background,0,0,960,520)
 for(let j=0;j<count();j++)groundShadow(j)
 if(use3D){
  const scene=renderer(left,top)
  c.drawImage(scene,left,top,960/zoom,520/zoom)
 }
 const width=960/count()
 for(let j=0;j<count();j++){
  const k=993+j*3,x=s[1011+j],y=s[x],color=colors[j],h=(j+.5)*width
  if(j===turn)last[j].forEach(([a,b],n)=>{if(n%7===0)dot(a,b,1.5,color+'88')})
  if(!s[k]&&!hulls[j].mark)continue
  const pose=vehiclePose(j)
  const dir=s[986+j]
  if(j===turn&&!phase)label('▼',pose.x,pose.y-47,20,color)
  c.save()
  c.translate(pose.cx,pose.cy)
  c.rotate(pose.tilt)
  c.scale(facing[j],1)
  if(!s[k]){c.translate(0,4);c.scale(1,.66)}
  c.translate(0,8.6)
  drawHull(j,s[k])
  c.restore()
  if(!s[k])continue
  c.save()
  c.translate(pose.gunX,pose.gunY)
  c.scale(dir,1)
  c.rotate(-s[k+1]*Math.PI/180)
  const recoil=phase===1&&turn===j?Math.max(0,1-trail.length/36):0
  if(!use3D)sprite(c,6+s[980+j],13-4*recoil,0,36)
  if(recoil>0&&!use3D){
   c.globalAlpha=recoil
   sprite(c,15,34,0,18*recoil)
   sprite(c,14,42-10*recoil,0,17)
  }
  c.restore()
 }
 drawDust()
 trail.forEach(([x,y])=>dot(x,y,1.4,'#fff6d8aa'))
 if(phase===1)drawRockets(s[980+turn])
 for(const burst of bursts)drawBurst(burst)
 drawReactions()
 c.restore()
 for(let j=0;j<count();j++){
  const k=993+j*3,color=colors[j],h=(j+.5)*width
  const w=Math.min(240,width-10)
  box(h-w/2,10,w,64,'#151529d9')
  if(j===turn)box(h-w/2,10,w,3,color)
  label(names[j]+'  '+(s[k]?Math.ceil(s[k])+' HP':'OUT'),h,33,16,s[k]?color:'#888699')
  box(h-w/2+12,41,w-24,6,'#413449');box(h-w/2+12,41,(w-24)*s[k]/100,6,color)
  const loss=losses[j]||0
  const prefix=loss?'−'+loss+' XP · ':'P'+(j+1)+' · '
  label(prefix+s[974+j]+' XP',h,65,13,loss?'#ff937f':color)
 }
 label('WIND  '+(s[967]<0?'← ':'→ ')+Math.round(Math.abs(s[967])),480,101,19)
 if(phase===3){
  box(270,164,420,108,'#131324ed')
  label(s[i]?names[turn]+' WINS':'DRAW',480,218,36,colors[turn])
  label('Press Space for another round',480,248,16)
 }
 if(handoff){
  box(255,159,450,116,'#131324f5')
  label('PLAYER '+(turn+1)+'  /  '+names[turn],480,207,30,colors[turn])
  label('Press Space or Ready to take control',480,244,16)
 }
 const xp=s[974+turn],kit=s[980+turn]
 $('xp').textContent='LV '+costs.filter(v=>v<=xp).length+' · '+xp+' XP'
 $('armory').style.setProperty('--team',colors[turn])
 buttons.forEach((b,j)=>{
  const locked=xp<costs[j]
  const line=(j+1)+'  '+weapons[j]+'<small>'+(locked?'Unlock at '+costs[j]+' XP':details[j])+'</small>'
  if(b.lastChild.innerHTML!==line)b.lastChild.innerHTML=line
  b.setAttribute('aria-pressed',j===kit)
  b.disabled=locked||handoff||!!phase||bot()
 })
 $('status').textContent=phase===3?'GAME OVER':names[turn]+(bot()?' • CPU':' • P'+(turn+1)+' · Fuel '+s[1017])
 $('status').style.color=colors[turn]
 $('aimLeft').setAttribute('aria-pressed',s[986+turn]<0)
 $('aimRight').setAttribute('aria-pressed',s[986+turn]>0)
 $('scores').disabled=phase===1||phase===2
 $('angle').value=s[i+1]+'°';$('power').value=Math.round(s[i+2])
 $('fire').textContent=phase===3?'REPLAY':handoff?'READY':s[986+turn]<0?'↖ FIRE':'FIRE ↗'
 for(const b of document.querySelectorAll('section:not(#armory) button'))b.disabled=phase===3||handoff?b.id!=='fire':!!phase||bot()
}
let lastFrameKey
function frame(time){
 if(panel.open){previous=time;requestAnimationFrame(frame);return}
 now=time
 const dt=Math.min(50,time-previous)
 ticks+=dt*.24;previous=time
 if(drive){
  if(s[972]||bot()||handoff)stopDrive()
  else{
   step+=dt*.055/Math.hypot(1,s[1139+s[966]])
   while(drive&&step>=1){step--;move()}
  }
 }
 if(!s[972]&&bot()){
  if(!planned){
   e.ridge_bot(...args,scratch,1145,Math.random()*12-6)
   planned=true;wait=time+1100
  }else if(time>=wait){e.ridge_input(...args,0,0,1);planned=false}
 }
 if(s[972]===2&&time>=wait){
  last[s[966]]=trail;trail=[];e.ridge_tick(...args)
  if(s[972]===3&&s[993+3*s[966]]>0)wins[s[966]]++
  save()
  handoff=!!$('mode').selectedIndex && !s[972]
 }
 while(ticks>=1){
  ticks--
  if(s[972]===1){
   if(!trail.length){
    clearFlight()
    losses=[]
    shotXP=s.slice(974,980)
    play(cannon)
   }
   captureSupport()
   e.ridge_tick(...args)
   settleAfterBlast()
   if(s[980+s[966]]!==1)trail.push([s[968],s[969]])
   else if(s[1032]===1||!trail.length)trail.push([s[1028],s[1029]])
   trackFlight(s[980+s[966]])
   if(s[972]===2){
    losses=shotXP.map((xp,j)=>Math.max(0,xp-s[974+j]))
    save()

    dirty=true;wait=time+(reactions.length?1100:650)
   }
  }
 }
 const frameKey=[dirty,use3D,zoom,c.canvas.clientWidth,handoff,s[966],s[972],s[1017],s[980+s[966]],s[986+s[966]],s[994+3*s[966]],s[995+3*s[966]]].join()
 if(dust.length||dirty||lastFrameKey!==frameKey||s[972]===1||s[972]===2||reactions.length||
    hulls.some((h,j)=>h.mark&&s[993+3*j]<=65)){
  draw()
  lastFrameKey=frameKey
 }
 requestAnimationFrame(frame)
}
Promise.all([atlas,mesa,rock,blast,rockets].map(img=>img.decode())).then(()=>{
 load();frame(performance.now())
 makeRenderer().then(drawScene=>{renderer=drawScene;setView(true)})
 .catch(err=>{console.error(err);setView(false)})
})
