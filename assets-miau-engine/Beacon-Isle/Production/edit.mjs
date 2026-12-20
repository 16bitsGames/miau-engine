import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const dir=fs.readFileSync('capture.txt','utf8').replaceAll('\\','/'),f=JSON.parse(fs.readFileSync('frames.json'))

import {spawn} from 'node:child_process'
import {once} from 'node:events'
const cuts=[
['play',4,4.3,8.3,'BEACON ISLE','A playable island built in the browser'],
['intro',5,0,5,'',''],
['blank',4,0,2.75,'01    TERRAIN','Sculpt the first ridge'],
['land',6,0,4.24,'02    COASTLINE','Shape the bay and paint a path to the gate'],
['forest',5,0,3.82,'03    SCENERY','Place objects from the 3D catalog'],
['world',6,0,3.54,'04    LANDMARKS','A lighthouse guides the player toward the portal'],
['avatar',6,0,5.1,'05    CHARACTER','Preview the run and jump animations'],
['light',6,0,5.25,'06    LIGHTING','Compare night and day in the scene'],
['graph',7,0,3.7,'07    MIAU GRAPH','Link the crystal to the gate with a power check'],
['script',5,0,2.52,'08    JAVASCRIPT','Rotate the crystal by 90 degrees per second'],
['hud',5,0,2.4,'09    OBJECTIVES','Give the player a mission'],
['drive',6,0,4.54,'10    VEHICLES','Take the island rover for a spin'],
['play',4,0,3.85,'11    PLAYTEST','Press E to activate the crystal'],
['play',5,3.85,8.3,'12    GATE','The gate now has power'],
['play',7,8.3,15.3,'13    PORTAL','Reach the portal and earn 100 points'],
['world',5,1,3.5,'BEACON ISLE','Made with Miau Engine     /     miauengine.site']]
const D=cuts.reduce((a,x)=>a+x[1],0)
let t=0,filters=[]
for(let [n,d,a,b,title,label] of cuts){
if(title){let when=":enable='between(t,"+t+","+(t+d-.01)+")'"
filters.push("drawbox=x=0:y=648:w=1280:h=72:color=0x0b0820:t=fill"+when,"drawtext=fontfile=type.ttf:fontsize=19:fontcolor=0x50ede3:x=64:y=674:text='"+title+"'"+when,"drawtext=fontfile=type.ttf:fontsize=25:fontcolor=white:x=340:y=670:text='"+label+"'"+when)}
t+=d}
fs.copyFileSync('C:/Windows/Fonts/seguisb.ttf',dir+'/type.ttf')
const logo='../../Miau-Engine-Vinheta.mp4'
run('ffmpeg',['-loglevel','error','-y','-i',logo,'-vf','fps=30','-q:v','2',dir+'/logo%d.jpg'])
let rate=48000,pcm=Buffer.alloc(rate*D*2)
const tau=Math.PI*2,S=Math.sin
for(let i=0;i<rate*D;i++){
let time=i/rate,j=Math.floor(time*4),u=time-j/4,beat=time%.5,root=[50,46,53,48][Math.floor(time/2)%4],freq=220*2**((root-57)/12),note=[12,19,24,27,31,24,19,22][j%8]
if(root===46||root===53)note=note===27?28:note
let phase=tau*u*freq*2**(note/12)
let s=(S(phase)+.18*S(2*phase))*Math.exp(-10*u)*.105*Math.min(1,u*180)+.115*S(tau*freq/2*beat)*S(Math.PI*beat*2)**2+.15*S(tau*(54*beat+2.4*(1-Math.exp(-beat*42))))*Math.exp(-beat*17)
s+=.025*(Math.random()-.5)*Math.exp(-u*38)
if(time>=4&&time<9)s=0
s*=Math.min(1,time*5,Math.abs(time-4)*4,Math.abs(time-9)*3,(D-time)*.7,Math.min(u,.25-u)*400)
pcm.writeInt16LE(Math.round(32767*s),2*i)}
fs.writeFileSync(dir+'/score.raw',pcm)
fs.copyFileSync(dir+'/type.ttf','type.ttf')
const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-f','s16le','-ar','48000','-i',dir+'/score.raw','-i',logo,'-filter_complex',"[0:v]scale=1152:648,pad=1280:720:64:0:0x0b0820,"+filters.join(',')+",fade=out:st="+(D-.6)+":d=0.6[v];[2:a]adelay=4000:all=1[sting];[1:a][sting]amix=inputs=2:normalize=0,alimiter=limit=0.88[a]",'-map','[v]','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','../Beacon-Isle.mp4'],{stdio:['pipe','ignore','inherit']})
for(let [n,d,a,b] of cuts){let k=0,ts=f[n];for(let i=0;i<d*30;i++){
let at=a+i/(d*30)*(b-a)
if(ts)while(k+1<ts.length&&ts[k+1]-ts[0]<=at)k++
let path=dir+'/'+(ts?n+k:'logo'+(i+1))+'.jpg'
if(!proc.stdin.write(fs.readFileSync(path)))await once(proc.stdin,'drain')
}}
proc.stdin.end();console.log(D,await once(proc,'close'));fs.unlinkSync('type.ttf')
