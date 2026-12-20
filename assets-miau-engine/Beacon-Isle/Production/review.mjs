import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const dir=fs.readFileSync('capture.txt','utf8').replaceAll('\\','/'),f=JSON.parse(fs.readFileSync('frames.json'))
for(let [n,a] of Object.entries(f)){console.log(n,a.length,(a.at(-1)-a[0]).toFixed(2))}
fs.writeFileSync('shots.txt',Array.from({length:16},(_,i)=>"file '"+dir+"/play"+f.play.findIndex(t=>t-f.play[0]>=i+.4)+".jpg'").join('\n'))
run('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i','shots.txt','-vf','scale=300:168,tile=4x4','-frames:v','1','timing.jpg'])
