import { mountAnimationTimeline, putTimelineKey, renderTimelineKeys } from './animation-timeline.js';
import { vectorPose, vectorRootTrack } from './vector-animation.js';

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const ranges={x:[-4096,4096,1],y:[-4096,4096,1],rz:[-360,360,1],w:[.05,8,.05],h:[.05,8,.05]};
const labels={x:'Deslocamento X',y:'Deslocamento Y',rz:'Rotação (°)',w:'Escala X',h:'Escala Y'};

export function setupVectorTimeline({layout,layer,change,repaint}) {
  const $=id=>document.getElementById('vector-'+id);
  const panel=mountAnimationTimeline($('timeline-mount'),'vector');
  const clips=$('clips'),scrubber=$('scrubber'),timeField=$('time'),message=$('timeline-status');
  const controls=$('clip-controls'), play=$('play-clip'), poseStatus=$('pose-status');
  const target=document.createElement('select');
  target.setAttribute('aria-label','Alvo');
  const targetLabel=document.createElement('label');
  targetLabel.append('Alvo',target);
  const trigger=document.createElement('select');
  trigger.setAttribute('aria-label','Movimento do jogador');
  trigger.add(new Option('Nenhum',''));
  trigger.add(new Option('Ao andar ou correr','walking'));
  const triggerLabel=document.createElement('label');
  triggerLabel.append('Movimento do jogador',trigger);
  controls.firstElementChild.prepend(triggerLabel);
  const poseFields=document.createElement('div');
  poseFields.className='generated-timeline-header vector-animation-fields';
  const inputs={};
  for (const [key,[min,max,step]] of Object.entries(ranges)) {
    const label=document.createElement('label'), input=document.createElement('input');
    label.append(labels[key],input);
    input.type='number';input.min=min;input.max=max;input.step=step;
    input.setAttribute('aria-label',labels[key]);
    inputs[key]=input;
    poseFields.append(label);
  }
  poseFields.prepend(targetLabel);
  controls.firstElementChild.after(poseFields);
  let clipId,part=vectorRootTrack,time=0,pending,playStart,frame,active=false,recordedAt;
  const available=()=>layout().animations?.filter(clip=>clip.layer===layer()) ?? [];
  const current=()=>available().find(clip=>clip.id===clipId);
  const pose=()=>pending ?? vectorPose(current(),part,time);
  const currentKeys=()=>current()?.tracks.find(track=>track.part===part)?.keys ?? [];

  function showFrame() {
    const clip=current();
    if (!clip) {
      poseStatus.textContent='Crie uma animação na timeline.';
      return;
    }
    const at=(time/1000).toLocaleString('pt-BR',{maximumFractionDigits:3})+' s';
    const label=recordedAt===time ? 'Quadro gravado em ' : 'Quadro em ';
    const text=label+at;
    if (poseStatus.textContent!==text) poseStatus.textContent=text;
    scrubber.value=time;
    timeField.value=Number((time/1000).toFixed(3));
    for (const [key,input] of Object.entries(inputs)) {
      if (input!==document.activeElement) input.value=Number(pose()[key].toFixed(3));
    }
    play.textContent=playStart===undefined ? 'Reproduzir' : 'Pausar';
    $('set-key').disabled=playStart!==undefined;
    $('delete-key').disabled=playStart!==undefined || !currentKeys().some(key=>key.time===time);
  }

  function drawKeys() {
    const clip=current();
    if (clip) renderTimelineKeys({
      track:$('track'),buttons:$('keys'),keys:currentKeys(),duration:clip.duration,time,seek
    });
  }

  function pause() {
    if (frame!==undefined) cancelAnimationFrame(frame);
    frame=playStart=undefined;
  }

  function seek(value) {
    const clip=current();
    if (!clip || !Number.isFinite(value)) return;
    pause();
    time=clamp(Math.round(value),0,clip.duration);
    pending=recordedAt=undefined;
    showFrame();
    drawKeys();
    repaint();
  }

  function refresh() {
    if (!active) return;
    const options=available();
    if (!current()) { clipId=options[0]?.id; time=0; pending=undefined; pause(); }
    const clip=current();
    clips.replaceChildren(...options.map(item=>new Option(item.name,item.id)));
    if (!clip) clips.add(new Option('Nenhuma animação',''));
    clips.value=clip?.id ?? '';
    $('new-clip').disabled=(layout().animations?.length ?? 0)>=8;
    controls.hidden=!clip;
    if (!clip) { showFrame(); return; }
    const elements=layout().elements.filter(item=>item.layer===layer());
    if (part!==vectorRootTrack && !elements.some(item=>item.id===part)) part=vectorRootTrack;
    target.replaceChildren(new Option('Camada inteira',vectorRootTrack),...elements.map(item=>new Option(item.name,item.id)));
    target.value=part;
    time=Math.min(time,clip.duration);
    $('clip-name').value=clip.name;
    $('duration').value=clip.duration/1000;
    $('loop').checked=clip.loop;
    $('autoplay').checked=Boolean(clip.autoplay);
    triggerLabel.hidden=layer()!=='avatar';
    trigger.value=clip.trigger ?? '';
    scrubber.max=clip.duration;
    timeField.max=clip.duration/1000;
    showFrame();
    drawKeys();
  }

  function updateClip(update) {
    if (!current()) return;
    pause();
    change(()=>update(current()));
  }
  function choose(id) {
    if (!current()) return;
    if (id===part) return;
    part=id;
    seek(time);
    refresh();
  }

  $('new-clip').onclick=()=>change(()=>{
    const animations=layout().animations ??= [];
    const id=crypto.randomUUID();
    animations.push({id,name:'Animação '+(animations.length+1),layer:layer(),duration:1000,loop:true,tracks:[]});
    clipId=id;time=0;pending=undefined;part=vectorRootTrack;
    message.textContent='Escolha o alvo, ajuste a pose e grave um quadro.';
  });
  clips.onchange=()=>{clipId=clips.value;seek(0);refresh();};
  target.onchange=()=>choose(target.value);
  $('delete-clip').onclick=()=>change(()=>{
    pause();
    layout().animations=layout().animations.filter(clip=>clip.id!==clipId);
  });
  $('clip-name').onchange=event=>updateClip(clip=>{clip.name=event.target.value.trim() || clip.name;});
  $('duration').onchange=event=>updateClip(clip=>{
    const value=event.target.valueAsNumber;
    if (Number.isFinite(value)) clip.duration=clamp(Math.round(value*20)*50,Math.max(100,...clip.tracks.map(track=>track.keys.at(-1).time)),60000);
  });
  $('loop').onchange=event=>updateClip(clip=>{clip.loop=event.target.checked;});
  $('autoplay').onchange=event=>updateClip(clip=>{
    if (event.target.checked) for (const entry of available()) entry.autoplay=entry===clip;
    else clip.autoplay=false;
  });
  trigger.onchange=()=>updateClip(clip=>{
    if (trigger.value==='walking') for (const entry of available()) entry.trigger=entry===clip ? 'walking' : undefined;
    else clip.trigger=undefined;
  });
  for (const [key,input] of Object.entries(inputs)) input.onchange=()=>{
    if (!Number.isFinite(input.valueAsNumber)) return;
    pause();
    pending={...pose(),[key]:clamp(input.valueAsNumber,...ranges[key].slice(0,2))};
    repaint();
    showFrame();
  };
  scrubber.oninput=()=>seek(scrubber.valueAsNumber);
  timeField.onchange=()=>seek(timeField.valueAsNumber*1000);
  function recordPose() {
    if (!current()) return;
    change(()=>{
      const saved=putTimelineKey(current(),part,{...pose(),time},layout().animations);
      message.textContent=saved ? 'Quadro gravado.' : 'Limite de quadros atingido.';
      if (saved) { pending=undefined; recordedAt=time; }
    });
  }
  $('set-key').onclick=recordPose;
  $('delete-key').onclick=()=>updateClip(clip=>{
    const track=clip.tracks.find(entry=>entry.part===part);
    track.keys=track.keys.filter(key=>key.time!==time);
    if (!track.keys.length) clip.tracks=clip.tracks.filter(entry=>entry!==track);
    pending=recordedAt=undefined;
    message.textContent='Quadro removido.';
  });
  play.onclick=()=>{
    const clip=current();
    if (!clip) return;
    if (playStart!==undefined) { seek(time); return; }
    pending=undefined;
    if (time>=clip.duration) time=0;
    playStart=performance.now()-time;
    function advance(now) {
      const elapsed=now-playStart;
      if (!clip.loop && elapsed>=clip.duration) {seek(clip.duration);return;}
      time=Math.round(clip.loop ? elapsed%clip.duration : elapsed);
      showFrame();
      repaint();
      frame=requestAnimationFrame(advance);
    }
    frame=requestAnimationFrame(advance);
    showFrame();
  };

  return {
    refresh,choose,recordPose,targetId:()=>part,
    setActive(value) {
      active=value;
      panel.hidden=!value;
      $('animation-mode').setAttribute('aria-pressed',String(value));
      $('animation-tools').hidden=!value;
      pending=undefined;
      pause();
      if (value) refresh();
      repaint();
    },
    isActive:()=>active,
    poseFor(id){return active && current() ? id===part ? pose() : vectorPose(current(),id,time) : undefined;},
    updatePose(next) {
      pause();
      recordedAt=undefined;
      pending=Object.fromEntries(Object.entries(next).map(([key,value])=>[
        key,Math.round(clamp(value,...ranges[key].slice(0,2))*1000)/1000
      ]));
      showFrame();
      repaint();
    },
    cancelPose(){pending=undefined;showFrame();repaint();},
    stopPreview(){pause();pending=undefined;}
  };
}
