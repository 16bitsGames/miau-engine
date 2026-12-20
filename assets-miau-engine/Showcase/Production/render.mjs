import fs from 'node:fs'
import {execFileSync as run} from 'node:child_process'
process.chdir(new URL('.',import.meta.url).pathname.slice(1))
const dir=fs.readFileSync('capture.txt','utf8').replaceAll('\\','/'),f=JSON.parse(fs.readFileSync('frames.json'))

import {spawn} from 'node:child_process'
import {once} from 'node:events'
let dirs={}
for(let name of ['Lumina','Porto']){
let base='../../'+name+'/Production/'
let sets=JSON.parse(fs.readFileSync(base+'frames.json'))
Object.assign(f,sets)
for(let n of Object.keys(sets))dirs[n]=fs.readFileSync(base+'capture.txt','utf8')
}
const cuts=[['c0',5,0,5],['c3',5,0,5],['kikoc',10,0.2,9.8],['costa',3,3.5,6.05],['costab',5,5.55,9.7],...[[5,4,182,416],[2,3,200,418],[4,2,302,454],[6,3,100,242]].map(([i,d,a,b])=>{let n='r'+i+'_',z=f[n];return [n,d,z[a]-z[0],z[b]-z[0]]}),['intro',5,0,5]]
let filters=['setsar=1']
for(const [t,title] of [[0,'Lumina'],[10,'Kiko and the Three Moons'],[20,'Costa Veloz'],[28,'Porto 07']]){
let alpha=":alpha='clip(min((t-"+(t+.2)+")*3,("+ (t+3.9)+"-t)*2),0,1)'"
for(const [txt,y,size,col] of [[['3D ADVENTURE','2D PLATFORMER','3D RACING','FIRST-PERSON SHOOTER'][t/10],574,18,'0xffe49b'],[title,601,40,'white']])filters.push("drawtext=fontfile=type.ttf:fontsize="+size+":fontcolor="+col+":shadowcolor=black@0.9:shadowx=2:shadowy=2:borderw=2:bordercolor=black@0.35:x=64:y="+y+":text='"+txt+"'"+alpha)
}
const D=45,logo='../../Miau-Engine-Vinheta.mp4'
run('ffmpeg',['-loglevel','error','-y','-i',logo,'-vf','fps=30','-q:v','2',dir+'/logo%d.jpg'])
let rate=48000,pcm=Buffer.alloc(rate*D*2),S=Math.sin,pi=Math.PI
for(let i=0;i<rate*40;i++){
let t=i/rate,bar=Math.floor(t/2.5),v=t%2.5,u=t%.3125,b=t%.625,j=Math.floor(v/.3125),r=[50,46,53,48,50,46,43,45,46,53,48,50,43,46,45,50][bar]
let hz=m=>440*2**((m-69)/12),ch=[0,[50,43].includes(r)?3:4,7,12,14],a=0
for(let d of ch.slice(0,4)){let x=2*pi*hz(r+d)*v;a+=.045*(S(x)+.4*S(x*1.003))*Math.sin(pi*v/2.5)**.6}
let m=ch[[0,3,2,1,2,4,3,2][j]],x=2*pi*hz(r+m+12)*u
a+=(S(x)+.23*S(x*2.01))*.114*Math.exp(-9*u)*Math.min(1,u*140,(.3125-u)*80)
if(t>=5)a+=.16*S(2*pi*(52*b+2*(1-Math.exp(-34*b))))*Math.exp(-14*b)+.11*S(pi*hz(r)*b)*S(pi*b/.625)**2
if(t>=10)a+=.035*(Math.random()-.5)*Math.exp(-32*u)
pcm.writeInt16LE(Math.round(32767*a*Math.min(1,t*3,(40-t)*1.25)),i*2)}
fs.writeFileSync(dir+'/score.raw',pcm)
fs.copyFileSync('C:/Windows/Fonts/seguisb.ttf','type.ttf')
const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-f','s16le','-ar','48000','-i',dir+'/score.raw','-i',logo,'-filter_complex',"[0:v]split=5[m][j][k][l][q];[m]trim=end_frame=300,setpts=PTS-STARTPTS[A];[j]trim=start_frame=300:end_frame=600,setpts=PTS-STARTPTS,crop=800:450:240:136,scale=1280:720[B];[k]trim=start_frame=600:end_frame=690,setpts=PTS-STARTPTS[C];[l]trim=start_frame=690:end_frame=840,setpts=PTS-STARTPTS,crop=864:486:208:110,scale=1280:720[D];[q]trim=start_frame=840,setpts=PTS-STARTPTS[E];[A][B][C][D][E]concat=n=5:v=1:a=0,"+filters.join(',')+",fade=out:st="+(D-.6)+":d=0.6[v];[2:a]adelay=40000:all=1[sting];[1:a][sting]amix=inputs=2:normalize=0,alimiter=limit=0.88[a]",'-map','[v]','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart','../Miau-Engine-Showcase.mp4'],{stdio:['pipe','ignore','inherit']})
for(let [n,d,a,b] of cuts){let k=0,ts=f[n];for(let i=0;i<d*30;i++){
let at=a+i/(d*30)*(b-a)
if(ts)while(k+1<ts.length&&ts[k+1]-ts[0]<=at)k++
let path=(dirs[n]||dir)+'/'+(ts?n+k:'logo'+(i+1))+'.jpg'
if(!proc.stdin.write(fs.readFileSync(path)))await once(proc.stdin,'drain')
}}
proc.stdin.end();console.log(D,await once(proc,'close'));fs.unlinkSync('type.ttf')
