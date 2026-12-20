import {unzipSync,zipSync,strFromU8,strToU8} from 'three/addons/libs/fflate.module.js'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const file='../Beacon-Isle-Web.zip',z=unzipSync(fs.readFileSync(file))
z['i18n.js']=strToU8(strFromU8(z['i18n.js']).replace('await change(code,false)',"await change('en',false)"))
z['main.js']=strToU8(strFromU8(z['main.js']).replaceAll('Interagir com ','Interact with ').replaceAll('Usar porta','Use door').replaceAll('Dirigir ','Drive ').replaceAll('Espaço freia · E sai','Space to brake · E to exit'))
z['README.txt']=strToU8('Beacon Isle | Miau Engine\nExtract and serve this folder over HTTP. Open index.html on the local server.\nWASD to move. Press E near the crystal, gate and portal. Press R to restart.\n')
delete z['LEIA-ME.txt']
fs.writeFileSync(file,zipSync(z))
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{let p=await b.newPage({locale:'pt-BR'});p.on('pageerror',e=>console.log(e.message));await p.route('**/*',r=>{let k=new URL(r.request().url()).pathname.slice(1);return z[k]?r.fulfill({body:Buffer.from(z[k]),contentType:({js:'text/javascript',css:'text/css',html:'text/html',json:'application/json',png:'image/png'})[k.split('.').pop()]||'application/octet-stream'}):r.abort()});await p.goto('http://localhost:17854/index.html');await p.waitForTimeout(4000);console.log((await p.locator('body').innerText()).slice(-600))}finally{await b.close()}
