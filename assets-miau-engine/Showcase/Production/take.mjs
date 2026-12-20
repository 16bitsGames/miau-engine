import fs from 'node:fs'
import {chromium} from 'playwright-core'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1280,height:720},locale:'en-US'})
p.setDefaultTimeout(12000)
const wait=n=>p.waitForTimeout(n)
const c=await p.context().newCDPSession(p),dir=fs.readFileSync('capture.txt','utf8')
let active='',frames=JSON.parse(fs.readFileSync('frames.json'))
c.on('Page.screencastFrame',({data,sessionId,metadata})=>{c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});if(active){let a=frames[active];fs.writeFileSync(dir+'/'+active+a.length+'.jpg',Buffer.from(data,'base64'));a.push(metadata.timestamp)}})
const start=async n=>{frames[n]=[];active=n;await c.send('Page.startScreencast',{format:'jpeg',quality:89,maxWidth:1280,maxHeight:720});await wait(450)}
async function end(){await wait(450);await c.send('Page.stopScreencast');console.log(active,frames[active].length);active='';fs.writeFileSync('frames.json',JSON.stringify(frames))}

fs.writeFileSync('capture.txt',dir)
try{for(let n of ['kiko','costa']){
await p.goto('https://miauengine.site/?exemplo='+n,{waitUntil:'domcontentloaded'})
await wait(4800);await p.locator('#play').click();await wait(900)
console.log((await p.locator('body').innerText()).slice(-450))
console.log(await p.locator('canvas:visible').evaluateAll(es=>es.map(e=>[e.id,e.parentElement.id,e.className,e.offsetWidth])))
await p.locator('canvas:visible').first().evaluate(e=>e.classList.add('gameview'));if(n==='kiko')await p.addStyleTag({content:'body *{visibility:hidden!important} #viewport>canvas.gameview{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important}'})

await p.mouse.click(640,360);await start(n+'b')
if(n==='kiko'){
await p.keyboard.down('d')
for(let j=0;j<12;j++){await wait(j?560:340);await p.keyboard.press('Space',{delay:240})}
await p.keyboard.up('d')
}else{await p.keyboard.press('e');await wait(500);await p.keyboard.press('k');await wait(500);await p.keyboard.down('w');await wait(4650);await p.keyboard.down('d');await wait(550);await p.keyboard.up('d');await wait(3300);await p.keyboard.up('w')}
await end()
}}finally{await b.close()}
