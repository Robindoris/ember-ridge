// Optional browser integration test. Uses a fresh offline browser profile.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')

async function test(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto(pathToFileURL(__dirname+'/index.html').href)
  await page.waitForFunction(()=>document.getElementById('xp').textContent)
  await page.click('#scores')
  await page.waitForFunction(()=>Tone.getContext().state==='running'&&Tone.immediate()>.15)
  await page.evaluate(()=>{
   const wave=new Tone.Waveform(4096)
   Tone.getDestination().connect(wave)
   window.peak=()=>wave.getValue().reduce((a,b)=>Math.max(a,Math.abs(b)),0)
  })
  const peaks=await page.evaluate(async()=>{
   const wait=async ms=>{
    const end=Tone.immediate()+ms/1000
    while(Tone.immediate()<end)await new Promise(resolve=>setTimeout(resolve,10))
   }
   await wait(150)
   const result=[]
   shot={id:0,j:0}
   for(let id=0;id<12;id++){
    sound.fire(id,180,false)
    await wait(100)
    result.push(peak())
    sound.hit(id,700)
    await wait(140)
    result.push(peak())
    sound.reset()
   }
   for(const cue of ['split','supply','direct','kill','pickup','rankUp','rankDown','equip','win'])sound.cue(cue)
   for(let n=0;n<6;n++)sound.hit(10,480)
   await wait(110)
   result.push(peak())
   return result
  })
  assert.ok(peaks.every(value=>value>0&&value<1),JSON.stringify(peaks))
  await page.locator('#battleVolume').fill('37')
  await page.locator('#cueVolume').fill('52')
  await page.click('#closeScores')
  await page.click('#sound')
  await page.keyboard.press('Space')
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(()=>peak()),0)
  await page.reload()
  assert.equal(await page.locator('#sound').textContent(),'Sound off')
  assert.equal(await page.inputValue('#battleVolume'),'37')
  assert.equal(await page.inputValue('#cueVolume'),'52')
  await page.click('#sound')
  await page.waitForFunction(()=>Tone.getContext().state==='running')
  assert.deepEqual(errors,[])
  console.log('Offline weapon audio, overlapping effects, mute and saved levels passed. Sampled peak',Math.max(...peaks))
 }finally{await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
