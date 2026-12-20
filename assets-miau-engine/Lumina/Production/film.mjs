import fs from 'node:fs'
import {chromium} from 'playwright-core'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1280,height:720},locale:'en-US'})
p.setDefaultTimeout(12000)
const wait=n=>p.waitForTimeout(n)
const c=await p.context().newCDPSession(p),dir=fs.mkdtempSync(process.env.TEMP+'/Lumina-')
let active='',frames={}
c.on('Page.screencastFrame',({data,sessionId,metadata})=>{c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});if(active){let a=frames[active];fs.writeFileSync(dir+'/'+active+a.length+'.jpg',Buffer.from(data,'base64'));a.push(metadata.timestamp)}})
const start=async n=>{frames[n]=[];active=n;await c.send('Page.startScreencast',{format:'jpeg',quality:89,maxWidth:1280,maxHeight:720});await wait(450)}
async function end(){await wait(450);await c.send('Page.stopScreencast');console.log(active,frames[active].length);active='';fs.writeFileSync('frames.json',JSON.stringify(frames))}

fs.writeFileSync('capture.txt',dir)
try{
await p.goto('https://miauengine.site/?exemplo=lumina',{waitUntil:'domcontentloaded'})
await p.locator('#open-scenes').click()
const options=await p.locator('#project-start-scene option').allTextContents();console.log(options)
for(let i of [0,3,4,5,8,10,12,14]){
if(i)await p.locator('#open-scenes').click()
await p.selectOption('#project-start-scene',{index:i});await p.keyboard.press('Escape');await p.locator('#play').click();await wait(1100)
const style=await p.addStyleTag({content:'body *{visibility:hidden!important} #viewport>canvas:first-of-type{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important}'})
await wait(250);await start('c'+i)
async function move(k,t){await p.keyboard.down(k);await wait(t);await p.keyboard.up(k)}
await move('w',i===0?1260:900);await move(i%2?'a':'d',670);await p.keyboard.press('Space');await move('w',850);await p.screenshot({path:'c'+i+'.jpg',quality:78});await move(i%2?'d':'a',900);await move('w',720);await end()
await style.evaluate(e=>e.remove());await p.locator('#play').click();await wait(700)
}
}finally{await b.close()}
