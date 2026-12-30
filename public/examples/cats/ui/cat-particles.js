// Screen-space effects: the resident stays in the 3D scene while paws fly to the HUD.
export function createCatParticles({document,iconUrl,random=Math.random}={}){
 let canvas,ctx,bursts=[];
 let icon;
 function clear(){bursts=[];canvas?.remove();canvas=ctx=null}
 function play({x,y,target,onArrival,reduced=false}){
  if(reduced||!target||![x,y,target.x,target.y].every(Number.isFinite))return;
  if(!icon){icon=document.createElement('img');icon.src=iconUrl}
  if(!canvas){canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6';ctx=canvas.getContext('2d');if(!ctx){canvas=null;return}document.body.appendChild(canvas)}
  bursts.push({x,y,target,onArrival,t:0,seeds:Array.from({length:12},()=>random())});
  if(bursts.length>8)bursts.shift();
 }
 function paw(x,y,size,alpha){ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.globalAlpha=alpha;
 if(icon.naturalWidth){
  ctx.beginPath();ctx.arc(0,0,.5,0,Math.PI*2);ctx.clip();
  ctx.drawImage(icon,-.5,-.5,1,1);ctx.restore();return;
 }
 ctx.fillStyle='#f45bc3';ctx.strokeStyle='#fff';ctx.lineWidth=.12;ctx.beginPath();ctx.ellipse(0,.14,.32,.27,0,0,Math.PI*2);ctx.fill();ctx.stroke();for(const [a,b]of [[-.35,-.15],[-.13,-.38],[.16,-.38],[.37,-.13]]){ctx.beginPath();ctx.ellipse(a,b,.13,.17,a,0,Math.PI*2);ctx.fill();ctx.stroke()}ctx.restore()}
 function update(dt){
  if(!ctx)return;
  const width=document.documentElement.clientWidth,height=document.documentElement.clientHeight;
  const scale=Math.max(.75,Math.min(3,Math.min(width,height)/768));
  const ratio=Math.min(2,document.defaultView?.devicePixelRatio||1);
  const w=Math.round(width*ratio),h=Math.round(height*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  for(const b of bursts){b.t+=Math.max(0,dt);const p=Math.min(1,b.t/.48);
   if(b.t>=.77&&b.onArrival){b.onArrival();b.onArrival=null}
   if(p<1){ctx.globalAlpha=(1-p)*.85;ctx.strokeStyle='#fff4ad';ctx.lineWidth=(3*(1-p)+1)*scale;ctx.beginPath();ctx.arc(b.x,b.y,(12+72*(1-(1-p)**3))*scale,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<12;i++){const a=i*Math.PI/6+b.seeds[i]*.35,r=(24+64*p)*scale*( .65+b.seeds[i]*.5),s=7*scale*(1-p);const x=b.x+Math.cos(a)*r,y=b.y+Math.sin(a)*r;ctx.fillStyle=i%2?'#fff':'#ffd98b';ctx.beginPath();ctx.moveTo(x,y-s*2);ctx.lineTo(x+s*.6,y);ctx.lineTo(x,y+s*2);ctx.lineTo(x-s*.6,y);ctx.closePath();ctx.fill()}
   }
   for(let i=0;i<3;i++){
    const t=(b.t-.12-i*.075)/.65;
    if(t<0||t>1)continue;
    const q=t*t,side=i-1;
    const startX=b.x+side*38*scale,startY=b.y-(i===1?44:14)*scale;
    const controlX=startX+side*85*scale;
    const controlY=Math.max(24*scale,Math.min(startY,b.target.y)-42*scale);
    const x=(1-q)**2*startX+2*(1-q)*q*controlX+q*q*b.target.x;
    const y=(1-q)**2*startY+2*(1-q)*q*controlY+q*q*b.target.y;
    paw(x,y,44*scale*(1-.18*q),Math.min(1,(1-t)*8));
   }
  }
  ctx.globalAlpha=1;bursts=bursts.filter(b=>b.t<1.05);if(!bursts.length)clear();
 }
 return{play,update,clear};
}
