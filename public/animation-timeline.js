const $=id=>document.getElementById(id);

export function mountAnimationTimeline(host,prefix) {
  const fragment=$('animation-timeline-template').content.cloneNode(true);
  for (const element of fragment.querySelectorAll('[id]')) element.id=element.id.replace('generated-',prefix+'-');
  const panel=fragment.firstElementChild;
  host.append(fragment);
  return panel;
}

export function renderTimelineKeys({track,buttons,keys,duration,time,seek}) {
  track.replaceChildren(...keys.map(key=>{
    const tick=document.createElement('i');
    tick.style.left=(key.time/duration*100)+'%';
    return tick;
  }));
  buttons.replaceChildren(...keys.map(({time:keyTime})=>{
    const key=document.createElement('button');
    key.type='button';
    key.textContent='◆ '+(keyTime/1000).toLocaleString('pt-BR')+' s';
    key.setAttribute('aria-pressed',String(keyTime===time));
    key.onclick=()=>seek(keyTime);
    return key;
  }));
}

export function putTimelineKey(clip,part,key,clips) {
  let track=clip.tracks.find(item=>item.part===part);
  const index=track?.keys.findIndex(item=>item.time===key.time) ?? -1;
  if (index>=0) {
    track.keys[index]=key;
    return true;
  }
  const count=clips.reduce((total,item)=>total+item.tracks.reduce((sum,entry)=>sum+entry.keys.length,0),0);
  if (count>=400 || track?.keys.length>=100) return false;
  if (!track) {
    track={part,keys:[]};
    clip.tracks.push(track);
  }
  track.keys.push(key);
  track.keys.sort((a,b)=>a.time-b.time);
  return true;
}
