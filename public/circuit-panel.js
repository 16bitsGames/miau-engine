// Compact instrument cluster and live circuit map. The motor shares the game's mute control.
export function circuitPanel(viewport){
  const canvas=document.createElement('canvas');
  canvas.width=460;canvas.height=300;
  canvas.id='circuit-panel';canvas.hidden=true;
  viewport.append(canvas);
  const ctx=canvas.getContext('2d');
  let voice,track,points,project,next=0;
  function motor(audio,kph){
    if(!audio || audio.state!=='running')return;
    if(!voice){
      const gain=audio.createGain(),low=audio.createBiquadFilter();
      low.frequency.value=430;gain.gain.value=.03;
      low.connect(gain).connect(audio.destination);
      const layers=['triangle','sawtooth','triangle'].map(type=>{
        const osc=audio.createOscillator();osc.type=type;osc.connect(low);osc.start();return osc;
      });
      voice={layers,gain};
    }
    const rev=34+kph*.4+(kph%31)*1.15;
    voice.layers.forEach((osc,i)=>osc.frequency.setTargetAtTime(rev*[1,1.006,2][i],audio.currentTime,.095));
  }
  function hide(){
    canvas.hidden=true;
    viewport.classList.remove('guided-race');
    if(voice){
      voice.layers.forEach(o=>o.stop());
      voice.gain.disconnect();voice=null;
    }
  }
  function draw(path,cars,own,speed,max,audio){
    if(!path)return hide();
    canvas.hidden=false;
    viewport.classList.add('guided-race');
    if(performance.now()<next)return;
    next=performance.now()+40;
    const kph=Math.round(Math.abs(speed)*3.6);
    motor(audio,kph);
    if(track!==path){
      track=path;
      const xs=path.line.map(v=>v.x),zs=path.line.map(v=>v.z);
      const x=Math.min(...xs),z=Math.min(...zs);
      const unit=209/Math.max(Math.max(...xs)-x,Math.max(...zs)-z);
      project=p=>[30+(p.x-x)*unit,44+(p.z-z)*unit];
      points=new Path2D();
      for(const p of path.line)points.lineTo(...project(p));
    }
    ctx.clearRect(0,0,460,300);
    ctx.fillStyle='#07142fea';ctx.beginPath();ctx.roundRect(0,0,460,300,26);ctx.fill();
    ctx.lineWidth=16;ctx.strokeStyle='#465374';ctx.stroke(points);
    ctx.lineWidth=3;ctx.strokeStyle='#d5f4ff';ctx.stroke(points);
    for(const p of [...cars,own]){
      ctx.beginPath();ctx.arc(...project(p),p===own?12:7,0,Math.PI*2);
      ctx.fillStyle=p===own?'#ffca2d':'#fe5779';ctx.fill();
      ctx.strokeStyle='#0b1231';ctx.stroke();
    }
    ctx.fillStyle='#ffce32';ctx.font='italic 900 81px system-ui';ctx.textAlign='center';
    ctx.fillText(kph,350,158);
    ctx.fillStyle='white';ctx.font='bold 23px system-ui';ctx.fillText('KM/H',350,198);
    for(let i=0;i<12;i++){
      ctx.fillStyle=i<Math.abs(speed)/max*12?(i>9?'#ff5472':'#33efdb'):'#334367';
      ctx.fillRect(267+i*14,224,10,21);
    }
  }
  return {hide,draw};
}
