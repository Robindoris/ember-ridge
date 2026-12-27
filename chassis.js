// Blood owns the resting pose. Only recoil and the short fall after a blast
// offset it visually. All vectors are in the same x-right, y-down world.
const wheelTravel=new Float64Array(6)
const beforeImpact=new Float64Array(12)
function captureSupport(){
 for(let j=0;j<count();j++){
  beforeImpact[j]=s[960+j]
  beforeImpact[6+j]=s[1139+j]
 }
}
function suspension(j){
 const drop=hulls[j].drop
 const axle=s[960+j],angle=Math.atan(s[1139+j])
 if(!drop)return {axle,angle}
 const elapsed=now-drop.start
 if(elapsed>=drop.duration){
  hulls[j].drop=null
  return {axle,angle}
 }
 const t=elapsed/drop.duration
 return {axle:drop.from+(axle-drop.from)*t*t,angle:drop.angle+(angle-drop.angle)*t*t*(3-2*t)}
}
function settleAfterBlast(){
 for(let j=0;j<count();j++){
  const axle=beforeImpact[j],angle=Math.atan(beforeImpact[6+j])
  if(axle===s[960+j]&&angle===Math.atan(s[1139+j]))continue
  const old=hulls[j].drop
  let from=axle,initial=angle
  if(old){
   const t=Math.min(1,(now-old.start)/old.duration)
   from=old.from+(axle-old.from)*t*t
   initial=old.angle+(angle-old.angle)*t*t*(3-2*t)
  }
  hulls[j].drop={from,angle:initial,start:now,duration:Math.min(400,85+32*Math.sqrt(Math.abs(s[960+j]-from)))}
 }
}
function vehiclePose(j){
 const {axle,angle}=suspension(j)
 const mark=hulls[j].mark
 const age=mark?(now-mark.start)/1000:10
 const kick=mark?mark.force*Math.exp(-age*5):0
 const push=kick*(mark?.side||0)
 const tilt=angle-push*.4*Math.sin(20*age)
 const x=s[1011+j]-push*7*Math.sin(16*age)
 const y=axle-kick*9*Math.abs(Math.sin(12*age))
 const dx=Math.sin(tilt),dy=-Math.cos(tilt)
 return {x,y,tilt,cx:x+4.1*dx,cy:y+4.1*dy,gunX:x+9.5*dx,gunY:y+9.5*dy}
}
function groundShadow(j){
 const x=s[1011+j]
 c.save()
 const gradient=c.createLinearGradient(x-23,0,x+23,0)
 gradient.addColorStop(0,'#160d1700')
 gradient.addColorStop(.5,'#160d17e6')
 gradient.addColorStop(1,'#160d1700')
 c.strokeStyle=gradient;c.lineWidth=4
 c.beginPath()
 for(let n=x-22;n<=x+22;n++)c.lineTo(n,s[n]+1.5)
 c.stroke()
 c.restore()
}

// Turret traverse does not reverse the hull or move its damage marks.
const facing=new Int8Array(6)
const dust=[]
function drawDust(){
 c.save()
 for(let n=dust.length-1;n>=0;n--){
  const grain=dust[n],t=(now-grain.start)/360
  if(t>=1){dust.splice(n,1);continue}
  c.globalAlpha=.54*(1-t)
  const x=grain.x+grain.v*12*t
  sprite(c,14,x,grain.y-2-9*t,5+11*t)
  dot(x+grain.v*3,grain.y-18*t+17*t*t,.84,'#f9b176')
 }
 c.restore()
}

// Sample the supporting soil under the lower run in chassis coordinates.
// Limit suspension extension so a tank can still bridge a deep hole.
function treadTravel(j,pose){
 const offsets=new Float32Array(19)
 if(hulls[j].drop)return offsets
 const cos=Math.cos(pose.tilt),sin=Math.sin(pose.tilt)
 for(let i=0;i<19;i++){
  const u=(i-9)*2*facing[j]
  const x=pose.cx+u*cos-8.6*sin
  const y=pose.cy+u*sin+8.6*cos
  const k=Math.floor(x)
  const ground=s[k]+(s[k+1]-s[k])*(x-k)
  offsets[i]=Math.min(3.2,Math.max(0,ground-y+.22))
 }
 return offsets
}
