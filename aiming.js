// The bot runs the same Wasm search on an isolated copy of the battlefield.
function botThread(){
 let wasm,ptr,scratch,state
 self.onmessage=({data})=>{
  if(data.module){
   wasm=new WebAssembly.Instance(data.module).exports
   ptr=wasm.blood_alloc(1145*8,8)
   scratch=wasm.blood_alloc(1145*8,8)
   state=new Float64Array(wasm.memory.buffer,ptr,1145)
  }
  state.set(data.state)
  wasm.ridge_bot(ptr,1145,scratch,1145,data.error)
  self.postMessage({id:data.id,angle:state[997],power:state[998]})
 }
}
let botWorker,botRequest=0,aimReady=false
function planAim(){
 const id=++botRequest,error=Math.random()*12-6
 aimReady=false
 const fallback=()=>{
  botWorker?.terminate()
  botWorker=null
  if(id!==botRequest)return
  e.ridge_bot(...args,scratch,1145,error)
  aimReady=true
 }
 try{
  const first=!botWorker
  if(first){
   const url=URL.createObjectURL(new Blob(['('+botThread.toString()+')()'],{type:'text/javascript'}))
   try{botWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
   botWorker.onmessage=({data})=>{
    if(data.id!==botRequest)return
    s[997]=data.angle;s[998]=data.power
    aimReady=true
   }
  }
  botWorker.onerror=fallback
  botWorker.postMessage({id,error,state:s.slice(),module:first?gameModule:null})
 }catch{fallback()}
}
