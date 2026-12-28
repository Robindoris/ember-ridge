// Orthographic sprite cache made from the same Blender triangles as WebGL.
const gunIndex=id=>id<8?6+id:24+id-8
const extraMeshes=[],extraSprites=[]
const extraReady=(async()=>{
 if(!window.DecompressionStream)return
 const stream=new Blob([Uint8Array.from(atob(arsenalBytes),ch=>ch.charCodeAt(0))]).stream()
 extraMeshes.push(...await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).json())
 for(const [vertices,indices] of extraMeshes){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const g=canvas.getContext('2d'),faces=[]
  for(let i=0;i<indices.length;i+=3){
   const points=indices.slice(i,i+3).map(k=>vertices.slice(k*12,k*12+12))
   faces.push({points,y:points.reduce((sum,v)=>sum+v[1],0)})
  }
  for(const {points} of faces.sort((a,b)=>b.y-a.y)){
   const v=points[0],light=v[10]?1.2:.58+(-v[4]+v[5]-v[3]*.28)*.003
   g.fillStyle=g.strokeStyle='rgb('+v.slice(6,9).map(n=>Math.round(light*n)).join(',')+')'
   g.beginPath()
   for(const [x,y,z] of points)g.lineTo(128+25*(x+.11*y),128-25*(z+.085*y))
   g.closePath();g.fill();g.stroke()
  }
  extraSprites.push(canvas)
 }
})()
function extraSprite(g,i,x,y,size){
 if(extraSprites[i])g.drawImage(extraSprites[i],x-size/2,y-size/2,size,size)
 else {g.fillStyle=tint[8+i%4];g.fillRect(x-size*.4,y-size*.18,size*.8,size*.36)}
}
function gunSprite(g,id,x,y,size){
 if(id<8)sprite(g,id+6,x,y,size)
 else extraSprite(g,id-8,x,y,size)
}
function livery(j){
 const p=profile(j),tier=Math.floor(p.lifetime/1000),camo=Math.floor(p.lifetime/2500)
 box(-10,-11,19,2.4,p.color)
 for(let n=0;n<Math.min(5,rankOf(p.xp)>>1);n++)box(-9+n*3,-10.7,1.4,1.8,'#101524')
 if(tier)for(let k=-2;k<=2;k++)box(3*k,-7,2,2,palette[tier%6])
 if(camo)for(let k=0;k<8;k++)box(k*3-12,-14+k%3,3,1.8,palette[(camo+k%2)%6])
 if(p.lifetime>=5000)label('★'+Math.floor(p.lifetime/5000),0,-28,9,'#ffd56d')
}
function kickback(j){
 if(s[972]!==1||s[966]!==j)return 0
 return Math.max(0,1-shot.ticks/(shot.id===3?72:42))
}
function gunFX(id,r){
 if(!r)return
 const t=1-r
 c.save()
 c.globalAlpha=r
 if(id===1)for(let k=0;k<=t*5;k++)sprite(c,15,31+k*2,(k-2)*2,9)
 if(id===3)box(3,3,20*r,2,'#ffb566')
 if(id===9||id===2)for(let i=0;i<4;i++){
  c.beginPath();c.ellipse(13+i*5,0,1.2,5+3*Math.sin(t*7+i),t,0,7)
  c.strokeStyle=tint[id];c.stroke()
 }
 if(id>=4)for(let i=0;i<8;i++)dot(27+t*i*4,Math.sin(i*2)*4,r*2,tint[id])
 c.restore()
}
function fieldFX(){
 for(const q of crates){
  const y=s[q.x]-10
  extraSprite(c,8,q.x,y,26)
  label(q.rare?'✦':q.salvage?'+1':'▼',q.x,y-13,11,q.rare?'#ffcd55':colors[q.owner])
 }
 for(const f of fires)for(let k=-60;k<=60;k+=6){
  const x=Math.floor(f.x+k)
  if(x>=0&&x<960)sprite(c,15,x,s[x]-5,14+7*Math.sin(now*.012+k))
 }
 if(s[972]===1){
  for(const [x,y,vx,vy,state] of bombs)if(state===1){
   c.save();c.translate(x,y);c.rotate(Math.atan2(vy,vx))
   extraSprite(c,6,0,0,16);dot(-8,0,2,tint[10]);c.restore()
  }
  if(shot.rare)label('✦',s[968],s[969]-15,14,'#ffe178')
  if(shot.id===6||shot.id===8)for(const [x,y] of trail.slice(-20))dot(x,y,3,tint[shot.id]+'66')
 }
 if(s[972]===2){
  for(const [a,b,x,y] of bolts){
   c.beginPath();c.moveTo(a,b)
   for(let i=1;i<=16;i++)c.lineTo(a+(x-a)*i/16,b+(y-b)*i/16+6*Math.sin(i*18+now*.04))
   c.strokeStyle='#9effff';c.lineWidth=2;c.stroke()
  }
  if(shot.id===4&&bursts.length&&shot.events.some(v=>v.j!==shot.j)){
   const {x,y,start}=bursts[0]
   for(let k=0;k<8;k++){
    const t=Math.max(0,Math.min(1,(now-start-k*24)/500))
    dot(x+(pos(shot.j)-x)*t,y+(s[960+shot.j]-y)*t-70*Math.sin(t*Math.PI),2,tint[4])
   }
  }
 }
 deliveries=deliveries.filter(d=>now-d.start<2200)
 for(const d of deliveries){
  const x=pos(d.i),t=(now-d.start)/1000,y=s[960+d.i]-37-130*Math.max(0,1-t)**2
  c.save();c.translate(x,y)
  c.globalAlpha=Math.min(1,(2.2-t)*3)
  if(t<1){
   c.beginPath();c.arc(0,-29,22,Math.PI,2*Math.PI)
   c.fillStyle=colors[d.i];c.fill()
   for(const k of [-1,1]){
    c.beginPath();c.moveTo(22*k,-29);c.lineTo(10*k,0);c.strokeStyle='#fff';c.stroke()
   }
  }else{
   if(!d.landed){sound.cue('supply',x);d.landed=true}
   sprite(c,14,0,8,Math.max(0,40*(1.6-t)))
   c.save();c.translate(-13,-9);c.rotate(-Math.min(1,(t-1)*5))
   box(0,-3,26,3,'#ceddec');c.restore()
   label('+'+d.packs+' SUPPLY',0,-27-10*t,12,colors[d.i])
   label(d.rounds?'+'+d.rounds+' rounds':'Reserves full',0,-40-10*t,10)
  }
  extraSprite(c,8,0,0,32);c.restore()
 }
}
function drawAlerts(){
 alerts=alerts.filter(a=>now<a.end)
 alerts.forEach(({text,color,end},i)=>{
  const y=124+19*i-Math.max(0,end-now-2640)/30
  box(255,y-14,450,18,'#111528e6');label(text,480,y,13,color)
 })
}
function aimCPU(){
 if(Math.sign(pos(0)-pos(1))!==s[987])e.ridge_flip(...args)
}
