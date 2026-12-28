// Slots in the Blood simulation are sampled at 240 Hz.
const plumes=Array.from({length:5},()=>[])
const bursts=[]
const tint=['#ffbd55','#ff7740','#62eeff','#ff5136','#61ff9a','#ffb546','#8d9aff','#fa72ff','#ff6933','#67ebff','#ffd75b','#c174ff']
function clearFlight(){
 bursts.length=0
 for(const p of plumes)p.length=0
}
function trackFlight(id){
 const spread=id===1
 let sounded=false
 for(let j=0;j<(spread?5:1);j++){
  const k=spread?1018+j*5:968
  const p=plumes[j],state=spread?s[k+4]:s[972]
  if(state===1){
   p.push([s[k],s[k+1]])
   if(p.length>60)p.shift()
  }else if(state===2&&s[k]>=0&&s[k]<960&&!bursts.some(b=>b.j===j)){
   bursts.push({x:s[k],y:s[k+1],id,j,start:now})
   recordDamage(j,s[k],s[k+1],id)
   terrainDirty=true
   if(!sounded){
    impact.playbackRate=[1,1.35,1.2,.77,1.1,.84,1.25,.68,.85,1.6,1.3,.52][id]
    play(impact)
    sounded=true
   }
  }
 }
}
function drawRockets(id){
 for(let j=0;j<(id===1?5:1);j++){
  const k=id===1?1018+j*5:968
  if(id===1&&s[k+4]!==1)continue
  const x=s[k],y=s[k+1],size=[23,18,26,29,25,27,29,32,28,30,34,32][id]
  const points=plumes[j]
  c.save()
  if(!use3D)for(let n=4;n<points.length;n+=4){
   const [px,py]=points[points.length-n]
   c.globalAlpha=.46*(1-n/60)
   sprite(c,14,px,py-n*.13,5+n*.25)
  }
  c.globalAlpha=1
  if(y<0)label('▲',x,20,16)
  c.translate(x,y)
  c.rotate(Math.atan2(s[k+3],s[k+2]))
  const tail=size*(.35+.14*Math.sin(now*.08+j))
  c.shadowBlur=14;c.shadowColor=tint[id]
  c.fillStyle=tint[id]
  c.beginPath();c.moveTo(-size*.4,-2);c.lineTo(-size*.43-tail,0);c.lineTo(-size*.4,2);c.fill()
  dot(-size*.48,0,1.45,'#fffada')
  c.shadowBlur=0
  const tile=rockets.width/4
  if(!use3D&&id>=8)extraSprite(c,id-4,0,0,size)
  else if(!use3D)c.drawImage(rockets,id%4*tile,Math.floor(id/4)*tile/2,tile,tile/2,-size/2,-size/4,size,size/2)
  c.restore()
 }
}
function drawBurst({x,y,id,start}){
 const t=(now-start)/650
 if(t>=1)return
 const size=[132,83,130,165,136,92,162,268,155,140,84,245][id]
 const f=Math.min(11,Math.floor(12*t)),tile=blast.naturalWidth/4
 const color=tint[id]
 c.save();c.translate(x,y)
 const glow=c.createRadialGradient(0,0,0,0,0,size*.8)
 glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
 c.globalAlpha=(1-t)**2
 box(-size,-size,size*2,size*2,glow)
 c.globalAlpha=Math.min(1,(1-t)*4)
 function ring(rx,ry,width,tilt=0){
  c.strokeStyle=color;c.lineWidth=width
  c.beginPath();c.ellipse(0,0,rx,ry,tilt,0,Math.PI*2);c.stroke()
 }
 if(id===2)for(let i=0;i<3;i++)ring(75*t,24*t,2*(1-t),i*Math.PI/3)
 if(id===3)ring(80*Math.sqrt(t),22*Math.sqrt(t),6*(1-t))
 if(id===4)ring(63*(1-t),63*(1-t),3*(1-t))
 if(id===5){
  ring(200*t,9+8*t,4*(1-t))
  for(let i=0;i<35;i++){
   const off=(i-17)*11,age=t-Math.abs(off)/250
   if(age>0&&x+off>=0&&x+off<960){
    const ground=s[Math.floor(x+off)]-y
    sprite(c,14,off,ground-20*age,22)
    box(off,ground-36*Math.sin(age*4),4,5,'#e48845')
   }
  }
 }
 if(id===11){ring(140*(1-t),98*(1-t),4);dot(0,0,30*(1-t),'#151125');ring(120*t,120*t,2)}
 if(id===7){
  ring(156*t,156*t,5*(1-t))
  ring(154*t,50*t,3,-.38)
 }
 c.save()
 c.filter=['none','hue-rotate(-18deg)','hue-rotate(165deg)','saturate(2)','hue-rotate(105deg)','sepia(1)','hue-rotate(211deg)','hue-rotate(265deg)','none','hue-rotate(160deg)','none','hue-rotate(245deg)'][id]
 if(id===3)c.scale(.8,1.45)
 if(!use3D)c.drawImage(blast,f%4*tile,Math.floor(f/4)*tile,tile,tile,-size/2,-size*.59,size,size)
 c.restore()
 for(let j=0;j<(id===1?12:32);j++){
  const a=j*2.4,speed=size*(.32+(j*47%31)/44)
  const u=id===4?1-t:t
  const dx=Math.cos(a)*speed*u,dy=-Math.abs(Math.sin(a))*speed*u+78*u*u
  if(id===6||id===1||id===7){
   c.beginPath();c.moveTo(dx,dy);c.lineTo(dx*.76,dy*.76)
   c.strokeStyle=color;c.lineWidth=1.6*(1-t);c.stroke()
  }
  if(id===3)box(dx,dy,4,4,'#602f24')
  else dot(dx,dy,1.7*(1-t),color)
 }
 c.restore()
}
