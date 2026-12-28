// Orthographic projection with the firing plane (depth zero) registered to Blood.
let renderer=null, use3D=false
async function makeRenderer(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
 if(!gl||!window.DecompressionStream)return null
 const stream=new Blob([Uint8Array.from(atob(modelBytes),ch=>ch.charCodeAt(0))]).stream()
 const [data,animation]=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).json()
 const program=gl.createProgram()
 function shader(type,src){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 point;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 paint;
 layout(location=3) in vec2 surface;
 uniform vec4 view,pose,shape;
 layout(location=5) in vec4 placement;
 layout(location=6) in vec2 motion;
 uniform bool batched;
 flat out float opacity;
 layout(location=4) in float hub;
 uniform float roll;
 uniform float shoe[19];
 uniform int mode;
 out vec3 N,C,P,local;
 out vec2 M;
 void main(){
  vec4 transform=batched?placement:pose;
  opacity=batched?motion.y:shape.w;
  float a=batched?motion.x:shape.x;
  mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
  vec3 q=point;
  N=normal/127.;
  if(mode==3 && hub>-9.){
   mat2 spin=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
   vec2 axis=vec2(hub,-.83);
   q.xz=axis+spin*(q.xz-axis);
   N.xz=spin*N.xz;
  }
  q*=transform.w;
  q.x+=shape.z;
  q.xz=rot*q.xz;
  q.x*=shape.y;
  N.xz=rot*N.xz;
  N.x*=shape.y;
  vec3 world=vec3(transform.x+q.x,transform.y-q.z,transform.z+q.y);
  if(mode==3){
   // Move each wheel as one piece and flex the belt below the armor.
   bool wheel=hub>-9.;
   float k=clamp(9.+2.5*(wheel?hub:point.x),0.,17.999);
   float travel=mix(shoe[int(k)],shoe[int(k)+1],fract(k));
   world.y+=travel*(wheel?1.:smoothstep(.05,1.43,-point.z));
  }
  P=world;local=point;
  // Shallow fixed orthographic view of the models only. The ground is drawn
  // in canvas coordinates and the firing pivot stays on its simulation point.
  vec2 screen=world.xy+q.y*vec2(.115,-.085);
  vec2 pixel=(screen-view.xy)*view.z;
  gl_Position=vec4(pixel.x/480.-1.,1.-pixel.y/260.,world.z/512.,1.);
  C=paint/255.;M=surface/vec2(255.,20.);
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 precision highp int;
 flat in float opacity;
 in vec3 N,C,P,local;
 in vec2 M;
 uniform int mode;

 uniform vec4 view,shape,flash,scar;
 uniform vec3 lightColor;

 out vec4 result;
 void main(){
  vec3 V=normalize(vec3(.115,-1.,.085));
  vec3 n=normalize(N);
  vec3 L=normalize(vec3(-.48,-.45,.9));
  float diff=max(0.,dot(n,L));
  float rim=pow(1.-clamp(dot(n,V),0.,1.),3.);
  vec3 base=C;
  // Warm key, cool steel reflections and edge light against the mountains.
  float grain=fract(sin(dot(floor(local.xz*63.),vec2(12.9898,78.233)))*43758.5453);
  base*=.94+.10*grain;
  vec3 col=base*(vec3(.39,.46,.59)+diff*vec3(.92,.78,.62));
  col+=rim*vec3(.32,.43,.61)*(.12+M.x);
  col+=pow(max(0.,dot(n,normalize(L+V))),34.)*(.06+M.x*.58);
  col+=pow(max(0.,dot(n,normalize(vec3(.35,.52,.86)))),3.)*vec3(.81,.44,.17);
  col+=base*min(1.65,M.y*.64);
  if(mode==3){
   float d=distance(vec2(local.x,-local.z)*5.,scar.xy);
   col*=mix(.12,1.,smoothstep(.2,scar.z,d));
   col*=.43+.57*shape.w;
   col+=vec3(1.,.38,.05)*scar.w*(1.-smoothstep(1.,10.,d));
  }
  if(mode==6)col=mix(col,vec3(.32,.33,.41),.32);
  if(mode==4)col=lightColor*(.75+diff)+vec3(.82,.59,.22)*diff;
  col+=lightColor*flash.w*max(0.,1.-distance(P,flash.xyz)/120.);
  result=vec4(col,mode==6?opacity:1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const u={}
 for(const key of ['batched','roll','shoe','view','pose','shape','mode','scar','lightColor','flash'])u[key]=gl.getUniformLocation(program,key)
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 function mesh(points,indices){
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
  for(let i=0;i<5;i++){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,[3,3,3,2,1][i],gl.FLOAT,false,48,[0,12,24,36,44][i])
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW)
  return {vao,buffer,n:indices.length}
 }
 data.push(...extraMeshes)
 const models=data.map(([p,i])=>mesh(p,i))
 function submit(m,mode,x,y,z,size,a=0,dir=1,shift=0,health=1){
  gl.uniform1i(u.mode,mode)
  gl.uniform4f(u.pose,x,y,z,size)
  gl.uniform4f(u.shape,a,dir,shift,health)
  gl.bindVertexArray(m.vao)
  gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)
 }
 // Stream transforms for identical meshes. Retain the full Blender geometry,
 // particle order within each transparent pass, and individual smoke opacity.
 const instances=gl.createBuffer(),batch=new Float32Array(6*512)
 gl.bindBuffer(gl.ARRAY_BUFFER,instances)
 gl.bufferData(gl.ARRAY_BUFFER,batch.byteLength,gl.STREAM_DRAW)
 for(const m of [models[14],models[15]]){
  gl.bindVertexArray(m.vao)
  for(const slot of [5,6]){
   gl.enableVertexAttribArray(slot)
   gl.vertexAttribPointer(slot,slot===5?4:2,gl.FLOAT,false,24,slot===5?0:16)
   gl.vertexAttribDivisor(slot,1)
  }
 }
 function submitBatch(m,mode,n){
  if(!n)return
  gl.uniform1i(u.batched,1)
  gl.uniform1i(u.mode,mode)
  gl.uniform4f(u.shape,0,1,0,1)
  gl.bindVertexArray(m.vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,instances)
  gl.bufferSubData(gl.ARRAY_BUFFER,0,batch,0,n)
  gl.drawElementsInstanced(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0,n/6)
  gl.uniform1i(u.batched,0)
 }
 function tintLight(id){
  const val=parseInt(tint[id].slice(1),16)
  gl.uniform3f(u.lightColor,(val>>16)/255,(val>>8&255)/255,(val&255)/255)
 }
 // The preserved framebuffer retains stationary vehicles. Once recoil ends,
 // refresh only the old and new projectile bounds until the next impact.
 let previousKey='',previousArea=null,wasBlasting=false
 function paint(left,top){
  const turn=s[966],phase=s[972],weapon=s[980+turn]
  const key=[...seats().map(j=>profile(j).hull),c.canvas.clientWidth,left,top,zoom,phase,turn,s[1017],...s.slice(980,992),...s.slice(993,1017),...s.slice(960,966),...s.slice(1139,1145)].join()
  const blasting=bursts.some(b=>now-b.start<650)
  if(key===previousKey&&phase!==1&&!blasting&&!wasBlasting&&!reactions.length&&!hulls.some((h,j)=>h.mark&&s[993+3*j]<=65))return canvas
  wasBlasting=blasting
  const unchanged=previousKey===key
  previousKey=key
  const w=Math.min(2400,Math.max(1200,Math.round(c.canvas.clientWidth*devicePixelRatio/24)*24))
  if(canvas.width!==w){canvas.width=w;canvas.height=w*13/24}
  gl.viewport(0,0,canvas.width,canvas.height)
  let area=null
  if(phase===1&&!kickback(turn)&&!bursts.length&&!reactions.length&&!hulls.some(h=>h.mark||h.drop)){
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
   function include(x,y,r){
    x0=Math.min(x0,x-r);x1=Math.max(x1,x+r)
    y0=Math.min(y0,y-r);y1=Math.max(y1,y+r)
   }
   if(!bombs.length)for(let j=0;j<(weapon===1?5:1);j++){
    const k=weapon===1?1018+j*5:968
    if(weapon===1&&s[k+4]!==1)continue
    include(s[k],s[k+1],26)
    const plume=plumes[j]
    for(let n=5;n<plume.length;n+=6){
     const [a,b]=plume[plume.length-n]
     include(a,b-n*.13,14)
    }
   }
   area={x0,y0,x1,y1}
  }
  const partial=unchanged&&area&&previousArea
  const old=previousArea
  previousArea=area
  let bounds
  if(partial){
   const scale=w*zoom/960
   const x0=Math.floor((Math.min(old.x0,area.x0)-left)*scale)
   const y0=Math.floor((Math.min(old.y0,area.y0)-top)*scale)
   const x1=Math.ceil((Math.max(old.x1,area.x1)-left)*scale)
   const y1=Math.ceil((Math.max(old.y1,area.y1)-top)*scale)
   if(x1<=0||y1<=0||x0>=w||y0>=canvas.height)return canvas
   gl.enable(gl.SCISSOR_TEST)
   gl.scissor(x0,canvas.height-y1,x1-x0,y1-y0)
   bounds={x0:left+x0/scale,x1:left+x1/scale,y0:top+y0/scale,y1:top+y1/scale}
  }
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4f(u.view,left,top,zoom,0)
  const hit=bursts.at(-1)
  tintLight(weapon)
  if(hit)gl.uniform4f(u.flash,hit.x,hit.y,0,Math.max(0,1-(now-hit.start)/420))
  else gl.uniform4f(u.flash,0,0,0,0)
  // Conservative bounds include projected depth, recoil and suspension.
  const visible=(x,y,r)=>x+r>=left&&x-r<=left+960/zoom&&y+r>=top&&y-r<=top+520/zoom
  const clouds=[]
  for(let j=0;j<count();j++){
   const hp=s[993+j*3],mark=hulls[j].mark
   if(!hp&&!mark)continue
   const x=s[1011+j],dir=s[986+j],a=s[994+j*3]*Math.PI/180
   if(!visible(x,s[960+j],100)&&!mark&&!hulls[j].drop)continue
   if(bounds&&(x+56<bounds.x0||x-56>bounds.x1||s[960+j]+56<bounds.y0||s[960+j]-56>bounds.y1))continue
   const age=mark?(now-mark.start)/1000:10
   const pose=vehiclePose(j)
   const y=pose.y+4.5
   const radius=Math.min(1.38,6.65/([7,6,5,8,6,7][profile(j).hull]-1))*2.5
   gl.uniform1fv(u.shoe,treadTravel(j,pose))
   gl.uniform1f(u.roll,-facing[j]*wheelTravel[j]/radius)
   gl.uniform4f(u.scar,mark?.hx??100,(mark?.ty??0)+8.6,mark?3+mark.force*5:1,Math.max(0,1-age*4))
   submit(models[profile(j).hull],3,pose.cx,pose.cy+(hp?0:4),0,5,-pose.tilt*facing[j],facing[j],0,hp/100)
   if(mark&&hp<=65){
    const severe=hp<=30
    for(let i=0;i<7;i++){
     const t=(age+i*.179)%1.253/1.253
     if(t>age/1.253)continue
     clouds.push([x+mark.hx*facing[j]+t*(s[967]*.34+Math.sin(j+i)*7),y+mark.ty-t*(severe?42:25),-6,1.8+t*4,(1-t)*(severe?.72:.39)])
    }
   }
   if(hp){
    const recoil=kickback(j)
    if(recoil>0){
     submit(models[15],4,pose.gunX+dir*Math.cos(a)*34,pose.gunY-Math.sin(a)*34,-6,6*recoil)
    }
    submit(models[gunIndex(s[980+j])],0,pose.gunX,pose.gunY,-8,3.6,a,dir,13-4*recoil)
   }
  }
  if(phase===1&&!bombs.length){
   for(let j=0;j<(weapon===1?5:1);j++){
    const k=weapon===1?1018+j*5:968
    if(weapon===1&&s[k+4]!==1)continue
    const plume=plumes[j]
    for(let n=5;n<plume.length;n+=6){
     const [a,b]=plume[plume.length-n]
     if(visible(a,b-n*.13,14))clouds.push([a,b-n*.13,-2,1.4+n*.043,.5*(1-n/60)])
    }
    if(visible(s[k],s[k+1],26))submit(models[weapon<8?16+weapon:28+weapon-8],0,s[k],s[k+1],-3,[23,18,26,29,25,27,29,32,28,30,34,32][weapon]/10,Math.atan2(-s[k+3],s[k+2]))
   }
  }
  for(const hit of reactions){
   const t=(now-hit.start)/1000
   if(hit.kill&&t<1.1)submit(models[gunIndex(hit.kit)],0,hit.x-hit.side*55*t,hit.y-105*t+166*t*t,-10,2.8,-t*10)
  }
  // A volley always shares its weapon tint. Separate opaque smoke and fire.
  if(bursts.length)for(let kind=0;kind<2;kind++){
   let n=0
   for(const {x,y,id,start} of bursts){
    const t=(now-start)/650
    if(t>=1)continue
    const size=[132,83,130,165,136,92,162,268,155,140,84,245][id]/17
    tintLight(id)
    for(const [dx,dz,dy,r,fire] of animation[Math.floor(t*12)]){
     if(r<.01||fire!==kind)continue
     if(!visible(x+size*dx,y-size*dy,r*size+2))continue
     batch[n++]=x+size*dx;batch[n++]=y-size*dy;batch[n++]=size*dz-7
     batch[n++]=r*size*.43*Math.min(1,(1-t)*5)
     batch[n++]=t*.7;batch[n++]=1
    }
   }
   submitBatch(models[14+kind],kind?4:0,n)
  }
  if(clouds.length){
   gl.enable(gl.BLEND)
   gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.depthMask(false)
   let n=0
   for(const [x,y,z,size,alpha] of clouds){
    batch[n++]=x;batch[n++]=y;batch[n++]=z;batch[n++]=size
    batch[n++]=y*.07;batch[n++]=alpha
   }
   submitBatch(models[14],6,n)
   gl.depthMask(true);gl.disable(gl.BLEND)
  }
  if(partial)gl.disable(gl.SCISSOR_TEST)
  return canvas
 }
 canvas.onwebglcontextlost=()=>{renderer=null;setView(false)}
 return paint
}
