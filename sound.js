// Tone.js 15.1.22. Decode once, share the mixer and schedule overlapping
// voices on the audio clock, independent of animation frame timing.
function createMixer(){
 const ctx=Tone.getContext()
 ctx.lookAhead=.02
 const master=new Tone.Gain(0).toDestination()
 const limit=new Tone.Limiter(-2).connect(master)
 const battle=new Tone.Gain().connect(limit),feedback=new Tone.Gain().connect(limit)
 const echo=new Tone.FeedbackDelay({delayTime:.178,feedback:.19,wet:1})
 const distant=new Tone.Filter(1450,'lowpass').connect(new Tone.Gain(.13).connect(battle))
 echo.connect(distant)
 const lanes=Array.from({length:13},(_,i)=>{
  const lane=new Tone.Panner((i-6)*.115).connect(battle)
  lane.connect(echo)
  return lane
 })
 const at=x=>lanes[Math.max(0,Math.min(12,Math.round(x/80)))]
 const buffers={},active=new Set(),recent=new Map()
 let motor,flight,flame,fireX
 const clock=()=>ctx.immediate()+.008
 const output=(node,value)=>node.gain.rampTo(value,.02)
 const pan=x=>Math.max(-.8,Math.min(.8,(x-480)/600))
 for(const [key,base64] of Object.entries({engine,cannon,impact})){
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
  ctx.decodeAudioData(bytes.buffer).then(audio=>buffers[key]=audio)
   .catch(err=>console.warn('Could not decode '+key,err))
 }

 // Render short, non-musical sweeps and filtered noise into reusable buffers.
 // Separate random state keeps sound design independent of map and CPU seeds.
 let seed=927
 function make(name,duration,from,to,noise,cutoff,decay,pulse=0){
  const rate=24000,n=Math.ceil(duration*rate)
  const buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0)
  let phase=0,low=0
  for(let i=0;i<n;i++){
   const t=i/rate,u=i/n
   phase+=2*Math.PI*from*(to/from)**u/rate
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   low+=cutoff*(seed/2147483648-1-low)
   const tone=Math.sin(phase+.22*Math.sin(phase*2))
   const envelope=decay?Math.min(1,t*900,(duration-t)*100)*Math.exp(-u*decay):1
   const tremolo=pulse ? .68+.32*Math.sin(2*Math.PI*pulse*t) : 1
   out[i]=((1-noise)*tone+noise*low)*envelope*tremolo
  }
  buffers[name]=buffer
 }
 make('clack',.085,1350,215,.68,.82,5)
 make('servo',.095,310,530,.37,.22,4,43)
 make('thud',.45,118,29,.18,.15,4)
 make('quake',.94,78,27,.42,.09,3,17)
 make('hiss',.49,560,125,.96,.48,4)
 make('plasma',.38,1390,88,.25,.6,4,31)
 make('drain',.55,175,965,.25,.22,3,24)
 make('zap',.19,1840,146,.49,.78,3,88)
 make('vacuum',.68,410,35,.18,.29,3,11)
 make('ring',.25,1210,837,.18,.61,6)
 make('rise',.32,332,1350,.16,.4,3,22)
 make('fall',.38,565,146,.26,.4,3,16)
 make('radio',.11,824,690,.32,.78,4)
 make('burn',1,185,185,.98,.17,0,13)
 make('whistle',1,650,650,.81,.32,0,7)

 function voice(name,bus,gain,rate=1,delay=0,loop=false){
  if(!buffers[name]||(!loop&&active.size>=40))return
  const source=new Tone.ToneBufferSource({
   url:buffers[name],playbackRate:rate,loop,fadeIn:loop ? .04 : .001,
   fadeOut:loop ? .07 : .008,onended:node=>active.delete(node)
  }).connect(bus)
  active.add(source)
  const duration=loop?undefined:buffers[name].duration/rate
  source.start(clock()+delay,0,duration,gain)
  return source
 }
 function allowed(key,seconds){
  const t=ctx.immediate()
  if(t<(recent.get(key)||0))return false
  recent.set(key,t+seconds)
  return true
 }
 const drivePan=new Tone.Panner(0).connect(battle)
 const flightPan=new Tone.Panner(0).connect(battle)
 const firePan=new Tone.Panner(0).connect(battle)
 function stopMotor(){
  motor?.stop(clock());motor=null
 }
 function stopFlight(){
  flight?.stop(clock());flight=null
 }
 function reset(){
  for(const node of active)node.stop(clock())
  motor=flight=flame=null
  fireX=undefined
  recent.clear()
 }
 const launchRate=[1,1.4,1.6,.64,1.1,.78,1.25,.7,.88,1.75,1.32,.52]
 const accents=['clack','hiss','plasma','thud','drain','quake','hiss','vacuum','burn','zap','clack','vacuum']
 function fire(id,x,rare){
  const lane=at(x)
  stopMotor()
  stopFlight()
  if(id===1){
   for(let i=0;i<5;i++){
    voice('cannon',lane,.15,1.42+i*.08,i/30)
    voice('hiss',lane,.17,1+i*.11,i/30)
   }
  }else{
   voice('cannon',lane,.49,launchRate[id])
   voice(accents[id],lane,.27,id===11 ? .72 : id===6?1.8:1)
   if(id===3||id===10)voice('clack',lane,.32,.73,.11)
   if(id===9)voice('zap',lane,.18,1.33,.058)
   if(id===7)voice('drain',lane,.13,.68,.045)
  }
  if(rare)voice('ring',lane,.18,1.7)
  flightPan.pan.value=pan(x)
  flight=voice('whistle',flightPan,.055,launchRate[id],0,true)
 }
 function hit(id,x){
  const lane=at(x),many=id===1||id===10
  voice('impact',lane,many ? .26 : .59,[1,1.35,1.2,.77,1.1,.84,1.25,.68,.85,1.6,1.3,.52][id])
  if(many){voice('clack',lane,.2,1.1+x/1600);return}
  if(id===11){
   voice('drain',lane,.18,.65)
   voice('quake',lane,.42,.78,.26)
  }else if(id===9){
   for(const [i,bolt] of bolts.entries())voice('zap',at(bolt[2]),.24,1+i*.31,i*.068)
  }else if(id===4)voice('drain',at(pos(shot.j)),.18,1.4,.08)
  else if(id===5||id===7)voice('quake',lane,.31,id===5?1:.86)
  else if(id===2)voice('plasma',lane,.14,1.6)
  else voice(id===8||id===6?'hiss':'thud',lane,.23,id===3 ? .73 : 1)
 }
 function cue(kind,x=480){
  if(!allowed(kind,kind==='aim' ? .085 : .13))return
  const lane=at(x)
  switch(kind){
   case 'direct':voice('ring',lane,.16,.77);break
   case 'kill':voice('quake',lane,.26,.88,.04);voice('clack',lane,.33,.52,.21);break
   case 'split':voice('clack',lane,.35,.72);voice('hiss',lane,.3,1.5);break
   case 'pickup':voice('clack',lane,.38);voice('rise',feedback,.115,1.5,.05);break
   case 'supply':voice('thud',lane,.21,1.4);voice('clack',lane,.32,.7,.1);voice('clack',lane,.27,1.2,.2);break
   case 'rankUp':voice('rise',feedback,.16);voice('ring',feedback,.11,1.1,.19);break
   case 'rankDown':voice('fall',feedback,.17);break
   case 'win':voice('thud',feedback,.25);voice('rise',feedback,.16,.71,.12);voice('hiss',feedback,.12,.8,.24);break
   case 'draw':voice('fall',feedback,.15,.78);break
   case 'empty':voice('clack',feedback,.24,.6);voice('clack',feedback,.21,.6,.095);break
   case 'ready':voice('radio',feedback,.11);break
   case 'equip':voice('clack',feedback,.29,.8);voice('servo',feedback,.15,.82,.055);break
   case 'aim':voice('servo',feedback,.075);break
   case 'click':voice('clack',feedback,.16,1.5);break
  }
 }
 let lastUpdate=0
 function update(){
  if((s[972]!==1||bombs.length)&&flight)stopFlight()
  if(ctx.immediate()<lastUpdate+.05)return
  lastUpdate=ctx.immediate()
  if(motor){
   motor.playbackRate.rampTo(1+Math.abs(s[1139+s[966]])*.26,.08)
   drivePan.pan.rampTo(pan(pos(s[966])),.06)
  }
  if(flight){
   flightPan.pan.rampTo(pan(s[968]),.055)
   flight.playbackRate.rampTo(launchRate[shot.id]*Math.max(.5,1-s[971]/980),.06)
  }
  if(fireX!==fires[0]?.x){
   fireX=fires[0]?.x
   if(fireX!==undefined){
    firePan.pan.rampTo(pan(fireX),.08)
    flame??=voice('burn',firePan,.12,1,0,true)
   }else if(flame){flame.stop(clock());flame=null}
  }
 }
 return {fire,hit,cue,update,reset,stopMotor,
  drive(x){
   if(motor)return
   drivePan.pan.value=pan(x)
   motor=voice('engine',drivePan,.24,1,0,true)
  },
  mix(muted,fx,ui){
   output(master,muted?0:.86)
   output(battle,fx/100)
   output(feedback,ui/100)
  }}
}

