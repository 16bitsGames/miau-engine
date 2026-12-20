import {chromium} from 'playwright-core'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const scene=JSON.parse(fs.readFileSync('../Beacon-Isle.miau.json')).scene
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const p=await b.newPage({viewport:{width:1280,height:720},locale:'en-US'})
p.setDefaultTimeout(7000)
p.on('pageerror',e=>console.log(e.message))
await p.route('**/main.js*',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replaceAll('Interagir com ','Interact with ').replaceAll('Usar porta','Use door').replaceAll('Arraste as setas X, Y e Z para mover por eixo','Drag the arrows to move').replaceAll('Arraste o fundo para orbitar','Drag the background to orbit').replaceAll('Shift+clique para selecionar várias peças','Shift+click to select multiple objects')})})
let demo=scene
await p.route('**/examples/quickstarts.js*',r=>r.fulfill({contentType:'application/javascript',body:'export const arenaExample=()=>('+JSON.stringify(demo)+'), platformExample=arenaExample,sideScrollerExample=arenaExample'}))
const wait=n=>p.waitForTimeout(n),click=id=>p.locator('#'+id).click(),key=k=>p.keyboard.press(k)
async function open(){await p.goto('http://127.0.0.1:17853/?exemplo=arena');await p.waitForSelector('#play');await wait(1600)}
async function snap(n){console.log(n,(await p.locator('body').innerText()).slice(-340));await p.screenshot({path:n+'.jpg',quality:75})}
try{
await open();await click('play');await wait(1800);await key('e');await wait(600);const walk=async ms=>{await p.keyboard.down('w');await wait(ms);await p.keyboard.up('w');await wait(350)};await walk(2600);await key('e');await wait(800);await snap('gate');await walk(950);await snap('arrival');await key('e');await wait(1200);await snap('win')
}finally{await b.close()}
