// Cache scars in local hull coordinates, so they follow the suspension and facing.
const hulls=Array.from({length:6},()=>{
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=600
 const ctx=canvas.getContext('2d')
 ctx.setTransform(12,0,0,12,300,300)
 return {canvas,ctx}
})
const reactions=[]
function resetDamage(){
 reactions.length=0
 for(const h of hulls){h.mark=null;h.drop=null}
}
function scar(j,x,y,radius,angle,direct){
 const h=hulls[j],g=h.ctx
 if(!h.mark){
  g.clearRect(-25,-25,50,50)
  sprite(g,profile(j).hull,0,-8.6,50)
 }
 g.save()
 g.globalCompositeOperation='source-atop'
 g.translate(x,y);g.rotate(angle)
 const soot=g.createRadialGradient(0,0,0,0,0,radius*1.72)
 soot.addColorStop(0,'#090919');soot.addColorStop(.54,'#271419dc');soot.addColorStop(1,'#29161800')
 g.fillStyle=soot;g.fillRect(-14,-14,28,28)
 for(let n=0;n<(direct?11:6);n++){
  g.rotate(2.4)
  g.strokeStyle=n%3?'#1a1420':'#ffb25b'
  g.lineWidth=.2+n%3*.11
  g.beginPath();g.moveTo(0,0);g.lineTo(radius*.76,.24)
  g.lineTo(radius*(1.15+n%4*.26),-.32);g.stroke()
 }
 g.restore()
 g.save();g.globalCompositeOperation='source-atop'
 g.translate(x,y);g.rotate(angle)
 for(let n=0;n<(direct?4:8);n++){
  const u=n?Math.sin(7*n)*radius*1.16:0,v=n?Math.cos(n*5)*radius:0
  const size=radius*(n?.18:.55)
  g.beginPath();g.ellipse(u,v,size,size*.71,.35,0,Math.PI*2)
  g.fillStyle='#100c19';g.fill()
  g.strokeStyle=n?'#bea697':'#fc8c42';g.lineWidth=.26;g.stroke()
 }
 g.restore()
}
function recordDamage(rocket,x,y,id){
 for(let j=0;j<count();j++){
  const k=1049+3*(rocket*6+j),damage=s[k]
  if(!damage)continue
  const angle=Math.atan(beforeImpact[6+j])
  const dx=s[k+1]*Math.cos(angle)+s[k+2]*Math.sin(angle)
  const dy=s[k+2]*Math.cos(angle)-s[k+1]*Math.sin(angle)
  const dist=Math.hypot(dx,dy)
  const direct=dist<=16&&id!==5
  const dir=facing[j],side=Math.sign(dx)||-s[986+s[966]]
  const scale=1/Math.max(1,Math.hypot(dx/17,dy/7))
  const ty=Math.max(-17,Math.min(-3,-9+dy*scale))
  const tx=Math.max(-18,Math.min(18,dx*scale))
  const zone=ty<-11?'TURRET':ty>-7?'TRACK':'HULL'
  const hx=Math.max(ty<-11?-11:-18,Math.min(ty<-11?9:18,tx*dir))
  const force=Math.min(1,.14+damage/100+(direct?.26:0))
  const h=hulls[j],p=s[1011+j],oldY=beforeImpact[j]+4.5
  scar(j,hx,ty,1.35+force*4.4,Math.atan2(dy,dx*dir),direct)
  const hit={j,start:now,damage,force,side,direct,zone,hx,ty,x:p+hx*dir,y:oldY+ty,
   kill:s[993+j*3]===0,dir,kit:s[980+j]}
  h.mark=hit
  reactions.push(hit)
 }
}
function drawHull(j,hp){
 const h=hulls[j]
 if(!h.mark)return use3D?undefined:sprite(c,profile(j).hull,0,-8.6,50)
 c.save()
 if(hp<45)c.filter=hp?'brightness(.77) saturate(.72)':'grayscale(1) brightness(.36)'
 if(!use3D)c.drawImage(h.canvas,-25,-25,50,50)
 c.restore()
 const {hx,ty,start}=h.mark
 const age=now-start
 if(age<210){
  c.save();c.globalAlpha=1-age/210;c.globalCompositeOperation='lighter'
  sprite(c,15,hx,ty,14);c.restore()
 }
 if(hp>65)return
 c.save()
 const severe=hp<=30
 if(!use3D)for(let n=0;n<7;n++){
  const u=((age+n*179)%1253)/1253
  if(u>age/1253)continue
  c.globalAlpha=(severe?.73:.4)*(1-u)
  const drift=u*(s[967]*s[986+j]*.34+Math.sin(j+n)*7)
  sprite(c,14,hx+drift,ty-u*(severe?42:25),5+u*(severe?18:11))
 }
 if(severe){
  c.globalAlpha=.87;c.globalCompositeOperation='lighter'
  for(let n=0;n<3;n++)sprite(c,15,hx+Math.sin(n*4+age*.02)*2,ty-n*2,9-n*1.9+Math.sin(age*.035+n)*1.6)
 }
 c.restore()
}
// Draw debris above the fireball. Pool a volley’s readout per tank.
function drawReactions(){
 const totals=new Map()
 for(let n=reactions.length-1;n>=0;n--){
  const hit=reactions[n],t=(now-hit.start)/1000
  if(t>1.1){reactions.splice(n,1);continue}
  const {j,side,force,x,y,kill}=hit
  const entry=totals.get(j)||{hit,total:0,direct:false}
  if(hit.direct&&!entry.direct)entry.hit=hit
  entry.total+=hit.damage;entry.direct||=hit.direct;totals.set(j,entry)
  c.save();c.translate(x,y)
  c.globalAlpha=Math.min(1,(1.1-t)*3)
  for(let i=0;i<6+force*22;i++){
   const vx=(side*70+Math.cos(i*2.39)*122)*force
   const vy=-(43+(i*53%138))*(.5+force)
   const a=vx*t,b=vy*t+187*t*t
   if(b>48)continue
   if(i%4){
    c.strokeStyle=i%2?'#ff8e31':'#ffedab';c.lineWidth=.85
    c.beginPath();c.moveTo(a,b);c.lineTo(a-vx*.042,b-(vy+374*t)*.042);c.stroke()
   }else{
    c.save();c.translate(a,b);c.rotate(i+t*13)
    box(-2,-1,4,2,'#262134');box(-2,-1,4,.65,colors[j]);c.restore()
   }
  }
  if(kill&&!use3D){
   c.translate(-side*55*t,-105*t+166*t*t);c.rotate(t*10)
   gunSprite(c,hit.kit,0,0,28)
  }
  c.restore()
 }
 for(const [j,{hit,total,direct}] of totals){
  const age=(now-hit.start)/1100
  const caption=!s[993+j*3]?'K.O.':direct?hit.zone:'SPLASH'
  c.save();c.globalAlpha=Math.min(1,(1-age)*4)
  c.shadowColor='#100c1e';c.shadowBlur=6
  const tx=Math.max(cameraLeft+46,Math.min(cameraLeft+960/zoom-46,s[1011+j]))
  const ty=Math.max(cameraTop+127/zoom,hit.y-32-37*age)
  label(caption+' −'+Math.ceil(total),tx,ty,11,!s[993+j*3]?'#ff8264':'#fff6ca')
  c.restore()
 }
}