const sound=(()=>{
 let mixer,muted=false,unlocked=false
 const fx=$('battleVolume'),ui=$('cueVolume'),button=$('sound')
 try{
  const prefs=JSON.parse(localStorage.getItem('ember-ridge-audio'))
  if(prefs){
   muted=!!prefs.muted
   fx.value=prefs.fx;ui.value=prefs.ui
  }
 }catch{}
 function apply(save=false){
  button.textContent=muted?'Sound off':'Sound on'
  button.setAttribute('aria-pressed',!muted)
  mixer?.mix(muted||document.hidden||!unlocked,+fx.value,+ui.value)
  if(save)try{localStorage.setItem('ember-ridge-audio',JSON.stringify({muted,fx:fx.value,ui:ui.value}))}catch{}
 }
 function unavailable(err){
  console.warn('Game audio unavailable',err)
  mixer=null
  button.textContent='Audio unavailable'
  button.disabled=fx.disabled=ui.disabled=true
 }
 function unlock(){
  if(!mixer||muted)return
  if(!unlocked||Tone.getContext().state!=='running'){
   unlocked=true
   Tone.start().catch(unavailable)
   apply()
  }
 }
 const current=()=>unlocked&&!muted&&!document.hidden?mixer:null
 apply()
 try{mixer=createMixer()}catch(err){unavailable(err)}
 for(const event of ['pointerdown','keydown','click'])window.addEventListener(event,unlock,true)
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)mixer?.reset()
  apply()
 })
 button.onclick=()=>{
  muted=!muted
  if(muted)mixer?.reset()
  else unlock()
  apply(true)
  current()?.cue('ready')
 }
 fx.oninput=ui.oninput=()=>apply(true)
 fx.onchange=()=>current()?.cue('supply')
 ui.onchange=()=>current()?.cue('ready')
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('button')
  if(b&&!b.closest('section')&&b!==button)current()?.cue('click')
 })
 return {
  cue:(kind,x)=>current()?.cue(kind,x),
  fire:(id,x,rare)=>current()?.fire(id,x,rare),
  hit:(id,x)=>current()?.hit(id,x),
  drive:x=>current()?.drive(x),
  stopMotor:()=>mixer?.stopMotor(),
  reset:()=>mixer?.reset(),
  update:()=>current()?.update()
 }
})()
