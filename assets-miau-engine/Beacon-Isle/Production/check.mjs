import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const dir=fs.readFileSync('capture.txt','utf8').replaceAll('\\','/'),f=JSON.parse(fs.readFileSync('frames.json'))
for(let [n,a] of Object.entries(f)){console.log(n,a.length,(a.at(-1)-a[0]).toFixed(2))}
fs.writeFileSync('inspect.txt',Object.entries(f).flatMap(([n,a])=>[.38,.78].map(v=>"file '"+dir+"/"+n+Math.floor(a.length*v)+".jpg'")).join('\n'))
run('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i','inspect.txt','-vf','scale=400:225,tile=4x5','-frames:v','1','sheet.jpg'])
